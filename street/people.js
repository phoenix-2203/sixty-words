// People in profile, seen against the light of their room. Each one is different, none is anybody. The face looks to the left.
import { P, alpha, glow, linear, radial, save, rr } from "./kit.js";
const HEAD = "M-20 -140 C-33 -136 -41 -123 -41 -108 C-41 -104 -39.5 -102 -40 -99 C-41.5 -94 -50 -87 -54 -81.5 C-56 -78 -52 -75.6 -46.5 -75.4 C-46.5 -72.6 -47.6 -71 -49.4 -69 C-50.8 -67 -48.6 -65.4 -45.6 -64.8 C-48.4 -63.8 -49.6 -60.6 -46.8 -58.4 C-44.4 -57 -43 -56 -43.2 -53 C-44.2 -46.6 -42.4 -41.4 -35 -40.2 C-26 -38.8 -15 -40.4 -8 -46 L16 -52 C34 -66 42 -92 37 -116 C32 -139 12 -152 -5 -150 C-12 -149.4 -16 -145 -20 -140Z";
const NECK = "M-21 -50 C-17 -36 -18 -24 -30 -10 L-20 24 L44 24 L40 -8 C24 -24 19 -42 20 -66Z";
const BODY = { // shoulders and back, sitting
  a: "M-28 -14 C-46 -8 -64 2 -71 26 C-78 54 -80 104 -82 170 L102 170 C104 110 102 52 86 20 C74 -2 54 -8 38 -12 C24 -4 -8 -4 -28 -14Z",
  b: "M-26 -16 C-42 -8 -56 0 -62 24 C-70 56 -74 104 -74 170 L90 170 C92 112 92 58 78 26 C68 4 50 -6 36 -12 C22 -2 -8 -4 -26 -16Z",
};
const ARM = "M-66 176 C-70 150 -72 126 -80 102 C-86 88 -92 78 -93 70 C-90 62 -76 58 -70 66 C-58 82 -42 92 -32 112 C-22 134 -18 156 -16 176Z";
const PALM = "M-92 36 C-84 34 -76 42 -73 54 C-70 66 -74 76 -82 78 C-92 78 -98 70 -99 58 C-100 48 -98 38 -92 36Z";
const THUMB = "M-86 60 C-92 50 -93 38 -90 29 C-88 23 -81 24 -82 31 C-83 39 -80 46 -75 54 C-74 62 -81 66 -86 60Z";
const bumps = (cx, cy, r, n, k) => { let d = ""; for (let i = 0; i <= n; i += 1) { const a = (i / n) * Math.PI * 2, b = ((i - 0.5) / n) * Math.PI * 2; const p = [cx + Math.cos(a) * r, cy + Math.sin(a) * r], q = [cx + Math.cos(b) * (r + k), cy + Math.sin(b) * (r + k)]; d += i ? ` Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}` : `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`; } return `${d}Z`; };
const HAIR = {
  afro: [bumps(18, -121, 46, 15, 8)],
  bun: ["M-22 -141 C-26 -128 -12 -124 2 -116 C10 -108 8 -92 12 -82 C18 -74 28 -72 33 -82 C46 -104 42 -134 24 -148 C10 -158 -14 -156 -22 -141Z", bumps(40, -148, 15, 9, 3)],
  fade: ["M-23 -138 C-24 -128 -8 -126 6 -118 C13 -110 11 -98 16 -90 C24 -86 32 -88 36 -98 C44 -122 32 -146 12 -153 C-4 -158 -18 -152 -23 -138Z"],
  long: ["M-24 -139 C-28 -124 -10 -122 0 -110 C6 -100 2 -84 6 -66 C10 -40 4 -18 10 6 C22 16 44 14 52 0 C56 -24 46 -48 46 -76 C50 -112 46 -140 22 -152 C4 -160 -18 -154 -24 -139Z"],
  braids: ["M-22 -140 C-26 -128 -8 -124 2 -114 C10 -104 8 -90 14 -78 L40 -74 C46 -104 44 -136 24 -149 C8 -158 -16 -154 -22 -140Z", ...[[6, -92, 0, 2], [13, -88, 9, 16], [20, -86, 19, 24], [27, -88, 29, 20], [34, -94, 39, 8]].map(([x, y, u, v]) => `M${x - 5} ${y} C${x - 7} ${y + 40} ${u - 6} ${v - 40} ${u - 5} ${v} C${u - 5} ${v + 7} ${u + 5} ${v + 7} ${u + 5} ${v} C${u + 5} ${v - 40} ${x + 6} ${y + 40} ${x + 6} ${y}Z`)],
  wrap: ["M-27 -130 C-34 -150 -18 -176 10 -178 C40 -180 58 -158 54 -132 C52 -112 44 -96 34 -88 C26 -100 6 -116 -27 -130Z", "M40 -168 C58 -190 80 -178 72 -162 C66 -150 52 -150 46 -154Z"],
  cap: ["M-26 -132 C-26 -152 -6 -162 12 -158 C34 -152 44 -132 40 -112 L30 -104 C12 -118 -8 -124 -26 -128Z", "M-22 -138 C-44 -138 -62 -132 -70 -124 C-66 -120 -44 -124 -22 -126Z"],
  bald: [],
  bob: ["M-23 -140 C-27 -126 -10 -122 0 -112 C6 -104 0 -84 -2 -66 C2 -52 24 -46 40 -58 C50 -84 50 -132 26 -149 C8 -159 -17 -155 -23 -140Z"],
  hijab: ["M-26 -142 C-36 -134 -30 -122 -28 -108 C-27 -92 -32 -70 -38 -50 C-42 -40 -40 -30 -46 -14 C-52 4 -40 16 -14 22 C20 28 60 18 66 0 C52 -18 46 -40 46 -72 C52 -112 44 -142 20 -154 C2 -162 -18 -158 -26 -142Z"],
};
const BEARD = "M-46.6 -58 C-44 -56.8 -43 -56 -43.2 -53 C-46 -46 -44 -36 -34 -33 C-20 -30 -4 -38 6 -54 L4 -74 C-2 -66 -10 -60 -20 -60 C-32 -60 -38 -62 -46.6 -58Z";
/**
 * who: { hair, body, skin, cloth, tilt (looking down), beard, glasses }, phone: 0 to 1, how much light comes from it
 * lift: 0 reading, 1 head up
 */
