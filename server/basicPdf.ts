// Renders a Basic program as a printable PDF in the site style:
// near black, off white, one gold accent (#FFC20E). One page for the cover and
// how it works, then one page per training day with a box for every load.
import type { BasicGoals, BasicProgram } from "../shared/basicProgram";
import { LEVELS, LIMITS } from "../shared/basicProgram";
import { launchBrowser } from "./pdf";
import { ART, DAY_ART, artForGoal, darkPicture, lightPicture, loadChart } from "../shared/programArt";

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

const PHASES = ["Test", "Build", "Push", "Test again"];
const PHASE_NOTE = [
  "Find your numbers. Leave one or two reps in the tank.",
  "A little more on the bar than week 1.",
  "The hardest week. Still clean reps.",
  "Same test as week 1. Beat it.",
];

/** The four weeks on one page: what each week is for, and the first lift of each day. */
function weekMap(program: BasicProgram): string {
  const head = PHASES.map(
    (p, i) => `<th><span class="wn">Week ${i + 1}</span><span class="ph${i === 0 || i === 3 ? " test" : ""}">${p}</span><span class="pc">${program.intensity[i] ?? ""}%</span></th>`,
  ).join("");
  const rows = program.days
    .map((day, di) => {
      const all = day.pairs.flatMap(p => p.exercises);
      const lead = all.find(e => e.role === "main") ?? all.find(e => e.loadBox) ?? all[0];
      const cells = [0, 1, 2, 3]
        .map(w => {
          const wk = lead?.weeks[w];
          return `<td>${wk ? `<b>${wk.sets} x ${esc(wk.reps)}</b>${wk.load ? `<span>${esc(wk.load)}</span>` : ""}` : ""}<i class="dot"></i></td>`;
        })
        .join("");
      return `<tr><td class="dn"><b>Day ${di + 1}</b><span>${esc(day.title.replace(/^Day \d+,\s*/, ""))}</span>${lead ? `<span class="lead">${esc(lead.name)}</span>` : ""}</td>${cells}</tr>`;
    })
    .join("");
  return `<table class="map"><thead><tr><th></th>${head}</tr></thead><tbody>${rows}
    <tr class="what"><td class="dn"><b>The point</b></td>${PHASE_NOTE.map(n => `<td>${n}</td>`).join("")}</tr>
  </tbody></table>
  <div class="mile">
    <div><b>Day 24</b>Check in on your member page. Two minutes. How it went, what hurt.</div>
    <div><b>Day 28</b>Block ${program.block + 1} arrives by email, built from the numbers you wrote down.</div>
  </div>`;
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
        <div class="dayhead"><div>
          <h2>${esc(day.title)}</h2>
          <p class="lede">Day ${di + 1} of ${program.days.length} each week. Tick the week when it is done: <span class="ticks">${[1, 2, 3, 4].map(n => `<span class="tick">${n}</span>`).join("")}</span></p>
        </div><div class="daypic">${lightPicture(DAY_ART[di % DAY_ART.length], 200, 140, [ART.butter, ART.sky, ART.mint][di % 3], "")}</div></div>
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
  .coverpic { position: absolute; left: 14mm; right: 14mm; bottom: 16mm; height: 60mm; border-radius: 10px; overflow: hidden; }
  .coverpic svg { width: 100%; height: 100%; display: block; }
  .chart svg { width: 100%; height: auto; display: block; border-radius: 8px; }
  .cap { font-size: 10px; color: #6b6a65; margin: 2mm 0 7mm; }
  table.map { font-size: 10.5px; table-layout: fixed; }
  table.map th { vertical-align: bottom; width: 33mm; }
  table.map th:first-child { width: 48mm; }
  table.map .wn { display: block; color: #141413; font-size: 11px; }
  table.map .ph { display: inline-block; margin-top: 1mm; padding: .4mm 2mm; border-radius: 99px; border: 1px solid #141413; color: #141413; font-size: 8.5px; }
  table.map .ph.test { background: #FFC20E; border-color: #FFC20E; }
  table.map .pc { display: block; margin-top: 1mm; font-size: 14px; font-weight: 800; color: #141413; letter-spacing: 0; text-transform: none; }
  table.map td { position: relative; }
  table.map td b { display: block; font-size: 12px; }
  table.map td span { display: block; color: #45443f; margin-top: .6mm; line-height: 1.3; }
  table.map td.dn span.lead { color: #6b6a65; font-size: 9.5px; }
  table.map .dot { position: absolute; right: 2mm; top: 2.4mm; width: 4mm; height: 4mm; border: 1.5px solid #141413; border-radius: 50%; }
  table.map tr.what td { font-size: 9.5px; color: #45443f; background: #f0eee6; border-bottom: none; }
  .mile { display: grid; grid-template-columns: 1fr 1fr; gap: 5mm; margin-top: 6mm; }
  .mile div { border: 1.5px solid #141413; border-radius: 8px; padding: 4mm; font-size: 11.5px; line-height: 1.4; }
  .mile b { display: block; font-size: 15px; margin-bottom: 1mm; }
  .dayhead { display: flex; justify-content: space-between; align-items: flex-end; gap: 8mm; }
  .daypic { width: 44mm; flex-shrink: 0; margin-top: 7mm; margin-bottom: 6mm; border-radius: 8px; overflow: hidden; }
  .daypic svg { width: 100%; height: auto; display: block; }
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
  <div class="coverpic">${darkPicture(artForGoal(goals.goal), 690, 230, ART.butter, "A line drawing for your goal on a dark field")}</div>
</section>
<section class="page">
  <div class="top"><span>marinlazic.com</span><span>Your four weeks</span></div>
  <h2>Your four weeks.</h2>
  <p class="lede">Test, build, push, test again. The bar gets a little heavier each week, then you test to see what changed.</p>
  <div class="chart">${loadChart(program.intensity)}</div>
  <p class="cap">Your first lift each day, as a % of your week 1 number. Gold dots are the test weeks.</p>
  ${weekMap(program)}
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
