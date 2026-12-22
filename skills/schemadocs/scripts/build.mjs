#!/usr/bin/env node
// Schema Docs builder: checks a model, then builds the schema page and the endpoints page from it.
//
//   node build.mjs <name>.schemadoc.json [output-folder]     (default: the model's own folder)
//   node build.mjs --check <name>.schemadoc.json             (check only)
//
// Writes <name>.schema.html when the model has "schema", and <name>.endpoints.html when it has "endpoints".
// No dependencies. Exit code 1 means the model has errors and nothing was written. Warnings still build.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { basename, dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { layout, HEAD, KEY_HEAD, RULE } from './layout.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const checkOnly = args[0] === '--check';
if (checkOnly) args.shift();
const [modelPath, outDir] = args;
if (!modelPath) { console.error('Usage: node build.mjs <name>.schemadoc.json [output-folder]\n       node build.mjs --check <name>.schemadoc.json'); process.exit(2); }
let model;
try { model = JSON.parse(readFileSync(modelPath, 'utf8')); }
catch (e) { console.error(`✗ Could not read ${modelPath} as JSON: ${e.message}`); process.exit(1); }

const errors = [], warnings = [], err = m => errors.push(m), warn = m => warnings.push(m);
const list = v => Array.isArray(v) ? v : v == null ? [] : [v];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const text = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');           // `name` becomes code, everything else is plain text
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const COUNT = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const count = (n, word) => `${COUNT[n] ?? n} ${word}${n === 1 ? '' : 's'}`;
const isOld = x => x.state === 'existing';

// ---------- check the model
const meta = model.meta || {}, S = model.schema, E = model.endpoints;
if (!meta.title) err('meta.title is missing');
if (!S && !E) err('The model needs "schema", "endpoints" or both');
const states = (x, where) => { if (x.state != null && !['new', 'existing'].includes(x.state)) err(`${where}: state must be "new" or "existing", not "${x.state}"`); };

const tables = list(S?.tables), byName = new Map();
for (const t of tables) {
  if (!t.name) { err('A table has no name'); continue; }
  if (byName.has(t.name)) err(`Table ${t.name} is listed twice`);
  byName.set(t.name, t); states(t, t.name);
  if (t.side && !['left', 'right'].includes(t.side)) err(`${t.name}: side must be "left" or "right"`);
  const seen = new Set();
  for (const c of list(t.columns)) {
    if (!c.name || !c.type) err(`${t.name}: every column needs a name and a type (${c.name || 'unnamed'})`);
    if (seen.has(c.name)) err(`${t.name}: column ${c.name} is listed twice`);
    seen.add(c.name); states(c, `${t.name}.${c.name}`);
    if (c.state === 'existing' && !isOld(t)) err(`${t.name}.${c.name}: a new table cannot have an existing column`);
    if (c.key && !/^(PK|UQ)$/.test(c.key)) err(`${t.name}.${c.name}: key must be "PK" or "UQ"`);
  }
  if (!list(t.columns).length) err(`${t.name} has no columns`);
  else if (!t.columns.some(c => c.key === 'PK')) warn(`${t.name} has no primary key`);
  if (!isOld(t) && !t.about) warn(`${t.name} has no "about" line, such as "one row per booking"`);
  if (!isOld(t) && t.columns.some(c => c.key === 'UQ') && !list(t.rules).some(r => /unique/i.test(r))) warn(`${t.name} marks a column UQ but no rule says what is unique`);
  if (isOld(t) && list(t.columns).filter(c => c.state !== 'new').length > 3) warn(`${t.name} already exists, so show only its key and the columns the change needs`);
}
const target = (t, c) => {
  const cut = c.ref.lastIndexOf('.');
  const [name, col] = byName.has(c.ref) ? [c.ref] : [c.ref.slice(0, cut), c.ref.slice(cut + 1)];
  const to = byName.get(name), column = to && (col ? to.columns.find(x => x.name === col) : to.columns.find(x => x.key === 'PK'));
  if (!column) { err(`${t.name}.${c.name} points at ${c.ref}, which is not a ${to ? 'column of that table on the page' : 'table on the page'}`); return; }
  const base = s => String(s).toUpperCase().replace(/\b(IDENTITY|AUTO_INCREMENT|GENERATED.*|NOT NULL)\b/g, '').replace(/\bBIGSERIAL\b/, 'BIGINT').replace(/\bSERIAL\b/, 'INTEGER').replace(/\bINT\b/, 'INTEGER').trim();
  if (base(c.type) !== base(column.type)) warn(`${t.name}.${c.name} is ${c.type} but ${name}.${column.name} is ${column.type}`);
  return { table: name, column: column.name };
};
const newTables = tables.filter(t => !isOld(t));
const addedCols = tables.filter(isOld).flatMap(t => list(t.columns)).filter(c => c.state === 'new').length;
if (S && !newTables.length && !addedCols) err('The schema page needs at least one new table, or a new column on an existing one');
if (newTables.length > 10) warn(`${newTables.length} new tables is a lot for one page. Consider one page per part of the feature`);
const drawn = tables.map(t => ({ ...t, isNew: !isOld(t), columns: list(t.columns).map(c => ({ ...c, target: c.ref ? target(t, c) : undefined })) }));
for (const t of tables.filter(isOld)) if (!drawn.some(d => d.columns.some(c => c.target?.table === t.name)) && !t.columns.some(c => c.state === 'new')) warn(`${t.name} already exists and nothing points at it, so it may not need to be on the page`);

