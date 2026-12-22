// Lays out the schema diagram: new tables in a left and a right column, existing tables between them,
// and right-angled lines that never run through a table or on top of each other.
//
//   layout(tables) -> { width, height, tables: [{ ...table, x, y, w, h, rows, ruleLines }], segments, arrows, dots, labels, overlaps }
//
// Every measurement is an estimate from character counts, so the same model always gives the same picture.

export const ROW = 20, HEAD = 48, RULE = 16, KEY_HEAD = 38;
const TOP = 64, GAP = 44, MONO = 7.3, SANS = 5.7;

export function wrap(text, width) {
  const max = Math.floor(width / SANS), out = [];
  for (const word of String(text).split(/\s+/)) {
    if (out.length && (out.at(-1) + ' ' + word).length <= max) out[out.length - 1] += ' ' + word;
    else out.push(word);
  }
  return out;
}

const longest = list => list.reduce((n, s) => Math.max(n, String(s ?? '').length), 0);

// Column widths, shared by every table of one kind so the columns line up down the page.
function measure(tables, isNew) {
  const cols = tables.flatMap(t => t.columns);
  const typeX = Math.max(isNew ? 240 : 74, Math.ceil((isNew ? 40 : 36) + longest(cols.map(c => c.name)) * MONO + 14));
  const nullable = cols.some(c => c.null);
  const w = Math.max(isNew ? 416 : 214,
    Math.ceil(typeX + longest(cols.map(c => c.type)) * MONO + (nullable ? 48 : 14)),
    Math.ceil(longest(tables.map(t => t.name)) * (isNew ? 8.6 : 7.7) + 24),
    Math.ceil(longest(tables.map(t => t.about)) * SANS + 24));
  return { typeX, w };
}

function size(t, m) {
  let y = t.isNew ? HEAD : KEY_HEAD, group;
  const rows = [];
  for (const c of t.columns) {
    if (t.isNew && c.group && c.group !== group) { rows.push({ heading: c.group, y, first: !rows.length }); y += ROW; group = c.group; }
    rows.push({ column: c, y }); y += ROW;
  }
  if (!t.isNew) y += 6;
  const ruleLines = (t.rules || []).flatMap(r => wrap(r, m.w - 24));
  const rulesY = y;
  if (ruleLines.length) y += ruleLines.length * RULE + 16;
  return { ...t, ...m, rows, ruleLines, rulesY, h: y };
}

const shares = (a1, a2, b1, b2) => Math.min(Math.max(a1, a2), Math.max(b1, b2)) - Math.max(Math.min(a1, a2), Math.min(b1, b2)) > 0.5;

function place(left, mid, right, links, drop) {
  // Tops of the new tables. When both columns hold the same number, matching tables start level.
  const tops = [left, right].map(col => { let y = TOP; return col.map(t => { const v = y; y += t.h + GAP; return v; }); });
  if (left.length === right.length) {
    const level = []; let y = TOP;
    left.forEach((t, i) => { level.push(y); y += Math.max(t.h, right[i].h) + GAP; });
    const natural = Math.max(tops[0].at(-1) + left.at(-1)?.h, tops[1].at(-1) + right.at(-1)?.h);
    if (left.length && y - GAP - natural < 160) { tops[0] = level; tops[1] = level.slice(); }
  }
  const pos = new Map();
  left.forEach((t, i) => pos.set(t.name, { t, side: 'L', y: tops[0][i] }));
  right.forEach((t, i) => pos.set(t.name, { t, side: 'R', y: tops[1][i] }));

  const isTarget = new Set(links.map(l => l.to + '|' + l.toCol)), isSource = new Set(links.map(l => l.from + '|' + l.fromCol));
  const rowY = (name, col, end) => {
    const p = pos.get(name), r = p.t.rows.find(r => r.column?.name === col), k = name + '|' + col;
    const both = isTarget.has(k) && isSource.has(k) ? (end === 'to' ? -5 : 5) : 0;   // a key that is also a reference
    return p.y + r.y + ROW / 2 + both;
  };

  // Existing tables sit level with a column that points at them, in that order, without touching.
  const wants = mid.map(t => {
    const ys = links.filter(l => l.to === t.name && pos.has(l.from) && l.from !== t.name).map(l => ({ y: rowY(l.from, l.fromCol, 'from'), key: t.rows.find(r => r.column?.name === l.toCol).y }));
    ys.push(...links.filter(l => l.from === t.name && pos.has(l.to)).map(l => ({ y: rowY(l.to, l.toCol, 'to'), key: t.rows.find(r => r.column?.name === l.fromCol).y })));
    if (!ys.length) return { t, y: Infinity };
    const avg = ys.reduce((n, v) => n + v.y, 0) / ys.length;
    const near = ys.reduce((a, b) => Math.abs(b.y - avg) < Math.abs(a.y - avg) ? b : a);
    return { t, y: near.y - near.key - ROW / 2 };
  }).sort((a, b) => a.y - b.y);
  const busy = links.filter(l => pos.has(l.from)).map(l => ({ y: rowY(l.from, l.fromCol, 'from'), to: l.to + '|' + l.toCol }));
  let floor = TOP + drop;
  for (const { t, y } of wants) {
    const base = Math.max(floor, Number.isFinite(y) ? y : floor);
    const keys = t.rows.filter(r => r.column && (isTarget.has(t.name + '|' + r.column.name) || isSource.has(t.name + '|' + r.column.name)));
    const clash = top => keys.some(r => busy.some(b => b.to !== t.name + '|' + r.column.name && Math.abs(b.y - (top + r.y + ROW / 2)) < 5));
    let top = base; for (let d = 0; d < 40 && clash(top); d += 3) top = base + d;
    pos.set(t.name, { t, side: 'M', y: top });
    floor = top + t.h + 34;
  }
  return { pos, rowY };
}

