// Builds the 1200x630 share images (og:image) in the site style.
// Same layout as /images/site/og-assessment.png: ivory ground, a big
// dictionary word or title on the left, the page's own drawing on the right.
//
// Run: pnpm tsx scripts/og-images.ts [part of a file name]
// Writes client/public/images/og/*.png. Page paths are wired up in
// client/src/data/siteMetadata.ts (ogImageFor).
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { PROGRAMS } from "../shared/programs";
import { treeSvg } from "../shared/giftArt";
import { OG_PAGES, ogFileForPath } from "../shared/ogImages";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUB = path.join(ROOT, "client/public");
const OUT = path.join(PUB, "images/og");
const CHROME = process.env.CHROME_PATH || "/usr/bin/google-chrome";

type Card = {
  file: string;
  url: string;
  pill: string;
  word?: string;
  say?: string;
  kind?: string;
  title?: string;
  def: string;
  sub: string;
  art: string; // an <img> src or inline svg markup
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const font = (f: string) => `url(data:font/woff2;base64,${fs.readFileSync(path.join(PUB, "fonts", f)).toString("base64")}) format("woff2")`;
const img = (p: string) => `<img src="data:image/svg+xml;base64,${fs.readFileSync(path.join(PUB, p)).toString("base64")}" alt="">`;

function firstSentence(s: string) {
  const m = s.match(/^.+?[.!?](\s|$)/);
  return (m ? m[0] : s).trim();
}

function html(c: Card) {
  const head = c.word
    ? `<div class="word">${esc(c.word)}</div><div class="say">${esc(c.say || "")} <i>${esc(c.kind || "")}</i></div>`
    : `<div class="title">${esc(c.title || "")}</div>`;
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
@font-face{font-family:DM Sans;font-weight:400;src:${font("dm-sans-latin-400-normal.woff2")}}
@font-face{font-family:DM Sans;font-weight:500;src:${font("dm-sans-latin-500-normal.woff2")}}
@font-face{font-family:DM Sans;font-weight:700;src:${font("dm-sans-latin-700-normal.woff2")}}
@font-face{font-family:Inter;font-weight:400;src:${font("inter-latin-400-normal.woff2")}}
@font-face{font-family:Inter;font-weight:500;src:${font("inter-latin-500-normal.woff2")}}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#FAF9F5;color:#141413;font-family:Inter,sans-serif;position:relative;overflow:hidden}
.brand{position:absolute;left:58px;top:44px;font:700 24px DM Sans}
.pill{position:absolute;right:58px;top:40px;background:#EFECE6;border-radius:8px;padding:9px 15px;font:500 16px Inter}
.left{position:absolute;left:58px;top:0;bottom:0;width:${c.word ? 700 : 660}px;display:flex;flex-direction:column;justify-content:center}
.word{font:700 132px/1 DM Sans;letter-spacing:-.045em;white-space:nowrap;margin-left:-4px;align-self:flex-start}
.title{font:700 64px/1.02 DM Sans;letter-spacing:-.035em;max-width:640px}
.say{font:400 18px Inter;color:#5E5D59;margin-top:14px}
.say i{font-style:italic}
.def{font:500 38px/1.15 DM Sans;letter-spacing:-.02em;margin-top:${c.word ? 10 : 22}px}
.sub{font:400 19px/1.45 Inter;color:#3D3D3A;margin-top:16px;max-width:560px}
.url{position:absolute;left:58px;bottom:40px;font:500 19px Inter;display:flex;align-items:center;gap:12px}
.url b{width:11px;height:11px;background:#F25C3A;border-radius:2px}
.art{position:absolute;right:50px;top:150px;width:362px;height:330px;border-radius:14px;overflow:hidden;background:#EFECE6}
.art img,.art svg{width:100%;height:100%;object-fit:cover;display:block}
</style></head><body>
<div class="brand">Marin Lazic</div><div class="pill">${esc(c.pill)}</div>
<div class="left" style="padding-top:20px">${head}<div class="def">${esc(c.def)}</div><div class="sub">${esc(c.sub)}</div></div>
<div class="art">${c.art}</div>
<div class="url"><b></b>marinlazic.com${esc(c.url === "/" ? "" : c.url)}</div>
</body></html>`;
}

function cards(): Card[] {
  const out: Card[] = [];
  for (const [p, c] of Object.entries(OG_PAGES)) {
    out.push({ file: ogFileForPath(p)!, url: p, ...c, art: c.art === "tree" ? treeSvg() : img(c.art) });
  }
  for (const p of PROGRAMS) {
    const svg = `images/library/programs/${p.slug}.svg`;
    if (!fs.existsSync(path.join(PUB, svg))) continue;
    out.push({
      file: ogFileForPath(`/library/${p.slug}`)!,
      url: `/library/${p.slug}`,
      pill: `${p.weeks} week program`,
      title: p.name,
      def: "",
      sub: firstSentence(p.description),
      art: img(svg),
    });
  }
  // One short line per free resource, from its intro.
  const RESOURCE_LINES: Record<string, string> = {
    template: "Push, pull, hinge, squat and loaded carry. A simple strength template.",
    groove: "Practise a movement often, at low effort, across the day.",
    routine: "A short movement check before training or during a busy day.",
    move: "Forward, lateral and rotational movement before you train.",
    protein: "Meal ideas for getting more protein in a busy week.",
    engine: "Build easy aerobic work first, then add harder sessions.",
    recover: "A daily prompt on training, sleep, food, fluids and stress.",
    week3: "Why a new routine gets harder around week three, and what to do.",
    sleep: "Sleep habits to test one at a time.",
  };
  const src = fs.readFileSync(path.join(ROOT, "client/src/pages/ResourcePage.tsx"), "utf8");
  const re = /aliases:\s*\["([^"]+)"[^\]]*\],\s*title:\s*"([^"]+)"[\s\S]*?intro:\s*"([^"]+)"/g;
  for (const m of src.matchAll(re)) {
    const [, alias, title, intro] = m;
    const svg = `images/site/guide-${alias}.svg`;
    if (!fs.existsSync(path.join(PUB, svg))) continue;
    out.push({ file: ogFileForPath(`/resources/${alias}`)!, url: `/resources/${alias}`, pill: "Free", title, def: "", sub: RESOURCE_LINES[alias] ?? firstSentence(intro), art: img(svg) });
  }
  return out;
}

// Pass part of a file name to build only those, e.g. "program-check".
const list = cards().filter(c => !process.argv[2] || c.file.includes(process.argv[2]));
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, args: ["--no-sandbox"] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 630 });
for (const c of list) {
  await page.setContent(html(c), { waitUntil: "load" });
  await page.evaluate(async () => {
    await document.fonts.ready;
    // Shrink a long word or title until it fits its column.
    for (const sel of [".word", ".title"]) {
      const el = document.querySelector<HTMLElement>(sel);
      if (!el) continue;
      const max = sel === ".word" ? 700 : 660;
      let size = parseFloat(getComputedStyle(el).fontSize);
      while ((el.getBoundingClientRect().width > max || (sel === ".title" && el.offsetHeight > size * 1.02 * 2 + 2)) && size > 36) {
        size -= 2;
        el.style.fontSize = size + "px";
      }
    }
  });
  await page.screenshot({ path: path.join(OUT, c.file) as `${string}.png` });
}
await browser.close();
console.log(`Wrote ${list.length} share images to client/public/images/og/`);
