// The light on the desk: the sun through one window, with a plant on the sill.
//
// It is drawn very small and stretched over the page, where it is multiplied with everything below it.
// Its place, colour and softness follow how much of the day is left, and that follows his words.

const mix = (a, b, t) => (Array.isArray(a) ? a.map((value, i) => mix(value, b[i], t)) : a + (b - a) * t);
const css = ([r, g, b], alpha = 1) => `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${alpha})`;

// x, y: a corner of the window's light. turn, lean: its angle. w, h: one pane. soft: how blurred it is, near and far.
const WIDE = {
  size: [1600, 1000],
  early: { x: 210, y: -150, turn: 14, lean: 0.3, w: 520, h: 400, soft: [9, 24] },
  late: { x: 360, y: -130, turn: 27, lean: 0.55, w: 640, h: 520, soft: [24, 58] },
  morning: { x: 620, y: -190, turn: -15, lean: -0.3, w: 520, h: 430, soft: [12, 30] },
  plant: { early: [20, 790, 1.15], late: [70, 1010, 1.5], morning: [1590, 900, 1.05] },
  moon: [0.4, 0.52, 0.42],
};
const TALL = {
  size: [900, 1800],
  early: { x: 330, y: -160, turn: 14, lean: 0.3, w: 430, h: 410, soft: [8, 22] },
  late: { x: 420, y: -160, turn: 24, lean: 0.5, w: 560, h: 470, soft: [22, 50] },
  morning: { x: 330, y: -150, turn: -15, lean: -0.3, w: 430, h: 410, soft: [11, 28] },
  plant: { early: [-10, 1010, 0.95], late: [20, 1190, 1.2], morning: [900, 900, 0.95] },
  moon: [0.5, 0.27, 0.55],
};

const SUN = { early: [255, 246, 226], late: [255, 207, 153], morning: [255, 244, 237] };
const SHADE = { early: [179, 195, 238], late: [176, 172, 230], morning: [196, 207, 237], dusk: [73, 88, 153] };
const MOON = [143, 163, 242];

const PANES = { across: 2, down: 4, bar: 0.05 };
const SMALL = 300; // the longer side of the drawing in dots
const STEPS = 12; // copies that together make a soft edge
const HALF_LIGHT = 0.45; // with less sun, pale text is easier to read on the desk than dark text

export class Light {
  #from = null;
  #now = { late: 0, sun: 1, side: "day", shade: SHADE.early, moon: 0 };
  #to = this.#now;
  #start = 0;
  #lasts = 0;
  #frame = 0;
  #plant = drawPlant();