const services = list(E?.services), key = (m, p) => `${m} ${p}`;
const full = (c, r) => (c.route || '') + (r.path || '');
const known = new Map(), touched = new Set();
for (const s of services) {
  if (!s.name) err('A service has no name');
  for (const c of list(s.controllers)) {
    if (!c.name || !c.route) err(`${s.name}: every controller needs a name and a route (${c.name || c.route || 'unnamed'})`);
    states(c, c.name);
    for (const n of list(c.tables)) { if (S && !byName.has(n)) err(`${c.name} uses table ${n}, which is not on the schema page`); touched.add(n); }
    for (const r of list(c.routes)) {
      const k = key(r.method, full(c, r)), id = s.name + ' ' + k;
      if (!/^[A-Z]{2,8}$/.test(r.method || '')) err(`${c.name}: method "${r.method}" should be a word in capitals, such as GET`);
      states(r, k);
      if (known.has(id)) err(`${k} is listed twice in ${s.name}`);
      known.set(id, { r, c, k, s: s.name });
      if (isOld(r)) continue;
      if (!r.does) err(`${k} does not say what it does`);
      if (!r.who) err(`${k} does not say who may call it`);
      if (S && !list(c.tables).length && !c.reads) warn(`${c.name} has new routes but names no table it uses`);
    }
    if (!isOld(c) && !list(c.routes).some(r => !isOld(r))) err(`${c.name} is new but has no new route`);
  }
}
const newRoutes = [...known.values()].filter(x => !isOld(x.r));
if (E && !newRoutes.length) err('The endpoints page needs at least one new route');
if (S && E) for (const t of newTables) if (!touched.has(t.name) && !t.noRoute) warn(`No controller uses the new table ${t.name}. Name it on a controller, or give the table a "noRoute" reason`);

