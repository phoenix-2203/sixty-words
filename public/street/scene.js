// The window over the desk. Across the street stands a house full of people with a message that they don't send.
// On your window sill stands his little computer, as long as he is there. Every function draws one moment, and keeps nothing.

import { CAST, WIN, drawWall, drawWindow, slip } from "./house.js";
import { shape } from "./people.js";
import { P, alpha, clamp, createCanvas, eio, glow, lerp, linear, mix, radial, rr, save, seg, soft } from "./kit.js";

/** His computer. (0, 0) is the middle of its foot, and it is 660 wide.
 *  left: his words. light: 0 to 1. mood: open, happy, closed. look: where his eyes go. shake: -1 to 1 */
export function computer(c, { left = 60, light = 1, mood = "open", look = [0, 0], blink = 0, shake = 0 } = {}) {
  const warm = light * lerp(0.3, 1, (left / 60) ** 0.75);
  save(c, () => {
    c.fillStyle = "rgba(4,6,30,.5)"; c.beginPath(); c.ellipse(0, -2, 300, 16, 0, 0, 7); c.fill();
    glow(c, 0, -290, 640, "#ff9d55", 0.5 * warm);
    c.rotate(shake * 0.02); c.translate(0, -272);
    c.fillStyle = "#1a2060"; rr(c, -130, 214, 260, 56, 10); c.fill(); c.fillStyle = "#2a3183"; rr(c, -176, 246, 352, 26, 9); c.fill();
    c.fillStyle = linear(c, -330, -240, 330, 240, [[0, "#6a72d2"], [0.3, "#454da8"], [1, "#272e7c"]]); rr(c, -330, -240, 660, 464, 74); c.fill(); c.strokeStyle = "rgba(200,206,255,.5)"; c.lineWidth = 4; rr(c, -327, -237, 654, 458, 72); c.stroke();
    c.fillStyle = "#0a0e36"; rr(c, -284, -198, 568, 348, 46); c.fill();
    c.fillStyle = alpha("#7ef0b2", light > 0 ? 0.25 + 0.7 * light : 0.12); c.beginPath(); c.arc(262, 188, 10, 0, 7); c.fill(); for (let i = 0; i < 6; i += 1) { c.fillStyle = "rgba(8,11,48,.75)"; rr(c, -284 + i * 22, 176, 10, 24, 4); c.fill(); }
    if (light <= 0) { c.fillStyle = "rgba(255,255,255,.05)"; save(c, () => { rr(c, -284, -198, 568, 348, 46); c.clip(); c.fill(P("M-284 -198 L-60 -198 L-230 150 L-284 150Z")); }); return; }
    save(c, () => {
      rr(c, -284, -198, 568, 348, 46); c.clip(); c.globalAlpha = light;
      c.fillStyle = radial(c, 0, -60, 430, [[0, mix("#8a4a50", "#ffe3b0", warm)], [0.6, mix("#6a3552", "#f7b070", warm)], [1, mix("#3d2350", "#b9665c", warm)]]); c.fillRect(-284, -198, 568, 348);
      c.fillStyle = c.strokeStyle = "#1a1146"; c.lineCap = "round"; c.lineWidth = 15;
      for (const side of [-1, 1]) save(c, () => {
        c.translate(side * 74 + look[0] * 20 + shake * 26, -78 + look[1] * 14);
        if (mood === "happy") { c.beginPath(); c.arc(0, 16, 27, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); return; }
        if (mood === "closed") { c.beginPath(); c.arc(0, -14, 27, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); return; }
        c.scale(1, Math.max(0.1, 1 - blink)); c.beginPath(); c.ellipse(0, 0, 21, 31, 0, 0, 7); c.fill(); c.fillStyle = "rgba(255,246,226,.85)"; c.beginPath(); c.arc(7 + look[0] * 5, -12 + look[1] * 8, 6.5, 0, 7); c.fill(); c.fillStyle = "#1a1146";
      });
      // his sixty words: a dot of ink for each one that is left
      for (let i = 0; i < 60; i += 1) { const there = i >= 60 - left; c.fillStyle = there ? "#1a1146" : "rgba(26,17,70,.13)"; c.beginPath(); c.arc(-243 + (i % 20) * 25.6, 36 + Math.floor(i / 20) * 36, there ? 9 : 5, 0, 7); c.fill(); }
      c.fillStyle = "rgba(255,255,255,.10)"; c.fill(P("M-284 -198 L-60 -198 L-230 150 L-284 150Z"));
    });
  });
}

/** Their window. They are home, and that is all that we know: a shadow on the curtain.
 *  light: 0 to 1. phone: the white light of a phone behind the curtain. lift: the head goes up */
