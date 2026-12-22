#!/usr/bin/env node
// Atlas Docs builder: validates an Atlas model, checks every name, and injects the model and
// the icons it uses into the engine template.
//
//   node build.mjs <model.json> <output.html>
//   node build.mjs --check <model.json>          (validate only)
//
// No dependencies. Exit code 1 means the model has errors. Name problems are warnings:
// the doc is still built and shows each problem next to the name.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const TEMPLATE = resolve(here, '../assets/atlas-template.html');
const ICONS = resolve(here, '../assets/azure-icons.json');
const RULES = JSON.parse(readFileSync(resolve(here, '../assets/naming-rules.json'), 'utf8'));
const CHARS = {
  alnum: [/^[A-Za-z0-9]+$/, 'letters and digits only'], 'lower-alnum': [/^[a-z0-9]+$/, 'lowercase letters and digits only'],
  'alnum-hyphen': [/^[A-Za-z0-9-]+$/, 'letters, digits and hyphens only'], 'lower-alnum-hyphen': [/^[a-z0-9-]+$/, 'lowercase letters, digits and hyphens only']
};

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
const envs = (model.environments || []).map(e => typeof e === 'string' ? e : e.id);
const subs = model.subscriptions || [], groups = model.groups || [], res = model.resources || [], secs = model.sections || [];
if (!model.meta?.title) errors.push('meta.title is missing');
if (!groups.length) errors.push('no groups');
if (!res.length) errors.push('no resources');
if (new Set(envs).size !== envs.length) errors.push('duplicate environment');
if (model.defaultEnvironment && !envs.includes(model.defaultEnvironment)) errors.push(`defaultEnvironment "${model.defaultEnvironment}" is not in environments`);

const envList = envs.length ? envs : [''];
const applies = (x, env) => x.shared || !x.environments || !env || x.environments.includes(env);
const nameIn = (x, env) => typeof x.name === 'string' ? x.name.replaceAll('{env}', env) : (x.name && (x.name[env] ?? Object.values(x.name)[0])) || '';
// sections hold what is not an Azure resource (delivery, systems outside Azure): no Azure name rules apply there
const secIds = new Set(secs.map(s => s.id)), groupById = Object.fromEntries(groups.map(g => [g.id, g]));
const outside = r => !!groupById[r.group]?.section;
function checkNamed(kind, x) {
  if (!x.id) return errors.push(`${kind} without id: ${JSON.stringify(x).slice(0, 60)}`);
  if (x.name == null) return errors.push(`${kind} "${x.id}" has no name`);
  for (const e of x.environments || []) if (!envs.includes(e)) errors.push(`${kind} "${x.id}" lists unknown environment "${e}"`);
  const oneForAll = x.shared || kind === 'section' || x.section || (kind === 'resource' && (outside(x) || groupById[x.group]?.shared));
  if (typeof x.name === 'string') { if (kind !== 'subscription' && !oneForAll && envs.length > 1 && !x.name.includes('{env}') && !x.environments) warnings.push(`${kind} "${x.id}" has the same name in every environment (no {env} in "${x.name}"). If one ${kind} serves them all, set "shared": true.`); }
  else for (const e of envList) if (!oneForAll && applies(x, e) && !x.name[e]) errors.push(`${kind} "${x.id}" has no name for environment "${e}"`);
}
const unique = (kind, list) => { const seen = new Set(); for (const x of list) { if (seen.has(x.id)) errors.push(`duplicate ${kind} id "${x.id}"`); seen.add(x.id); } return seen; };
subs.forEach(s => checkNamed('subscription', s)); secs.forEach(s => checkNamed('section', s)); groups.forEach(g => checkNamed('group', g)); res.forEach(r => checkNamed('resource', r));
unique('section', secs);
const SECKINDS = ['delivery', 'external'];
for (const s of secs) if (!SECKINDS.includes(s.kind)) errors.push(`section "${s.id}" has kind "${s.kind}" (use delivery or external)`);
for (const g of groups) if (g.section && !secIds.has(g.section)) errors.push(`group "${g.id}" is in missing section "${g.section}"`);
for (const s of secs) if (!groups.some(g => g.section === s.id)) warnings.push(`section "${s.id}" has no groups, so it will not show`);
const subIds = unique('subscription', subs), groupIds = unique('group', groups), resIds = unique('resource', res);
const STATES = ['new', 'existing'];
for (const g of groups) if (g.state && !STATES.includes(g.state)) errors.push(`group "${g.id}" has state "${g.state}" (use new or existing)`);
for (const g of groups) if (g.subscription && !subIds.has(g.subscription)) errors.push(`group "${g.id}" is in missing subscription "${g.subscription}"`);
for (const r of res) {
  if (!groupIds.has(r.group)) errors.push(`resource "${r.id}" is in missing group "${r.group}"`);
  if (!r.kind) errors.push(`resource "${r.id}" has no kind (the service name shown under its name)`);
  if (r.parent && !resIds.has(r.parent)) errors.push(`resource "${r.id}" has missing parent "${r.parent}"`);
  if (r.state && !STATES.includes(r.state)) errors.push(`resource "${r.id}" has state "${r.state}" (use new or existing)`);
  if (r.items && !Array.isArray(r.items)) errors.push(`resource "${r.id}" has items that are not a list`);
  for (const i of Array.isArray(r.items) ? r.items : []) {
    if (typeof i === 'string') continue;
    if (!i || !i.name) errors.push(`resource "${r.id}" has an item without a name`);
    else if (i.state && !STATES.includes(i.state)) errors.push(`item "${i.name}" in resource "${r.id}" has state "${i.state}" (use new or existing)`);
  }
  for (const u of r.uses || []) {
    if (!resIds.has(u.to)) errors.push(`resource "${r.id}" uses missing resource "${u.to}"`);
    if (u.to === r.id) errors.push(`resource "${r.id}" uses itself`);
  }
}

