/*
 * Generates the pixel-art scene for the shell page: a homelab corner in
 * daylight. A beige 90s CRT (the serial console) on a desk, wired by a blue
 * console cable to a small switch whose amber port LEDs the page animates.
 * Front view, lit from the top left. Only the screen and the port LEDs are
 * saturated; everything else stays in muted, warm tones.
 *
 *   node scripts/pixel-scene.mjs
 *
 * Writes src/assets/scene-wide.png (indexed PNG, shown scaled up with hard
 * pixels) and src/assets/scene.json (canvas size, wall colour, and the tube /
 * power button / LED / switch port LED rectangles in percent, which crt.tsx
 * positions from). The canvas is wide so it covers ultra-wide windows at a
 * whole-number scale.
 * Deterministic: same script, same bytes.
 */
import { writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const PALETTE = {
  clear: "#000000", // index 0, transparent (tRNS)
  wall: "#d6c9ae",
  wall2: "#cbbd9f",
  wall3: "#bcad8e",
  wallHi: "#ddd0b5", // window light
  desk: "#a87b51",
  desk2: "#946a44",
  desk3: "#7a5536",
  desk4: "#4e3623",
  deskHi: "#bf9064",
  p0: "#f3ecda", // plastic, lit
  p1: "#e0d5ba", // plastic
  p2: "#c9bc9a",
  p3: "#a89a78",
  p4: "#7f7358", // plastic, deep shadow
  out: "#3a3027", // outline
  g0: "#1c1d19", // glass
  g1: "#2b2d27",
  g2: "#454840", // glass reflection
  led: "#63d46b",
  sw0: "#6a6862", // switch, lit top edge
  sw1: "#4f4d49",
  sw2: "#3a3936",
  port: "#1c1b1a",
  amber: "#ffb000", // port LED, lit
  amberOff: "#6b5426",
  cable: "#7ea6c4", // console cable
  cable2: "#55809f",
  leafHi: "#a3aa76", // plant and pot are muted on purpose
  leaf: "#868f5f",
  leaf2: "#687049",
  potHi: "#c4ab90",
  pot: "#a88f75",
  pot2: "#86705a",
};
// the same room at night: only what doesn't emit light changes. The glass, the
// power LED and the port LEDs keep their day values and become the bright spots
const NIGHT = {
  ...PALETTE,
  wall: "#2a2722",
  wall2: "#24211d",
  wall3: "#1e1c19",
  wallHi: "#2f2f34", // moonlight
  desk: "#4a3828",
  desk2: "#3f3022",
  desk3: "#33271c",
  desk4: "#1d1610",
  deskHi: "#574231",
  p0: "#9c9583",
  p1: "#857e6d",
  p2: "#6e6858",
  p3: "#575245",
  p4: "#3d3a31",
  out: "#121010",
  sw0: "#3a3936",
  sw1: "#2e2d2a",
  sw2: "#23221f",
  cable: "#4d6577",
  cable2: "#3a4d5c",
  leafHi: "#5c6145",
  leaf: "#4b5039",
  leaf2: "#3b3f2d",
  potHi: "#6e6052",
  pot: "#5d5145",
  pot2: "#4a4037",
};
const names = Object.keys(PALETTE);
const C = Object.fromEntries(names.map((n, i) => [n, i]));

// the canvas being drawn; begin() starts a new one (scene, then the phone pieces)
let W = 0;
let H = 0;
let px = new Uint8Array(0);
function begin(w, h) {
  W = w;
  H = h;
  px = new Uint8Array(w * h); // all 0 = transparent
}
begin(960, 240);

// --- drawing primitives ------------------------------------------------------

const set = (x, y, c) => {
  if (x >= 0 && y >= 0 && x < W && y < H) px[y * W + x] = c;
};
const get = (x, y) => px[y * W + x];

/** Filled rectangle; `when(x, y)` limits it to a pattern (dither). */
function rect(x, y, w, h, c, when = () => true) {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (when(i, j)) set(i, j, c);
}

/** Is (i, j) inside a rounded rectangle with pixel-circle corners of radius r? */
function inRound(i, j, x, y, w, h, r) {
  if (i < x || j < y || i >= x + w || j >= y + h) return false;
  const dx = Math.max(x + r - i - 0.5, 0, i + 0.5 - (x + w - r));
  const dy = Math.max(y + r - j - 0.5, 0, j + 0.5 - (y + h - r));
  return dx * dx + dy * dy <= r * r;
}

function round(x, y, w, h, r, c, when = () => true) {
  rect(x, y, w, h, c, (i, j) => inRound(i, j, x, y, w, h, r) && when(i, j));
}

/** Recolour pixels of one colour inside a box (tone steps on a shape). */
function recolor(x, y, w, h, from, to, when = () => true) {
  rect(x, y, w, h, to, (i, j) => get(i, j) === from && when(i, j));
}

const checker = (i, j) => (i + j) % 2 === 0;
/** Irregular sparse speckle (deterministic hash), so plaster never reads as a grid. */
const speckle = (i, j) => ((Math.imul(i, 73856093) ^ Math.imul(j, 19349663)) >>> 0) % 1000 < 30;

/** ASCII sprite: each char maps to a palette name, `.` is transparent. */
function sprite(x, y, rows, map) {
  rows.forEach((row, j) =>
    [...row].forEach((ch, i) => {
      if (map[ch]) set(x + i, y + j, C[map[ch]]);
    }),
  );
}

// 4-pixel-high lowercase for the badge
const FONT = {
  m: ["####.", "#.#.#", "#.#.#", "#.#.#"],
  u: ["#.#", "#.#", "#.#", "###"],
  x: ["#.#", ".#.", ".#.", "#.#"],
  0: ["###", "#.#", "#.#", "###"],
};
function text(x, y, s, c) {
  for (const ch of s) {
    const g = FONT[ch];
    sprite(x, y, g, { "#": names[c] });
    x += g[0].length + 1;
  }
}
const textWidth = (s) => [...s].reduce((n, ch) => n + FONT[ch][0].length + 1, -1);

// deterministic noise for wood grain
let seed = 7;
const rand = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

// --- layout ------------------------------------------------------------------

const cx = W / 2;
const glass = { x: cx - 80, y: 30, w: 160, h: 120 };
const bezel = 16; // case edge to glass, sides and top
const chinH = 24;
const kase = { x: glass.x - bezel, y: glass.y - bezel, w: glass.w + 2 * bezel };
kase.h = glass.h + bezel + 6 + chinH; // a little more plastic under the glass, then the chin
const caseBottom = kase.y + kase.h;
const deskY = 190; // back edge of the desk top
const surfaceH = 30;

/** Vertical tone bands across a box, like light falling on a cylinder from the left. */
function cylinder(x, y, w, h, [hi, base, dark], inside = () => true) {
  rect(x, y, w, h, base, (i, j) => {
    if (!inside(i, j)) return false;
    const t = (i - x) / w;
    set(i, j, t > 0.1 && t < 0.24 ? hi : t > 0.84 ? dark : t > 0.66 && checker(i, j) ? dark : base);
    return false;
  });
}

// --- wall --------------------------------------------------------------------

rect(0, 0, W, deskY, C.wall);
// faint plaster texture; the top rows stay plain so the page's wall colour continues them
rect(0, 24, W, deskY - 24, C.wall2, speckle);
// window light from the top left: a slanted patch, one frame bar, dithered edges
const sun = (i, j) => {
  const u = i - (cx - 250) - j * 0.55;
  return j > 20 && j < 104 && u > 0 && u < 72 && Math.abs(u - 36) > 1;
};
const near = (i, j) => sun(i - 1, j) || sun(i + 1, j) || sun(i, j - 1) || sun(i, j + 1);
rect(0, 0, W, deskY, C.wallHi, sun);
rect(0, 0, W, deskY, C.wallHi, (i, j) => !sun(i, j) && near(i, j) && checker(i, j));
// monitor's shadow on the wall, down and to the right of the light
round(kase.x + 10, kase.y + 8, kase.w + 2, kase.h + 2, 10, C.wall2, checker);
round(kase.x + 8, kase.y + 6, kase.w, kase.h, 9, C.wall3);
// contact shadow where the desk meets the wall
rect(0, deskY - 3, W, 1, C.wall2, checker);
rect(0, deskY - 2, W, 2, C.wall2);

// --- desk --------------------------------------------------------------------

rect(0, deskY, W, surfaceH, C.desk);
for (let j = deskY + 2; j < deskY + surfaceH; j += 2) {
  for (let i = 0; i < W;) {
    const len = 6 + Math.floor(rand() * 40);
    if (rand() < 0.4) rect(i, j, len, 1, C.desk2);
    i += len + 2;
  }
}
rect(0, deskY, W, 1, C.desk3); // back edge
rect(0, deskY + 1, W, 1, C.desk2, checker);
const lip = deskY + surfaceH;
rect(0, lip, W, 1, C.deskHi); // lit front edge
rect(0, lip + 1, W, 7, C.desk3);
rect(0, lip + 8, W, H, C.desk4);

// --- plant, behind the monitor's left side -----------------------------------

const pot = { x: cx - 176, y: deskY - 18, w: 30, h: 26 };
round(pot.x - 2, pot.y + pot.h - 2, pot.w + 4, 4, 2, C.desk3); // shadow
// snake plant: tall tapering leaves with darker bands
const LEAVES = [
  [6, 44, -0.18],
  [11, 58, -0.06],
  [15, 66, 0.02],
  [19, 52, 0.12],
  [23, 40, 0.24],
  [9, 30, -0.3],
];
for (const [bx, h, lean] of LEAVES) {
  for (let k = 0; k < h; k++) {
    const t = k / h;
    const half = Math.max(0.5, 2.6 * (1 - t * t));
    const mid = pot.x + bx + lean * k + 0.6 * Math.sin(t * 3);
    const y = pot.y + 2 - k;
    for (let i = Math.round(mid - half); i <= Math.round(mid + half - 1); i++) {
      const band = Math.floor((k + bx) / 5) % 2 === 0;
      set(i, y, i >= Math.round(mid) ? C.leaf2 : band ? C.leaf : C.leafHi);
    }
  }
}
cylinder(pot.x + 2, pot.y + 5, pot.w - 4, pot.h - 5, [C.potHi, C.pot, C.pot2], (i, j) => {
  const inset = Math.floor(((j - pot.y - 5) / (pot.h - 5)) * 4); // tapers toward the base
  return i >= pot.x + 2 + inset && i < pot.x + pot.w - 2 - inset;
});
round(pot.x, pot.y, pot.w, 6, 1, C.pot2); // rim
cylinder(pot.x + 1, pot.y + 1, pot.w - 2, 4, [C.potHi, C.pot, C.pot2]);
rect(pot.x + 4, pot.y + pot.h - 1, pot.w - 8, 1, C.pot2);

// --- monitor -----------------------------------------------------------------

// stand: neck and foot, with contact shadows on the desk
const footY = deskY - 4;
rect(cx - 52, footY + 9, 104, 3, C.desk3, checker);
rect(cx - 48, footY + 9, 96, 2, C.desk3);
rect(cx - 24, caseBottom, 48, footY - caseBottom, C.p3);
rect(cx - 24, caseBottom, 48, 2, C.p4);
rect(cx - 21, caseBottom + 2, 3, footY - caseBottom - 2, C.p2);
round(cx - 48, footY, 96, 10, 4, C.out);
round(cx - 47, footY + 1, 94, 8, 3, C.p3);
round(cx - 47, footY + 1, 93, 7, 3, C.p0);
round(cx - 46, footY + 2, 92, 6, 3, C.p1);
recolor(cx - 48, footY + 6, 96, 4, C.p1, C.p2);

// case: outline, lit top-left edge, shaded bottom-right edge, body
round(kase.x, kase.y, kase.w, kase.h, 8, C.out);
round(kase.x + 1, kase.y + 1, kase.w - 2, kase.h - 2, 7, C.p3);
round(kase.x + 1, kase.y + 1, kase.w - 3, kase.h - 3, 7, C.p0);
round(kase.x + 2, kase.y + 2, kase.w - 4, kase.h - 5, 6, C.p1);

// recessed bevel around the glass: each side faces a different way
const bev = 5;
const outer = { x: glass.x - bev, y: glass.y - bev, w: glass.w + 2 * bev, h: glass.h + 2 * bev };
rect(outer.x, outer.y, outer.w, outer.h, 0, (i, j) => {
  if (!inRound(i, j, outer.x, outer.y, outer.w, outer.h, 9)) return false;
  const top = j - outer.y;
  const bottom = outer.y + outer.h - 1 - j;
  const left = i - outer.x;
  const right = outer.x + outer.w - 1 - i;
  const m = Math.min(top, bottom, left, right);
  set(i, j, m === top ? C.p3 : m === left ? C.p2 : m === bottom ? C.p0 : C.p1);
  return false;
});
round(outer.x, outer.y, outer.w, outer.h, 9, C.p4, (i, j) => j === outer.y); // crease at the top

// the chin darkens toward the bottom in two steps (below the bevel only)
const shadeTop = outer.y + outer.h + 2;
recolor(kase.x, shadeTop + 6, kase.w, caseBottom - shadeTop - 6, C.p1, C.p2);
recolor(kase.x, caseBottom - 8, kase.w, 8, C.p3, C.p4);

// the glass: dark, a lighter rim, one soft reflection top-left
round(glass.x - 1, glass.y - 1, glass.w + 2, glass.h + 2, 7, C.out);
round(glass.x, glass.y, glass.w, glass.h, 6, C.g1);
round(glass.x + 2, glass.y + 2, glass.w - 4, glass.h - 4, 5, C.g0);
rect(glass.x, glass.y, glass.w, glass.h, C.g2, (i, j) => {
  const d = i - glass.x + (j - glass.y);
  return (
    (d === 18 || d === 19 || d === 23) && j - glass.y < 20 && i - glass.x > 4 && j - glass.y > 4
  );
});

// chin: badge on the left, a recessed control strip on the right
const BADGE = "mux0";
const BADGE_SIZE = { w: textWidth(BADGE) + 6, h: 8 };
function badge(x, y) {
  round(x, y, BADGE_SIZE.w, BADGE_SIZE.h, 1, C.p3);
  round(x + 1, y + 1, BADGE_SIZE.w - 2, BADGE_SIZE.h - 2, 1, C.p4);
  text(x + 3, y + 2, BADGE, C.p0);
}
const STRIP_SIZE = { w: 70, h: 9 };
/** Four buttons, the LED and the power button; returns the LED and power boxes. */
function controls(x, y) {
  rect(x, y, STRIP_SIZE.w, STRIP_SIZE.h, C.p3);
  rect(x, y, STRIP_SIZE.w, 1, C.p4);
  rect(x, y + STRIP_SIZE.h - 1, STRIP_SIZE.w, 1, C.p0);
  for (let k = 0; k < 4; k++) {
    const bx = x + 4 + k * 9;
    rect(bx, y + 3, 6, 3, C.p1);
    rect(bx, y + 3, 6, 1, C.p0);
    rect(bx, y + 5, 6, 1, C.p2);
  }
  const led = { x: x + 44, y: y + 4, w: 2, h: 2 };
  rect(led.x, led.y, led.w, led.h, C.led);
  const power = { x: x + 54, y, w: 9, h: 9 };
  round(power.x, power.y, power.w, power.h, 4.5, C.out);
  round(power.x + 1, power.y + 1, power.w - 2, power.h - 2, 3.5, C.p0);
  round(power.x + 2, power.y + 2, power.w - 4, power.h - 4, 2.5, C.p1);
  rect(power.x + 4, power.y + 3, 1, 3, C.p3); // the | of the power symbol
  return { led, power };
}
const chinY = outer.y + outer.h + 1;
badge(kase.x + 14, chinY + 6);
const { led, power } = controls(kase.x + kase.w - 86, chinY + 6);

// --- keyboard ----------------------------------------------------------------

const kb = { x: cx - 112, y: deskY + 10, w: 224, h: 17 };
rect(kb.x - 2, kb.y + kb.h, kb.w + 6, 2, C.desk3); // shadow on the desk
round(kb.x, kb.y, kb.w, kb.h, 2, C.out);
round(kb.x + 1, kb.y + 1, kb.w - 2, kb.h - 2, 1, C.p2);
rect(kb.x + 2, kb.y + 1, kb.w - 4, 1, C.p1);
rect(kb.x + 1, kb.y + kb.h - 2, kb.w - 2, 1, C.p3);
const space = { x: kb.x + 64, w: 84 };
for (let r = 0; r < 4; r++) {
  const y = kb.y + 3 + r * 3;
  for (let x = kb.x + 4 + (r % 2) * 2; x + 3 < kb.x + kb.w - 4; x += 4) {
    if (r === 3 && x + 3 > space.x - 2 && x < space.x + space.w + 2) continue;
    rect(x, y, 3, 2, C.p1);
    rect(x, y, 3, 1, C.p0);
  }
}
rect(space.x, kb.y + 12, space.w, 2, C.p1);
rect(space.x, kb.y + 12, space.w, 1, C.p0);

// --- switch and console cable, right of the keyboard -------------------------

const sw = { x: cx + 128, y: deskY - 8, w: 68, h: 16 };
rect(sw.x - 1, sw.y + sw.h, sw.w + 5, 2, C.desk3); // shadow
rect(sw.x, sw.y, sw.w, sw.h, C.out);
rect(sw.x + 1, sw.y + 1, sw.w - 2, sw.h - 2, C.sw1);
rect(sw.x + 1, sw.y + 1, sw.w - 2, 1, C.sw0);
rect(sw.x + 1, sw.y + sw.h - 2, sw.w - 2, 1, C.sw2);
// console port on the left, then 8 ports, each with its LED above
const consolePort = { x: sw.x + 4, y: sw.y + 9, w: 5, h: 4 };
rect(consolePort.x, consolePort.y, consolePort.w, consolePort.h, C.port);
const ports = [];
for (let k = 0; k < 8; k++) {
  const x = sw.x + 14 + k * 6;
  rect(x, sw.y + 9, 5, 4, C.port);
  const ledBox = { x: x + 1, y: sw.y + 4, w: 3, h: 2 };
  const lit = [0, 2, 3, 6].includes(k); // link up, as drawn; the page flickers them on traffic
  rect(ledBox.x, ledBox.y, ledBox.w, ledBox.h, lit ? C.amber : C.amberOff);
  ports.push({ ...ledBox, lit });
}

// the console cable: out of the console port, down onto the desk, along it
// behind the keyboard, into the back of the monitor's foot
function cable(points) {
  for (let n = 0; n < points.length - 1; n++) {
    const [x0, y0] = points[n];
    const [x1, y1] = points[n + 1];
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
    for (let t = 0; t <= steps; t++) {
      const x = Math.round(x0 + ((x1 - x0) * t) / steps);
      const y = Math.round(y0 + ((y1 - y0) * t) / steps);
      set(x, y, C.cable);
      set(x, y + 1, C.cable2);
    }
  }
}
cable([
  [consolePort.x + 1, consolePort.y + 2],
  [consolePort.x - 2, consolePort.y + 5],
  [consolePort.x - 8, deskY + 7],
  [cx + 90, deskY + 8],
  [cx + 60, deskY + 7],
  [cx + 46, deskY + 4],
]);
rect(consolePort.x, consolePort.y, 3, 2, C.cable); // the plug

// --- write -------------------------------------------------------------------

function png(palette) {
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(td));
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 3; // indexed colour
  const trns = Buffer.from([0]); // palette index 0 is transparent, the rest opaque
  const plte = Buffer.from(
    names.flatMap((n) => [1, 3, 5].map((k) => parseInt(palette[n].slice(k, k + 2), 16))),
  );
  const raw = Buffer.alloc(H * (W + 1));
  for (let y = 0; y < H; y++) raw.set(px.subarray(y * W, (y + 1) * W), y * (W + 1) + 1);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("PLTE", plte),
    chunk("tRNS", trns),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

const pct = (r) => ({
  left: +((r.x / W) * 100).toFixed(4),
  top: +((r.y / H) * 100).toFixed(4),
  width: +((r.w / W) * 100).toFixed(4),
  height: +((r.h / H) * 100).toFixed(4),
});
const tubeInset = 3; // the picture sits inside the glass's rounded corners
const tube = {
  x: glass.x + tubeInset,
  y: glass.y + tubeInset,
  w: glass.w - 2 * tubeInset,
  h: glass.h - 2 * tubeInset,
};

const out = new URL("../src/assets/", import.meta.url);
/** The canvas twice: `<name>.png` by day and `<name>-night.png`, same pixels. */
const write = (name) => {
  writeFileSync(new URL(`${name}.png`, out), png(PALETTE));
  writeFileSync(new URL(`${name}-night.png`, out), png(NIGHT));
};
write("scene-wide");
const scene = {
  width: W,
  height: H,
  wall: PALETTE.wall,
  wallNight: NIGHT.wall,
  tube: pct(tube),
  power: pct(power),
  led: pct(led),
  ports: ports.map((p) => ({ ...pct(p), lit: p.lit })),
};

// --- phone: the phone is the monitor ------------------------------------------
// A 9-slice bezel for CSS border-image (the middle rows and columns are uniform,
// so stretching them keeps the pixels square), with the chin in the bottom
// slice; the badge and the control strip are separate sprites placed on it.

const side = 9; // outline 1, lit edge 1, plastic 2, bevel 2, glass rim 3
const chin = 14;
const bottom = 5 + 4 + chin + 2; // rim + bevel, plastic, chin, lit edge + outline
const mid = 4;
begin(side * 2 + mid, side + mid + bottom);
// every shape is the picture hole grown outward, and every rounded corner stays
// inside a corner slice, so the stretched middle rows and columns are uniform
const hole = { x: side, y: side, w: mid, h: mid };
const grow = (r, n) => ({ x: r.x - n, y: r.y - n, w: r.w + 2 * n, h: r.h + 2 * n });
round(0, 0, W, H, 5, C.out);
round(1, 1, W - 2, H - 2, 4, C.p3);
round(1, 1, W - 3, H - 3, 4, C.p0);
round(2, 2, W - 4, H - 5, 3, C.p1);
recolor(0, H - chin - 3, W, chin + 3, C.p1, C.p2); // the chin a tone darker
recolor(0, H - 3, W, 3, C.p3, C.p4);
const bevel = grow(hole, 5);
rect(bevel.x, bevel.y, bevel.w, bevel.h, 0, (i, j) => {
  if (!inRound(i, j, bevel.x, bevel.y, bevel.w, bevel.h, 5)) return false;
  const t = j - bevel.y;
  const b = bevel.y + bevel.h - 1 - j;
  const l = i - bevel.x;
  const r = bevel.x + bevel.w - 1 - i;
  const m = Math.min(t, b, l, r);
  set(i, j, m === t ? C.p3 : m === l ? C.p2 : m === b ? C.p0 : C.p1);
  return false;
});
const rim = grow(hole, 3);
round(rim.x, rim.y, rim.w, rim.h, 3, C.out);
const rimIn = grow(hole, 2);
round(rimIn.x, rimIn.y, rimIn.w, rimIn.h, 2, C.g1);
rect(hole.x, hole.y, hole.w, hole.h, 0); // the picture shows through
write("phone-frame");

begin(BADGE_SIZE.w, BADGE_SIZE.h);
badge(0, 0);
write("phone-badge");

begin(STRIP_SIZE.w, STRIP_SIZE.h);
const strip = controls(0, 0);
write("phone-controls");

writeFileSync(
  new URL("scene.json", out),
  JSON.stringify(
    {
      ...scene,
      phone: {
        scale: 3,
        slice: { top: side, right: side, bottom, left: side },
        badge: BADGE_SIZE,
        controls: { ...STRIP_SIZE, led: strip.led, power: strip.power },
      },
    },
    null,
    2,
  ) + "\n",
);
// --- favicon: the monitor at 16×16, `>_` on the glass, as SVG rects -----------
const FAVICON = [
  "................",
  ".oooooooooooooo.",
  ".o000000000000o.",
  ".o0gggggggggg1o.",
  ".o0gagggggggg1o.",
  ".o0ggaggggggg1o.",
  ".o0gagggggggg1o.",
  ".o0gggaaagggg1o.",
  ".o0gggggggggg1o.",
  ".o0gggggggggg1o.",
  ".o111111111111o.",
  ".o2222222222l2o.",
  ".oooooooooooooo.",
  "......o11o......",
  "....oooooooo....",
  "................",
];
if (FAVICON.some((row) => row.length !== 16)) throw new Error("favicon rows must be 16 wide");
const FAVICON_MAP = { o: "out", 0: "p0", 1: "p1", 2: "p2", g: "g0", a: "amber", l: "led" };
const runs = FAVICON.flatMap((row, y) =>
  [...row.matchAll(/([^.])\1*/g)].map((m) => {
    const fill = PALETTE[FAVICON_MAP[m[1]]];
    return `<rect x="${m.index}" y="${y}" width="${m[0].length}" height="1" fill="${fill}"/>`;
  }),
);
writeFileSync(
  new URL("../public/favicon.svg", import.meta.url),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">${runs.join("")}</svg>\n`,
);

console.log(`scene-wide.png, glass ${glass.w}×${glass.h} at ${glass.x},${glass.y}; phone pieces`);
