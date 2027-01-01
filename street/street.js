// The view from your desk: a house full of people who don't send it, his little computer on your window sill,
// and the lit window of the person that your message is for.
//
// It is only a picture. Everything that it shows is also written on the page, so it is hidden from screen readers,
// and if it can't be drawn, nothing is missing. It rests when nobody looks, and it stands still if you want less movement.

import { WIN, beforeThem, behindThem, card, clamp, guest, guestIn, itsBody, itsFace, itsGlow, looksUp, save, sill, slip, soft, theirCurtain, theirPhone, theirRoom, theirShadow, wall } from "./scene.js";

const [CALM, LIVELY] = [12, 24]; // pictures in a second: while nothing happens, and while something does
const [EVENING, NIGHT] = [0.83, 0.985]; // the light of the street, from his first word to his last
const PITCH = 312; // from one window to the next, in the units of the house
const WINDOW_FOOT = 314; // and how far it is from the top of a window to the foot of its ledge
/** How quickly each thing gets to where it should be. */
const QUICK = { left: 7, light: 3, phone: 3, x: 10, y: 10, lift: 3, card: 8, home: 3 };
const FRESH = { left: 60, light: 1, phone: 0, x: 0, y: 0, lift: 0, card: 0, home: 1 };

export class Street {
  #now = { ...FRESH };
  #goal = { ...FRESH };
  #part = "first";
  #mood = "open";
  #then = null; // what happens after a mood that passes: [when, what]
  #card = null;
  #t = 3.2; // seconds on the street's own clock. It begins when everybody has typed something already
  #last = 0;
  #seen = true;
  #kept = new Map();
  #before = ""; // what the last picture looked like, apart from the parts that always move

