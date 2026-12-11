// world.js — Blackheath seen from above, as a lit pixel-art dollhouse (top-down 3/4, the house roofless).
// Map units (x east, z south) → world px: (x - X0) * K, (z - Z0) * K. The bake paints MATERIAL only; the engine's key,
// lamps and shadows do the light. Two house bakes share one estate bake: ground floor and first floor.
import {
  bakeScene, rampFrom, paintSurface, formFlat, formRound, formBevel, formPlane, formRelief, formRidged,
  shapeRect, shapeEllipse, shapePoly, shapeFn, shapeBlob, patternOf, patternSum, OCC_CAST, OCC_COVER, makeRng,
} from './engine/pixelcore.js';

export const K = 8, X0 = -62, Z0 = -42, X1 = 66, Z1 = 90;
export const WW = (X1 - X0) * K, WH = (Z1 - Z0) * K;
export const wx = (x) => Math.round((x - X0) * K), wy = (z) => Math.round((z - Z0) * K);
export const FACE = 10;          // the height of a wall's face, px (the 3/4 view)

// ---- ramps, dark → light ------------------------------------------------------------------------------------------
export const R = {
  grass: rampFrom([0x1a3320, 0x3f6e35, 0x7fae55, 0xc4dc8a], 6),
  forest: rampFrom([0x0b1d14, 0x22472a, 0x4f7f3c, 0x9cc068], 6),
  trunk: rampFrom([0x24160d, 0x5a3a22, 0x9a7048], 5),
  gravel: rampFrom([0x3e382f, 0x8c8270, 0xd8ccb0], 6),
  dirt: rampFrom([0x2e2216, 0x6e5034, 0xb8966a], 6),
  water: rampFrom([0x081626, 0x1f4a68, 0x5a96b4, 0xb8e0ea], 6),
  stone: rampFrom([0x2a2624, 0x7c7266, 0xd8ccb8], 6),
  roof: rampFrom([0x1c1a22, 0x4a4656, 0x8e8aa0], 6),
  woodD: rampFrom([0x1e110a, 0x55331d, 0x95643c], 5),
  woodL: rampFrom([0x3e2614, 0x9a6a3a, 0xe2b880], 5),
  tile: rampFrom([0x16161a, 0x7a7a80, 0xf2eee2], 5),
  flag: rampFrom([0x2c2824, 0x746a5e, 0xbab0a0], 5),
  red: rampFrom([0x320a0e, 0x8a2028, 0xd8706a], 5),
  green: rampFrom([0x0c2618, 0x2a6a3a, 0x7ab47a], 5),
  blue: rampFrom([0x121a36, 0x3a4c8a, 0x9aaad8], 5),
  paper: rampFrom([0x352a22, 0x9a8264, 0xe8d6b4], 5),
  paper2: rampFrom([0x22302c, 0x5a7a6a, 0xb8d0c0], 5),
  gold: rampFrom([0x4a3008, 0xb88a2a, 0xffe6a0], 5),
  warm: rampFrom([0x6a3c1c, 0xffc070, 0xfff2dc], 4),
  white: rampFrom([0x6a6460, 0xc8c0b4, 0xfaf6ee], 4),
  flower: rampFrom([0x4a1838, 0xc04a7a, 0xf4b0c8], 4),
};

// ---- the house: rooms, walls, doors (shared with main.js through the extracted LOCS) ----------------------------
const KIND = {
  biblio: ['woodD', 2, 'boards'], escritorio: ['woodD', 3, 'boards'], visitas: ['woodL', 2, 'boards'], jantar: ['woodD', 3, 'boards'],
  galeria: ['woodL', 2, 'boards'], solario: ['tile', 3, 'tiles'], jogos: ['woodD', 2, 'boards'], quarto: ['woodL', 3, 'boards'],
  hall: ['tile', 2, 'check'], corredor: ['woodL', 2, 'boards'], gabinete: ['woodD', 3, 'boards'], deposito: ['flag', 2, 'courses'],
  salao: ['woodL', 4, 'boards'], cozinha: ['flag', 3, 'courses'], patamar: ['woodL', 2, 'boards'], aula: ['woodL', 2, 'boards'],
  infantil: ['woodL', 3, 'boards'], principal: ['woodL', 3, 'boards'], camarim: ['woodL', 2, 'boards'],
};
const PAPER = { solario: 'paper2', jogos: 'paper2', q_bell: 'paper2', q_grace: 'paper2', infantil: 'paper2', aula: 'paper2', cozinha: 'flag', deposito: 'flag' };