// icons
let iconSet = null;
if (existsSync(ICONS)) iconSet = JSON.parse(readFileSync(ICONS, 'utf8'));
else errors.push('assets/azure-icons.json is missing. Run scripts/update-icons.mjs first.');
// extra icon sets the user asked for (another vendor's official icons), in the same format as azure-icons.json
for (const f of iconSet ? model.iconSets || [] : []) {
  const path = resolve(dirname(resolve(modelPath)), f);
  try { const extra = JSON.parse(readFileSync(path, 'utf8')).icons || {}; for (const [k, v] of Object.entries(extra)) if (!iconSet.icons[k] && v && v.viewBox && v.body) iconSet.icons[k] = v; }
  catch (e) { warnings.push(`icon set "${f}" could not be read (${e.message}). Glyphs are shown where its icons were asked for.`); }
}
const used = new Set(['resource-groups']);
if (iconSet && secs.length && iconSet.icons.subscriptions) { used.add('subscriptions'); model.subIcon = 'subscriptions'; }
if (iconSet) for (const x of [...secs, ...groups.filter(g => g.section)]) {
  if (x.icon && !iconSet.icons[x.icon]) { warnings.push(`"${x.id}" asks for icon "${x.icon}", which is not in the icon set. A generic glyph is shown instead.`); delete x.icon; }
  else if (x.icon) used.add(x.icon);
}
if (iconSet) for (const r of res) {
  if (!r.icon) { if (!outside(r)) warnings.push(`resource "${r.id}" has no icon`); }
  else if (!iconSet.icons[r.icon]) { warnings.push(`resource "${r.id}" asks for icon "${r.icon}", which is not in the icon set. It will show an empty placeholder.`); r.icon = null; }
  else used.add(r.icon);
}

// names: Azure rules, per environment
function nameIssues(x, ruleKey, env, name) {
  const rule = { ...(RULES[ruleKey] || {}), ...(x.rule || {}) }, out = [];
  if (rule.max && name.length > rule.max) out.push(`${name.length} characters, the limit is ${rule.max}`);
  if (rule.min && name.length < rule.min) out.push(`${name.length} characters, the minimum is ${rule.min}`);
  if (rule.chars && CHARS[rule.chars] && !CHARS[rule.chars][0].test(name)) out.push(`use ${CHARS[rule.chars][1]}`);
  if (/^-|-$/.test(name)) out.push('must not start or end with a hyphen');
  return out;
}
for (const r of res) {
  const rule = outside(r) ? { ...(r.rule || {}) } : { ...(RULES[r.icon] || {}), ...(r.rule || {}) };
  if (rule.max) r.max = rule.max;
  if (rule.unique) r.unique = true;
  r.issues = {};
}
if (!errors.length) for (const env of envList) {
  const seen = new Map();
  for (const r of res) {
    if (!applies(r, env)) continue;
    const name = nameIn(r, env), issues = outside(r) ? (r.rule ? nameIssues(r, '', env, name).filter(i => !/hyphen$/.test(i)) : []) : nameIssues(r, r.icon, env, name);
    const key = `${r.icon}|${r.parent || ''}|${name.toLowerCase()}`;
    if (seen.has(key)) issues.push(`same name as "${seen.get(key)}"`); else seen.set(key, r.id);
    if (issues.length) { r.issues[env] = issues; warnings.push(`name "${name}"${env ? ` (${env})` : ''}: ${issues.join('; ')}`); }
  }
  for (const g of groups) if (applies(g, env) && !g.section) { const n = nameIn(g, env), i = nameIssues(g, 'resource-groups', env, n); if (i.length) warnings.push(`resource group "${n}": ${i.join('; ')}`); }
}