  constructor(place, { still = false } = {}) {
    Object.assign(this, { place, still, canvas: place.querySelector("canvas") });
    new ResizeObserver(() => this.#wake()).observe(place);
    new IntersectionObserver(([{ isIntersecting }]) => { this.#seen = isIntersecting; this.#wake(); }).observe(place);
    document.addEventListener("visibilitychange", () => this.#wake());
    document.fonts?.ready.then(() => this.#wake());
  }

  // ---- what happens on the page ----

  show(part) {
    if (this.#part === "first" && part === "talk") this.#now.light = 0; // you have told him something, and he wakes up
    this.#part = part;
    this.#wake();
  }

  /** A new friend, and a new evening. */
  begins() { Object.assign(this.#goal, FRESH); this.#now.left = 60; this.feels("open"); }

  /** His words: a dot goes out for each one that he says. */
  words(left) { this.#goal.left = left; this.#wake(); }

  /** open, happy, reads, no or closed. ms: how long, and what then. Without it, until the next one */
  feels(mood, ms = 0, then = () => { this.#mood = "open"; }) {
    this.#mood = mood;
    this.#then = ms ? [this.#t + ms / 1000, then] : null;
    if (this.still && ms) this.#then = (then(), null);
    this.#wake();
  }

  /** Where he looks, from -1 to 1: to the side, and down. */
  looks(x = 0, y = 0) { Object.assign(this.#goal, { x, y }); this.#wake(); }

  /** He closes his eyes, and his computer goes dark. atOnce: he has never been here */
  off(atOnce = false) {
    if (atOnce) this.#goal.light = this.#now.light = 0;
    else this.feels("closed", 900, () => { this.#goal.light = 0; });
    this.#wake();
  }

  /** Is somebody at the window? Not on a serious day, and not if they are afraid of that person. */
  home(is) { this.#goal.home = is ? 1 : 0; this.#wake(); }

  /** Their phone lights up. */
  rings() { Object.assign(this.#goal, { phone: 1, lift: 0.5 }); this.#wake(); }

  /** What you are afraid that they say, next to their window: { to, text } */
  says(card) { this.#card = card ?? this.#card; this.#goal.card = card ? 1 : 0; this.#wake(); }

  // ---- drawing it ----

  #wake() {
    cancelAnimationFrame(this.frame);
    this.#last = performance.now();
    let drawn = -Infinity;
    const tick = (time) => {
      if (time - drawn >= 1000 / (this.#isLively ? LIVELY : CALM) - 4) {
        this.#moves(this.still ? 99 : Math.min(0.1, Math.max(0, time - this.#last) / 1000));
        this.#last = drawn = time;
        this.#draw();
      }
      if (!this.still && this.#seen && !document.hidden) this.frame = requestAnimationFrame(tick);
    };
    this.frame = requestAnimationFrame(tick);
  }

  /** He blinks, reads, shakes his head, or something is on its way. In the house they only type, and that is slow. */
  get #isLively() {
    return this.#part !== "first" && (this.#mood !== "open" || this.#blink > -1 || Object.keys(QUICK).some((key) => this.#now[key] !== this.#goal[key]));
  }

  /** 1 if his eyes are closed, 0 and less if they are open. */
  get #blink() {
    return 1 - Math.abs(((this.#t + 1.3) % 4.1) - 0.15) / 0.09;
  }

  #moves(seconds) {
    if (!this.still) this.#t += seconds;
    if (this.#then && this.#t > this.#then[0]) {
      const [, then] = this.#then;
      this.#then = null;
      then();
    }
    for (const [key, quick] of Object.entries(QUICK)) {
      const [now, goal] = [this.#now[key], this.#goal[key]];
      this.#now[key] = Math.abs(goal - now) < 0.002 ? goal : goal + (now - goal) * Math.exp(-quick * seconds);
    }
  }

  /** A part of the picture that stays the same is painted once, and then only copied. */
  #once(name, key, w, h, k, paint) {
    const kept = this.#kept.get(name);
    if (kept?.key === key) return kept.canvas;
    const canvas = kept?.canvas ?? document.createElement("canvas");
    Object.assign(canvas, { width: Math.ceil(w * k), height: Math.ceil(h * k) }); // this also clears it
    const c = canvas.getContext("2d");
    c.scale(k, k);
    paint(c);
    this.#kept.set(name, { key, canvas });
    return canvas;
  }

  /** If nothing else has changed, only these parts are painted again: [x, y, width, height]. On a slow phone that is a lot less. */
  #only(c, picture, parts) {
    if (picture === this.#before) {
      c.beginPath();
      for (const part of parts) c.rect(...part);
      c.clip();
    }
    this.#before = picture;
  }

  #draw() {
    const { clientWidth: w, clientHeight: h } = this.place;
    if (!w || !h) return;
    const sharp = Math.min(2, devicePixelRatio || 1), size = { width: Math.round(w * sharp), height: Math.round(h * sharp) };
    if (this.canvas.width !== size.width || this.canvas.height !== size.height) { Object.assign(this.canvas, size); this.#before = ""; }
    const c = this.canvas.getContext("2d");
    c.setTransform(sharp, 0, 0, sharp, 0, 0);
    save(c, () => (this.#part === "first" ? this.#house(c, w, h, sharp) : this.#sill(c, w, h, sharp)));
  }

  /** The first page: everybody types a message, and deletes it again. */
  #house(c, w, h, sharp) {
    const wide = w >= 900, ledge = wide ? 14 : 10, t = this.#t;
    const high = wide ? h * 0.7 : Number.parseFloat(getComputedStyle(this.place).getPropertyValue("--windows")) - ledge;
    const k = high / 318, all = w / k, y0 = WINDOW_FOOT - (h - ledge) / k, free = wide ? Math.min(740, w * 0.5) / k / 2 + 40 : PITCH / 2 - 125;
    const windows = []; // from the middle to both sides
    for (let n = 0; n < 8; n += 1) for (const side of [0, 1]) {
      const x = all / 2 + (side ? free + n * PITCH : -free - n * PITCH - 250);
      if (x > -300 && x < all + 60) windows.push([guest(n * 2 + side), x]);
    }
    const key = `house ${w} ${h} ${high} ${sharp}`;
    const inHouse = (paint) => (c) => save(c, () => { c.scale(k, k); c.translate(0, -y0); paint(c); });
    this.#only(c, key, [[0, -y0 * k - 4, w, high]]);
    c.drawImage(this.#once("back", key, w, h, sharp, inHouse((c) => { wall(c, { w, h, k, y0, phase: EVENING }); for (const [i, x] of windows) behindThem(c, i, x); })), 0, 0, w, h);
    inHouse((c) => {
      for (const [i, x] of windows) {
        const up = looksUp(i, t);
        c.drawImage(this.#once(`guest ${i} ${up}`, key, WIN.w, WIN.h + 6, k * sharp, (c) => guestIn(c, i, up)), x, 1.3 * Math.sin(t * 1.9 + i), WIN.w, WIN.h + 6);
      }
    })(c);
    c.drawImage(this.#once("front", key, w, h, sharp, (c) => { inHouse((c) => { for (const [i, x] of windows) beforeThem(c, i, x); })(c); sill(c, w, h, ledge); }), 0, 0, w, h);
    inHouse((c) => { for (const [i, x] of windows) card(c, i, x, t, wide ? { letters: 23, dy: 186, dx: -44 } : {}); })(c);
  }

  /** A visit: his computer on your sill, and their window across the street. */
  #sill(c, w, h, sharp) {
    const { left, light, phone, x, y, lift, card, home } = this.#now, t = this.#t, mood = this.#mood;
    const tall = h > w * 0.8, band = !tall && w >= 900; // tall: the left half of a wide window. band: the last page there
    const ledge = tall ? Math.max(70, h * 0.12) : band ? 18 : 30, top = band || h < 180 ? 8 : 46; // above: where you are
    const k = tall ? Math.min(w / 640, h / 900) : (h - ledge - top) / 312;
    const at = tall ? (w * 0.56) / k : (w * (band ? 0.6 : 0.77)) / k - 125, y0 = tall ? (-h * 0.13) / k : WINDOW_FOOT - (h - ledge) / k;
    const size = tall ? Math.min(w * 0.62, h * 0.52) / 660 : (h - ledge - top) / 500;
    const inHouse = (paint) => (c) => save(c, () => { c.scale(k, k); c.translate(0, -y0); paint(c); });
    // The evening goes on with his words. It is painted again after every third one.
    const words = Math.ceil(left / 3) * 3, lamp = Math.round(light * 6) / 6, bright = 0.3 + 0.32 * (Math.round(home * 3) / 3), key = `sill ${w} ${h} ${sharp}`;
    const [x0, foot] = [w * (tall ? 0.42 : band ? 0.42 : 0.31), h - ledge * (tall ? 0.62 : 0.5)];
    const onSill = (paint) => (c) => save(c, () => { c.translate(x0, foot); c.scale(size, size); paint(c); });
    this.#only(c, `${key} ${words} ${light} ${bright} ${card}`, [[at * k, -y0 * k, WIN.w * k, WIN.h * k], [x0 - 284 * size, foot - 470 * size, 568 * size, 348 * size]]); // their window, and his screen
    c.drawImage(this.#once("back", `${key} ${words} ${lamp} ${bright}`, w, h, sharp, (c) => {
      inHouse((c) => { wall(c, { w, h, k, y0, phase: EVENING + (NIGHT - EVENING) * (1 - words / 60) }); theirRoom(c, at, bright); })(c);
      sill(c, w, h, ledge);
      onSill((c) => itsGlow(c, words, lamp))(c);
    }), 0, 0, w, h);
    inHouse((c) => {
      const up = Math.round(lift * 8) / 8;
      if (home > 0.01) { c.globalAlpha = home; c.drawImage(this.#once("shadow", `${key} ${up}`, WIN.w, WIN.h, k * sharp, (c) => theirShadow(c, up)), at, 1.3 * Math.sin(t * 1.9), WIN.w, WIN.h); c.globalAlpha = 1; }
      if (phone > 0.01) theirPhone(c, at, phone * (0.94 + 0.06 * Math.sin(t * 5)));
    })(c);
    c.drawImage(this.#once("front", `${key} ${bright}`, w, h, sharp, (c) => { inHouse((c) => theirCurtain(c, at, bright))(c); onSill(itsBody)(c); }), 0, 0, w, h);

    onSill((c) => {
      const line = (t * 0.9) % 1; // he reads from the left to the right, line by line
      itsFace(c, {
        left: Math.round(left), light: soft(clamp(light)), mood,
        look: mood === "reads" ? [-0.9 + 1.8 * line, 0.55] : mood === "no" ? [0, 0] : [x + 0.1 * Math.sin(t * 0.6), y + 0.06 * Math.sin(t * 0.9)],
        blink: Math.max(this.still ? 0 : clamp(this.#blink), 1 - soft(clamp(light * 1.6 - 0.6))), // he opens his eyes when he wakes up
        shake: mood === "no" ? Math.sin(t * 13) * clamp(((this.#then?.[0] ?? t) - t) / 0.5) : 0,
      });
    })(c);
    if (card > 0.01 && this.#card) save(c, () => { // it comes out of their window
      const letters = tall ? 21 : 14.5, wide = Math.min(w - 20, this.#card.text.length * letters * 0.5 + letters * 2.4);
      c.globalAlpha = card;
      slip(c, { ...this.#card, x: Math.min(w - wide - 10, at * k - (tall ? 60 : 50)), y: (150 - y0) * k + 14 * (1 - card), size: letters, rot: -0.02, reply: true });
    });
  }
}
