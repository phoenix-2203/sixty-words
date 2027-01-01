// The house of unsent messages. World units: one window is 250 wide and 280 high.
import { CAST, person } from "./people.js";
import { P, alpha, clamp, createCanvas, eio, font, glow, lerp, linear, mix, noiseTile, radial, ramp, rng, rr, save, seg, soft, text } from "./kit.js";
export const WIN = { w: 250, h: 280 }, PITCH = { x: 400, y: 430 };
const INK = "#141a4d";
const THINGS = {
  plant: (c) => { c.fillStyle = INK; c.fill(P("M-17 0 L-13 -32 L13 -32 L17 0Z")); [-58, -32, -8, 16, 40, 62].forEach((a, i) => save(c, () => { c.translate(0, -30); c.rotate((a * Math.PI) / 180); c.scale(1, 0.8 + (i % 2) * 0.28); c.fill(P("M0 0 C-11 -22 -7 -50 0 -66 C7 -50 11 -22 0 0Z")); })); },
  lamp: (c, lit) => { c.fillStyle = INK; c.fillRect(-2, -74, 4, 74); rr(c, -18, -5, 36, 5, 2); c.fill(); c.fillStyle = mix("#3a3f86", "#fff0cd", clamp(lit * 1.6)); c.fill(P("M-22 -72 L-13 -108 L13 -108 L22 -72Z")); glow(c, 0, -84, 120, "#ffdf9e", 0.5 * clamp(lit * 1.4)); },
  cat: (c) => { c.fillStyle = INK; c.fill(P("M-26 0 C-34 -26 -18 -48 -4 -50 L-8 -72 L2 -64 L14 -64 L24 -72 L22 -50 C26 -40 20 -32 14 -30 C22 -18 22 -8 20 0Z M-24 -2 C-50 2 -58 -18 -46 -30 C-50 -16 -40 -10 -26 -12Z")); },
  books: (c) => { [[0, 44, "#1b2160"], [13, 52, "#2c2a66"], [26, 38, "#141a4d"], [38, 47, "#35306e"]].forEach(([x, h, k]) => { c.fillStyle = k; rr(c, x, -h, 11, h, 1.5); c.fill(); }); },
  mug: (c) => { c.fillStyle = INK; rr(c, -10, -22, 20, 22, 2.5); c.fill(); c.strokeStyle = INK; c.lineWidth = 3.4; c.beginPath(); c.arc(10, -12, 6, -1.4, 1.5); c.stroke(); },
  ball: (c) => { c.fillStyle = INK; c.beginPath(); c.arc(0, -21, 21, 0, 7); c.fill(); c.save(); c.beginPath(); c.arc(0, -21, 21, 0, 7); c.clip(); c.strokeStyle = "#454ba0"; c.lineWidth = 1.7; c.translate(0, -21); c.rotate(0.42); c.beginPath(); c.moveTo(-22, 0); c.lineTo(22, 0); c.moveTo(0, -22); c.lineTo(0, 22); c.stroke(); c.beginPath(); c.arc(-27, 0, 19, -1.3, 1.3); c.stroke(); c.beginPath(); c.arc(27, 0, 19, 1.85, 4.45); c.stroke(); c.restore(); },
};
/** One window with its room. o: light 0 to 1, phone, lift, who, things, curtain, day (the sky on the glass), sway */
export function drawWindow(c, x, y, o = {}) {
  const { light = 0.55, phone = 1, lift = 0, who = null, things = [], curtain = 2, sky = 0, sway = 0, breathe = 0, at = 0.63, size = 0.92, wall = 0 } = o; const { w, h } = WIN;
  save(c, () => {
    c.translate(x, y);
    glow(c, w / 2, h * 0.52, w * 1.35, "#ff9d55", 0.42 * light * (1 - sky));
    save(c, () => {
      rr(c, 0, 0, w, h, 4); c.clip();
      const core = ramp([[0, "#1d2258"], [0.3, "#c98250"], [0.6, "#ffc27a"], [1, "#fff0cf"]], light), mid = ramp([[0, "#191e50"], [0.3, "#8a4f52"], [0.6, "#e8955a"], [1, "#ffdba2"]], light), low = ramp([[0, "#141847"], [0.3, "#50305a"], [0.6, "#a85a58"], [1, "#f3b377"]], light);
      c.fillStyle = radial(c, w * (0.5 + 0.22 * Math.sin(wall * 2.4)), h * 0.3, h * 0.95, [[0, core], [0.5, mid], [1, low]]); c.fillRect(0, 0, w, h);
      // the room behind: a picture, a shelf, a door. Only a little darker than the wall
      const k = wall % 4, dark = alpha(low, 0.55);
      if (k === 0) { c.fillStyle = dark; rr(c, 34, 66, 52, 40, 2); c.fill(); c.fillStyle = alpha(mid, 0.9); rr(c, 39, 71, 42, 30, 1); c.fill(); c.fillStyle = dark; c.fill(P("M40 100 L54 82 L62 92 L68 86 L80 100Z")); }
      if (k === 1) { c.strokeStyle = alpha(INK, 0.75); c.lineWidth = 2; c.beginPath(); c.moveTo(62, 40); c.lineTo(62, 74); c.stroke(); c.fillStyle = mix("#3a3f86", "#fff3d2", clamp(light * 1.7)); c.fill(P("M42 92 C42 78 52 72 62 72 C72 72 82 78 82 92Z")); glow(c, 62, 92, 110, "#ffe2a4", 0.62 * clamp(light * 1.5)); }
      if (k === 2) { c.fillStyle = dark; rr(c, 24, 100, 74, 4, 1); c.fill(); [[28, 24], [39, 30], [50, 20], [62, 27]].forEach(([x1, h1]) => { rr(c, x1, 100 - h1, 9, h1, 1); c.fill(); }); save(c, () => { c.translate(86, 100); c.scale(0.34, 0.34); c.fill(P("M-16 0 L-12 -30 L12 -30 L16 0Z")); [-46, -16, 14, 44].forEach((q) => save(c, () => { c.translate(0, -28); c.rotate((q * Math.PI) / 180); c.fill(P("M0 0 C-11 -22 -7 -50 0 -66 C7 -50 11 -22 0 0Z")); })); }); }
      if (k === 3) { c.fillStyle = dark; c.beginPath(); c.arc(62, 86, 19, 0, 7); c.fill(); c.fillStyle = alpha(core, 0.9); c.beginPath(); c.arc(62, 86, 15.5, 0, 7); c.fill(); c.strokeStyle = alpha(INK, 0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(62, 76); c.lineTo(62, 86); c.lineTo(69, 90); c.stroke(); }
      for (const [name, tx, s] of things) save(c, () => { c.translate(tx * w, h + 1); c.scale(s, s); THINGS[name](c, light); });
      if (who) save(c, () => { c.translate(at * w, h + 2); c.scale(size, size); c.translate(0, -76); person(c, who, { phone, lift, breathe, rim: light > 0.8 ? "#fff3d6" : "#ffd29a", rimA: 0.16 + 0.5 * light }); });
      // curtains, with folds
      const cloth = (flip) => save(c, () => { if (flip) { c.translate(w, 0); c.scale(-1, 1); } const s = 3 * Math.sin(sway + (flip ? 2 : 0)); const d = new (P("M0 0").constructor)(`M0 0 L${w * 0.25} 0 C${w * 0.22 + s} ${h * 0.35} ${w * 0.1 + s} ${h * 0.62} ${w * 0.15 + s * 1.6} ${h} L0 ${h}Z`); save(c, () => { c.clip(d); const tone = ramp([[0, "#343a80"], [0.35, "#b67a6c"], [0.6, "#eab48a"], [1, "#fff2da"]], light); c.fillStyle = alpha(tone, 0.94); c.fillRect(0, 0, w * 0.3, h); for (let i = 0; i < 5; i += 1) { c.fillStyle = linear(c, i * 13, 0, i * 13 + 12, 0, [[0, "rgba(60,20,60,.30)"], [0.5, "rgba(255,255,255,.16)"], [1, "rgba(60,20,60,.06)"]]); c.fillRect(i * 13 + s * 0.5, 0, 12, h); } }); });
      if (curtain & 1) cloth(false); if (curtain & 2) cloth(true);
      // the day on the glass
      if (sky > 0) { c.fillStyle = linear(c, 0, 0, w, h, [[0, alpha("#dfe9ff", 0.74 * sky)], [0.5, alpha("#a9bce8", 0.5 * sky)], [1, alpha("#ffd9b8", 0.56 * sky)]]); c.fillRect(0, 0, w, h); }
      c.fillStyle = "rgba(255,255,255,.055)"; c.fill(P(`M${w * 0.12} 0 L${w * 0.36} 0 L${w * 0.02} ${h} L${-w * 0.22} ${h}Z`)); c.fill(P(`M${w * 0.44} 0 L${w * 0.5} 0 L${w * 0.16} ${h} L${w * 0.1} ${h}Z`));
      c.fillStyle = linear(c, 0, 0, 0, 30, [[0, "rgba(8,10,40,.55)"], [1, "rgba(8,10,40,0)"]]); c.fillRect(0, 0, w, 30);
    });
    // frame, the small panes above, the ledge
    c.fillStyle = "#0c1140"; c.fillRect(0, h * 0.165, w, 6); c.fillRect(w / 3 - 2, 0, 4, h * 0.165); c.fillRect((w / 3) * 2 - 2, 0, 4, h * 0.165);
    c.strokeStyle = "#0c1140"; c.lineWidth = 12; rr(c, -5, -5, w + 10, h + 10, 6); c.stroke(); c.strokeStyle = alpha("#6a70c4", 0.5); c.lineWidth = 1.6; rr(c, -11.5, -11.5, w + 23, h + 23, 8); c.stroke();
    c.strokeStyle = alpha("#ffb877", 0.34 * light); c.lineWidth = 1.5; rr(c, 0.5, 0.5, w - 1, h - 1, 4); c.stroke();
    c.fillStyle = "rgba(6,8,36,.5)"; rr(c, -24, h + 26, w + 48, 13, 4); c.fill(); c.fillStyle = linear(c, 0, h + 11, 0, h + 28, [[0, mix("#5259a8", "#ffc892", 0.5 * light * (1 - sky))], [0.2, "#2c3380"], [1, "#1b2160"]]); rr(c, -28, h + 11, w + 56, 17, 3); c.fill();
  });
}
// bricks, drawn once
const S = 2; const tile = createCanvas(480 * S, 320 * S); { const c = tile.getContext("2d"); c.scale(S, S); const r = rng(5); c.fillStyle = "#808080"; c.fillRect(0, 0, 480, 320); for (let row = 0; row < 20; row += 1) for (let i = -1; i < 12; i += 1) { const x = i * 40 + (row % 2) * 20, y = row * 16, v = 118 + r() * 24; c.fillStyle = `rgb(${v},${v},${v})`; rr(c, x + 1, y + 1, 38, 14, 1.6); c.fill(); c.fillStyle = "rgba(255,255,255,.1)"; c.fillRect(x + 2, y + 1.4, 36, 1.2); c.fillStyle = "rgba(0,0,0,.12)"; c.fillRect(x + 2, y + 13.4, 36, 1.4); } }
const grain = noiseTile(256, 9, 96, 160);
/** the wall. phase: 0 night, 0.25 dawn, 0.5 day, 0.75 dusk, 1 night */
export function drawWall(c, view, phase) {
  const top = ramp([[0, "#0b103c"], [0.22, "#6a5c9c"], [0.34, "#d9a48f"], [0.5, "#e6cdb6"], [0.68, "#d68f78"], [0.82, "#4a3f84"], [1, "#0b103c"]], phase), low = ramp([[0, "#262b74"], [0.22, "#c98b8d"], [0.34, "#f6cfa6"], [0.5, "#f5e2c8"], [0.68, "#8d5f86"], [0.82, "#2f2f7c"], [1, "#262b74"]], phase);
  const { x0, y0, x1, y1 } = view; c.fillStyle = linear(c, 0, -500, 0, 1900, [[0, top], [1, low]]); c.fillRect(x0, y0, x1 - x0, y1 - y0);
  save(c, () => { c.globalCompositeOperation = "soft-light"; c.globalAlpha = 0.85; c.scale(1 / S, 1 / S); const p = c.createPattern(tile, "repeat"); c.fillStyle = p; c.fillRect(x0 * S, y0 * S, (x1 - x0) * S, (y1 - y0) * S); });
}
/** The paper with the words that are not sent. (x, y) is its left top corner */
export function slip(c, { to, text: words, x, y, size = 22, rot = 0, caret = null, a = 1, min = 0, drop = 0, scale = 1, color = "#111a4d", reply = false }) {
  if (a <= 0.004) return; save(c, () => {
    font(c, size, 480); const tw = Math.max(c.measureText(words).width, min); font(c, size * 0.72, 680); const nw = c.measureText(to).width; const px = size * 0.62, w = Math.max(tw + size * 0.2, nw) + px * 2, h = size * 2.72;
    c.translate(x, y); c.rotate(rot); c.scale(scale, scale); c.globalAlpha *= a;
    c.shadowColor = "rgba(6,9,44,.5)"; c.shadowBlur = size * 1.1; c.shadowOffsetY = size * 0.42 + drop; c.fillStyle = reply ? "#fff" : "#fffdf8"; rr(c, 0, 0, w, h, size * 0.24); c.fill(); c.shadowColor = "transparent";
    text(c, to, px, size * 1.0, { size: size * 0.72, weight: 680, color: alpha(color, 0.62) }); text(c, words, px, size * 2.06, { size, weight: 480, color });
    if (caret !== null) { font(c, size, 480); const cw = c.measureText(words).width; c.fillStyle = alpha("#bf1a4b", caret); c.fillRect(px + cw + size * 0.07, size * 1.18, Math.max(size * 0.07, 1), size * 1.1); }
  });
}
export const camera = (c, cam, f) => save(c, () => { c.translate(960, 540); c.scale(cam.z, cam.z); c.translate(-cam.x, -cam.y); f({ x0: cam.x - 960 / cam.z, y0: cam.y - 540 / cam.z, x1: cam.x + 960 / cam.z, y1: cam.y + 540 / cam.z }); });
export const place = (col, row) => [col * PITCH.x, row * PITCH.y];
export { CAST, grain };
