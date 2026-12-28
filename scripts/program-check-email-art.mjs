/**
 * Draws the pictures for the program report email. Email apps do not show SVG,
 * so the drawings from client/src/components/ProgramReport.tsx are saved as PNG.
 * Run after changing a drawing: node scripts/program-check-email-art.mjs
 * (needs Playwright with Chromium).
 */
import { mkdirSync } from "node:fs";
import { createRequire } from "node:module";
import sharp from "sharp";
const { chromium } = createRequire(import.meta.url)("playwright");

const OUT = new URL("../client/public/images/email/program-check/", import.meta.url).pathname;
const INK = "#141413", SIGNAL = "#FF5A36", BUTTER = "#F6DC98", SKY = "#8FB3E2", OAT = "#F0EEE6", IVORY = "#FAF9F5";
const dash = on => (on ? "" : 'stroke-dasharray="6 6"');
const jobs = [];

for (let l = 0; l <= 8; l++)
  for (let r = 0; r <= 8; r++) {
    const side = (n, left, fill) =>
      n === 0
        ? `<rect x="${left ? 104 : 278}" y="62" width="18" height="96" rx="5" fill="none" stroke="${SIGNAL}" stroke-width="3" stroke-dasharray="8 6"/>`
        : Array.from({ length: n }, (_, i) => {
            const h = 96 - Math.max(0, i - 3) * 12;
            return `<rect x="${left ? 122 - (i + 1) * 13 : 278 + i * 13}" y="${110 - h / 2}" width="10" height="${h}" rx="3" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
          }).join("");
    const tilt = Math.max(-9, Math.min(9, (r - l) * 2.2));
    jobs.push([`balance-${l}-${r}`, 400, 180, "0 30 400 180", OAT, `<path d="M200 116 L176 206 H224 Z" fill="${INK}"/><g transform="rotate(${tilt} 200 110)"><rect x="8" y="106" width="384" height="8" rx="4" fill="${INK}"/><rect x="122" y="96" width="8" height="28" rx="2" fill="${INK}"/><rect x="270" y="96" width="8" height="28" rx="2" fill="${INK}"/>${side(l, true, BUTTER)}${side(r, false, SKY)}</g>`]);
  }

const ARROW = {
  sagittal: "M34 104 H86 M34 104 l9 -7 M34 104 l9 7 M86 104 l-9 -7 M86 104 l-9 7",
  frontal: "M10 60 H38 M10 60 l9 -7 M10 60 l9 7 M82 60 H110 M110 60 l-9 -7 M110 60 l-9 7",
  transverse: "M32 74 C32 90 88 90 88 74 M88 74 l-9 5 M88 74 l5 9 M32 66 C32 54 44 52 48 51",
};
const line = (d, c = INK, w = 5, extra = "") => `<path d="${d}" stroke="${c}" stroke-width="${w}" ${extra}/>`;
const head = (x, y, r, on) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${on ? BUTTER : "none"}" stroke="${INK}" stroke-width="3"/>`;
for (const on of [true, false]) {
  const s = on ? "good" : "low", c = on ? INK : SIGNAL, bg = on ? IVORY : OAT;
  for (const [p, d] of Object.entries(ARROW))
    jobs.push([`${p}-${s}`, 120, 116, "0 0 120 116", bg, head(60, 18, 9, on) + line(p === "sagittal" ? "M60 27 V60 M60 60 L50 92 M60 60 L72 90 M60 36 L74 52 M60 36 L48 52" : "M60 27 V60 M60 60 L49 92 M60 60 L71 92 M60 36 L44 52 M60 36 L76 52") + line(d, c, 4, dash(on))]);
  jobs.push([`ground-${s}`, 180, 116, "0 0 180 116", bg, head(16, 94, 8, on) + line("M25 96 H44 L54 84 L62 100") + head(94, 46, 8, on) + line("M94 55 V78 L110 80 V101 M94 78 L88 100 H76 M94 62 L106 72") + head(156, 18, 8, on) + line("M156 27 V62 M156 62 L148 101 M156 62 L165 101 M156 36 L145 54 M156 36 L167 54") + line("M40 66 L68 34 M68 34 l-12 3 M68 34 l-2 12", c, 4, dash(on))]);
  const box = x => `<rect x="${x}" y="62" width="22" height="18" rx="4" fill="${on ? BUTTER : OAT}" stroke="${INK}" stroke-width="3"/>`;
  jobs.push([`carry-${s}`, 180, 116, "0 0 180 116", bg, head(82, 16, 9, on) + line("M82 25 V60 M82 60 L66 101 M82 60 L98 80 L100 101 M82 34 L62 62 M82 34 L102 62") + box(50) + box(92) + line("M126 40 H164 M164 40 l-10 -8 M164 40 l-10 8", c, 4, dash(on))]);
  jobs.push([`overload-${s}`, 400, 164, "0 12 400 164", OAT, [0, 1, 2, 3].map(w => Array.from({ length: 3 + w }, (_, i) => {
    const real = on || i < 3;
    return `<rect x="${16 + w * 96}" y="${146 - i * 25}" width="80" height="20" rx="4" fill="${real ? BUTTER : "none"}" stroke="${real ? INK : SIGNAL}" stroke-width="2.5" ${real ? "" : 'stroke-dasharray="8 6"'}/>`;
  }).join("")).join("")]);
}

mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 2 });
for (const [name, w, h, box, bg, body] of jobs) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<body style="margin:0;background:${bg}"><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${box}" fill="none" stroke-linecap="round" stroke-linejoin="round" style="display:block">${body}</svg>`);
  // 64 colours is plenty for flat drawings and keeps the email light.
  await sharp(await page.screenshot()).png({ palette: true, colours: 64 }).toFile(`${OUT}${name}.png`);
}
await browser.close();
console.log(`${jobs.length} pictures`);