/** a checkerboard of the hall's marble: two ramp steps in u, v */
const checker = (cell) => (F) => ((Math.floor(F.u / cell) + Math.floor(F.v / cell)) & 1 ? 1 : 4);

/** distance from p to the segment a–b */
function segD(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

/**
 * The estate outside the house: grass, drive and paths, the lake, the pool, woods, graveyard, cottage, stables,
 * gatehouse, boathouse, well, ruins, road.
 * @param {{ seed: number, view: number[], LOCS: any[], EDG: any[], NODE: (id: string) => any, HOUSE: number[] }} o
 */
export function bakeEstate(o) {
  const { LOCS, EDG, NODE } = o, LB = Object.fromEntries(LOCS.map((l) => [l.id, l]));
  const inHouse = (x, z) => x > -31 && x < 31 && z > -17 && z < 9;
  return bakeScene({
    seed: o.seed, view: o.view, size: [WW, WH],
    layers: [
      { name: 'ground', z: 0.54, parallax: 1 },
      { name: 'things', z: 0.46, parallax: 1, finish: true },
    ],
    stages: [
      { name: 'grass', paint(ctx) {
        const G = ctx.layers.ground;
        const pat = patternSum(patternOf('grain', { cell: 5, seed: 3, align: 'none' }), patternOf('marks', { amount: 0.35, seed: 4 }));
        paintSurface(G, shapeRect(0, 0, WW, WH), formFlat(), { ramp: R.grass, body: 3, pattern: pat, wear: 0.15, seed: 5 }, { z: 0.56 });
        // darker meadow patches and mown bands near the house
        const rng = makeRng(9);
        for (let i = 0; i < 60; i++) {
          const x = rng() * WW, y = rng() * WH, r = 30 + rng() * 70;
          paintSurface(G, shapeBlob(x, y, r, r * 0.6, { seed: i, amp: 0.3 }), formFlat(), { ramp: R.grass, body: 2, pattern: patternOf('grain', { cell: 6, seed: i }), seed: i }, { z: 0.555, ztest: false });
        }
      } },
      { name: 'paths', paint(ctx) {
        const G = ctx.layers.ground, segs = [];
        for (const [a, b] of EDG) {
          const pa = NODE(a), pb = NODE(b); if (!pa || !pb) continue;
          if (inHouse(pa[0], pa[1]) && inHouse(pb[0], pb[1])) continue;
          const drive = ['porta', 'rot', 'drive2', 'gate', 'estrada'].includes(a) && ['porta', 'rot', 'drive2', 'gate', 'estrada', 'portaria'].includes(b);
          segs.push([wx(pa[0]), wy(pa[1]), wx(pb[0]), wy(pb[1]), drive ? 13 : 7]);
        }
        segs.push([wx(6), wy(46), wx(6), wy(90), 14]);   // the road runs on south to the village
        const M = new Uint8Array(WW * WH);
        for (const s of segs) {
          const r = s[4], x0 = Math.max(0, Math.min(s[0], s[2]) - r), x1 = Math.min(WW - 1, Math.max(s[0], s[2]) + r), y0 = Math.max(0, Math.min(s[1], s[3]) - r), y1 = Math.min(WH - 1, Math.max(s[1], s[3]) + r);
          for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (segD(x, y, s[0], s[1], s[2], s[3]) <= r) { const i = y * WW + x; M[i] = Math.max(M[i], r > 10 ? 2 : 1); }
        }
        const drive = shapeFn(0, 0, WW, WH, (x, y) => (M[y * WW + x] === 2 ? 255 : 0));
        const path = shapeFn(0, 0, WW, WH, (x, y) => (M[y * WW + x] === 1 ? 255 : 0));
        paintSurface(G, path, formFlat(), { ramp: R.dirt, body: 3, pattern: patternOf('clumps', { cell: 3, gap: 0.08, seed: 7 }), wear: 0.2, seed: 7 }, { z: 0.55, ztest: false });
        paintSurface(G, drive, formFlat(), { ramp: R.gravel, body: 3, pattern: patternOf('clumps', { cell: 3, gap: 0.06, seed: 8 }), wear: 0.25, seed: 8 }, { z: 0.55, ztest: false });
        // the turning circle before the door, with a lawn island
        const cx = wx(6), cy = wy(20);
        paintSurface(G, shapeEllipse(cx, cy, 52, 40), formFlat(), { ramp: R.gravel, body: 3, pattern: patternOf('clumps', { cell: 3, gap: 0.06, seed: 9 }), seed: 9 }, { z: 0.549, ztest: false });
        paintSurface(G, shapeEllipse(cx, cy, 30, 22), formFlat(), { ramp: R.grass, body: 4, pattern: patternOf('grain', { cell: 4, seed: 10 }), seed: 10 }, { z: 0.548, ztest: false });
        paintSurface(G, shapeEllipse(cx, cy, 10, 7), formRound({ of: 'dome', box: [cx - 10, cy - 7, 20, 14] }), { ramp: R.stone, body: 4 }, { z: 0.5, ztest: false });
      } },
      { name: 'water', paint(ctx) {
        const G = ctx.layers.ground, T = ctx.layers.things;
        const lk = LB.lago, lx = wx(lk.x + 2), ly = wy(lk.z + 1);
        const lake = shapeBlob(lx, ly, 150, 82, { seed: 21, amp: 0.12, lobes: 6 });
        paintSurface(G, shapeBlob(lx, ly, 158, 89, { seed: 21, amp: 0.12, lobes: 6 }), formFlat(), { ramp: R.dirt, body: 3, pattern: patternOf('clumps', { cell: 3, seed: 22 }) }, { z: 0.545, ztest: false });
        paintSurface(G, lake, formFlat(), { ramp: R.water, body: 2, pattern: patternOf('streaks', { cell: 3, along: 'u', amount: 0.25, seed: 23 }), light: { receive: 0.55, gloss: 0.6 } }, { z: 0.54, ztest: false });
        // reflecting pool: a stone kerb round still water
        const p = LB.espelho, px0 = wx(p.x - 5), py0 = wy(p.z - 3), pw = 10 * K, ph = 6 * K;
        paintSurface(T, shapeRect(px0 - 4, py0 - 4, pw + 8, ph + 8), formBevel(shapeRect(px0 - 4, py0 - 4, pw + 8, ph + 8), { width: 2 }), { ramp: R.stone, body: 4, occ: 0 }, { z: 0.5 });
        paintSurface(T, shapeRect(px0, py0, pw, ph), formFlat(), { ramp: R.water, body: 2, pattern: patternOf('streaks', { cell: 2, along: 'u', amount: 0.3, seed: 24 }), light: { receive: 0.6, gloss: 0.7 } }, { z: 0.49, ztest: false });
        // the wishing well
        const w = LB.poco, cx = wx(w.x), cy = wy(w.z);
        paintSurface(T, shapeEllipse(cx, cy, 11, 9), formRound({ of: 'dome', box: [cx - 11, cy - 9, 22, 18] }), { ramp: R.stone, body: 3, pattern: patternOf('courses', { cell: 3, seed: 31 }), occ: OCC_CAST }, { z: 0.45 });
        paintSurface(T, shapeEllipse(cx, cy, 6, 5), formFlat(), { ramp: R.water, body: 1, light: { gloss: 0.4 } }, { z: 0.44, ztest: false });
      } },
      { name: 'buildings', paint(ctx) {
        const T = ctx.layers.things;
        /** a building seen from above: two roof planes and a south face */
        const building = (x, z, w, d, ramp, body, seed) => {
          const x0 = wx(x - w / 2), y0 = wy(z - d / 2), W = w * K, D = d * K, mid = y0 + (D >> 1);
          paintSurface(T, shapeRect(x0, y0 + D, W, FACE + 2), formFlat(), { ramp: R.stone, body: 3, pattern: patternOf('courses', { cell: 3, seed }), occ: OCC_CAST }, { z: 0.45 });
          paintSurface(T, shapeRect(x0 - 2, y0, W + 4, mid - y0), formRidged(formPlane({ pitch: 35 }), { along: 'v', period: 4, profile: 'step' }), { ramp, body: body + 1, pattern: patternOf('scales', { cell: 4, seed }), occ: OCC_CAST }, { z: 0.43 });
          paintSurface(T, shapeRect(x0 - 2, mid, W + 4, y0 + D - mid + 2), formRidged(formPlane({ pitch: -35 }), { along: 'v', period: 4, profile: 'step' }), { ramp, body, pattern: patternOf('scales', { cell: 4, seed: seed + 1 }), occ: OCC_CAST }, { z: 0.43 });
        };
        const st = LB.estabulos; building(st.x, st.z, 9, 16, R.roof, 2, 41);
        const ch = LB.chale; building(ch.x, ch.z, 7, 6, R.roof, 3, 43);
        const bh = LB.barcos; building(bh.x - 1, bh.z - 1, 6, 5, R.woodD, 2, 45);
        // the gatehouse, roofless: we look into it (the butler lies here half the day)
        const g = LB.portaria, gx = wx(g.x - 4), gy = wy(g.z - 3), gw = 8 * K, gd = 6 * K;
        paintSurface(T, shapeRect(gx, gy, gw, gd), formFlat(), { ramp: R.woodL, body: 2, pattern: patternOf('boards', { cell: 4, along: 'u', seed: 47 }) }, { z: 0.5 });
        wallBox(T, gx, gy, gw, gd, R.stone, 47, [[gx + gw / 2 - 7, gy + gd, 14]]);
        bed(T, gx + 6, gy + FACE + 3, 14, 20, R.blue);
        // Carver's ruined cabin: broken walls, no roof, rubble
        const c = LB.carver, cx = wx(c.x - 3), cy = wy(c.z - 3);
        paintSurface(T, shapeRect(cx, cy, 6 * K, 5 * K), formFlat(), { ramp: R.dirt, body: 2, pattern: patternOf('clumps', { cell: 3, seed: 51 }) }, { z: 0.52 });
        for (const [x, y, w, h] of [[cx, cy, 30, 5], [cx, cy, 5, 26], [cx + 44, cy + 6, 5, 22], [cx + 10, cy + 36, 18, 5]])
          paintSurface(T, shapeEdge2(x, y, w, h, 51 + x), formRelief({ shape: shapeRect(x, y, w, h), round: 2, seed: x }), { ramp: R.stone, body: 2, pattern: patternOf('courses', { cell: 2, seed: x }), occ: OCC_CAST }, { z: 0.45 });
        // the graveyard: a low wall, headstones in rows, a mausoleum
        const gr = LB.cemiterio, ex = wx(gr.x - 7), ey = wy(gr.z - 6), ew = 14 * K, eh = 12 * K;
        paintSurface(T, shapeRect(ex, ey, ew, eh), formFlat(), { ramp: R.grass, body: 2, pattern: patternOf('grain', { cell: 4, seed: 61 }) }, { z: 0.53 });
        for (const [x, y, w, h] of [[ex, ey, ew, 3], [ex, ey + eh - 3, ew / 2 - 8, 3], [ex + ew / 2 + 8, ey + eh - 3, ew / 2 - 8, 3], [ex, ey, 3, eh], [ex + ew - 3, ey, 3, eh]])
          paintSurface(T, shapeRect(x, y, w, h), formBevel(shapeRect(x, y, w, h), { width: 1 }), { ramp: R.stone, body: 3, occ: OCC_CAST }, { z: 0.46 });
        const rng = makeRng(63);
        for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) {
          if (r === 0 && i > 3) continue;
          const x = ex + 10 + i * 13 + Math.round(rng() * 3), y = ey + 14 + r * 20, h = 6 + Math.round(rng() * 3);
          paintSurface(T, shapeRect(x, y, 6, h), formBevel(shapeRect(x, y, 6, h), { width: 1, profile: 'round' }), { ramp: R.stone, body: 3 + (rng() < 0.4 ? 1 : 0), occ: OCC_CAST }, { z: 0.45 });
        }
        building(gr.x + 4.5, gr.z - 3.5, 4, 4, R.stone, 3, 65);
      } },
      { name: 'garden', paint(ctx) {
        const T = ctx.layers.things, j = LB.jardim, x0 = wx(j.x - 8), y0 = wy(j.z - 6);
        // box hedges round beds of flowers, a gravel cross
        for (const [x, y] of [[0, 0], [52, 0], [0, 40], [52, 40]]) {
          const bx = x0 + x, by = y0 + y;
          paintSurface(T, shapeRect(bx, by, 44, 32), formRelief({ shape: shapeRect(bx, by, 44, 32), round: 3, seed: x + y }), { ramp: R.forest, body: 4, pattern: patternOf('clumps', { cell: 3, seed: x }), occ: OCC_CAST }, { z: 0.47 });
          paintSurface(T, shapeRect(bx + 5, by + 5, 34, 22), formFlat(), { ramp: R.flower, body: 2, pattern: patternOf('clumps', { cell: 2, gap: 0.2, seed: y + 1 }) }, { z: 0.46, ztest: false });
        }
      } },
      { name: 'woods', paint(ctx) {
        const T = ctx.layers.things, rng = makeRng(71), trees = [];
        const fo = LB.floresta, hx = (x) => x, keepOut = (x, z) => inHouse(x, z) || LOCS.some((l) => !l.room && Math.hypot(l.x - x, l.z - z) < (l.id === 'floresta' ? 3 : l.id === 'lago' ? 15 : 9));
        const pathNear = (x, z) => { for (const [a, b] of EDG) { const pa = NODE(a), pb = NODE(b); if (pa && pb && segD(x, z, pa[0], pa[1], pb[0], pb[1]) < 2.6) return true; } return false; };
        const tryAt = (x, z, r) => { if (keepOut(x, z) || pathNear(x, z) || trees.some((t) => Math.hypot(t[0] - x, t[1] - z) < (t[2] + r) * 0.7)) return; trees.push([x, z, r]); };
        // the forest: a deep wood west and south-west of the house
        for (let i = 0; i < 900; i++) { const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * 20; tryAt(fo.x + Math.cos(a) * d * 1.1, fo.z + Math.sin(a) * d * 1.5, 1.6 + rng() * 1.6); }
        // a belt of trees round the estate's edges and copses between
        for (let i = 0; i < 1600; i++) {
          const x = X0 + 2 + rng() * (X1 - X0 - 4), z = Z0 + 2 + rng() * (Z1 - Z0 - 4);
          const edge = Math.min(x - X0, X1 - x, z - Z0, Z1 - z) < 9, copse = Math.sin(x * 0.11) * Math.cos(z * 0.09) > 0.72;
          if (edge || copse) tryAt(x, z, 1.4 + rng() * 1.8);
        }
        trees.sort((a, b) => a[1] - b[1]);
        for (const [i, [x, z, r]] of trees.entries()) {
          const cx = wx(x), cy = wy(z), rr = Math.round(r * K);
          paintSurface(T, shapeRect(cx - 1, cy, 3, Math.round(rr * 0.6)), formFlat(), { ramp: R.trunk, body: 2 }, { z: 0.45 });
          const sh = shapeBlob(cx, cy - rr * 0.4, rr, rr * 0.9, { seed: i, amp: 0.18, lobes: 5 + (i % 3) });
          paintSurface(T, sh, formRound({ of: 'sphere', box: [cx - rr, cy - rr * 1.3, rr * 2, rr * 1.8], tilt: [0.7, -0.35] }),
            { ramp: R.forest, body: 3 + (i % 3 === 0 ? 1 : 0), pattern: patternOf('clumps', { cell: 3, gap: 0.1, seed: i }), occ: OCC_CAST, light: { transl: 0.2 } }, { z: 0.42 - (cy / WH) * 0.02 });
        }
      } },
    ],
  });
}

