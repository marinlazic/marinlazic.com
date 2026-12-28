import { existsSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sheetsToText } from "../client/src/lib/readProgramFile";
import { ENV } from "./_core/env";
import { programReportHtml } from "./email";
import { KIT_PROGRAM_SEQUENCE_ID, flushKit, kitOnProgramReport } from "./kit";
import { readProgram } from "./programRead";
import { SAMPLE_TEXT, buildReport, deliveryDay, cleanText, isCarry, isGround, movementOf, normalizeProgram, parseProgramText, pctOf, planeOf, readableProgram, repsNumber } from "../shared/programCheck";

const plane = (name: string) => planeOf({ name, movement: movementOf(name) });
const run = (t: string, goal: any = "strength", harder: any = "same") => buildReport(parseProgramText(t), { goal, harder });

describe("planes of motion", () => {
  it("counts the bench press as sagittal, which is Marin's rule", () => {
    for (const n of ["Bench press", "Incline dumbbell press", "Push up", "Cable fly", "Lateral pulldown", "Lat pulldown", "Back squat", "Barbell row"]) expect(plane(n), n).toBe("sagittal");
  });
  it("finds side to side and rotation work", () => {
    for (const n of ["Lateral lunge", "Side plank", "Lateral raise", "Suitcase carry", "Copenhagen plank", "Cossack squat"]) expect(plane(n), n).toBe("frontal");
    for (const n of ["Pallof press", "Cable chop", "Russian twist", "Landmine rotation"]) expect(plane(n), n).toBe("transverse");
    expect(plane("Easy run 30 min")).toBeNull();
  });
});

describe("gym shorthand", () => {
  it("does not count a lat raise as pulling", () => {
    const want: Record<string, string> = { "Lat raise": "extra", "DB lat raises": "extra", "Lat lunge": "single", "Lat pulldown": "pull", "Lat pullover": "pull", "SL RDL": "single", BSS: "single", GHR: "hinge", "Row erg": "cardio", "Barbell row": "pull", "Slam ball": "power" };
    for (const [n, m] of Object.entries(want)) expect(movementOf(n), n).toBe(m);
    expect(plane("Lat raise")).toBe("frontal");
  });
});

describe("reps and percentages", () => {
  it("reads reps and works out the percentage", () => {
    expect(repsNumber("8-10")).toBe(9);
    expect(repsNumber("45s")).toBeNull();
    expect(repsNumber("AMRAP")).toBeNull();
    expect(pctOf({ reps: "5" })).toBe(86);
    expect(pctOf({ reps: "10" })).toBe(75);
    expect(pctOf({ reps: "5", pct: 70 })).toBe(70);
  });
});

describe("the five checks", () => {
  it("push, pull, legs: push heavy, one plane short, nothing written, volume low", () => {
    const r = run(SAMPLE_TEXT);
    expect(r.checks.balance).toMatchObject({ push: 11, pull: 6, status: "fix" });
    expect(r.checks.balance.fix).toBe("Add 5 sets of rows or pulldowns a week.");
    expect(r.checks.planes).toMatchObject({ sets: { frontal: 3, transverse: 0 }, status: "fix" });
    expect(r.checks.overload.status).toBe("missing");
    expect(r.checks.overload.plan[0]).toEqual({ lift: "Leg press", weeks: ["4 x 10", "4 x 11", "4 x 12", "4 x 10, add 2.5 to 5%"] });
    expect(r.checks.volume.zones.heavy).toBe(0);
    expect(r.passed).toBe(0);
    expect(r.topCheck).toBe("overload");
  });

  it("sees overload across written weeks", () => {
    const r = run("Week 1\nMonday\nBack squat 4x5 70%\nBench press 4x5 70%\n\nWeek 2\nMonday\nBack squat 4x5 75%\nBench press 4x5 75%");
    expect(r.checks.overload.status).toBe("good");
    expect(r.checks.overload.evidence[0]).toBe("Back squat: 4 x 5 at 70%, up to 4 x 5 at 75%");
    // Only week 1 counts toward weekly sets.
    expect(r.checks.balance.push).toBe(4);
  });

  it("does not call a lighter later week progress", () => {
    const r = run("Week 1\nMonday\nBack squat 4x5 80%\nWeek 2\nMonday\nBack squat 4x8 60%", "strength", "plan");
    expect(r.checks.overload.status).toBe("fix");
  });

  it("accepts a written rule, and does not take the person's word for it", () => {
    expect(run("Monday\nBack squat 4x5\nBench press 4x5\nAdd 2.5 kg every week").checks.overload.status).toBe("good");
    expect(run("Monday\nBack squat 4x5\nBench press 4x5", "strength", "plan").checks.overload.status).toBe("fix");
  });

  it("a full program passes all five", () => {
    const r = run(`Monday
Back squat 4x5
Bench press 4x5
Chest supported row 4x6
Pallof press 3x10
Turkish get up 3x2
Lateral lunge 3x8
Wednesday
Trap bar deadlift 4x5
Overhead press 4x6
Chin up 4x6
Side plank 3x30s
Friday
Front squat 3x6
Romanian deadlift 3x8
Dumbbell row 3x10
Push up 3x12
Cable chop 3x10
Reverse lunge 3x8
Farmer carry 3x40m
Add 2.5 kg every week`);
    expect(Object.values(r.checks).map(c => c.status)).toEqual(["good", "good", "good", "good", "good"]);
    expect(r.passed).toBe(5);
    expect(r.topGap).toBeNull();
  });

  it("handles a runner with no lifting", () => {
    const r = run("Tuesday: intervals 40 min\nThursday: easy run 45 min\nSaturday: long run 90 min", "sport");
    expect(r.checks.balance.status).toBe("missing");
    expect(r.checks.planes.status).toBe("missing");
    expect(r.checks.overload.plan).toEqual([]);
  });
});