const screens = list(E?.screens), called = new Map();
for (const s of screens) for (const c of list(s.calls)) {
  const k = key(c.method, c.path), hits = [...known.values()].filter(x => x.k === k && (!c.service || x.s === c.service));
  if (!hits.length && !isOld(c)) err(`"${s.name}" calls ${k}, which is not on the page. Fix the path, or mark the call "existing"`);
  if (hits.length > 1) err(`"${s.name}" calls ${k}, which more than one service has. Add "service" to the call`);
  for (const h of hits) { if (!called.has(h)) called.set(h, new Set()); called.get(h).add(s.app); if (isOld(c) !== isOld(h.r)) err(`"${s.name}" and the route list disagree on whether ${k} is new`); }
}
if (screens.length) for (const x of newRoutes) {
  if (!called.has(x)) { if (!x.r.noScreen) warn(`No screen calls ${x.k}. Add it to a screen, or give the route a "noScreen" reason`); continue; }
  const from = list(x.r.from), apps = [...called.get(x)];
  for (const a of apps) if (from.length && !from.includes(a)) warn(`${x.k} is called by ${a}, but its "from" does not say so`);
  for (const a of from) if (!apps.includes(a)) warn(`${x.k} says ${a} calls it, but no ${a} screen does`);
}

const plan = S && !errors.length ? layout(drawn) : null;
if (plan?.overlaps) warn('Two lines on the schema page run on top of each other. Reorder the tables, set "side" on one, or set "line": false on a less important column');
const finish = () => { for (const w of warnings) console.warn(`! ${w}`); for (const e of errors) console.error(`✗ ${e}`); };
finish();
if (errors.length) process.exit(1);
const summary = [newTables.length && plural(newTables.length, 'new table'), addedCols && plural(addedCols, 'new column') + ' on existing tables', E && plural(newRoutes.length, 'new route')].filter(Boolean).join(', ');
if (checkOnly) { console.log(`✓ ${summary}. ${warnings.length ? plural(warnings.length, 'warning') + '.' : 'No problems found.'}`); process.exit(0); }

// ---------- shared page parts
const status = meta.status ? ` <span class="tag">${esc(meta.status)}</span>` : '';
const foot = `<p class="foot">${[meta.system, meta.title, meta.note, meta.updated].filter(Boolean).map(text).join(' · ')}</p>`;
// The switch works like the one in Atlas Docs. It opens light, and the reader's choice is remembered.
const SWITCH = `<button id="theme" type="button" role="switch" aria-checked="false" aria-label="Dark mode"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg><i></i></button>`;
const READ = `try { if (localStorage.getItem('schema-theme') === 'dark') document.documentElement.dataset.mode = 'dark'; } catch {}`;
const FLIP = `{ const root = document.documentElement, b = document.getElementById('theme'), show = () => b.setAttribute('aria-checked', root.dataset.mode === 'dark');
b.onclick = () => { const m = root.dataset.mode === 'dark' ? 'light' : 'dark'; root.dataset.mode = m; show(); try { localStorage.setItem('schema-theme', m); } catch {} }; show(); }`;
const style = f => readFileSync(resolve(here, '../assets', f), 'utf8').trim();
const page = (title, search, css, body) => `<!DOCTYPE html>
<html lang="${esc(meta.lang || 'en')}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>${esc(title)}</title>
<meta name="description" content="${esc(search)}">
<style>
${style('theme.css')}
${style(css)}
</style>
<script>${READ}</script>
</head>
<body>
<div class="page">
  ${SWITCH}
${body}
</div>
<script>${FLIP}</script>
</body>
</html>
`;
const box = old => `<i class="box${old ? ' g' : ''}"></i>`;

