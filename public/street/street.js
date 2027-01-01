// The view from your desk: a house full of people who don't send it, his little computer on your window sill,
// and the lit window of the person that your message is for.
//
// It is only a picture. Everything that it shows is also written on the page, so it is hidden from screen readers,
// and if it can't be drawn, nothing is missing. It rests when nobody looks, and it stands still if you want less movement.

import { house, sill, computer, theirs, slip, clamp, save, soft } from "./scene.js";

const A_SECOND = 24; // pictures
const EVENING = 0.83, NIGHT = 0.985; // the light of the street, from his first word to his last
const PITCH = 312; // from one window to the next
const GUESTS = [4, 0, 1, 9, 6, 3, 7, 2, 10, 5, 11, 8]; // who lives where

/** Goes a part of the way to where it should be. quick: how much of it in a second */
const nears = (now, goal, quick, seconds) => (Math.abs(goal - now) < 0.001 ? goal : goal + (now - goal) * Math.exp(-quick * seconds));

export class Street {
  #now = { left: 60, light: 1, phone: 0, x: 0, y: 0, lift: 0, card: 0 };
  #goal = { ...this.#now };
  #part = "";
  #mood = "open";
  #until = 0; // a mood that passes
  #card = null;
  #home = true;
  #last = 0;
  #seen = true;
  #t = 3.2; // seconds on the street's own clock. It begins when everybody has typed something already