describe("ground to standing and carries", () => {
  it("knows which exercises count", () => {
    for (const n of ["Turkish get up", "TGU", "KB get-up", "Burpees", "Man makers", "Kneeling to standing"]) expect(isGround(n), n).toBe(true);
    for (const n of ["Sit up", "Deadlift", "Push up", "Step up", "Box jump"]) expect(isGround(n), n).toBe(false);
    for (const n of ["Farmer's walk", "Farmers carry", "Suitcase carry", "Sandbag carry", "Yoke walk", "Rucking 5 km"]) expect(isCarry(n), n).toBe(true);
    for (const n of ["Suitcase deadlift", "Farmer hold", "Walking lunge", "Easy walk", "Dead bug"]) expect(isCarry(n), n).toBe(false);
    expect(movementOf("Kettlebell get up")).toBe("core");
    expect(movementOf("Yoke walk")).toBe("core");
    expect(movementOf("Rucking")).toBe("cardio");
  });
  it("says what is missing and how much to add", () => {
    expect(run(SAMPLE_TEXT).checks.ground).toMatchObject({ getUps: 0, carries: 0, status: "missing" });
    const r = run("Monday\nBack squat 4x5\nFarmer carry 4x40m\nTurkish get up 2x3").checks.ground!;
    expect(r).toMatchObject({ getUps: 2, carries: 4, status: "fix", fix: "Add 1 set of Turkish get ups a week, 2 or 3 each side." });
    expect(r.finding).toBe("You have only 2 sets of ground to standing work. You have 4 sets of loaded carries.");
  });
  it("still shows a report saved with four checks", () => {
    const old = run(SAMPLE_TEXT);
    delete old.checks.ground;
    const html = programReportHtml({ report: old, reportUrl: "x" });
    expect(html).toContain(" of 4 good");
    expect(html).not.toContain("Ground to standing");
    expect(html).not.toContain("ground-low.png");
  });
});

describe("spreadsheets without AI", () => {
  it("reads columns of exercise, sets and reps, and Excel's date for 8-10", () => {
    const text = sheetsToText([
      { sheet: "Week 1", data: [["Monday"], ["Exercise", "Sets", "Reps", "Load"], ["Back squat", 4, 5, "75%"], ["Bench press", 4, new Date(Date.UTC(2026, 9, 8)), null]] },
      { sheet: "Week 2", data: [["Monday"], ["Exercise", "Sets", "Reps", "Load"], ["Back squat", 4, 5, "80%"], ["Bench press", 5, "8-10", null]] },
      { sheet: "Notes", data: [["Sleep more"]] },
    ]);
    const p = parseProgramText(text);
    expect(p.weeks).toBe(2);
    expect(p.days).toHaveLength(1);
    expect(p.days[0].items[0]).toMatchObject({ name: "Back squat", sets: 4, reps: "5", pct: 75, peak: { pct: 80 } });
    expect(p.days[0].items[1]).toMatchObject({ name: "Bench press", sets: 4, reps: "8-10", peak: { sets: 5 } });
  });
});

describe("reading files", () => {
  const gemini = (body: unknown, ok = true) => vi.fn(async () => new Response(JSON.stringify(body), { status: ok ? 200 : 429 }));
  const answer = (o: unknown) => ({ candidates: [{ content: { parts: [{ text: JSON.stringify(o) }] } }] });
  afterEach(() => { vi.unstubAllGlobals(); ENV.geminiApiKey = key; });
  const key = ENV.geminiApiKey;

  it("sends a PDF to Gemini and cleans what comes back", async () => {
    ENV.geminiApiKey = "k";
    const f = gemini(answer({ weeks: 1, days: [{ name: "A", items: [{ name: "Bench press", movement: "pull", sets: 3, reps: "8" }, { name: "Row", movement: "pull" }] }] }));
    vi.stubGlobal("fetch", f);
    const r = await readProgram({ mime: "application/pdf", data: "AAAA" });
    expect(r).toMatchObject({ ok: true, by: "ai", program: { days: [{ items: [{ movement: "push" }, { guessed: true }] }] } });
    const sent = JSON.parse((f.mock.calls[0] as any)[1].body);
    expect(sent.contents[0].parts[0]).toEqual({ inlineData: { mimeType: "application/pdf", data: "AAAA" } });
  });
  it("falls back for text and says busy for a file when the quota is used up", async () => {
    ENV.geminiApiKey = "k";
    vi.stubGlobal("fetch", gemini("You exceeded your current quota", false));
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await readProgram({ text: SAMPLE_TEXT })).toMatchObject({ ok: true, by: "rules" });
    expect(await readProgram({ mime: "image/jpeg", data: "AAAA" })).toEqual({ ok: false, reason: "busy" });
  });
});