// ---------- schema page
function schemaPage() {
  const SANS = "system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif", MONO = "ui-monospace,'Cascadia Mono',Consolas,Menlo,'DejaVu Sans Mono',monospace";
  const GRAY = 'var(--old)', out = [];
  const T = (x, y, s, size, o = {}) => `<text x="${x}" y="${y}" font-family="${o.mono ? MONO : SANS}" font-size="${size}" fill="${o.fill || 'var(--ink)'}"${o.bold ? ` font-weight="${o.bold === true ? 700 : o.bold}"` : ''}${o.italic ? ' font-style="italic"' : ''}${o.anchor ? ` text-anchor="${o.anchor}"` : ''}${o.space ? ` letter-spacing="${o.space}"` : ''}>${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, stroke, w) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${w}"/>`;
  for (const l of plan.labels) out.push(T(l.x, l.y, l.text, 10.5, { bold: true, space: 1.2, fill: l.old ? GRAY : 'var(--ink)' }));
  for (const s of plan.segments) out.push(line(s.x1, s.y1, s.x2, s.y2, 'var(--ink-3)', 1.1).replace('/>', ' stroke-linecap="square"/>'));
  for (const a of plan.arrows) out.push(`<path d="M${a.x + 9 * a.d},${a.y - 4.5} L${a.x},${a.y} L${a.x + 9 * a.d},${a.y + 4.5}" fill="none" stroke="var(--ink-3)" stroke-width="1.1"/>`);
  for (const d of plan.dots) out.push(`<circle cx="${d.x}" cy="${d.y}" r="2.6" fill="var(--ink-3)"/>`);
  for (const t of plan.tables) {
    const n = t.isNew, ink = n ? 'var(--ink)' : GRAY, rim = n ? 'var(--ink)' : 'var(--old-line)', rw = n ? 1.5 : 1.25, head = n ? HEAD : KEY_HEAD, cx = t.x + t.w / 2, pad = n ? 40 : 36;
    out.push('<g>', `<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" fill="var(--bg)" stroke="${rim}" stroke-width="${rw}"/>`,
      T(cx, t.y + (n ? 21 : 18), t.name, n ? 14 : 12.5, { mono: true, bold: true, anchor: 'middle', fill: ink }),
      T(cx, t.y + (n ? 38 : 31), t.about || (n ? '' : 'already in the database'), n ? 11 : 10.5, { italic: true, anchor: 'middle', fill: n ? 'var(--ink-4)' : GRAY }),
      line(t.x, t.y + head, t.x + t.w, t.y + head, rim, rw));
    for (const r of t.rows) {
      const y = t.y + r.y;
      if (r.heading) { if (!r.first) out.push(line(t.x, y, t.x + t.w, y, 'var(--ink)', .6)); out.push(T(t.x + 12, y + 14, r.heading.toUpperCase(), 9.5, { bold: 600, space: .8, fill: 'var(--mute)' })); continue; }
      const c = r.column, add = !n && c.state === 'new', f = n || add ? 'var(--ink)' : GRAY;
      if (add) out.push(T(t.x + 6, y + 13.5, 'NEW', 9.5, { bold: true }));
      else if (c.key) out.push(T(t.x + 12, y + 13.5, c.key, 9.5, { bold: true, fill: f }));
      out.push(T(t.x + pad, y + 14, c.name, 12, { mono: true, fill: f }), T(t.x + t.typeX, y + 14, c.type, 12, { mono: true, fill: f }));
      if (c.null) out.push(T(t.x + t.w - 12, y + 14, 'NULL', 11, { mono: true, fill: n || add ? 'var(--faint)' : GRAY, anchor: 'end' }));
    }
    if (t.ruleLines.length) { const y = t.y + t.rulesY; out.push(line(t.x, y, t.x + t.w, y, rim, rw)); t.ruleLines.forEach((r, i) => out.push(T(t.x + 12, y + 20 + i * RULE, r, 11, { fill: n ? 'var(--ink-2)' : GRAY }))); }
    out.push('</g>');
  }
  const cols = drawn.flatMap(t => t.columns), added = drawn.some(t => !t.isNew && t.columns.some(c => c.state === 'new')), old = drawn.some(t => !t.isNew);
  const hidden = drawn.flatMap(t => t.columns.filter(c => c.target && c.line === false).map(c => `\`${t.name}.${c.name}\` points at \`${c.target.table}\``));
  const notes = [...list(S.notes), ...(hidden.length ? [{ title: 'More columns point at a table than have a line.', text: `${hidden.join(', ')}. ${hidden.length === 1 ? 'Its line is' : 'Their lines are'} left out to keep the picture clear.` }] : [])];
  const legend = [newTables.length && `${box()}New table`, old && `${box(1)}Existing table`, cols.some(c => c.target) && "<i class=\"ln\"></i>The column holds that table's key", cols.some(c => c.key === 'PK') && '<b>PK</b> primary key', cols.some(c => c.key === 'UQ') && '<b>UQ</b> part of a unique rule', cols.some(c => c.null) && '<b>NULL</b> may be empty', added && '<b>NEW</b> column added to an existing table'].filter(Boolean);
  const lede = S.lede || (!newTables.length ? `${count(addedCols, 'new column')} on tables that are already there. What is added is black, and the rest is gray.` : `${count(newTables.length, 'new table')}${S.database ? ` in the \`${S.database}\` database` : ''}${S.engine ? ` on ${S.engine}` : ''}. ${newTables.length === 1 ? 'It' : 'Each'} is drawn with every column.${old ? ` Tables that are already there are gray and show only their key${added ? ' and what is added' : ''}.` : ''}`);
  const W = Math.round(plan.width), H = Math.round(plan.height);
  const title = `${meta.title}: ${newTables.length ? `schema of the new table${newTables.length === 1 ? '' : 's'}` : 'new columns'}`;
  return page(title, `Every column, key and rule of the tables that ${meta.title} adds, drawn beside the tables that already exist.`, 'schema.css', `  <h1>${esc(title)}${status}</h1>
  <p class="lede">${text(lede)}</p>
  <div class="key">${legend.map(l => `<span>${l}</span>`).join('')}</div>
  <div class="scroll" tabindex="0">
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" style="max-width:${W}px;min-width:${Math.round(W * .7)}px" role="img" aria-label="${esc(newTables.length ? `${plural(newTables.length, 'new table')} drawn in full: ${newTables.map(t => t.name).join(', ')}` : `${plural(addedCols, 'new column')} on ${tables.map(t => t.name).join(', ')}`)}">
<rect width="${W}" height="${H}" fill="var(--bg)"/>
${out.join('\n')}
</svg>
  </div>
${notes.length ? `  <div class="notes"><h2>How to read it</h2><ul>\n${notes.map(n => `    <li><b>${text(n.title)}</b> ${text(n.text)}</li>`).join('\n')}\n  </ul></div>\n` : ''}  ${foot}`);
}

// ---------- endpoints page
function endpointsPage() {
  const MEANS = { GET: 'reads', POST: 'adds or sends', PUT: 'changes', PATCH: 'changes part', DELETE: 'removes' };
  const m = (x, old) => `<span class="m m-${x.toLowerCase()}${old ? ' old' : ''}">${x}</span>`;
  const callout = c => c.kind === 'later' ? `  <div class="later"><b>${text(c.title)}</b> ${text(c.text)}</div>` : `  <p class="alt"><b>${text(c.title)}</b> ${text(c.text)}</p>`;

  const tree = s => {
    const rows = [], seen = new Set(), folders = new Map();
    for (const c of s.controllers) if (c.folder) folders.set(c.folder, (folders.get(c.folder) ?? true) && !isOld(c));
    for (const c of s.controllers) {
      if (c.folder && seen.has(c.folder)) continue;
      const add = (c, pad) => {
        const fresh = list(c.routes).filter(r => !isOld(r)).length, had = c.existingRoutes ?? list(c.routes).filter(isOld).length, old = isOld(c) && !fresh;
        const tag = !isOld(c) ? 'new' : fresh ? plural(fresh, 'new route') : '';
        rows.push(`<div class="tr ${old ? 'old' : 'new'}"><span class="nm" style="padding-left:${pad}px">${esc(c.file || c.name)}${tag ? ` <span class="tag">${tag}</span>` : ''}</span><span class="ro">${esc(c.route)}</span><span class="ct">${!isOld(c) ? fresh : fresh ? `${had} + ${fresh} new` : had || ''}</span></div>`);
      };
      if (!c.folder) { add(c, 14); continue; }
      seen.add(c.folder);
      const fresh = folders.get(c.folder) && !c.folderExists;
      rows.push(`<div class="tr dir${fresh ? ' new' : ''}"><span class="nm" style="padding-left:14px">${esc(c.folder)}/${fresh ? ' <span class="tag">new folder</span>' : ''}</span><span class="ro"></span><span class="ct"></span></div>`);
      s.controllers.filter(x => x.folder === c.folder).forEach(x => add(x, 36));
    }
    if (s.more) rows.push(`<div class="tr more"><span class="nm" style="padding-left:14px">${text(s.more)}</span><span class="ro"></span><span class="ct"></span></div>`);
    return `  <h3>Where the new ${list(s.controllers).some(c => !isOld(c)) ? 'controllers sit' : 'routes sit'}</h3>
${s.treeNote ? `  <p class="note">${text(s.treeNote)}</p>\n` : ''}<div class="scroll" tabindex="0"><div class="tree"><div class="tr head"><span class="nm">${esc(s.root)}</span><span class="ro">route</span><span class="ct">endpoints</span></div>
${rows.join('\n')}
</div></div>`;
  };

  const card = (c, root) => {
    const rows = list(c.routes).map(r => {
      const old = isOld(r), path = old ? esc(full(c, r)) : `<span class="px">${esc(c.route)}</span><b>${esc(r.path)}</b>`;
      const end = old && !r.from && !r.who ? '<td class="c-f" colspan="2">Already there</td>' : `<td class="c-f">${esc(list(r.from).join(', '))}</td><td class="c-w">${text(r.who)}</td>`;
      return `<tr${old ? ' class="old"' : ''}><td class="c-m">${m(r.method, old)}</td><td class="c-r"><code class="rt">${path}</code></td><td>${text(r.does)}</td>${end}</tr>`;
    });
    const facts = [c.file && ['File', `<code>${esc([root?.replace(/\/$/, ''), c.folder, c.file].filter(Boolean).join('/'))}</code>`], list(c.tables).length && [`Table${c.tables.length > 1 ? 's' : ''}`, esc(c.tables.join(', '))], c.reads && ['Reads', text(c.reads)]].filter(Boolean);
    return `<section class="card"><header><div class="h1"><code class="cls">${esc(c.name)}</code><code class="pre">${esc(c.route)}</code></div>${c.purpose ? `<div class="h2">${text(c.purpose)}</div>` : ''}${facts.length ? `<div class="h3">${facts.map(([k, v]) => `<span><i>${k}</i> ${v}</span>`).join('')}</div>` : ''}</header>
<div class="scroll" tabindex="0"><table class="ep"><thead><tr><th class="c-m"></th><th>Route</th><th>What it does</th><th>Called from</th><th>Who may call</th></tr></thead><tbody>
${rows.join('\n')}
</tbody></table></div></section>`;
  };

  const grid = (cols, rows) => `<div class="scroll" tabindex="0"><table class="plain"><thead><tr>${cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>
${rows.join('\n')}
</tbody></table></div>`;
  const codes = v => list(v).map(x => `<code>${esc(x)}</code>`).join('<br>');
  const access = a => `  <h3>${text(a.title || 'Who may call')}</h3>
${a.note ? `  <p class="note">${text(a.note)}</p>\n` : ''}${grid(['Path, in the order the lines are read', 'Method', 'Roles', ''], list(a.lines).map(l => `<tr${isOld(l) ? ' class="old"' : ''}><td><code>${esc(l.path)}</code></td><td><code>${esc(list(l.methods).join(', '))}</code></td><td><code>${esc(list(l.roles).join(', '))}</code></td><td>${text(l.note)}</td></tr>`))}`;

  const service = s => {
    const cs = list(s.controllers), fresh = cs.filter(c => !isOld(c)).length, routes = cs.flatMap(c => list(c.routes)).filter(r => !isOld(r)).length;
    const small = s.lede || `${plural(routes, 'new endpoint')}${fresh ? ` in ${count(fresh, 'new controller').toLowerCase()}` : ''}.`;
    return [`  <h2>${esc(s.name)} <small>${text(small)}</small></h2>`, s.root && tree({ ...s, controllers: cs }), `  <h3>The new endpoints</h3>`, ...cs.filter(c => list(c.routes).some(r => !isOld(r))).map(c => card(c, s.root)), ...list(s.callouts).map(callout), s.access && access(s.access)].filter(Boolean).join('\n');
  };

  const flow = s => `<div class="flow"><div class="fh"><span class="app">${esc(s.app)}</span><b>${text(s.name)}</b></div><ol>
${list(s.calls).map(c => `<li${isOld(c) ? ' class="old"' : ''}>${m(c.method, isOld(c))} <code>${esc(c.path)}</code>${c.service && services.length > 1 ? ` <span class="tag">${esc(c.service)}</span>` : ''}</li>`).join('\n')}
</ol></div>`;

  const used = [...new Set([...known.values()].map(x => x.r.method).concat(screens.flatMap(s => list(s.calls).map(c => c.method))))];
  const order = Object.keys(MEANS), legend = [`${box()}New`, `${box(1)}Already in the service`, ...order.filter(x => used.includes(x)).map(x => `${m(x)} ${MEANS[x]}`), E.key && text(E.key)].filter(Boolean);
  const noRoute = newTables.filter(t => t.noRoute).map(t => callout({ title: `${t.name} has no route.`, text: t.noRoute }));
  const names = services.map(s => s.name), where = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names.at(-1)}` : names[0];
  const forms = list(E.patterns), title = `${meta.title}: new endpoints`, codeRows = list(E.code);
  return page(title, `Every route that ${meta.title} adds, what it does, which app calls it and who may call it, drawn beside the routes that already exist.`, 'endpoints.css', `  <h1>${esc(title)}${status}</h1>
  <p class="lede">${text(E.lede || `The routes this build adds to ${where}, drawn beside the ones already there.`)}</p>
  <div class="key">${legend.map(l => `<span>${l}</span>`).join('')}</div>
${services.map(service).join('\n')}
${noRoute.join('\n')}
${forms.length ? `  <h3>The forms they follow</h3>\n  <p class="note">${text(E.patternsNote || 'The new routes reuse forms the service already has.')}</p>\n${grid(['Pattern', 'What it means', 'Already there', 'New, in the same form'], forms.map(p => `<tr><td class="nw"><code><b>${esc(p.pattern)}</b></code></td><td>${text(p.means)}</td><td class="old">${codes(p.existing)}</td><td>${codes(p.new)}</td></tr>`))}` : ''}
${screens.length ? `  <h3>What each screen calls, in order</h3>\n  <p class="note">${text(E.screensNote || "The longest case of each is drawn. A step drops out when it isn't needed.")}</p>\n<div class="flows">\n${screens.map(flow).join('\n')}\n</div>` : ''}
${codeRows.length ? `  <h3>Where the code goes</h3>\n${grid(['Controller', 'Handlers', 'Client'], codeRows.map(c => `<tr><td><code>${esc(c.controller)}</code></td><td>${text(c.handlers)}</td><td>${text(c.client)}</td></tr>`))}` : ''}
  ${foot}`.replace(/\n{2,}/g, '\n'));
}

const dir = resolve(outDir || dirname(modelPath)), name = basename(modelPath).replace(/(\.schemadoc)?\.json$/, '');
mkdirSync(dir, { recursive: true });
const pages = [S && [`${name}.schema.html`, schemaPage], E && [`${name}.endpoints.html`, endpointsPage]].filter(Boolean).map(([f, make]) => [f, make()]);
for (const [f, html] of pages) { writeFileSync(join(dir, f), html); console.log(`✓ ${join(dir, f)} (${(html.length / 1024).toFixed(1)} KB)`); }
console.log(`  ${summary}`);
