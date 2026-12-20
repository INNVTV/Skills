#!/usr/bin/env node
// Refreshes assets/azure-icons.json from Microsoft's official Azure architecture icon set.
//
//   node update-icons.mjs                 find the current download on Microsoft Learn and use it
//   node update-icons.mjs --zip <file>    use an icon zip you already downloaded
//   node update-icons.mjs --max-age 30    do nothing if the cached set is newer than 30 days
//
// No dependencies. Needs Node 18 or later.
import { readFile, writeFile, mkdir, stat } from 'node:fs/promises';
import { inflateRawSync } from 'node:zlib';
import { dirname, join, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGE = 'https://learn.microsoft.com/en-us/azure/architecture/icons/';
const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'azure-icons.json');
const args = process.argv.slice(2);
const arg = name => { const i = args.indexOf(name); return i < 0 ? null : args[i + 1]; };

/** Reads every entry of a zip archive. Returns [{ name, data }]. */
export function unzip(buf) {
  let end = buf.length - 22;
  while (end >= 0 && buf.readUInt32LE(end) !== 0x06054b50) end--;
  if (end < 0) throw new Error('Not a zip archive.');
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  const out = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('Corrupt zip directory.');
    const method = buf.readUInt16LE(at + 10), size = buf.readUInt32LE(at + 20);
    const nameLen = buf.readUInt16LE(at + 28), extraLen = buf.readUInt16LE(at + 30), commentLen = buf.readUInt16LE(at + 32);
    const local = buf.readUInt32LE(at + 42), name = buf.toString('utf8', at + 46, at + 46 + nameLen);
    const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28);
    const raw = buf.subarray(start, start + size);
    if (!name.endsWith('/')) out.push({ name, data: method === 0 ? raw : inflateRawSync(raw) });
    at += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

/** "Icons/security/10245-icon-service-Key-Vaults.svg" becomes "key-vaults". */
export const keyOf = path => basename(path, '.svg').replace(/^\d+-icon-service-/i, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase();

/** Turns one SVG file into { viewBox, body }, with ids made unique so icons can share a page. */
export function toIcon(key, svg) {
  const open = svg.match(/<svg\b[^>]*>/i);
  if (!open) return null;
  const vb = open[0].match(/viewBox="([^"]+)"/i);
  let body = svg.slice(svg.indexOf(open[0]) + open[0].length, svg.lastIndexOf('</svg>')).trim();
  if (/<script|\son\w+=|<foreignObject/i.test(body)) return null; // icons are plain drawings; skip anything else
  const ids = [...body.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]);
  for (const id of new Set(ids)) {
    const safe = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), next = `az-${key}-${id}`;
    body = body.replace(new RegExp(`id="${safe}"`, 'g'), `id="${next}"`).replace(new RegExp(`url\\(#${safe}\\)`, 'g'), `url(#${next})`).replace(new RegExp(`href="#${safe}"`, 'g'), `href="#${next}"`);
  }
  return { viewBox: vb ? vb[1] : '0 0 18 18', body: body.replace(/>\s+</g, '><') };
}

async function main() {
  const maxAge = Number(arg('--max-age') ?? 0);
  if (maxAge) {
    const age = await stat(OUT).then(s => (Date.now() - s.mtimeMs) / 864e5, () => Infinity);
    if (age < maxAge) return console.log(`Icons are ${Math.floor(age)} days old. Nothing to do.`);
  }
  let zip, source = arg('--zip');
  if (source) zip = await readFile(source);
  else {
    const page = await fetch(PAGE).then(r => { if (!r.ok) throw new Error(`Could not open ${PAGE} (${r.status}).`); return r.text(); });
    const link = page.match(/https:\/\/[^"'\s]+Azure_Public_Service_Icons[^"'\s]*\.zip/i);
    if (!link) throw new Error('Could not find the icon download on the Microsoft Learn page. Download the zip by hand and pass --zip.');
    source = link[0];
    zip = Buffer.from(await fetch(source).then(r => { if (!r.ok) throw new Error(`Could not download ${source} (${r.status}).`); return r.arrayBuffer(); }));
  }
  const icons = {};
  for (const { name, data } of unzip(zip)) {
    if (!/\.svg$/i.test(name)) continue;
    const key = keyOf(name), icon = toIcon(key, data.toString('utf8'));
    if (icon) icons[key] = icon;
  }
  const n = Object.keys(icons).length;
  if (n < 50) throw new Error(`Only ${n} icons found, so the download looks wrong. Nothing was written.`);
  await mkdir(dirname(OUT), { recursive: true });
  await writeFile(OUT, JSON.stringify({ source, version: (source.match(/_V(\d+)/i) || [])[1] || null, fetched: new Date().toISOString().slice(0, 10), icons }));
  console.log(`Wrote ${n} icons to ${OUT}`);
}
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main().catch(e => { console.error(e.message); process.exit(1); });
