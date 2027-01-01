// "Should the next friend ask how it went?" The browser asks you once if it may show messages, and only after you
// have chosen a time. What he will say stays in this browser. The server only gets the browser's address.

import * as api from "./api.js";

/** Not on an iPhone, as long as the page is not on its Home Screen. Then there is the calendar. */
export const canWake = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window && Notification.permission !== "denied";

/**
 * @param {string} when  minute, day or days
 * @param {string} hello  "How is Femi?"
 * @returns {Promise<boolean>}  false if it doesn't work here
 */
export async function remind(when, hello) {
  try {
    if (await Notification.requestPermission() !== "granted") return false;
    const { key } = await api.signalKey();
    await navigator.serviceWorker.register("sw.js");
    const here = await navigator.serviceWorker.ready;
    await (await here.pushManager.getSubscription())?.unsubscribe();
    const address = await here.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
    await (await caches.open("next-friend")).put("hello", new Response(hello));
    await api.remind(address.endpoint, when);
    return true;
  } catch {
    return false;
  }
}

/** A tap on his message, while the page is still open somewhere. */
export const whenHeComes = (begin) => navigator.serviceWorker?.addEventListener("message", ({ data }) => { if (data === "next friend") begin(); });