  constructor(canvas, { still = false } = {}) {
    this.canvas = canvas;
    this.still = still;
    this.mask = document.createElement("canvas");
    new ResizeObserver(() => this.#fit()).observe(document.documentElement);
    document.addEventListener("visibilitychange", () => this.#wake());
    this.#fit();
  }

  /** left: how many of the sixty words are still there. The fewer, the lower the sun. */
  day(left, lasts = 2600) {
    const late = Math.min(1, Math.max(0, 1 - left / 60));
    this.#go({ late, sun: 1, side: "day", shade: mix(SHADE.early, SHADE.late, late), moon: 0 }, lasts);
  }

  /** He is gone, and so is the sun. moon: how bright it is around the envelope */
  dusk(lasts = 2600, moon = 1) {
    this.#go({ ...this.#to, sun: 0, shade: SHADE.dusk, moon }, lasts);
  }

  /** The next day comes from the other side. */
  morning(lasts = 2600) {
    this.#now = { ...this.#now, side: "morning", sun: 0 };
    this.#go({ late: 0, sun: 1, side: "morning", shade: SHADE.morning, moon: 0 }, lasts);
  }

  #go(to, lasts) {
    if (to.side === "day" && this.#now.side !== "day") this.#now = { ...this.#now, side: "day", sun: 0, late: to.late };
    this.#from = this.#now;
    this.#to = to;
    this.#start = performance.now();
    this.#lasts = this.still ? 0 : lasts;
    this.#wake();
  }

  #fit() {
    const [w, h] = [innerWidth, innerHeight];
    this.scene = w > h ? WIDE : TALL;
    const k = SMALL / Math.max(w, h);
    for (const canvas of [this.canvas, this.mask]) [canvas.width, canvas.height] = [Math.max(2, Math.round(w * k)), Math.max(2, Math.round(h * k))];
    this.#wake();
  }

  #wake() {
    cancelAnimationFrame(this.#frame);
    let last = -Infinity;
    const tick = (time) => {
      const t = this.#lasts ? Math.min(1, (time - this.#start) / this.#lasts) : 1;
      if (t < 1 || time - last > 70) { // the plant moves slowly, so 14 pictures a second are enough
        last = time;
        const soft = t * t * (3 - 2 * t);
        const { from, to } = { from: this.#from ?? this.#to, to: this.#to };
        this.#now = { side: to.side, late: mix(from.late, to.late, soft), sun: mix(from.sun, to.sun, soft), shade: mix(from.shade, to.shade, soft), moon: mix(from.moon, to.moon, soft) };
        this.#draw(this.still ? 0 : time / 1000);
        document.documentElement.dataset.light = this.#now.sun < HALF_LIGHT ? "dusk" : "day";
      }
      const moving = t < 1 || (!this.still && this.#to.sun > 0);
      if (moving && !document.hidden) this.#frame = requestAnimationFrame(tick);
    };
    tick(performance.now());
  }

  #draw(seconds) {
    const { canvas, mask, scene } = this;
    const [w, h] = [canvas.width, canvas.height];
    const k = Math.max(w / scene.size[0], h / scene.size[1]); // cover the page, as a photo would
    const page = canvas.getContext("2d");
    const { late, sun, side, shade, moon } = this.#now;

    page.globalCompositeOperation = "source-over";
    page.fillStyle = css(shade);
    page.fillRect(0, 0, w, h);

    if (sun > 0) {
      const day = side === "day";
      const window = day ? blend(scene.early, scene.late, late) : scene.morning;
      const [x, y, size] = day ? mix(scene.plant.early, scene.plant.late, late) : scene.plant.morning;
      const light = mask.getContext("2d");
      light.setTransform(1, 0, 0, 1, 0, 0);
      light.clearRect(0, 0, w, h);
      light.setTransform(k, 0, 0, k, 0, 0);
      drawWindow(light, window);
      const breeze = 0.012 * Math.sin(seconds * 0.55) + 0.006 * Math.sin(seconds * 1.35 + 1);
      light.globalCompositeOperation = "destination-out";
      light.globalAlpha = 0.72;
      light.translate(x, y);
      light.rotate(breeze);
      light.scale(size * (day ? 1 : -1), size);
      light.drawImage(this.#plant, -this.#plant.width, -this.#plant.height * 2 + 20, this.#plant.width * 2, this.#plant.height * 2);
      light.globalAlpha = 1;
      light.setTransform(1, 0, 0, 1, 0, 0);
      light.globalCompositeOperation = "source-in";
      light.fillStyle = css(day ? mix(SUN.early, SUN.late, late * late * 0.5 + late * 0.5) : SUN.morning);
      light.fillRect(0, 0, w, h);
      page.globalAlpha = sun;
      page.drawImage(mask, 0, 0);
      page.globalAlpha = 1;
    }

    if (moon > 0) {
      const [mx, my, r] = scene.moon;
      const glow = page.createRadialGradient(w * mx, h * my, 0, w * mx, h * my, Math.max(w, h) * r);
      for (const at of [0, 0.25, 0.5, 0.75, 1]) glow.addColorStop(at, css(MOON, moon * Math.cos((at * Math.PI) / 2) ** 2));
      page.fillStyle = glow;
      page.fillRect(0, 0, w, h);
    }

    page.globalCompositeOperation = "multiply";
    const edge = page.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.hypot(w, h) * 0.55);
    edge.addColorStop(0, "#ffffff");
    edge.addColorStop(1, css(mix([222, 222, 228], [170, 172, 190], moon)));
    page.fillStyle = edge;
    page.fillRect(0, 0, w, h);
  }
}

const blend = (a, b, t) => Object.fromEntries(Object.keys(a).map((key) => [key, mix(a[key], b[key], t)]));

/** Every pane is drawn a few times next to itself. Together the copies have a soft edge, softer far from the window. */
function drawWindow(light, { x, y, turn, lean, w, h, soft }) {
  const angle = (turn * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const point = (u, v) => {
    const px = u * w - lean * v * h;
    const py = v * h;
    return [x + cos * px - sin * py, y + sin * px + cos * py];
  };
  light.globalCompositeOperation = "lighter";
  light.fillStyle = `rgba(255, 255, 255, ${1 / STEPS})`;
  const { across, down, bar } = PANES;
  for (let row = 0; row < down; row++) {
    const blur = mix(soft[0], soft[1], row / (down - 1));
    for (let step = 0; step < STEPS; step++) {
      const [dx, dy] = [Math.cos(step * 2.4) * blur * Math.sqrt((step + 0.5) / STEPS), Math.sin(step * 2.4) * blur * Math.sqrt((step + 0.5) / STEPS)];
      light.beginPath();
      for (let column = 0; column < across; column++) {
        const corners = [point(column + bar, row + bar), point(column + 1 - bar, row + bar), point(column + 1 - bar, row + 1 - bar), point(column + bar, row + 1 - bar)];
        corners.forEach(([cx, cy], i) => (i ? light.lineTo(cx + dx, cy + dy) : light.moveTo(cx + dx, cy + dy)));
        light.closePath();
      }
      light.fill();
    }
  }
}

/** A plant with four thin branches. Drawn once, small and soft. Its foot is in the middle of the lower edge. */
function drawPlant() {
  const canvas = Object.assign(document.createElement("canvas"), { width: 620, height: 370 });
  const plant = canvas.getContext("2d");
  let seed = 5;
  const random = (from, to) => { seed = (seed * 16807) % 2147483647; return from + ((to - from) * seed) / 2147483647; };
  const leaves = [];
  for (const [start, length, bend] of [[-2.25, 560, 0.55], [-1.85, 640, 0.25], [-1.45, 520, -0.35], [-2.65, 430, 0.5]]) {
    let [x, y, angle] = [0, 0, start];
    for (let i = 0; i < 13; i++) {
      angle += bend / 13;
      x += (Math.cos(angle) * length) / 13;
      y += (Math.sin(angle) * length) / 13;
      if (i > 1) for (const side of [-1, 1]) leaves.push([x, y, 62 + random(-12, 16), 21 + random(-4, 5), angle + side * (0.75 + random(-0.18, 0.18))]);
    }
    leaves.push([x, y, 64, 20, angle]);
  }
  plant.setTransform(0.5, 0, 0, 0.5, canvas.width / 2, canvas.height - 10);
  plant.globalCompositeOperation = "lighter";
  plant.fillStyle = `rgba(255, 255, 255, ${1.2 / STEPS})`;
  for (let step = 0; step < STEPS; step++) {
    const r = 11 * Math.sqrt((step + 0.5) / STEPS);
    plant.beginPath();
    for (const [x, y, long, wide, angle] of leaves) {
      const [cx, cy] = [x + (Math.cos(angle) * long) / 2 + Math.cos(step * 2.4) * r, y + (Math.sin(angle) * long) / 2 + Math.sin(step * 2.4) * r];
      plant.moveTo(cx + (Math.cos(angle) * long) / 2, cy + (Math.sin(angle) * long) / 2);
      plant.ellipse(cx, cy, long / 2, wide / 2, angle, 0, Math.PI * 2);
    }
    plant.fill();
  }
  return canvas;
}
