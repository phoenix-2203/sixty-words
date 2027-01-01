// Small helpers for everything that moves. People who asked for less motion get the end result at once.

export const EASE = "cubic-bezier(0.3, 0, 0.2, 1)";
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Plays one movement and resolves when it is over. */
export function move(element, frames, { lasts, after = 0, easing = EASE }) {
  if (calm()) return Promise.resolve();
  return element.animate(frames, { duration: lasts, delay: after, easing, fill: "backwards" }).finished.catch(() => {});
}
