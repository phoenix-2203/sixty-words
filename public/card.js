// A card to share: that you finally sent it, and how many words he used. Nothing else can get on it:
// this file is given one number, and never your message, a name or what it was about.

import { SHEET } from "./shared/words.js";

const SIZE = 1080;
const style = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

const picture = (address) => new Promise((resolve, reject) => {
  const image = new Image();
  image.onload = () => resolve(image);
  image.onerror = reject;
  image.src = address;
});

/** Draws the card. @param {number} used  how many of his sixty words he said to you */
export async function draw(canvas, used) {
  const [desk, paper] = await Promise.all([picture("art/desk.webp"), picture("art/paper.webp"), document.fonts.load("600 100px Plain"), document.fonts.load("60px 'His Hand'")]);
  const page = canvas.getContext("2d");
  canvas.width = canvas.height = SIZE;
  const ink = style("--ink");

  page.fillStyle = style("--desk");
  page.fillRect(0, 0, SIZE, SIZE);
  page.globalCompositeOperation = "multiply";
  page.fillStyle = page.createPattern(desk, "repeat");
  page.fillRect(0, 0, SIZE, SIZE);
  page.globalCompositeOperation = "source-over";

  page.save();
  page.translate(SIZE / 2, SIZE / 2 - 20);
  page.rotate(-0.022);
  page.shadowColor = style("--shadow-near");
  page.shadowBlur = 50;
  page.shadowOffsetY = 26;
  page.fillStyle = style("--paper");
  page.fillRect(-430, -330, 860, 660);
  page.shadowColor = "transparent";
  page.fillStyle = page.createPattern(paper, "repeat");
  page.fillRect(-430, -330, 860, 660);
  page.fillStyle = ink;
  page.font = "620 104px Plain";
  page.letterSpacing = "-2.5px";
  page.fillText("I finally sent it.", -364, -160);
  page.letterSpacing = "0px";
  page.font = "480 36px Plain";
  page.fillText(`An AI friend used ${used} ${used === 1 ? "word" : "words"} to get me there.`, -360, -82);
  for (let i = 0; i < SHEET; i++) { // his sheet: a dot for every word that he didn't need
    const [x, y] = [-344 + (i % 15) * 49, 20 + Math.floor(i / 15) * 49];
    page.globalAlpha = i < used ? 0.16 : 1;
    page.beginPath();
    page.arc(x, y, i < used ? 5 : 9, 0, Math.PI * 2);
    page.fill();
  }
  page.globalAlpha = 1;
  page.font = "58px 'His Hand'";
  page.fillText("Sixty Words", -360, 278);
  page.restore();

  page.globalCompositeOperation = "multiply"; // the light that lies on the desk right now
  page.drawImage(document.getElementById("light"), 0, 0, SIZE, SIZE);
  page.globalCompositeOperation = "source-over";
}

/** Opens the phone's own share menu, or saves the picture where there is none. */
export async function share(canvas) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  const file = new File([blob], "i-finally-sent-it.png", { type: "image/png" });
  if (navigator.canShare?.({ files: [file] })) return navigator.share({ files: [file] }).catch(() => {}); // they closed the menu
  const link = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: file.name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