export function theirs(c, x, y, { light = 0.6, phone = 0, lift = 0, sway = 0, breathe = 0, who = true } = {}) {
  drawWindow(c, x, y, { light, phone: 0, curtain: 0, wall: 4 });
  const { w, h } = WIN;
  save(c, () => {
    c.translate(x, y); rr(c, 0, 0, w, h, 4); c.clip();
    const warm = mix("#2a2f74", "#ffd9a0", clamp(light * 1.5));
    c.fillStyle = alpha(warm, 0.55); c.fillRect(0, h * 0.18, w, h);
    if (who) { // only its soft shadow is drawn: the shape itself lies outside of the picture
      const far = 4000, zoom = c.getTransform().a;
      save(c, () => {
        c.shadowColor = alpha(mix("#171b52", "#7a3c4c", clamp(light * 1.3)), 0.72); c.shadowBlur = 9 * zoom; c.shadowOffsetX = far * zoom; c.fillStyle = "#000";
        c.translate(w * 0.56 - far, h - 76 + breathe * 1.3); shape(c, { hair: "fade", body: "b", tilt: 9 }, { lift });
      });
    }
    if (phone > 0) { glow(c, w * 0.43, h * 0.74, 120, "#eaf2ff", 0.95 * phone); glow(c, w * 0.43, h * 0.66, 210, "#cfe0ff", 0.5 * phone); }
    // the cloth hangs in folds, with a gap where the two sides meet
    for (let i = 0; i < 20; i += 1) { const at = i * (w / 20) + 1.6 * Math.sin(sway + i * 0.9); c.fillStyle = linear(c, at, 0, at + w / 20, 0, [[0, "rgba(60,20,60,.26)"], [0.45, "rgba(255,255,255,.15)"], [1, "rgba(60,20,60,.05)"]]); c.fillRect(at, h * 0.18, w / 20 + 0.6, h); }
    c.fillStyle = "rgba(50,16,56,.30)"; c.fill(P(`M${w * 0.5 - 2} ${h * 0.18} L${w * 0.5 + 2} ${h * 0.18} L${w * 0.5 + 6 + 2 * Math.sin(sway)} ${h} L${w * 0.5 - 1} ${h}Z`));
  });
  flowers(c, x + w * 0.5, y + h + 11, sway);
}

/** A box with flowers on their ledge: it is somebody's home. */
function flowers(c, x, y, sway) {
  save(c, () => {
    c.translate(x, y);
    for (let i = 0; i < 9; i += 1) save(c, () => { // the leaves, and on every second stem a flower
      c.translate(-64 + i * 16, -20); c.rotate((i - 4) * 0.07 + 0.03 * Math.sin(sway + i));
      const high = 26 + ((i * 7) % 4) * 7;
      c.fillStyle = i % 2 ? "#2f6a6b" : "#3d8579"; c.fill(P("M0 0 C-9 -12 -6 -30 0 -38 C6 -30 9 -12 0 0Z"));
      if (i % 2) { c.fillStyle = i % 4 === 1 ? "#ff8f7a" : "#ffd27a"; for (let k = 0; k < 5; k += 1) { const turn = (k / 5) * 6.283; c.beginPath(); c.arc(Math.cos(turn) * 5.4, -high - 8 + Math.sin(turn) * 5.4, 4.6, 0, 7); c.fill(); } c.fillStyle = "#7a2f4c"; c.beginPath(); c.arc(0, -high - 8, 3.1, 0, 7); c.fill(); }
    });
    c.fillStyle = linear(c, 0, -24, 0, 2, [[0, "#8d5470"], [1, "#56305c"]]); rr(c, -78, -24, 156, 26, 4); c.fill();
  });
}

const typed = (words, t) => { // typed, looked at, and deleted
  const goes = words.length / 11, s = t % (goes + 2.6 + words.length / 26 + 1.1);
  return s < goes ? words.slice(0, Math.floor(s * 11)) : s < goes + 2.6 ? words : words.slice(0, Math.max(0, words.length - Math.floor((s - goes - 2.6) * 26)));
};
const caret = (t, n) => (Math.floor((t + n * 0.37) / 0.53) % 2 === 0 ? 1 : 0);

/** The house across the street. k: how big. windows: [who, x, y, more], in its own units. draw: what else is on the wall */
export function house(c, { w, h, k, x0 = 0, y0 = 0, t = 0, phase = 0.9, windows = [], size = 27, draw = null }) {
  save(c, () => {
    c.scale(k, k); c.translate(-x0, -y0);
    drawWall(c, { x0, y0, x1: x0 + w / k, y1: y0 + h / k }, phase);
    for (const [i, x, y, more = {}] of windows) { const p = CAST[i], n = i * 1.7; drawWindow(c, x, y, { light: clamp(0.54 + 0.05 * Math.sin(n) + 0.01 * Math.sin(t * 2.2 + n)), phone: 0.9 + 0.08 * Math.sin(t * 5 + n), who: p.who, things: p.things, curtain: 2 + (i % 2), sway: t * 0.7 + n, breathe: Math.sin(t * 1.9 + n), wall: i, ...more }); }
    draw?.(c);
    for (const [i, x, y, more = {}] of windows) { if (more.card === null) continue; const p = CAST[i], words = more.card ?? p.text; slip(c, { to: p.to, text: typed(words, (more.t ?? t) + i * 1.9), x: x + (more.dx ?? -64), y: y + (more.dy ?? 172), size: more.letters ?? size, rot: -0.02 + (i % 3) * 0.012, caret: caret(t, i), min: 90 }); }
  });
}

/** Your own window sill. */
export function sill(c, w, h, high) {
  c.fillStyle = linear(c, 0, h - high - 26, 0, h - high, [[0, "rgba(5,8,34,0)"], [1, "rgba(5,8,34,.45)"]]); c.fillRect(0, h - high - 26, w, 26);
  c.fillStyle = linear(c, 0, h - high, 0, h, [[0, "#8a91de"], [0.08, "#4c54b0"], [1, "#272e7c"]]); c.fillRect(0, h - high, w, high);
}
export { CAST, WIN, clamp, eio, seg, slip, soft, save };
