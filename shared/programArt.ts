// Drawings for the Basic program PDF, in the same recipe as the site pictures
// (client/src/burnout/engine.ts): flat colour fields, pencil or chalk lines,
// graph or dot paper, one sharp accent. Plain SVG strings so the server can
// render them into the PDF without a browser bundle.

export const ART = {
  ink: "#141413",
  sig: "#ff5a36",
  gold: "#FFC20E",
  butter: "#f6dc98",
  sky: "#8fb3e2",
  mint: "#ccded5",
  char: "#2a2927",
  sheet: "#efe6d8",
  graph: "#f4ede0",
  dotted: "#fbf6e8",
  grid: "#d5c9b6",
  speck: "#cfc4b1",
  pencil: "#1f1e1c",
  chalk: "#f1eadd",
} as const;

const L = (st: string, w = 3) => `fill="none" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const F = (st: string, f: string, w = 3) => `fill="${f}" stroke="${st}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const measure = (y: number, x1: number, x2: number, st: string) =>
  `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" ${L(st, 1.6)}/><line x1="${x1}" y1="${y - 8}" x2="${x1}" y2="${y + 8}" ${L(st, 1.6)}/><line x1="${x2}" y1="${y - 8}" x2="${x2}" y2="${y + 8}" ${L(st, 1.6)}/>`;

type Draw = (st: string, f: string) => string;

const DRAW: Record<string, Draw> = {
  // A squat rack with a loaded bar.
  rack: (st, f) => {
    let o = `<line x1="-140" y1="-190" x2="-140" y2="170" ${L(st)}/><line x1="140" y1="-190" x2="140" y2="170" ${L(st)}/><line x1="-150" y1="-190" x2="150" y2="-190" ${L(st)}/><line x1="-190" y1="170" x2="190" y2="170" ${L(st)}/>`;
    for (let y = -150; y < 150; y += 26) o += `<circle cx="-140" cy="${y}" r="3" fill="${st}"/><circle cx="140" cy="${y}" r="3" fill="${st}"/>`;
    o += `<path d="M -140 -40 h -16 v 20" ${L(st)}/><path d="M 140 -40 h 16 v 20" ${L(st)}/><line x1="-230" y1="-34" x2="230" y2="-34" ${L(st)}/>`;
    for (const [x, w, h] of [[-218, 22, 120], [-196, 16, 90], [196, 22, 120], [180, 16, 90]]) o += `<rect x="${x}" y="${-34 - h / 2}" width="${w}" height="${h}" rx="3" ${F(st, f)}/>`;
    return o + `<circle cx="0" cy="-190" r="10" fill="${ART.sig}"/>${measure(210, -190, 190, st)}`;
  },
  // A kettlebell.
  kb: (st, f) =>
    `<path d="M -70 -20 C -76 -160 76 -160 70 -20" ${L(st, 10)}/><path d="M -70 -20 C -76 -160 76 -160 70 -20" fill="none" stroke="${f}" stroke-width="4" stroke-linecap="round"/><circle cx="0" cy="50" r="110" ${F(st, f)}/><circle cx="60" cy="10" r="10" fill="${ART.sig}"/><line x1="-70" y1="148" x2="70" y2="148" ${L(st)}/>${measure(196, -110, 110, st)}`,
  // A dumbbell.
  db: (st, f) => {
    let o = `<line x1="-120" y1="0" x2="120" y2="0" ${L(st, 8)}/><line x1="-120" y1="0" x2="120" y2="0" fill="none" stroke="${f}" stroke-width="3" stroke-linecap="round"/>`;
    for (const x of [-170, -138, 116, 148]) o += `<rect x="${x}" y="-70" width="22" height="140" rx="4" ${F(st, f)}/>`;
    return o + `<circle cx="0" cy="-60" r="10" fill="${ART.sig}"/>${measure(120, -170, 170, st)}`;
  },
  // A ball for sport.
  ball: (st, f) =>
    `<circle cx="0" cy="0" r="150" ${F(st, f)}/><path d="M -150 0 C -60 -40 60 -40 150 0" ${L(st, 2.4)}/><path d="M -150 0 C -60 40 60 40 150 0" ${L(st, 2.4)}/><path d="M 0 -150 C -50 -60 -50 60 0 150" ${L(st, 2.4)}/><path d="M 0 -150 C 50 -60 50 60 0 150" ${L(st, 2.4)}/><circle cx="110" cy="-110" r="12" fill="${ART.sig}"/>${measure(196, -150, 150, st)}`,
  // A foam roller for moving well.
  roll: (st, f) =>
    `<rect x="-200" y="-50" width="400" height="100" rx="50" ${F(st, f)}/><ellipse cx="150" cy="0" rx="30" ry="50" ${F(st, f)}/><ellipse cx="150" cy="0" rx="10" ry="18" ${L(st, 2)}/><path d="M -150 -50 v 100 M -100 -50 v 100 M -50 -50 v 100 M 0 -50 v 100 M 50 -50 v 100" ${L(st, 1.4)}/><circle cx="-180" cy="-110" r="12" fill="${ART.sig}"/>${measure(130, -200, 200, st)}`,
  // A clock, for the session length.
  clock: (st, f) => {
    let o = `<circle cx="0" cy="0" r="150" ${F(st, f)}/>`;
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      o += `<line x1="${(124 * Math.sin(a)).toFixed(1)}" y1="${(-124 * Math.cos(a)).toFixed(1)}" x2="${(138 * Math.sin(a)).toFixed(1)}" y2="${(-138 * Math.cos(a)).toFixed(1)}" ${L(st, 2.4)}/>`;
    }
    return o + `<line x1="0" y1="0" x2="60.6" y2="-35" ${L(st, 4)}/><line x1="0" y1="0" x2="0" y2="-110" ${L(st, 3)}/><circle cx="0" cy="0" r="7" fill="${ART.sig}"/>`;
  },
};