  constructor(place, { still = false } = {}) {
    this.place = place;
    this.still = still;
    this.canvas = place.querySelector("canvas");
    new ResizeObserver(() => this.#wake()).observe(place);
    new IntersectionObserver(([{ isIntersecting }]) => { this.#seen = isIntersecting; this.#wake(); }).observe(place);
    document.addEventListener("visibilitychange", () => this.#wake());
    document.fonts?.ready.then(() => this.#wake());
  }

  show(part) { this.#part = part; this.#wake(); }

  /** A new friend, and a new evening. */
  begins() { this.off(false); this.rings(false); this.says(null); this.feels("open"); }

  /** His words: a dot goes out for each one that he says. */
  words(left, { at = false } = {}) { this.#goal.left = left; if (at) this.#now.left = left; this.#wake(); }

  /** open, happy, reads, no, closed. lasts: in milliseconds, or until the next one */
  feels(mood, lasts = 0) { this.#mood = mood; this.#until = lasts ? this.#t + lasts / 1000 : 0; this.#wake(); }

  /** Where he looks: -1 to 1, to the side and down. */
  looks(x, y) { Object.assign(this.#goal, { x, y }); this.#wake(); }

  /** His computer is off. */
  off(is = true) { this.#goal.light = is ? 0 : 1; this.#wake(); }

  /** Somebody is at the window across the street. On a serious day there is nobody. */
  home(is) { this.#home = is; this.#wake(); }

  /** Their phone lights up. */
  rings(is = true) { this.#goal.phone = is ? 1 : 0; this.#goal.lift = is ? 0.5 : 0; this.#wake(); }

  /** What you are afraid that they say, next to their window. */
  says(card) { if (card) this.#card = card; this.#goal.card = card ? 1 : 0; this.#wake(); }

  #wake() {
    cancelAnimationFrame(this.frame);
    this.#last = performance.now();
    let drawn = -Infinity;
    const tick = (time) => {
      if (time - drawn >= 1000 / A_SECOND - 4) {
        const seconds = Math.min(0.1, (time - this.#last) / 1000);
        this.#last = drawn = time;
        this.#step(this.still ? 9 : seconds);
        this.#draw();
      }
      if (!this.still && this.#seen && !document.hidden) this.frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
  }

  #step(seconds) {
    if (!this.still) this.#t += seconds;
    if (this.#until && this.#t > this.#until) { this.#until = 0; this.#mood = "open"; }
    const quick = { left: 7, light: 2.2, phone: 3, x: 9, y: 9, lift: 3, card: 8 };
    for (const key of Object.keys(quick)) this.#now[key] = nears(this.#now[key], this.#goal[key], quick[key], seconds);
  }

  #draw() {
    const { clientWidth: w, clientHeight: h } = this.place;
    if (!w || !h) return;
    const sharp = Math.min(2, devicePixelRatio || 1), c = this.canvas.getContext("2d");
    if (this.canvas.width !== Math.round(w * sharp) || this.canvas.height !== Math.round(h * sharp)) Object.assign(this.canvas, { width: Math.round(w * sharp), height: Math.round(h * sharp) });
    c.setTransform(sharp, 0, 0, sharp, 0, 0);
    (this.#part === "first" ? this.#street(c, w, h) : this.#room(c, w, h));
  }

  /** The first page: the whole house. Nobody sends anything. */
  #street(c, w, h) {
    const wide = w >= 900, ledge = wide ? 14 : 10;
    const high = wide ? h * 0.76 : Number.parseFloat(getComputedStyle(this.place).getPropertyValue("--windows")) - ledge;
    const k = high / 318, free = Math.min(740, w * 0.5) / k, all = w / k;
    const windows = [], more = wide ? { letters: 23, dy: 186, dx: -44 } : {};
    const each = (x, n) => { if (x > -300 && x < all + 60) windows.push([GUESTS[n % GUESTS.length], x, 0, more]); };
    for (let n = 0; n < 6; n += 1) for (const side of [-1, 1]) { // from the middle to both sides
      const at = (wide ? free / 2 + 40 : PITCH / 2 - 125) + n * PITCH;
      each(all / 2 + (side < 0 ? -at - 250 : at), n * 2 + (side < 0 ? 0 : 1));
    }
    house(c, { w, h, k, y0: WINDOW_FOOT - (h - ledge) / k, t: this.#t, phase: EVENING, windows });
    sill(c, w, h, ledge);
  }

  /** A visit: his computer on your sill, and their window across the street. */
  #room(c, w, h) {
    const { left, light, phone, x, y, lift, card } = this.#now, t = this.#t, tall = h > w * 0.8, band = !tall && w >= 900;
    const ledge = tall ? Math.max(70, h * 0.12) : band ? 18 : 30, top = band || h < 180 ? 8 : 36; // above: where you are
    const k = tall ? Math.min(w / 640, h / 900) : (h - ledge - top) / 312;
    const phase = EVENING + (NIGHT - EVENING) * (1 - left / 60);
    const at = tall ? [(w * 0.56) / k, 0] : [(w * (band ? 0.6 : 0.76)) / k - 125, 0], y0 = tall ? (-h * 0.13) / k : WINDOW_FOOT - (h - ledge) / k;
    house(c, { w, h, k, y0, t, phase, draw: (c) => theirs(c, ...at, { light: 0.62, phone, lift, sway: t * 0.7, breathe: Math.sin(t * 1.9), who: this.#home }) });
    sill(c, w, h, ledge);
    const size = tall ? Math.min(w * 0.62, h * 0.52) / 660 : (h - ledge - top) / 500;
    save(c, () => {
      c.translate(w * (tall ? 0.42 : band ? 0.42 : 0.31), h - ledge * (tall ? 0.62 : 0.5)); c.scale(size, size);
      const reads = this.#mood === "reads", no = this.#mood === "no";
      const line = (t * 0.9) % 1; // he reads from the left to the right, line by line
      computer(c, {
        left: Math.round(left), light: soft(clamp(light)), mood: ["happy", "closed"].includes(this.#mood) ? this.#mood : "open",
        look: reads ? [-0.9 + 1.8 * line, 0.55] : no ? [0, 0] : [x + 0.1 * Math.sin(t * 0.6), y + 0.06 * Math.sin(t * 0.9)],
        blink: this.still ? 0 : clamp(1 - Math.abs(((t + 1.3) % 4.1) - 0.09) / 0.09), shake: no ? Math.sin(t * 13) * clamp((this.#until - t) / 0.5) : 0,
      });
    });
    if (card > 0.01 && this.#card) { // what they might say comes out of their window
      const font = tall ? 21 : 14.5, wide = Math.min(w - 20, this.#card.text.length * font * 0.5 + font * 2.4);
      save(c, () => { c.globalAlpha = card; slip(c, { ...this.#card, x: Math.min(w - wide - 10, at[0] * k - (tall ? 60 : 50)), y: (at[1] - y0) * k + 150 * k + 14 * (1 - card), size: font, rot: -0.02, reply: true }); });
    }
  }
}
const WINDOW_FOOT = 280 + 34; // the ledge under a window, in the units of the house