/** a broken-edged rectangle for ruins */
function shapeEdge2(x, y, w, h, seed) { const rng = makeRng(seed); return shapeFn(x, y, w, h, (px, py) => (rng() < 0.12 && (px === x || px === x + w - 1 || py === y + h - 1) ? 0 : 255)); }

/** walls round a box: a face on the north side (seen from inside), thin tops elsewhere, gaps for doors */
function wallBox(T, x, y, w, h, ramp, seed, gaps = []) {
  const t = 3;
  paintSurface(T, shapeRect(x, y, w, FACE), formFlat(), { ramp: R.paper, body: 2, pattern: patternOf('panels', { cell: 5, seed }), occ: OCC_CAST }, { z: 0.47 });
  for (const [sx, sy, sw, sh] of [[x - t, y - t, w + 2 * t, t], [x - t, y, t, h], [x + w, y, t, h], [x - t, y + h, w + 2 * t, t]]) {
    const shp = shapeFn(sx, sy, sw, sh, (px, py) => (gaps.some(([gx, gy, gl]) => Math.abs(py - gy) < 4 && px >= gx && px < gx + gl) ? 0 : 255));
    paintSurface(T, shp, formFlat(), { ramp, body: 1, occ: OCC_CAST }, { z: 0.44 });
  }
}

