// What the view is made of. Every function draws one thing at one moment, and keeps nothing.
// The house and its people are the ones from the film (house.js, people.js).

import { CAST, WIN, drawWall, drawWindow, slip } from "./house.js";
import { person, shape } from "./people.js";
import { P, alpha, clamp, glow, lerp, linear, mix, radial, rr, save, soft } from "./kit.js";

// ---- the house of unsent messages ----

/** Who lives where, from the middle to both sides. */
const GUESTS = [4, 0, 1, 9, 6, 3, 7, 2, 10, 5, 11, 8];
export const guest = (n) => GUESTS[n % GUESTS.length];

export const wall = (c, { w, h, k, y0, phase }) => drawWall(c, { x0: 0, y0, x1: w / k, y1: y0 + h / k }, phase);

/** A window with somebody in it, in two layers. They sit between them, so only they have to move. */
const room = (i) => ({ light: 0.54 + 0.05 * Math.sin(i * 1.7), curtain: 2 + (i % 2), wall: i, things: CAST[i].things });
export const behindThem = (c, i, x) => drawWindow(c, x, 0, room(i), "room");
export const beforeThem = (c, i, x) => drawWindow(c, x, 0, room(i), "front");
/** Somebody who looks at the phone, or up from it. */
export function guestIn(c, i, up) {
  c.translate(0.63 * WIN.w, WIN.h + 2); c.scale(0.92, 0.92); c.translate(0, -76);
  person(c, CAST[i].who, { phone: 0.92, lift: up ? 0.55 : 0, rim: "#ffd29a", rimA: 0.43 });
}

/** They type it, look at it, and delete it. */
function typed(words, t) {
  const goes = words.length / 11, stays = goes + 2.6, s = t % (stays + words.length / 26 + 1.1);
  const text = s < goes ? words.slice(0, Math.floor(s * 11)) : s < stays ? words : words.slice(0, Math.max(0, words.length - Math.floor((s - stays) * 26)));
  return { text, up: s > stays - 0.5 };
}
export const looksUp = (i, t) => typed(CAST[i].text, t + i * 1.9).up;
export function card(c, i, x, t, { letters = 27, dx = -64, dy = 172 } = {}) {
  const caret = Math.floor((t + i * 0.37) / 0.53) % 2 === 0 ? 1 : 0;
  slip(c, { to: CAST[i].to, text: typed(CAST[i].text, t + i * 1.9).text, x: x + dx, y: dy, size: letters, rot: -0.02 + (i % 3) * 0.012, caret, min: 90 });
}

// ---- their window ----

/** They are home, and that is all that we know: a shadow on the curtain. */
export const theirRoom = (c, x, light) => {
  drawWindow(c, x, 0, { light, curtain: 0, wall: 4 }, "room");
  save(c, () => { c.translate(x, 0); rr(c, 0, 0, WIN.w, WIN.h, 4); c.clip(); c.fillStyle = alpha(mix("#2a2f74", "#ffd9a0", clamp(light * 1.5)), 0.55); c.fillRect(0, WIN.h * 0.18, WIN.w, WIN.h); });
};
/** Only the soft shadow is drawn: the shape itself lies outside of the picture. */
export function theirShadow(c, lift) {
  const far = 4000, zoom = c.getTransform().a;
  c.shadowColor = "rgba(112,55,76,.72)"; c.shadowBlur = 9 * zoom; c.shadowOffsetX = far * zoom; c.fillStyle = "#000";
  c.translate(WIN.w * 0.56 - far, WIN.h - 76);
  shape(c, { hair: "fade", body: "b", tilt: 9 }, { lift });
}
/** The white light of a phone behind the curtain. */
export function theirPhone(c, x, bright) {
  save(c, () => { c.translate(x, 0); rr(c, 0, 0, WIN.w, WIN.h, 4); c.clip(); glow(c, WIN.w * 0.43, WIN.h * 0.72, 120, "#eaf2ff", 0.95 * bright); glow(c, WIN.w * 0.43, WIN.h * 0.64, 210, "#cfe0ff", 0.5 * bright); });
}
/** The cloth hangs in folds, with a gap where the two sides meet. On the ledge there are flowers, because it is somebody's home. */
export function theirCurtain(c, x, light) {
  const { w, h } = WIN, top = h * 0.18;
  save(c, () => {
    c.translate(x, 0); rr(c, 0, 0, w, h, 4); c.clip();
    for (let i = 0; i < 20; i += 1) { const at = i * (w / 20) + 1.6 * Math.sin(i * 0.9); c.fillStyle = linear(c, at, 0, at + w / 20, 0, [[0, "rgba(60,20,60,.26)"], [0.45, "rgba(255,255,255,.15)"], [1, "rgba(60,20,60,.05)"]]); c.fillRect(at, top, w / 20 + 0.6, h); }
    c.fillStyle = "rgba(50,16,56,.30)"; c.fill(P(`M${w * 0.5 - 2} ${top} L${w * 0.5 + 2} ${top} L${w * 0.5 + 7} ${h} L${w * 0.5 - 1} ${h}Z`));
  });
  drawWindow(c, x, 0, { light, curtain: 0 }, "front");
  save(c, () => {
    c.translate(x + w * 0.5, h + 11);
    for (let i = 0; i < 9; i += 1) save(c, () => { // leaves, and on every second stem a flower
      const high = 26 + ((i * 7) % 4) * 7;
      c.translate(-64 + i * 16, -20); c.rotate((i - 4) * 0.07);
      c.fillStyle = i % 2 ? "#2f6a6b" : "#3d8579"; c.fill(P("M0 0 C-9 -12 -6 -30 0 -38 C6 -30 9 -12 0 0Z"));
      if (i % 2 === 0) return;
      c.fillStyle = i % 4 === 1 ? "#ff8f7a" : "#ffd27a"; for (let petal = 0; petal < 5; petal += 1) { const turn = (petal / 5) * 6.283; c.beginPath(); c.arc(Math.cos(turn) * 5.4, -high - 8 + Math.sin(turn) * 5.4, 4.6, 0, 7); c.fill(); }
      c.fillStyle = "#7a2f4c"; c.beginPath(); c.arc(0, -high - 8, 3.1, 0, 7); c.fill();
    });
    c.fillStyle = linear(c, 0, -24, 0, 2, [[0, "#8d5470"], [1, "#56305c"]]); rr(c, -78, -24, 156, 26, 4); c.fill();
  });
}

