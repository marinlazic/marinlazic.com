// Christmas drawings for the gift page, the voucher PDF and the blog article.
// Same recipe as the site drawings (flat fields, chalk lines, one sharp
// accent), in Christmas colours: pine, holly red, gold and chalk.
// Plain SVG strings so the server (PDF) and the browser can both use them.

export const XMAS = {
  pine: "#1E4A36",
  pineDeep: "#163829",
  holly: "#C8102E",
  gold: "#FFC20E",
  chalk: "#F1EADD",
  ivory: "#FAF9F5",
  ink: "#141413",
} as const;

const { pine, pineDeep, holly, gold, chalk } = XMAS;

// A few flakes of snow as chalk dots, placed by hand so the drawing is the same every time.
const SNOW: [number, number, number][] = [
  [70, 90, 5], [180, 40, 4], [300, 120, 6], [420, 60, 4], [540, 150, 5], [660, 70, 4], [780, 130, 6], [900, 50, 4],
  [1040, 110, 5], [1130, 200, 4], [120, 260, 4], [250, 330, 5], [980, 300, 5], [1100, 380, 4], [60, 470, 5], [1150, 560, 5],
];

function snow(opacity = 0.55) {
  return SNOW.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${chalk}" opacity="${opacity}"/>`).join("");
}

/** A weight plate used as a bauble. */
function plate(cx: number, cy: number, r: number, fill: string) {
  return `<g><circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="${chalk}" stroke-width="4"/><circle cx="${cx}" cy="${cy}" r="${r * 0.42}" fill="none" stroke="${chalk}" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="${r * 0.12}" fill="${chalk}"/></g>`;
}

function star(cx: number, cy: number, r: number) {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2;
    const rr = i % 2 === 0 ? r : r * 0.45;
    pts.push(`${(cx + rr * Math.cos(a)).toFixed(1)},${(cy + rr * Math.sin(a)).toFixed(1)}`);
  }
  return `<polygon points="${pts.join(" ")}" fill="${gold}" stroke="${chalk}" stroke-width="3" stroke-linejoin="round"/>`;
}

/**
 * The tree: three tiers in chalk line on pine, weight plates for baubles, a
 * gold star, and a dumbbell for a trunk. 1200 x 900.
 */
export function treeSvg(label = "A Christmas tree drawn in chalk lines, hung with weight plates, with a gold star", fit: "slice" | "meet" = "slice"): string {
  // The sky and floor run far past the frame, so "meet" in a tall box still fills it.
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fit === "meet" ? "250 100 700 760" : "0 0 1200 900"}" preserveAspectRatio="xMidYMid ${fit}" role="img" aria-label="${label}">
<rect x="-3000" y="-3000" width="7200" height="3760" fill="${pine}"/>
<rect x="-3000" y="760" width="7200" height="3000" fill="${pineDeep}"/>
${snow()}
<g fill="${pineDeep}" stroke="${chalk}" stroke-width="6" stroke-linejoin="round">
<path d="M600 190L770 400H430Z"/>
<path d="M600 300L840 560H360Z"/>
<path d="M600 430L910 720H290Z"/>
</g>
<path d="M455 395Q600 450 745 395M400 555Q600 625 800 555M330 715Q600 790 870 715" fill="none" stroke="${gold}" stroke-width="5" stroke-dasharray="3 16" stroke-linecap="round"/>
${plate(545, 360, 26, holly)}${plate(668, 470, 30, gold)}${plate(500, 520, 28, holly)}${plate(740, 640, 34, holly)}${plate(560, 650, 30, gold)}${plate(420, 690, 26, gold)}
<g stroke="${chalk}" stroke-width="6" stroke-linecap="round" fill="${pineDeep}">
<path d="M560 780H640"/>
<rect x="528" y="752" width="26" height="56" rx="4"/>
<rect x="646" y="752" width="26" height="56" rx="4"/>
</g>
${star(600, 170, 46)}
<path d="M-3000 808H4200" stroke="${chalk}" stroke-width="3"/>
</svg>`;
}

/** A wrapped present in chalk line on holly red, with a gold ribbon. 1200 x 900. */
export function presentSvg(label = "A present in chalk lines on red, tied with a gold ribbon"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${label}">
<rect width="1200" height="900" fill="${holly}"/>
<rect x="0" y="0" width="260" height="900" fill="${pine}"/>
${snow(0.45)}
<g fill="none" stroke="${chalk}" stroke-width="6" stroke-linejoin="round">
<rect x="420" y="390" width="420" height="330" fill="${holly}"/>
<rect x="390" y="310" width="480" height="90" fill="${holly}"/>
</g>
<path d="M630 310V720M420 555H840" stroke="${gold}" stroke-width="22"/>
<path d="M630 310C570 240 510 230 510 272C510 306 590 310 630 310C670 310 750 306 750 272C750 230 690 240 630 310Z" fill="none" stroke="${gold}" stroke-width="10" stroke-linejoin="round"/>
<g transform="rotate(-9 950 640)">
<rect x="820" y="560" width="270" height="170" rx="6" fill="${XMAS.ivory}"/>
<path d="M842 592H1068" stroke="${XMAS.ink}" stroke-width="3"/>
<text x="842" y="660" font-family="DM Sans, Helvetica, sans-serif" font-weight="700" font-size="34" fill="${XMAS.ink}">For you.</text>
<path d="M842 690H990" stroke="#B0AEA5" stroke-width="5" stroke-linecap="round"/>
<circle cx="1050" cy="690" r="14" fill="${holly}"/>
</g>
<path d="M60 790H1140" stroke="${chalk}" stroke-width="3"/>
</svg>`;
}

/** A sprig of holly: two leaves and three berries. Small, for the voucher corner. */
export function hollySvg(size = 64): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80" width="${size}" height="${(size * 2) / 3}" aria-hidden="true">
<path d="M58 44C40 20 18 26 6 18C14 34 8 48 22 58C30 50 44 52 58 44Z" fill="${pine}"/>
<path d="M62 44C80 20 102 26 114 18C106 34 112 48 98 58C90 50 76 52 62 44Z" fill="${pine}"/>
<circle cx="52" cy="50" r="9" fill="${holly}"/><circle cx="68" cy="50" r="9" fill="${holly}"/><circle cx="60" cy="38" r="9" fill="${holly}"/>
</svg>`;
}

/** A small gold star on its own, for headings and the voucher. */
export function starSvg(size = 28): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true">${star(50, 52, 44)}</svg>`.replace(`stroke="${chalk}" stroke-width="3"`, 'stroke="none"');
}