/** a bed seen from above: frame, sheet, pillow */
function bed(T, x, y, w, h, ramp) {
  paintSurface(T, shapeRect(x, y, w, h), formBevel(shapeRect(x, y, w, h), { width: 1 }), { ramp: R.woodD, body: 2, occ: 0 }, { z: 0.47 });
  paintSurface(T, shapeRect(x + 1, y + 6, w - 2, h - 7), formBevel(shapeRect(x + 1, y + 6, w - 2, h - 7), { width: 2, profile: 'round' }), { ramp, body: 2, pattern: patternOf('weave', { cell: 2, seed: x }) }, { z: 0.46, ztest: false });
  paintSurface(T, shapeRect(x + 2, y + 1, w - 4, 5), formBevel(shapeRect(x + 2, y + 1, w - 4, 5), { width: 2, profile: 'round' }), { ramp: R.white, body: 2 }, { z: 0.455, ztest: false });
}

/** furniture by the kind of room, in the room's own px box */
function furnish(T, l, x, y, w, h, rng) {
  const box = (bx, by, bw, bh, ramp, body, z = 0.47, pat = null, round = false) => {
    const s = shapeRect(Math.round(bx), Math.round(by), Math.round(bw), Math.round(bh));
    paintSurface(T, s, formBevel(s, { width: round ? 2 : 1, profile: round ? 'round' : 'bevel' }), { ramp, body, pattern: pat, occ: 0 }, { z, ztest: false });
  };
  const top = y + FACE, k = l.k, cx = x + w / 2, cy = top + (h - FACE) / 2;
  const rug = (ramp) => paintSurface(T, shapeRect(Math.round(cx - w * 0.3), Math.round(cy - (h - FACE) * 0.25), Math.round(w * 0.6), Math.round((h - FACE) * 0.5)), formFlat(), { ramp, body: 2, pattern: patternOf('weave', { cell: 2, seed: x }) }, { z: 0.495, ztest: false });
  if (k === 'quarto' || k === 'principal' || k === 'infantil') {
    rug(k === 'principal' ? R.red : R.blue);
    const bw = k === 'principal' ? 22 : k === 'infantil' ? 11 : 15, bh = k === 'infantil' ? 15 : 22;
    bed(T, Math.round(x + 4), top + 2, bw, bh, k === 'principal' ? R.red : rng() < 0.5 ? R.blue : R.green);
    if (k === 'infantil') bed(T, Math.round(x + w - bw - 4), top + 2, bw, bh, R.flower);
    box(x + w - 11, top + 2, 7, 6, R.woodD, 3);   // a washstand
  } else if (k === 'biblio') {
    for (let i = 0; i < Math.floor((w - 6) / 10); i++) box(x + 3 + i * 10, y + 1, 9, FACE - 2, i % 2 ? R.red : R.blue, 2, 0.465, patternOf('boards', { cell: 2, along: 'v', seed: i }));
    box(cx - 12, cy - 6, 24, 12, R.woodD, 3); rug(R.red);
  } else if (k === 'escritorio' || k === 'gabinete') {
    rug(R.green); box(cx - 10, cy - 8, 20, 10, R.woodD, 3); box(cx - 3, cy + 4, 6, 6, R.red, 2, 0.465, null, true);
  } else if (k === 'visitas') {
    rug(R.blue); box(cx - 18, cy - 10, 8, 20, R.green, 2, 0.47, null, true); box(cx + 10, cy - 10, 8, 20, R.green, 2, 0.47, null, true); box(cx - 5, cy - 4, 10, 8, R.woodD, 3);
  } else if (k === 'jantar') {
    box(x + 10, cy - 6, w - 20, 12, R.woodD, 3, 0.47, patternOf('boards', { cell: 3, along: 'u', seed: 2 }));
    for (let i = 0; i < Math.floor((w - 24) / 9); i++) { box(x + 13 + i * 9, cy - 11, 5, 4, R.red, 2); box(x + 13 + i * 9, cy + 7, 5, 4, R.red, 2); }
  } else if (k === 'salao') {
    box(x + w - 20, top + 4, 16, h - FACE - 8, R.woodD, 3, 0.47, patternOf('boards', { cell: 3, along: 'v', seed: 3 }));   // the band's stage
  } else if (k === 'jogos') {
    box(cx - 12, cy - 7, 24, 14, R.green, 2, 0.47); box(cx - 14, cy - 9, 28, 2, R.woodD, 2, 0.466);
  } else if (k === 'solario') {
    for (let i = 0; i < 5; i++) { const px = x + 6 + rng() * (w - 14), py = top + 4 + rng() * (h - FACE - 12); const s = shapeBlob(px, py, 5, 4, { seed: i, amp: 0.3 }); paintSurface(T, s, formRound({ of: 'sphere', box: [px - 5, py - 4, 10, 8] }), { ramp: R.forest, body: 4, pattern: patternOf('clumps', { cell: 2, seed: i }), occ: OCC_CAST }, { z: 0.465, ztest: false }); }
    box(cx - 6, cy - 4, 12, 8, R.white, 2, 0.47, null, true);
  } else if (k === 'cozinha') {
    box(cx - 14, cy - 5, 28, 10, R.woodL, 2); box(x + 4, y + 1, 14, FACE - 1, R.stone, 1, 0.465);
  } else if (k === 'deposito') {
    for (let i = 0; i < 4; i++) box(x + 4 + (i % 2) * 10, top + 3 + (i >> 1) * 10, 8, 8, R.woodL, 2 + (i & 1), 0.47, patternOf('boards', { cell: 2, along: 'u', seed: i }));
  } else if (k === 'aula') {
    for (let i = 0; i < 3; i++) box(x + 5 + i * 12, cy - 2, 8, 6, R.woodL, 2);
  } else if (k === 'camarim') {
    box(x + 4, y + 1, w - 8, FACE - 1, R.woodD, 3, 0.465); rug(R.flower);
  } else if (k === 'galeria' || k === 'corredor') {
    paintSurface(T, shapeRect(x + 4, Math.round(cy - 3), w - 8, 6), formFlat(), { ramp: R.red, body: 2, pattern: patternOf('weave', { cell: 2, seed: 4 }) }, { z: 0.495, ztest: false });
    if (k === 'galeria') for (let i = 0; i < Math.floor(w / 26); i++) box(x + 10 + i * 26, y + 1, 9, 7, R.gold, 2, 0.465);
  } else if (k === 'hall') {
    // the staircase on its west side: steps that climb north
    const sx = Math.round(x + 10), sw = 22;
    for (let i = 0; i < 9; i++) box(sx, top + 8 + i * 6, sw, 6, R.woodD, 1 + (i % 2), 0.47 - i * 0.002);
    box(sx + sw, top + 6, 2, 56, R.woodD, 3, 0.46);
  }
}