// ---- your own window sill, and his computer on it. (0, 0) is the middle of its foot, and it is 660 wide ----

export function sill(c, w, h, high) {
  c.fillStyle = linear(c, 0, h - high - 26, 0, h - high, [[0, "rgba(5,8,34,0)"], [1, "rgba(5,8,34,.45)"]]); c.fillRect(0, h - high - 26, w, 26);
  c.fillStyle = linear(c, 0, h - high, 0, h, [[0, "#8a91de"], [0.08, "#4c54b0"], [1, "#272e7c"]]); c.fillRect(0, h - high, w, high);
}

/** How much light his screen has: the fewer words, the less. */
const warmth = (left, light) => light * lerp(0.3, 1, (left / 60) ** 0.75);
const SCREEN = [-284, -198, 568, 348, 46];
const SHINE = P("M-284 -198 L-60 -198 L-230 150 L-284 150Z");

export const itsGlow = (c, left, light) => glow(c, 0, -290, 640, "#ff9d55", 0.5 * warmth(left, light));
export function itsBody(c) {
  c.fillStyle = "rgba(4,6,30,.5)"; c.beginPath(); c.ellipse(0, -2, 300, 16, 0, 0, 7); c.fill();
  c.translate(0, -272);
  c.fillStyle = "#1a2060"; rr(c, -130, 214, 260, 56, 10); c.fill(); c.fillStyle = "#2a3183"; rr(c, -176, 246, 352, 26, 9); c.fill();
  c.fillStyle = linear(c, -330, -240, 330, 240, [[0, "#6a72d2"], [0.3, "#454da8"], [1, "#272e7c"]]); rr(c, -330, -240, 660, 464, 74); c.fill(); c.strokeStyle = "rgba(200,206,255,.5)"; c.lineWidth = 4; rr(c, -327, -237, 654, 458, 72); c.stroke();
  for (let i = 0; i < 6; i += 1) { c.fillStyle = "rgba(8,11,48,.75)"; rr(c, -284 + i * 22, 176, 10, 24, 4); c.fill(); }
  c.fillStyle = "#0a0e36"; rr(c, ...SCREEN); c.fill();
}
/**
 * His screen: two eyes, and a dot of ink for each of his sixty words that is left.
 * light: 0 to 1. mood: open, happy, closed, reads or no. look: where his eyes go, from -1 to 1. shake: -1 to 1
 */
export function itsFace(c, { left, light, mood, look: [x, y], blink, shake }) {
  c.translate(0, -272);
  c.fillStyle = alpha("#7ef0b2", light > 0 ? 0.25 + 0.7 * light : 0.12); c.beginPath(); c.arc(262, 188, 10, 0, 7); c.fill();
  rr(c, ...SCREEN); c.clip();
  if (light <= 0) { c.fillStyle = "rgba(255,255,255,.05)"; c.fill(SHINE); return; }
  const warm = warmth(left, light);
  c.globalAlpha = light;
  c.fillStyle = radial(c, 0, -60, 430, [[0, mix("#8a4a50", "#ffe3b0", warm)], [0.6, mix("#6a3552", "#f7b070", warm)], [1, mix("#3d2350", "#b9665c", warm)]]); c.fillRect(...SCREEN.slice(0, 4));
  c.strokeStyle = "#1a1146"; c.lineCap = "round"; c.lineWidth = 15;
  for (const side of [-1, 1]) save(c, () => {
    c.translate(side * 74 + x * 20 + shake * 26, -78 + y * 14);
    if (mood === "happy") { c.beginPath(); c.arc(0, 16, 27, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); return; }
    if (mood === "closed") { c.beginPath(); c.arc(0, -14, 27, Math.PI * 0.15, Math.PI * 0.85); c.stroke(); return; }
    c.scale(1, Math.max(0.1, 1 - blink));
    c.fillStyle = "#1a1146"; c.beginPath(); c.ellipse(0, 0, 21, 31, 0, 0, 7); c.fill();
    c.fillStyle = "rgba(255,246,226,.85)"; c.beginPath(); c.arc(7 + x * 5, -12 + y * 8, 6.5, 0, 7); c.fill();
  });
  for (let i = 0; i < 60; i += 1) {
    const there = i >= 60 - left;
    c.fillStyle = there ? "#1a1146" : "rgba(26,17,70,.13)"; c.beginPath(); c.arc(-243 + (i % 20) * 25.6, 36 + Math.floor(i / 20) * 36, there ? 9 : 5, 0, 7); c.fill();
  }
  c.fillStyle = "rgba(255,255,255,.10)"; c.fill(SHINE);
}
export { WIN, clamp, save, slip, soft };