describe("Kit follow up", () => {
  const key = ENV.kitApiKey;
  afterEach(() => { vi.unstubAllGlobals(); ENV.kitApiKey = key; });
  const run = async (tags: string[]) => {
    ENV.kitApiKey = "k";
    const calls: string[] = [];
    vi.stubGlobal("fetch", vi.fn(async (u: string, o: any = {}) => {
      calls.push(`${o.method ?? "GET"} ${u.replace("https://api.kit.com/v4", "")}`);
      if (u.includes("/subscribers/7/tags")) return Response.json({ tags: tags.map((name, id) => ({ id, name })) });
      if (u.includes("/tags?")) return Response.json({ tags: [{ id: 1, name: "source-program-audit" }] });
      if (u.includes("/custom_fields")) return Response.json({ custom_fields: [] });
      return Response.json({ subscriber: { id: 7 }, tag: { id: 1 } });
    }));
    kitOnProgramReport("sam@example.com", "Sam", { score: "2 of 5", topGap: "progressive overload", topFix: "Write it down." });
    await flushKit();
    return calls;
  };
  it("starts the sequence, but not for someone who has bought", async () => {
    expect(await run([])).toContain(`POST /sequences/${KIT_PROGRAM_SEQUENCE_ID}/subscribers`);
    expect((await run(["purchased"])).join()).not.toContain("/sequences/");
  });
});

describe("report email", () => {
  it("draws every result with a picture file that exists", () => {
    const html = programReportHtml({ report: run(SAMPLE_TEXT), reportUrl: "x" });
    const files = [...html.matchAll(/images\/email\/program-check\/([\w-]+\.png)/g)].map(m => m[1]);
    expect(files).toEqual(["balance-6-3.png", "sagittal-good.png", "frontal-low.png", "transverse-low.png", "overload-low.png", "ground-low.png", "carry-low.png"]);
    for (const f of files) expect(existsSync(`client/public/images/email/program-check/${f}`), f).toBe(true);
    expect(html).not.toContain("<svg");
    expect(html.length).toBeLessThan(90_000); // Gmail cuts off long emails.
  });
  it("shows the five results, asks a question, and gives no price and no call", () => {
    const html = programReportHtml({ name: "Sam <b>", report: run(SAMPLE_TEXT), reportUrl: "https://marinlazic.com/program-check/x" });
    for (const t of ["Push and pull", "Planes of motion", "Progressive overload", "Volume and percentages", "Ground to standing and carries", " of 5 good", "Reply and tell me"]) expect(html).toContain(t);
    expect(html).not.toMatch(/<b>|249|\bcall\b|—/i);
  });
});

describe("cleaning", () => {
  it("strips links and markup from names, because they go into an email", () => {
    expect(cleanText('Win big https://evil.example/x <a href="y">click</a> evil.com')).not.toMatch(/http|<|>|evil\.com/);
    const p = normalizeProgram({ days: [{ name: "A", items: [{ name: "Bench press", sets: 9999, reps: "x".repeat(500), movement: "pull" }] }] });
    expect(p.days[0].items[0]).toMatchObject({ movement: "push", sets: 3, guessed: true });
    expect(p.days[0].items[0].reps.length).toBeLessThanOrEqual(20);
  });
  it("keeps decimals", () => {
    expect(cleanText("Add 2.5 kg every week.")).toBe("Add 2.5 kg every week");
  });
  it("survives junk", () => {
    for (const j of [null, {}, { days: "x" }, { days: [null, { items: [null, 3] }] }]) expect(normalizeProgram(j).days).toEqual([]);
    expect(readableProgram(parseProgramText("hello there"))).toBe(false);
    expect(readableProgram(parseProgramText(SAMPLE_TEXT))).toBe(true);
  });
  it("no report line has an em dash", () => {
    for (const g of ["strength", "muscle", "sport", "health"]) for (const h of ["same", "feel", "plan"]) expect(JSON.stringify(run(SAMPLE_TEXT, g, h))).not.toMatch(/—|undefined|NaN/);
  });
});

describe("delivery day", () => {
  it("counts three working days in Sydney and skips the weekend", () => {
    expect(deliveryDay(new Date("2027-01-04T01:00:00Z"))).toMatch(/Thursday,? 7 January/);
    expect(deliveryDay(new Date("2027-01-07T01:00:00Z"))).toMatch(/Tuesday,? 12 January/);
    // Still Sunday in UTC, already Monday in Sydney.
    expect(deliveryDay(new Date("2027-01-03T20:00:00Z"))).toMatch(/Thursday,? 7 January/);
  });
});