/**
 * One floor of the house: floors, wall faces, walls with door gaps, furniture, the south facade with its windows.
 * @param {{ seed: number, view: number[], LOCS: any[], DOORS: any[], lv: 0 | 1 }} o
 * @returns {{ baked: any, windows: number[][], rooms: any[] }}
 */
export function bakeHouse(o) {
  const rooms = o.LOCS.filter((l) => l.room && l.lv === o.lv), windows = [];
  const baked = bakeScene({
    seed: o.seed + o.lv, view: o.view, size: [WW, WH],
    layers: [{ name: 'house', z: 0.5, parallax: 1, finish: true }],
    stages: [
      { name: 'floors', paint(ctx) {
        const T = ctx.layers.house, rng = makeRng(81 + o.lv);
        // the roof over the kitchen wing when we stand upstairs
        if (o.lv === 1) {
          // the stairwell: we look down past a banister onto the hall's marble and the top of the stairs
          const hx = wx(2), hy = wy(0), hw = 8 * K, hh = 8 * K;
          paintSurface(T, shapeRect(hx, hy, hw, hh), formFlat(), { ramp: R.tile, body: 1, pattern: checker(6) }, { z: 0.53 });
          for (let i = 0; i < 6; i++) paintSurface(T, shapeRect(wx(6) - 11, hy + 2 + i * 6, 22, 6), formBevel(shapeRect(wx(6) - 11, hy + 2 + i * 6, 22, 6), { width: 1 }), { ramp: R.woodD, body: 1 + (i % 2), occ: OCC_CAST }, { z: 0.47 - i * 0.002, ztest: false });
          for (const [bx, by, bw, bh] of [[hx + 2, hy, hw - 4, 3], [hx + 2, hy, 3, hh - 2], [hx + hw - 5, hy, 3, hh - 2]]) paintSurface(T, shapeRect(bx, by, bw, bh), formBevel(shapeRect(bx, by, bw, bh), { width: 1, profile: 'round' }), { ramp: R.woodD, body: 3, occ: OCC_CAST }, { z: 0.45, ztest: false });
          const x0 = wx(2), y0 = wy(-16), w = 8 * K, h = 8 * K;
          paintSurface(T, shapeRect(x0, y0, w, h), formRidged(formPlane({ pitch: 35 }), { along: 'v', period: 4, profile: 'step' }), { ramp: R.roof, body: 3, pattern: patternOf('scales', { cell: 4, seed: 5 }), occ: OCC_CAST }, { z: 0.44 });
        }
        for (const l of rooms) {
          const x = wx(l.x0), y = wy(l.z0), w = wx(l.x1) - x, h = wy(l.z1) - y, [rk, body, pk] = KIND[l.k] || ['woodL', 2, 'boards'];
          const pat = pk === 'check' ? checker(6) : pk === 'tiles' ? patternOf('tiles', { cell: 6, seed: x }) : pk === 'courses' ? patternOf('courses', { cell: 5, seed: x }) : patternOf('boards', { cell: 4, along: 'u', seed: x });
          const shine = l.k === 'salao' || l.k === 'hall' ? { receive: 0.85, gloss: 0.5 } : undefined;
          paintSurface(T, shapeRect(x, y, w, h), formFlat(), { ramp: R[rk], body, pattern: pat, wear: 0.15, seed: x, light: shine }, { z: 0.52 });
          // the wall face we see inside the room, along its north side: paper above a wainscot
          const pr = R[PAPER[l.k] || PAPER[l.id] || 'paper'];
          paintSurface(T, shapeRect(x, y, w, FACE - 3), formFlat(), { ramp: pr, body: 3, pattern: patternOf('panels', { cell: 6, seed: y }), occ: OCC_CAST }, { z: 0.475 });
          paintSurface(T, shapeRect(x, y + FACE - 3, w, 3), formFlat(), { ramp: R.woodD, body: 2, occ: OCC_CAST }, { z: 0.475 });
          furnish(T, l, x, y, w, h, rng);
        }
      } },
      { name: 'walls', paint(ctx) {
        const T = ctx.layers.house, t = 3, gaps = o.DOORS.map(([, dx, dz]) => [wx(dx), wy(dz)]);
        const isGap = (px, py) => gaps.some(([gx, gy]) => Math.abs(px - gx) <= 6 && Math.abs(py - gy) <= 6);
        for (const l of rooms) {
          const x = wx(l.x0), y = wy(l.z0), w = wx(l.x1) - x, h = wy(l.z1) - y;
          for (const [sx, sy, sw, sh] of [[x - 1, y - 1, w + 2, t], [x - 1, y + h - 2, w + 2, t], [x - 1, y, t, h], [x + w - 2, y, t, h]]) {
            const shp = shapeFn(sx, sy, sw, sh, (px, py) => (isGap(px, py) ? 0 : 255));
            paintSurface(T, shp, formFlat(), { ramp: R.woodD, body: 1, occ: 255 }, { z: 0.44, ztest: false });
          }
        }
        // the outer walls, thicker, and the south facade below the front wall
        const ox = wx(-30), oy = wy(-8), ow = 60 * K, oh = 16 * K;
        const outer = [[ox - 3, oy - 3, ow + 6, 4], [ox - 3, oy + oh - 1, ow + 6, 4], [ox - 3, oy, 4, oh], [ox + ow - 1, oy, 4, oh]];
        if (o.lv === 0) outer.push([wx(2) - 3, wy(-16) - 3, 8 * K + 6, 4], [wx(2) - 3, wy(-16), 4, 8 * K], [wx(10) - 1, wy(-16), 4, 8 * K]);
        for (const [sx, sy, sw, sh] of outer) paintSurface(T, shapeFn(sx, sy, sw, sh, (px, py) => (isGap(px, py) ? 0 : 255)), formFlat(), { ramp: R.stone, body: 2, occ: 255 }, { z: 0.435, ztest: false });
        const fy = oy + oh + 3;
        paintSurface(T, shapeRect(ox - 3, fy, ow + 6, FACE + 4), formFlat(), { ramp: R.stone, body: 4, pattern: patternOf('courses', { cell: 3, seed: 91 }), occ: OCC_CAST }, { z: 0.44 });
        // windows of the facade, one per room bay; the front door in the middle
        for (let x = ox + 8; x < ox + ow - 8; x += 22) {
          const door = Math.abs(x + 4 - wx(6)) < 12;
          if (door) continue;
          paintSurface(T, shapeRect(x, fy + 3, 9, FACE - 3), formFlat(), { ramp: R.water, body: 2, light: { gloss: 0.6 } }, { z: 0.435, ztest: false });
          windows.push([x + 4.5, fy + 3 + (FACE - 3) / 2]);
        }
        paintSurface(T, shapeRect(wx(6) - 7, fy + 1, 14, FACE + 2), formBevel(shapeRect(wx(6) - 7, fy + 1, 14, FACE + 2), { width: 2 }), { ramp: R.woodD, body: 2, occ: OCC_CAST }, { z: 0.43, ztest: false });
        paintSurface(T, shapeRect(wx(6) - 12, fy + FACE + 3, 24, 5), formBevel(shapeRect(wx(6) - 12, fy + FACE + 3, 24, 5), { width: 1 }), { ramp: R.stone, body: 5, occ: 0 }, { z: 0.45, ztest: false });
      } },
    ],
  });
  return { baked, windows, rooms };
}
