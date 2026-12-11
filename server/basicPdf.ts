// Renders a Basic program as a printable PDF in the site style:
// near black, off white, one gold accent (#FFC20E). One page for the cover and
// how it works, then one page per training day with a box for every load.
import type { BasicGoals, BasicProgram } from "../shared/basicProgram";
import { LEVELS, LIMITS } from "../shared/basicProgram";
import { launchBrowser } from "./pdf";

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function eventText(raw: string) {
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  const weeks = Math.round((d.getTime() - Date.now()) / (7 * 24 * 3600 * 1000));
  const date = d.toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
  return weeks > 0 ? `${date}, ${weeks} weeks away` : date;
}

function intensityChart(pcts: number[]) {
  const w = 520, h = 150, pad = 46;
  const min = 80, max = 105;
  const x = (i: number) => pad + (i * (w - pad * 2)) / (pcts.length - 1);
  const y = (v: number) => h - pad - ((v - min) / (max - min)) * (h - pad * 2);
  const pts = pcts.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const labels = ["Test", "Build", "Push", "Test again"];
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">
    <line x1="${pad}" y1="${y(100)}" x2="${w - pad}" y2="${y(100)}" stroke="#d9d4c7" stroke-dasharray="4 4"/>
    <polyline points="${pts}" fill="none" stroke="#141413" stroke-width="3"/>
    ${pcts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="7" fill="${i === 0 || i === 3 ? "#FFC20E" : "#141413"}"/>
      <text x="${x(i)}" y="${y(v) - 14}" font-size="12" text-anchor="middle" font-weight="700">${v}%</text>
      <text x="${x(i)}" y="${h - 6}" font-size="11" text-anchor="middle" fill="#6b6a65">Week ${i + 1}, ${labels[i] ?? ""}</text>`).join("")}
  </svg>`;
}

export function buildBasicProgramHtml(params: { name?: string | null; goals: BasicGoals; program: BasicProgram; startDate?: Date }): string {
  const { goals, program } = params;
  const first = (params.name || "").trim().split(/\s+/)[0];
  const level = LEVELS.find(l => l.id === goals.level)?.label ?? "";
  const start = (params.startDate ?? new Date()).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });

  const dayPages = program.days
    .map((day, di) => {
      const rows = day.pairs
        .map(pair => {
          const ex = pair.exercises
            .map(
              e => `<tr class="${e.role === "main" ? "main" : ""}">
              <td class="code">${esc(e.code)}</td>
              <td class="name">${esc(e.name)}${e.role === "mobility" ? '<span class="tag">mobility</span>' : ""}</td>
              ${e.weeks
                .map(
                  w => `<td class="wk"><div class="sr">${w.sets} x ${esc(w.reps)}</div>${w.load ? `<div class="ld">${esc(w.load)}</div>` : ""}${e.loadBox ? '<div class="box">kg</div>' : ""}</td>`,
                )
                .join("")}
            </tr>`,
            )
            .join("");
          return `${ex}<tr class="rest"><td></td><td colspan="5">${esc(pair.rest)}</td></tr>`;
        })
        .join("");
      return `<section class="page">
        <div class="top"><span>marinlazic.com</span><span>${esc(program.goalLabel)} · Block ${program.block}</span></div>
        <h2>${esc(day.title)}</h2>
        <p class="lede">Day ${di + 1} of ${program.days.length} each week. Tick the week when it is done: <span class="ticks">${[1, 2, 3, 4].map(n => `<span class="tick">${n}</span>`).join("")}</span></p>
        <table>
          <thead><tr><th></th><th>Exercise</th><th>Week 1</th><th>Week 2</th><th>Week 3</th><th>Week 4</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="foot">Pairs: do 1, then 2, then rest. Finish all the sets of a pair before the next letter.</p>
      </section>`;
    })
    .join("");

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${esc(program.title)}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Inter, "Helvetica Neue", Arial, sans-serif; color: #141413; background: #faf9f5; }
  .page { width: 210mm; min-height: 297mm; padding: 16mm 14mm; page-break-after: always; position: relative; }
  .page:last-child { page-break-after: auto; }
  .top { display: flex; justify-content: space-between; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: #6b6a65; border-bottom: 1px solid #e3dfd3; padding-bottom: 8px; }
  .cover { background: #141413; color: #faf9f5; }
  .cover .top { color: #b9b6ad; border-color: #3a3936; }
  .cover h1 { font-size: 52px; line-height: 1.02; letter-spacing: -.02em; margin: 34mm 0 6mm; }
  .cover h1 .gold { color: #FFC20E; }
  .cover .sub { font-size: 17px; color: #d9d6cc; max-width: 140mm; line-height: 1.45; }
  .facts { display: grid; grid-template-columns: 1fr 1fr; gap: 6mm 10mm; margin-top: 14mm; max-width: 160mm; }
  .facts div { border-top: 1px solid #3a3936; padding-top: 3mm; font-size: 13px; }
  .facts b { display: block; font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: #FFC20E; margin-bottom: 1.5mm; }
  .chartwrap { background: #faf9f5; color: #141413; border-radius: 10px; padding: 6mm; margin-top: 14mm; width: fit-content; }
  .chartwrap p { margin: 0 0 3mm; font-size: 12px; font-weight: 700; }
  h2 { font-size: 30px; letter-spacing: -.02em; margin: 9mm 0 2mm; }
  .lede { font-size: 13px; color: #45443f; margin: 0 0 6mm; }
  .ticks { display: inline-flex; gap: 2mm; vertical-align: middle; margin-left: 2mm; }
  .tick { width: 6mm; height: 6mm; border: 1.5px solid #141413; border-radius: 4px; font-size: 9px; display: inline-flex; align-items: center; justify-content: center; color: #6b6a65; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  th { text-align: left; font-size: 9.5px; text-transform: uppercase; letter-spacing: .06em; color: #6b6a65; padding: 2mm 1.5mm; border-bottom: 1.5px solid #141413; }
  td { padding: 2.2mm 1.5mm; vertical-align: top; border-bottom: 1px solid #e3dfd3; }
  td.code { font-weight: 800; width: 9mm; }
  td.name { font-weight: 700; width: 42mm; font-size: 11.5px; }
  tr.main td.code { color: #141413; background: #FFC20E; border-radius: 3px; text-align: center; }
  td.wk { width: 33mm; }
  .sr { font-weight: 700; }
  .ld { color: #45443f; margin-top: 1mm; line-height: 1.3; }
  .box { margin-top: 1.5mm; border: 1.5px solid #141413; border-radius: 4px; height: 7mm; font-size: 8px; color: #9a978d; text-align: right; padding: .5mm 1.5mm; background: #fff; }
  .tag { display: inline-block; margin-left: 1.5mm; font-size: 8px; font-weight: 600; text-transform: uppercase; letter-spacing: .06em; color: #6b6a65; border: 1px solid #d9d4c7; border-radius: 99px; padding: .3mm 1.5mm; }
  tr.rest td { font-size: 9.5px; color: #6b6a65; border-bottom: 1.5px solid #141413; padding-top: 1.2mm; padding-bottom: 2.5mm; }
  .foot { font-size: 10px; color: #6b6a65; margin-top: 5mm; }
  ol { padding-left: 5mm; font-size: 13px; line-height: 1.55; max-width: 165mm; }
  ol li { margin-bottom: 2.5mm; }
  .notes { margin-top: 8mm; border: 1.5px solid #141413; border-radius: 8px; padding: 5mm; min-height: 50mm; font-size: 11px; color: #6b6a65; }
</style></head><body>
<section class="page cover">
  <div class="top"><span>marinlazic.com · Basic</span><span>Starts ${esc(start)}</span></div>
  <h1>${first ? `${esc(first)}, here is` : "Here is"} your<br><span class="gold">${esc(program.goalLabel.toLowerCase())}</span> program.</h1>
  <p class="sub">${esc(program.summary)} Four weeks. Test, build, push, test again. Write every load down and you will see the change.</p>
  <div class="facts">
    <div><b>Goal</b>${esc(program.goalLabel)}</div>
    <div><b>Days a week</b>${goals.days}</div>
    <div><b>Where</b>${esc(goals.equipment === "gym" ? "Gym" : goals.equipment === "dumbbells" ? "Home, dumbbells" : "Anywhere, no equipment")}</div>
    <div><b>Level</b>${esc(level)}</div>
    <div><b>Session</b>About ${goals.minutes ?? 60} minutes</div>
    <div><b>Work around</b>${esc(goals.limits.length ? goals.limits.map(l => LIMITS.find(x => x.id === l)?.label ?? l).join(", ") : "Nothing")}</div>
    ${goals.eventDate ? `<div><b>Your event</b>${esc(eventText(goals.eventDate))}</div>` : ""}
    ${goals.sport ? `<div><b>Sport</b>${esc(goals.sport)}${goals.season === "in" ? ", in season" : goals.season === "off" ? ", off season" : ""}</div>` : ""}
  </div>
  <div class="chartwrap"><p>Your first lift each day, as a % of your week 1 number</p>${intensityChart(program.intensity)}</div>
</section>
<section class="page">
  <div class="top"><span>marinlazic.com</span><span>How this works</span></div>
  <h2>How to use it.</h2>
  <ol>${program.rules.map(r => `<li>${esc(r)}</li>`).join("")}</ol>
  ${goals.notes ? `<p class="lede"><b>You told me:</b> ${esc(goals.notes)}</p>` : ""}
  <div class="notes">Your notes. How the sessions felt, what was sore, what got easier.</div>
</section>
${dayPages}
</body></html>`;
}

export async function renderBasicProgramPdf(params: { name?: string | null; goals: BasicGoals; program: BasicProgram; startDate?: Date }): Promise<Buffer> {
  const html = buildBasicProgramHtml(params);
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "load" });
    const pdf = await page.pdf({ format: "A4", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
