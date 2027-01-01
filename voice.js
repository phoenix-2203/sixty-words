// His voice. Off until you tap "Hear his voice". He says his own lines and his letter, never what you typed.

const audio = new Audio(); // one for everything: a browser lets it speak later if it has made a sound in a tap
let on = false;
let turn = 0;
let made = "";

export const isOn = () => on;

/** This has to run in the tap itself. That is why it plays a moment of silence before anything is fetched. */
export function start(lines) {
  on = true;
  audio.src = "silence.mp3";
  audio.play().catch(() => {});
  speak(lines);
}

export function stop() {
  on = false;
  hush();
}

/** Somebody has pressed something. He doesn't go on talking. */
export function hush() {
  turn++;
  audio.pause();
}

/** @param {{line: string, ticket: string}[]} lines  what he has just said. The ticket proves to the server that he did */
export function say(lines) {
  if (!on) return;
  hush();
  speak(lines);
}

async function speak(lines) {
  const mine = ++turn;
  const sounds = lines.flatMap(ask); // all at once, so that he doesn't stop between two of them
  for (const sound of sounds) {
    const heard = await sound;
    if (mine !== turn) return;
    if (heard) await play(heard, mine);
  }
}

/** One line. The ticket says in how many sounds it comes. */
const ask = ({ line, ticket }) => Array.from({ length: Number.parseInt(ticket, 10) }, (_, part) => fetch("/api/voice", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ line, ticket, part }),
  signal: AbortSignal.timeout(9_000),
}).then((answer) => (answer.status === 200 ? answer.blob() : null)).catch(() => null)); // then you only read it, as before

function play(sound, mine) {
  URL.revokeObjectURL(made);
  audio.src = made = URL.createObjectURL(sound);
  return new Promise((done) => {
    const end = () => { clearInterval(check); done(); };
    const check = setInterval(() => { if (mine !== turn || audio.ended || audio.error) end(); }, 60);
    audio.play().catch(end);
  });
}