export function person(c, { hair = "fade", body = "a", skin = "#232558", hairTone = "#12163f", cloth = "#2c3176", tilt = 13, beard = false, glasses = false }, { phone = 1, lift = 0, rim = "#ffd9a0", rimA = 0.5, breathe = 0, arm = true } = {}) {
  const bodyPath = P(BODY[body]);
  const lit = (path, strength) => { if (strength <= 0) return; save(c, () => { c.clip(path); glow(c, -92, 22, 120, "#cfe0ff", 0.62 * strength); glow(c, -84, -10, 74, "#eaf1ff", 0.38 * strength); }); };
  const edge = (path, w = 3) => save(c, () => { c.clip(path); c.translate(-w * 0.45, w * 0.3); c.strokeStyle = alpha(rim, rimA); c.lineWidth = w; c.lineJoin = "round"; c.stroke(path); });
  save(c, () => {
    c.translate(0, breathe * 1.3);
    c.fillStyle = skin; c.fill(P(NECK));
    save(c, () => { c.clip(P(NECK)); c.fillStyle = linear(c, 0, -66, 0, -20, [[0, "rgba(8,10,40,.55)"], [1, "rgba(8,10,40,0)"]]); c.fillRect(-60, -70, 120, 60); });
    lit(P(NECK), phone * 0.7);
    c.fillStyle = linear(c, -80, 0, 100, 160, [[0, cloth], [1, "#151a4c"]]); c.fill(bodyPath); edge(bodyPath, 4); lit(bodyPath, phone);
    // the head turns on the neck
    save(c, () => {
      c.translate(4, -46); c.rotate(((-tilt * (1 - lift) + 3 * lift) * Math.PI) / 180); c.translate(-4, 46);
      const head = P(HEAD); c.fillStyle = skin; c.fill(head); lit(head, phone);
      if (beard) { c.fillStyle = hairTone; c.fill(P(BEARD)); save(c, () => { c.clip(P(BEARD)); glow(c, -80, -20, 60, "#cfe0ff", 0.3 * phone); }); }
      for (const d of HAIR[hair]) { const h = P(d); c.fillStyle = hair === "hijab" || hair === "wrap" || hair === "cap" ? linear(c, -30, -150, 50, -60, [[0, cloth], [1, "#1a1f57"]]) : hairTone; c.fill(h); edge(h, 3.4); save(c, () => { c.clip(h); glow(c, -84, -30, 92, "#cfe0ff", 0.26 * phone); }); }
      if (!HAIR[hair].length) edge(head, 3.2);
      // an ear, and the eye looks at the light
      if (!["afro", "long", "bob", "hijab"].includes(hair)) { c.fillStyle = "rgba(10,12,46,.55)"; c.fill(P("M2 -96 C8 -102 15 -96 12 -86 C10 -79 3 -78 2 -84Z")); }
      c.strokeStyle = "rgba(9,11,42,.9)"; c.lineWidth = 2.1; c.lineCap = "round"; c.stroke(P(lift > 0.5 ? "M-37 -98 C-35 -100 -32 -100.4 -29.4 -99" : "M-37 -95.6 C-35 -93.6 -32 -93.4 -29 -95")); c.lineWidth = 1.9; c.stroke(P("M-38.6 -106.4 C-35 -109 -30 -109 -26 -107"));
      if (glasses) { c.strokeStyle = "rgba(226,234,255,.75)"; c.lineWidth = 1.9; c.beginPath(); c.ellipse(-33.4, -96, 7.6, 8.4, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(-25.8, -97); c.lineTo(3, -95); c.stroke(); }
    });
    if (arm) {
      // the phone, seen from behind, and the hand that holds it. Its light falls on the face
      const sleeve = P(ARM); c.fillStyle = linear(c, -90, 50, -30, 170, [[0, cloth], [1, "#181d54"]]); c.fill(sleeve); save(c, () => { c.clip(sleeve); glow(c, -84, 26, 76, "#cfe0ff", 0.5 * phone); }); c.strokeStyle = "rgba(9,11,44,.35)"; c.lineWidth = 2; c.stroke(sleeve);
      const hand = (path) => { c.fillStyle = skin; c.fill(path); save(c, () => { c.clip(path); glow(c, -78, 26, 44, "#dfeaff", 0.5 * phone); }); };
      hand(P(PALM));
      save(c, () => { c.translate(-96, 30); c.rotate(-0.34); c.fillStyle = "#0a0e33"; rr(c, -8, -32, 12, 62, 5); c.fill(); if (phone > 0.02) { c.fillStyle = alpha("#eef4ff", 0.95 * phone); rr(c, 2.6, -28, 3, 54, 1.5); c.fill(); } for (let i = 0; i < 4; i += 1) { c.fillStyle = skin; rr(c, -13.5 + i * 0.7, 0 + i * 7.4, 13.5, 6.6, 3.3); c.fill(); c.strokeStyle = "rgba(9,11,44,.45)"; c.lineWidth = 0.8; c.stroke(); } });
      hand(P(THUMB));
      if (phone > 0.02) glow(c, -86, 6, 120, "#bcd2ff", 0.2 * phone);
    }
  });
}
/** The same person as one dark shape, for a shadow on a curtain. */
export function shape(c, { hair = "fade", body = "b", tilt = 12 } = {}, { lift = 0 } = {}) {
  c.fill(P(NECK)); c.fill(P(BODY[body]));
  save(c, () => { c.translate(4, -46); c.rotate(((-tilt * (1 - lift) + 3 * lift) * Math.PI) / 180); c.translate(-4, 46); c.fill(P(HEAD)); for (const d of HAIR[hair]) c.fill(P(d)); });
}
export const CAST = [
  { to: "Aunty", text: "hey, i know it's been", who: { hair: "afro", cloth: "#4a2f6e", tilt: 15 }, things: [] },
  { to: "Coach", text: "i never said thank you", who: { hair: "fade", body: "a", beard: true, cloth: "#274a78", tilt: 12 }, things: [["ball", 0.1, 1]] },
  { to: "Boss", text: "i can't work on saturday", who: { hair: "bun", body: "b", glasses: true, cloth: "#5a2f5e", tilt: 14 }, things: [["plant", 0.1, 0.9]] },
  { to: "Mum", text: "sorry i shouted", who: { hair: "cap", body: "a", cloth: "#3b3f8c", tilt: 17 }, things: [["mug", 0.12, 1.1]] },
  { to: "Ada", text: "how are you", who: { hair: "braids", body: "b", cloth: "#274f6e", tilt: 11 }, things: [["cat", 0.1, 0.95]] },
  { to: "Grandma", text: "how do you make the soup?", who: { hair: "hijab", body: "b", cloth: "#3d3a86", tilt: 12 }, things: [["plant", 0.1, 0.9]] },
  { to: "Cousin", text: "can i have my money back?", who: { hair: "wrap", body: "b", cloth: "#6a3560", tilt: 12 }, things: [["books", 0.06, 0.9]] },
  { to: "Mr Bello", text: "you were right about me", who: { hair: "bald", body: "a", glasses: true, beard: true, cloth: "#2c3176", tilt: 13 }, things: [["lamp", 0.12, 0.9]] },
  { to: "Dad", text: "i got the job", who: { hair: "bob", body: "b", cloth: "#4a2f6e", tilt: 10 }, things: [["mug", 0.14, 1]] },
  { to: "Kemi", text: "are you still angry?", who: { hair: "long", body: "b", cloth: "#274a78", tilt: 15 }, things: [["books", 0.05, 1]] },
  { to: "Sam", text: "happy birthday (3 weeks late)", who: { hair: "fade", body: "a", cloth: "#5a2f5e", tilt: 12 }, things: [["mug", 0.12, 1]] },
  { to: "Tunde", text: "i still have your bike", who: { hair: "afro", body: "b", glasses: true, cloth: "#2c3176", tilt: 11 }, things: [["books", 0.05, 1]] },
];
