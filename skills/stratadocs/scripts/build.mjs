#!/usr/bin/env node
// Strata Docs builder: validates a Strata model and injects it into the engine template.
//
//   node build.mjs <model.json> <output.html>
//   node build.mjs --check <model.json>          (validate only)
//
// No dependencies. Exit code 1 means the model has errors.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = resolve(here, '../assets/strata-template.html');
const TYPES = ['person', 'system', 'app', 'store', 'component'];
const STATUSES = ['live', 'future', 'deprecated', 'removed'];
const DIRECTIONS = ['outgoing', 'bidirectional', 'none'];
const DATA = ['push', 'pull', 'both'];

const args = process.argv.slice(2);
const checkOnly = args[0] === '--check';
if (checkOnly) args.shift();
const [modelPath, outPath] = args;
if (!modelPath || (!checkOnly && !outPath)) {
  console.error('Usage: node build.mjs <model.json> <output.html>\n       node build.mjs --check <model.json>');
  process.exit(2);
}

let model;
try { model = JSON.parse(readFileSync(modelPath, 'utf8')); }
catch (e) { console.error(`✗ Could not read ${modelPath} as JSON: ${e.message}`); process.exit(1); }

const errors = [], warnings = [];
const objs = model.objects || [], conns = model.connections || [], flows = model.flows || [], tags = model.tags || [];
const ids = new Map();
for (const o of objs) {
  if (!o.id) { errors.push(`object without id: ${JSON.stringify(o).slice(0, 60)}`); continue; }
  if (ids.has(o.id)) errors.push(`duplicate object id "${o.id}"`);
  ids.set(o.id, o);
  if (!o.name) errors.push(`object "${o.id}" has no name`);
  if (!TYPES.includes(o.type)) errors.push(`object "${o.id}" has type "${o.type}" (use ${TYPES.join(', ')})`);
  if (o.status && !STATUSES.includes(o.status)) errors.push(`object "${o.id}" has status "${o.status}" (use ${STATUSES.join(', ')})`);
  if (!o.description) warnings.push(`object "${o.id}" has no description`);
}
const tagIds = new Set(tags.map(t => t.id));
for (const o of objs) {
  if (o.parent && !ids.has(o.parent)) errors.push(`object "${o.id}" has missing parent "${o.parent}"`);
  for (const t of o.tags || []) if (!tagIds.has(t)) errors.push(`object "${o.id}" uses undefined tag "${t}"`);
  const p = o.parent && ids.get(o.parent);
  if (p) {
    const ok = { system: ['app', 'store'], app: ['component'], store: ['component'] }[p.type];
    if (p.type === 'person') errors.push(`"${o.id}" is nested inside a person ("${p.id}")`);
    else if (ok && !ok.includes(o.type)) warnings.push(`"${o.id}" (${o.type}) inside "${p.id}" (${p.type}) breaks the usual C4 nesting`);
  }
  let seen = new Set([o.id]), q = o.parent;
  while (q && ids.has(q)) { if (seen.has(q)) { errors.push(`parent cycle through "${o.id}"`); break; } seen.add(q); q = ids.get(q).parent; }
}
const connIds = new Map();
conns.forEach((c, i) => {
  const cid = c.id || `#${i}`;
  if (c.id && connIds.has(c.id)) errors.push(`duplicate connection id "${c.id}"`);
  connIds.set(c.id, c);
  if (!ids.has(c.from)) errors.push(`connection ${cid} starts at missing object "${c.from}"`);
  if (!ids.has(c.to)) errors.push(`connection ${cid} ends at missing object "${c.to}"`);
  if (c.from === c.to) errors.push(`connection ${cid} connects "${c.from}" to itself`);
  if (c.via && !ids.has(c.via)) errors.push(`connection ${cid} goes via missing object "${c.via}"`);
  if (c.direction && !DIRECTIONS.includes(c.direction)) errors.push(`connection ${cid} has direction "${c.direction}"`);
  if (c.data && !DATA.includes(c.data)) errors.push(`connection ${cid} has data "${c.data}" (use push, pull or both)`);
  if (!c.label) warnings.push(`connection ${cid} has no label`);
});
for (const f of flows) {
  if (!f.id || !f.name) errors.push(`flow without id or name: ${JSON.stringify(f).slice(0, 60)}`);
  if (f.scope && !ids.has(f.scope)) errors.push(`flow "${f.name}" has missing scope "${f.scope}"`);
  (f.steps || []).forEach((s, i) => {
    if (s.connection && !connIds.has(s.connection)) errors.push(`flow "${f.name}" step ${i + 1}: missing connection "${s.connection}"`);
    if (!s.connection && (!ids.has(s.from) || !ids.has(s.to))) errors.push(`flow "${f.name}" step ${i + 1}: needs a connection or valid from/to`);
    if (!s.text) warnings.push(`flow "${f.name}" step ${i + 1} has no text`);
  });
}
for (const [scope, pos] of Object.entries(model.layout || {})) {
  if (scope !== 'root' && !ids.has(scope)) errors.push(`layout key "${scope}" is not "root" or an object id`);
  for (const id of Object.keys(pos)) if (!ids.has(id)) errors.push(`layout "${scope}" positions missing object "${id}"`);
}

warnings.forEach(w => console.warn(`! ${w}`));
if (errors.length) { errors.forEach(e => console.error(`✗ ${e}`)); console.error(`\n${errors.length} error(s). Nothing was written.`); process.exit(1); }
const counts = `${objs.length} objects, ${conns.length} connections, ${flows.length} flows`;
if (checkOnly) { console.log(`✓ Model is valid (${counts}).`); process.exit(0); }

const tpl = readFileSync(TEMPLATE, 'utf8');
const re = /(<script id="strata-model" type="application\/json">)[\s\S]*?(<\/script>)/;
if (!re.test(tpl)) { console.error('✗ Template is missing the strata-model script block.'); process.exit(1); }
const json = JSON.stringify(model, null, 2).replace(/<\//g, '<\\/');
const title = String(model.meta?.title || 'Strata Doc').replace(/[<>&"]/g, '');
const html = tpl.replace(re, (_, a, b) => `${a}\n${json}\n${b}`).replace(/<title>[^<]*<\/title>/, () => `<title>${title} · Strata Doc</title>`);
writeFileSync(outPath, html);
console.log(`✓ Wrote ${outPath} (${counts}).`);
