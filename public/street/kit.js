// A small drawing kit. It is the one that the film was drawn with.
export const createCanvas = (width, height) => Object.assign(document.createElement("canvas"), { width, height });
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const seg = (t, a, b) => clamp((t - a) / (b - a));
export const lerp = (a, b, p) => a + (b - a) * p;
export const eo = (x) => 1 - (1 - x) ** 3;
export const ei = (x) => x ** 3;
export const eio = (x) => (x < 0.5 ? 4 * x ** 3 : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const soft = (x) => x * x * (3 - 2 * x);
export const back = (x, k = 1.5) => 1 + (k + 1) * Math.pow(x - 1, 3) + k * Math.pow(x - 1, 2);
export const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const mix = (a, b, p) => { const [x, y] = [hex(a), hex(b)]; return `#${x.map((v, i) => Math.round(lerp(v, y[i], p)).toString(16).padStart(2, "0")).join("")}`; };
export const ramp = (stops, x) => { let i = 1; while (i < stops.length - 1 && stops[i][0] < x) i += 1; const [[a, p], [b, q]] = [stops[i - 1], stops[i]]; return mix(p, q, clamp((x - a) / (b - a))); };
export const alpha = (h, a) => `rgba(${hex(h).join()},${clamp(a).toFixed(4)})`;
const paths = new Map();
export const P = (d) => { let p = paths.get(d); if (!p) paths.set(d, (p = new Path2D(d))); return p; };
export const linear = (c, x0, y0, x1, y1, stops) => { const g = c.createLinearGradient(x0, y0, x1, y1); for (const [o, s] of stops) g.addColorStop(o, s); return g; };
export const radial = (c, x, y, r, stops, r0 = 0) => { const g = c.createRadialGradient(x, y, r0, x, y, r); for (const [o, s] of stops) g.addColorStop(o, s); return g; };
/** light that is added, without a hard edge */
export function glow(c, x, y, r, color, a, mode = "screen") { if (a <= 0.004) return; const old = c.globalCompositeOperation; c.globalCompositeOperation = mode; c.fillStyle = radial(c, x, y, r, [[0, alpha(color, a)], [0.25, alpha(color, a * 0.62)], [0.55, alpha(color, a * 0.2)], [1, alpha(color, 0)]]); c.fillRect(x - r, y - r, r * 2, r * 2); c.globalCompositeOperation = old; }
export function rr(c, x, y, w, h, r) { c.beginPath(); c.roundRect(x, y, w, h, r); }
export const save = (c, f) => { c.save(); f(); c.restore(); };
/** a tile of fine noise, for paper, walls and the grain of the film */
export function noiseTile(size, seed, lo = 0, hi = 255) { const k = createCanvas(size, size), x = k.getContext("2d"), d = x.createImageData(size, size), r = rng(seed); for (let i = 0; i < d.data.length; i += 4) { const v = lo + (hi - lo) * r(); d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; } x.putImageData(d, 0, 0); return k; }
/** words */
export const font = (c, size, weight = 500, face = "Plain") => { c.font = `${weight} ${size}px ${face}`; };
export function wrap(c, text, width) { const out = []; for (const block of text.split("\n")) { let line = ""; for (const word of block.split(" ")) { const next = line ? `${line} ${word}` : word; if (line && c.measureText(next).width > width) { out.push(line); line = word; } else line = next; } out.push(line); } return out; }
export function text(c, s, x, y, { size = 46, weight = 500, face = "Plain", color = "#fff", align = "left", a = 1, shadow = null, track = 0 } = {}) {
  if (a <= 0.003) return 0; c.save(); font(c, size, weight, face); c.textAlign = align; c.textBaseline = "alphabetic"; c.globalAlpha *= a; c.letterSpacing = `${track}px`;
  if (shadow) { c.shadowColor = shadow; c.shadowBlur = size * 0.5; c.shadowOffsetY = size * 0.04; }
  c.fillStyle = color; c.fillText(s, x, y); const w = c.measureText(s).width; c.restore(); return w;
}