function route(left, mid, right, links, placed, passes) {
  const { pos, rowY } = placed;
  const wNew = (left[0] || right[0])?.w ?? 0, wMid = mid[0]?.w ?? 0;
  // One net per target key: every column that points at it shares a line.
  const nets = new Map();
  for (const l of links) {
    const id = l.to + '|' + l.toCol;
    if (!nets.has(id)) nets.set(id, { id, side: pos.get(l.to).side, y: rowY(l.to, l.toCol, 'to'), L: [], M: [], R: [] });
    nets.get(id)[pos.get(l.from).side].push(rowY(l.from, l.fromCol, 'from'));
  }
  const all = [...nets.values()];
  const loops = { L: all.filter(n => n.side === 'L' && n.L.length), R: all.filter(n => n.side === 'R' && n.R.length) };
  // Gutter A is between the left column and the existing tables, gutter B between those and the right column.
  const lanesA = all.filter(n => n.side === 'M' ? n.L.length || n.M.length : n.side === 'L' ? n.M.length || n.R.length : n.L.length).map(n => n.id);
  const lanesB = all.filter(n => n.side === 'M' ? n.R.length : n.side === 'R' ? n.M.length || n.L.length : n.R.length).map(n => n.id);
  const gutter = k => Math.max(mid.length ? 150 : 90, 34 * (k + 1));
  const x0 = 40 + Math.max(0, loops.L.length - 1) * 14;
  const Lr = left.length ? x0 + wNew : x0 - 0, Ml = Lr + (left.length || lanesA.length ? gutter(lanesA.length) : 0), Mr = Ml + wMid;
  const Rl = Mr + (right.length ? gutter(lanesB.length) : 0), Rr = Rl + (right.length ? wNew : 0);
  const width = Rr + 48 + Math.max(0, loops.R.length - 1) * 14;
  const walls = mid.map((t, i) => { const p = pos.get(t.name); return [p.y - (p.y === Math.min(...mid.map(m => pos.get(m.name).y)) ? 26 : 6), p.y + t.h + 6]; });
  const bottom = Math.max(...[...pos.values()].map(p => p.y + p.t.h));

  function draw(orderA, orderB) {
    const xa = id => Lr + (orderA.indexOf(id) + 1) * (Ml - Lr) / (orderA.length + 1);
    const xb = id => Mr + (orderB.indexOf(id) + 1) * (Rl - Mr) / (orderB.length + 1);
    const segs = [], arrows = [], dots = [];
    const h = (n, y, a, b) => {
      const x1 = Math.min(a, b), x2 = Math.max(a, b);
      if (x1 !== x2 && !segs.some(s => s.n === n && s.y1 === y && s.y2 === y && s.x1 <= x1 && s.x2 >= x2)) segs.push({ n, y1: y, y2: y, x1, x2 });
    };
    const v = (n, x, ys) => { const a = Math.min(...ys), b = Math.max(...ys); if (a !== b) segs.push({ n, x1: x, x2: x, y1: a, y2: b }); return [a, b]; };
    // A trunk at x with stubs: [y, far x]. A dot marks each point where three or more lines meet.
    const trunk = (n, x, stubs) => {
      const [a, b] = v(n, x, stubs.map(s => s[0]));
      for (const [y, far] of stubs) h(n, y, x, far);
      for (const y of new Set(stubs.map(s => s[0]))) {
        const sides = new Set(stubs.filter(s => s[0] === y).map(s => s[1] < x)).size;
        if (sides + (y > a) + (y < b) > 2) dots.push({ x, y });
      }
    };
    const clash = (n, y, a, b) => segs.some(s => s.n !== n && s.y1 === s.y2 && Math.abs(s.y1 - y) < 5 && shares(a, b, s.x1, s.x2));
    const crossing = [];
    for (const n of all) {
      if (n.side === 'M') {
        const l = [...n.L.map(y => [y, Lr]), ...n.M.map(y => [y, Ml])];
        if (l.length) { trunk(n.id, xa(n.id), [...l, [n.y, Ml]]); arrows.push({ x: Ml, y: n.y, d: -1 }); }
        if (n.R.length) { trunk(n.id, xb(n.id), [...n.R.map(y => [y, Rl]), [n.y, Mr]]); arrows.push({ x: Mr, y: n.y, d: 1 }); }
        continue;
      }
      const own = n[n.side], outer = n.side === 'L' ? x0 - 20 - loops.L.indexOf(n) * 14 : Rr + 22 + loops.R.indexOf(n) * 14, edge = n.side === 'L' ? x0 : Rr;
      if (own.length) { trunk(n.id, outer, [...own.map(y => [y, edge]), [n.y, edge]]); arrows.push({ x: edge, y: n.y, d: n.side === 'L' ? -1 : 1 }); }
      const far = n.side === 'L' ? n.R : n.L;
      if (far.length) crossing.push(n);
      else if (n.M.length) {
        const [x, from, to] = n.side === 'L' ? [xa(n.id), Ml, Lr] : [xb(n.id), Mr, Rl];
        trunk(n.id, x, [...n.M.map(y => [y, from]), [n.y, to]]);
        arrows.push({ x: to, y: n.y, d: n.side === 'L' ? 1 : -1 });
      }
    }
    // Lines between the two new columns pass between the existing tables, at the height that costs least.
    for (const n of crossing) {
      const L = n.side === 'L', far = L ? n.R : n.L;
      const near = L ? xa(n.id) : xb(n.id), away = L ? xb(n.id) : xa(n.id), end = L ? Lr : Rl, start = L ? Rl : Lr, midEdge = L ? Ml : Mr;
      let best;
      const tries = [n.y, ...far]; for (let y = TOP - 8; y <= bottom + 24; y += 6) tries.push(y);
      for (const y of tries) {
        if (walls.some(([a, b]) => y > a && y < b)) continue;
        let cost = Math.abs(y - n.y) + far.reduce((s, f) => s + Math.abs(f - y), 0) / far.length + (y === n.y ? 0 : 30);
        if (clash(n.id, y, near, away) || clash(n.id, y, near, y === n.y ? end : near) || clash(n.id, y, away, far.includes(y) ? start : away)) cost += 1e5;
        cost += 25 * segs.filter(s => s.x1 === s.x2 && s.y1 < y && s.y2 > y && s.x1 > Math.min(near, away) && s.x1 < Math.max(near, away)).length;
        if (!best || cost < best.cost) best = { y, cost };
      }
      const y = best.y;
      trunk(n.id, away, [...far.map(f => [f, start]), [y, near]]);
      trunk(n.id, near, [...n.M.map(m => [m, midEdge]), [y, away], [n.y, end]]);
      arrows.push({ x: end, y: n.y, d: L ? 1 : -1 });
    }
    let crossings = 0, overlaps = 0, length = 0;
    segs.forEach((s, i) => {
      length += s.x2 - s.x1 + s.y2 - s.y1;
      for (const o of segs.slice(i + 1)) {
        if (o.n === s.n) continue;
        const sh = s.y1 === s.y2, oh = o.y1 === o.y2;
        if (sh && oh) overlaps += Math.abs(s.y1 - o.y1) < 4 && shares(s.x1, s.x2, o.x1, o.x2);
        else if (!sh && !oh) overlaps += Math.abs(s.x1 - o.x1) < 4 && shares(s.y1, s.y2, o.y1, o.y2);
        else { const [a, b] = sh ? [s, o] : [o, s]; crossings += b.x1 > a.x1 && b.x1 < a.x2 && a.y1 > b.y1 && a.y1 < b.y2; }
      }
    });
    const bends = segs.filter(s => s.x1 === s.x2).length;
    return { segs, arrows, dots, crossings, overlaps, bends, cost: overlaps * 1e4 + crossings * 40 + length * 0.05 };
  }

  // Try swapping lanes until no swap removes a crossing.
  let A = lanesA, B = lanesB, best = draw(A, B);
  for (let better = true, pass = 0; better && pass < passes; pass++) {
    better = false;
    for (const which of ['A', 'B']) {
      const now = which === 'A' ? A : B;
      for (let i = 0; i < now.length; i++) for (let j = i + 1; j < now.length; j++) {
        const next = (which === 'A' ? A : B).slice(); [next[i], next[j]] = [next[j], next[i]];
        const d = which === 'A' ? draw(next, B) : draw(A, next);
        if (d.cost < best.cost - 0.01) { best = d; better = true; if (which === 'A') A = next; else B = next; }
      }
    }
  }
  return { ...best, x: { L: x0, M: Ml, R: Rl }, width, bottom };
}