// coverage: what the sweep looked for, and gaps a reader would otherwise have to ask about
const COVER = {
  contents: 'what is inside each resource (secrets, images, queues, containers, databases)',
  identity: 'managed identities and role assignments',
  monitoring: 'alert rules, action groups and dashboards',
  delivery: 'repositories, pipelines, service connections and deployment environments',
  external: 'systems outside Azure that the setup depends on'
};
const STATUS = ['included', 'none', 'omitted', 'unknown'];
const cov = model.coverage || {}, covOf = k => typeof cov[k] === 'string' ? cov[k] : cov[k]?.status;
for (const k of Object.keys(cov)) if (!COVER[k]) warnings.push(`coverage has unknown area "${k}" (use ${Object.keys(COVER).join(', ')})`);
const has = {
  contents: res.some(r => Array.isArray(r.items) && r.items.length),
  identity: res.some(r => /identit|role assignment/i.test(`${r.icon} ${r.kind}`) || (r.uses || []).some(u => /identity|role/i.test(u.label || ''))),
  monitoring: res.some(r => /alert|action group|dashboard|workbook/i.test(`${r.icon} ${r.kind}`)),
  delivery: secs.some(s => s.kind === 'delivery' && groups.some(g => g.section === s.id)),
  external: secs.some(s => s.kind === 'external' && groups.some(g => g.section === s.id))
};
for (const k of Object.keys(COVER)) {
  const s = covOf(k);
  if (!s) warnings.push(`coverage.${k} is not recorded. Look for ${COVER[k]}, then set it to included, none (looked, found nothing), omitted (the user asked to leave it out) or unknown.`);
  else if (!STATUS.includes(s)) errors.push(`coverage.${k} is "${s}" (use ${STATUS.join(', ')})`);
  else if (s === 'included' && !has[k]) warnings.push(`coverage.${k} says included, but the model shows none: ${COVER[k]}.`);
  else if (s === 'unknown') warnings.push(`coverage.${k} is unknown. Ask the user about ${COVER[k]}, or say in the handover that it was not checked.`);
  else if ((s === 'omitted' || s === 'none') && has[k] && k !== 'contents' && k !== 'identity') warnings.push(`coverage.${k} says ${s}, but the model still shows some.`);
}
if (covOf('contents') !== 'omitted') {
  const HOLDS = { 'key-vaults': 'secrets, keys or certificates', 'container-registries': 'images', 'storage-accounts': 'containers, queues, tables or shares', 'azure-cosmos-db': 'databases and containers', 'azure-service-bus': 'queues and topics', 'event-hubs': 'event hubs', 'app-configuration': 'keys' };
  const usedBy = id => res.filter(r => (r.uses || []).some(u => u.to === id));
  for (const r of res) {
    if (HOLDS[r.icon] && !Array.isArray(r.items) && usedBy(r.id).length) warnings.push(`resource "${r.id}" is used by ${usedBy(r.id).map(x => x.id).join(', ')} but lists nothing inside. Add its ${HOLDS[r.icon]} as items, or "items": [] if none matter here.`);
    if (r.icon === 'container-registries' && r.state !== 'new' && usedBy(r.id).some(x => x.state === 'new' && /image|pull/i.test((x.uses.find(u => u.to === r.id) || {}).label || '')) && !(Array.isArray(r.items) && r.items.some(i => i.state === 'new')))
      warnings.push(`registry "${r.id}" serves a new app or job but lists no new image. Add the new image as an item with "state": "new".`);
    if (r.icon === 'key-vaults' && r.state !== 'new' && usedBy(r.id).some(x => x.state === 'new') && Array.isArray(r.items) && r.items.length && !r.items.some(i => i.state === 'new'))
      warnings.push(`vault "${r.id}" serves something new but lists no new secret. If the change adds secrets, mark them "state": "new".`);
  }
}

for (const w of warnings) console.warn(`! ${w}`);
for (const e of errors) console.error(`✗ ${e}`);
if (errors.length) { console.error(`\n${errors.length} error(s). Nothing was written.`); process.exit(1); }
const count = `${groups.length} groups, ${res.length} resources${secs.length ? `, ${secs.length} section(s)` : ''}, ${envs.length || 1} environment(s)`;
if (checkOnly) { console.log(`✓ Model is valid: ${count}, ${warnings.length} warning(s).`); process.exit(0); }

model.groupIcon = 'resource-groups';
model.icons = { version: iconSet.version, fetched: iconSet.fetched };
const sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + [...used].sort().map(k => `<symbol id="az-${k}" viewBox="${iconSet.icons[k].viewBox}">${iconSet.icons[k].body}</symbol>`).join('') + '</svg>';
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let html = readFileSync(TEMPLATE, 'utf8');
const slot = '<script id="atlas-model" type="application/json">{}</script>';
if (!html.includes(slot) || !html.includes('<!--ATLAS-ICONS-->')) { console.error('✗ The template has no model or icon slot.'); process.exit(1); }
html = html.replace('<!--ATLAS-ICONS-->', () => sprite)
  .replace(slot, () => `<script id="atlas-model" type="application/json">${JSON.stringify(model).replace(/</g, '\\u003c')}</script>`)
  .replace('<title>Atlas Doc</title>', () => `<title>${esc(model.meta.title)}</title>`);
writeFileSync(outPath, html);
console.log(`✓ Built ${outPath}: ${count}, ${used.size} icons, ${warnings.length} warning(s).`);