export type ArtName = keyof typeof DRAW;

/** Which drawing goes with each goal. */
export function artForGoal(goal: string): ArtName {
  return ({ strength: "rack", muscle: "db", "fat-loss": "kb", athletic: "ball", general: "roll" } as Record<string, ArtName>)[goal] ?? "rack";
}

/** One drawing per training day, so each page has its own picture. */
export const DAY_ART: ArtName[] = ["rack", "db", "kb", "roll", "clock"];

const art = (name: ArtName, x: number, y: number, s: number, st: string, f: string) =>
  `<g transform="translate(${x} ${y}) scale(${s})">${DRAW[name](st, f)}</g>`;

let uid = 0;
const graph = (x: number, y: number, w: number, h: number) => {
  const id = `pg${++uid}`;
  return `<defs><pattern id="${id}" width="25" height="25" patternUnits="userSpaceOnUse"><path d="M 25 0 L 0 0 0 25" fill="none" stroke="${ART.grid}" stroke-width="1.1"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ART.graph}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
};
const dots = (x: number, y: number, w: number, h: number) => {
  const id = `pd${++uid}`;
  return `<defs><pattern id="${id}" width="24" height="24" patternUnits="userSpaceOnUse"><circle cx="12" cy="12" r="1.5" fill="${ART.speck}"/></pattern></defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${ART.dotted}"/><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id})"/>`;
};

/** Light line on a dark field with a colour band on the left. For the dark cover. */
export function darkPicture(name: ArtName, W: number, H: number, colour: string = ART.butter, alt = ""): string {
  const band = Math.round(W * 0.24);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}"><rect width="${W}" height="${H}" fill="${ART.char}"/><rect width="${band}" height="${H}" fill="${colour}"/>${art(name, band + (W - band) / 2, H / 2, Math.min(W - band, H) / 520, ART.chalk, ART.char)}</svg>`;
}

/** A drawing on a flat colour over graph paper. For light pages. */
export function lightPicture(name: ArtName, W: number, H: number, colour: string = ART.butter, alt = ""): string {
  const sp = Math.round(H * 0.72);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${alt}"><rect width="${W}" height="${sp}" fill="${colour}"/>${graph(0, sp, W, H - sp)}${art(name, W / 2, sp / 2 + 6, Math.min(W, sp) / 400, ART.pencil, colour)}</svg>`;
}

/**
 * The load line for the block, drawn like the site's "rise" picture: a pencil
 * line over graph paper on a sheet, the test weeks marked in gold.
 * Words go in as SVG text here because the PDF is not edited by hand.
 */
export function loadChart(pcts: number[], W = 640, H = 230): string {
  const padL = 70, padR = 70, padT = 44, padB = 46;
  const min = Math.min(80, ...pcts) - 2, max = Math.max(105, ...pcts) + 2;
  const x = (i: number) => padL + (i * (W - padL - padR)) / Math.max(1, pcts.length - 1);
  const y = (v: number) => padT + ((max - v) / (max - min)) * (H - padT - padB);
  const labels = ["Test", "Build", "Push", "Test again"];
  const line = pcts.map((v, i) => `${i ? "L" : "M"} ${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(" ");
  let o = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Your first lift each day across the 4 weeks, as a percent of your week 1 number: ${pcts.map(p => p + "%").join(", ")}">`;
  o += `${dots(0, 0, W, H)}<rect x="14" y="14" width="${W - 28}" height="${H - 28}" fill="${ART.sheet}" stroke="${ART.pencil}" stroke-width="1.6"/>`;
  o += graph(padL - 16, padT - 16, W - padL - padR + 32, H - padT - padB + 32);
  o += `<line x1="${padL - 16}" y1="${y(100)}" x2="${W - padR + 16}" y2="${y(100)}" ${L(ART.pencil, 1.4)} stroke-dasharray="5 6"/>`;
  o += `<path d="${line}" ${L(ART.pencil, 3.5)}/>`;
  pcts.forEach((v, i) => {
    const test = i === 0 || i === pcts.length - 1;
    o += `<circle cx="${x(i)}" cy="${y(v)}" r="${test ? 9 : 6}" fill="${test ? ART.gold : ART.sheet}" stroke="${ART.pencil}" stroke-width="2.4"/>`;
    o += `<text x="${x(i)}" y="${y(v) - 16}" font-size="13" font-weight="700" text-anchor="middle" fill="${ART.pencil}">${v}%</text>`;
    o += `<text x="${x(i)}" y="${H - 22}" font-size="11" text-anchor="middle" fill="#5e5d59">Week ${i + 1} · ${labels[i] ?? ""}</text>`;
  });
  return o + `</svg>`;
}