export function layout(tables) {
  const fresh = tables.filter(t => t.isNew), old = tables.filter(t => !t.isNew);
  const mNew = measure(fresh, true), mOld = measure(old, false);
  const news = fresh.map(t => size(t, mNew)), mid = old.map(t => size(t, mOld));
  const links = tables.flatMap(t => t.columns.filter(c => c.target && c.line !== false).map(c => ({ from: t.name, fromCol: c.name, to: c.target.table, toCol: c.target.column })));

  // Which new tables go left and which go right: try the splits, keep model order inside each column.
  const free = news.filter(t => !t.side), splits = [], n = Math.min(free.length, 10);
  for (let bits = 0; bits < 2 ** n; bits++) {
    const side = t => t.side || ((bits >> Math.min(free.indexOf(t), n - 1)) & 1 ? 'right' : 'left');
    const L = news.filter(t => side(t) === 'left'), R = news.filter(t => side(t) === 'right');
    if (!L.length && news.length) continue;
    const tall = c => c.reduce((s, t) => s + t.h + GAP, 0);
    splits.push({ L, R, rough: Math.max(tall(L), tall(R)) + (L[0] === news[0] ? 0 : 1) });
  }
  splits.sort((a, b) => a.rough - b.rough);
  const score = ({ L, R, drop }, passes) => {
    const placed = place(L, mid, R, links, drop), r = route(L, mid, R, links, placed, passes);
    return { ...r, L, R, drop, placed, cost: r.cost + r.bottom * 0.7 + drop * 0.05 + r.bends * 6 + (L[0] === news[0] ? 0 : 60) };
  };
  // Starting the existing tables lower can leave a straight path above them. Rank every option roughly,
  // then work out the lanes properly for the most promising ones.
  const options = splits.slice(0, 24).flatMap(s => (mid.length ? [26, 90, 130, 180] : [0]).map(drop => score({ ...s, drop }, 0)));
  const best = options.sort((a, b) => a.cost - b.cost).slice(0, 8).map(o => score(o, 6)).reduce((a, b) => b.cost < a.cost ? b : a);
  const { pos } = best.placed, boxes = [...pos.values()].map(p => ({ ...p.t, x: best.x[p.side], y: p.y }));
  const labels = [];
  if (best.L.length) labels.push({ x: best.x.L, y: 46, text: best.L.length > 1 ? 'NEW TABLES' : 'NEW TABLE' });
  if (best.R.length) labels.push({ x: best.x.R, y: 46, text: best.R.length > 1 ? 'NEW TABLES' : 'NEW TABLE' });
  if (mid.length) labels.push({ x: best.x.M, y: Math.min(...mid.map(t => pos.get(t.name).y)) - 12, text: 'EXISTING', old: true });
  const low = Math.max(best.bottom, ...best.segs.map(s => s.y2));
  return { width: best.width, height: low + 30, tables: boxes, segments: best.segs, arrows: best.arrows, dots: best.dots, labels, overlaps: best.overlaps, crossings: best.crossings };
}
