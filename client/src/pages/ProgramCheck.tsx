// /program-check: where the Instagram stories send people (Marin, 28 Dec 2026).
// It says what they get, takes an email, opens the uploader, then shows the
// report and emails it. /program-check/<token> is the saved report.
import { useEffect, useRef, useState } from "react";
import { useParams } from "wouter";
import { Check, AlertCircle, FileUp, Loader2 } from "lucide-react";
import { ConsentNote } from "@/components/ConsentNote";
import { BalanceArt, CarryWalk, GroundArt, OverloadArt, PageArt, PlanesArt, PlayInView, ProgramReportView, ReportReel, ReportSummary, RewriteOffer, VolumeArt } from "@/components/ProgramReport";
import { getSessionId } from "@/hooks/useAnalytics";
import { getAttribution } from "@/lib/attribution";
import { ACCEPT, FileProblem, readProgramFile, type ProgramSource } from "@/lib/readProgramFile";
import { trpc } from "@/lib/trpc";
import { AUDITS, REWRITE, REWRITE_QUESTIONS, GOALS, HARDER, MOVEMENTS, MOVEMENT_LABEL, SAMPLE_TEXT, buildReport, checkCount, parseProgramText, type Goal, type Harder, type Movement, type Program, type Report } from "@shared/programCheck";
import { Navigation } from "./InformationPage";

const SAMPLE = buildReport(parseProgramText(SAMPLE_TEXT), { goal: "strength", harder: "same" });
const STORE = "ml_program_check";

const store = {
  get: () => { try { return window.sessionStorage.getItem(STORE); } catch { return null; } },
  set: (v: string | null) => { try { v ? window.sessionStorage.setItem(STORE, v) : window.sessionStorage.removeItem(STORE); } catch { /* private mode */ } },
};

function Problem({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p className="flex items-start gap-2 mt-3 text-[15px] text-ink" role="alert">
      <AlertCircle className="w-4 h-4 mt-1 shrink-0" /> {text}
    </p>
  );
}

const FOOT_LINKS = [
  ["Programs", "/library"], ["Coaching", "/executive-health-performance"], ["Pricing", "/pricing"], ["Contact", "/#contact"],
  ["Instagram", "https://www.instagram.com/marinLazic"], ["LinkedIn", "https://www.linkedin.com/in/marinlazic"], ["Privacy", "/privacy"],
];

/** Marin's credentials, in the words already used on the Burnout pages. No Olympic rings: they are protected in Australia. */
const FACTS = [
  { n: "Paris 2024", t: "Olympic campaign", c: "bg-[#F6DC98] col-span-2 sm:col-span-1" },
  { n: "4", t: "international campaigns", c: "bg-[#8FB3E2]" },
  { n: "15+", t: "years coaching", c: "bg-[#CCDED5]" },
];

/** A short footer for these pages only: who is behind the check, a drawing and a few links. */
function CheckFooter() {
  return (
    <footer className="bg-ink text-ivory px-5 sm:px-8 lg:px-12 pt-12 pb-16">
      <div className="max-w-[1180px] mx-auto">
        <h2 className="ml-h2 !text-ivory">Olympic strength and conditioning coach.</h2>
        <PlayInView>
          <div className="grid grid-cols-2 sm:grid-cols-[2fr_1fr_1fr] gap-3 mt-5 mb-4">
            {FACTS.map((f, i) => (
              <div key={f.n} style={{ "--i": i * 4 } as React.CSSProperties} className={`pc-pop rounded-xl p-5 text-ink ${f.c}`}>
                <p className="font-heading font-bold text-[44px] sm:text-[56px] leading-none tracking-[-0.04em]">{f.n}</p>
                <p className="text-base font-medium mt-2">{f.t}</p>
              </div>
            ))}
          </div>
        </PlayInView>
        <CarryWalk />
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 mt-5">
          {FOOT_LINKS.map(([label, href]) => <a key={label} href={href} className="py-2.5 text-base font-medium hover:underline">{label}</a>)}
        </nav>
      </div>
    </footer>
  );
}

const Page = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-screen bg-ivory text-ink flex flex-col">
    <Navigation />
    <main className="flex-1 px-5 pt-6 pb-16 sm:px-8 sm:pt-10 lg:px-12">
      <div className="max-w-[1180px] mx-auto">{children}</div>
    </main>
    <CheckFooter />
  </div>
);

// ─── 1. The landing page ────────────────────────────────────────────────────

function SignupForm({ onToken }: { onToken: (t: string) => void }) {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const start = trpc.programCheck.start.useMutation();
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    const a = getAttribution();
    start.mutate(
      {
        email: email.trim(), firstName: firstName.trim() || undefined, sessionId: getSessionId() || undefined,
        landingPath: a.landingPath, referrer: a.referrer, utmSource: a.utm_source, utmMedium: a.utm_medium, utmCampaign: a.utm_campaign,
      },
      {
        onSuccess: r => onToken(r.token),
        onError: err => setError(err.data?.code === "TOO_MANY_REQUESTS" ? err.message : "Something went wrong. Try again, or email marin@marinlazic.coach."),
      }
    );
  };
  return (
    <div className="w-full max-w-[560px] text-left">
      <form onSubmit={submit} noValidate className="grid sm:grid-cols-[10rem_1fr] gap-2" aria-label="Check my program">
        <input className="ml-input" type="text" value={firstName} onChange={e => setFirstName(e.target.value)} placeholder="First name" aria-label="First name" autoComplete="given-name" maxLength={100} />
        <input className="ml-input" type="email" inputMode="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="your@email.com" aria-label="Email" autoComplete="email" required />
        <button type="submit" className="ml-btn ml-btn-dark sm:col-span-2" disabled={start.isPending}>{start.isPending ? "One moment" : "Check my program"}</button>
      </form>
      <Problem text={error} />
      <ConsentNote />
    </div>
  );
}

const S = SAMPLE.checks;
const GETS: { title: string; text: string; art: React.ReactNode }[] = [
  { title: "Push and pull", text: "How many sets you push, how many you pull, and what to change if one side is ahead.", art: <BalanceArt push={S.balance.push} pull={S.balance.pull} /> },
  { title: "Planes of motion", text: "Forward and back, side to side, and rotation. Most gym lifts only go forward and back. That includes the bench press.", art: <PlanesArt sets={S.planes.sets} /> },
  { title: "Progressive overload", text: "Whether your program gets harder over time. If it does not, you get the next four weeks for your own lifts.", art: <OverloadArt status="missing" /> },
  { title: "Volume and percentages", text: "Your weekly sets for each movement, and how much of it is heavy, medium or light.", art: <VolumeArt v={S.volume} /> },
  { title: "Ground to standing and carries", text: "Whether you train getting off the floor and walking with a load. Most gym programs have neither.", art: <GroundArt getUps={S.ground!.getUps} carries={S.ground!.carries} /> },
];

function Landing({ onToken }: { onToken: (t: string) => void }) {
  // The second sentence holds its place while loading, and goes after the tenth.
  const audits = trpc.programCheck.audits.useQuery(undefined, { staleTime: 0 });
  return (
    <>
      <section className="grid lg:grid-cols-2 gap-x-14 gap-y-5 items-center lg:py-6">
        <div className="lg:self-end">
          <p className="rounded-xl bg-[#F6DC98] px-4 py-3 mb-5 max-w-xl font-heading font-bold text-[20px] leading-[1.25] tracking-[-0.02em] text-balance">
            Send me your program.{audits.data?.open !== false && <span className={audits.data ? "" : "invisible"}> I'll audit the first {AUDITS} and help you out.</span>}
          </p>
          <h1 className="bo-title">What is your program missing?</h1>
        </div>
        <div className="lg:row-span-2"><ReportReel report={SAMPLE} /></div>
        <div className="lg:self-start">
          <p className="ml-lede mb-5 max-w-xl">Send me one week of training. I check it for five things, including ground to standing and loaded carries. The report is free.</p>
          <div id="start" className="scroll-mt-24"><SignupForm onToken={onToken} /></div>
        </div>
      </section>

      <section className="mt-16 sm:mt-24" aria-labelledby="gets">
        <h2 id="gets" className="ml-h2 max-w-2xl">What you get back</h2>
        <p className="ml-lede mt-3 max-w-2xl">These drawings come from a common three day program: push, pull, legs. Yours will show your own numbers.</p>
        <div className="grid md:grid-cols-2 gap-4 mt-8">
          {GETS.map((g, i) => (
            <article key={g.title} className={`bg-oat rounded-xl p-5 sm:p-8 flex flex-col ${i === 4 ? "md:col-span-2" : ""}`}>
              <h3 className="font-heading font-bold text-[24px] leading-[1.15] tracking-[-0.02em]">{i + 1}. {g.title}</h3>
              <p className="text-base leading-[1.5] text-body mt-2 mb-6">{g.text}</p>
              <div className="mt-auto w-full max-w-[440px] mx-auto"><PlayInView>{g.art}</PlayInView></div>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16 sm:mt-24 grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
        <div>
          <h2 className="ml-h2">How it works</h2>
          <ol className="mt-6">
            {["Leave your email.", "Send one week of your program. A PDF, a spreadsheet, a photo, or just paste it.", "Check I read it right. Your report opens on the page, and I email you a copy."].map((t, i) => (
              <li key={t} className="flex gap-5 py-4 border-t border-line text-[17px] leading-[1.45] text-ink">
                <span className="font-heading font-bold text-2xl leading-none w-6 shrink-0">{i + 1}</span>{t}
              </li>
            ))}
          </ol>
        </div>
        <div className="bg-oat rounded-xl p-6 sm:p-8">
          <h2 className="ml-h3">Who checks it</h2>
          <p className="ml-lede mt-3">
            I'm Marin Lazic, National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team. I chose these five checks. The site reads your program and marks it against them.
          </p>
          <p className="ml-lede mt-3">No written program? Write down what you did last week. That works too.</p>
          <a href="#start" className="ml-btn ml-btn-dark mt-6">Check my program</a>
        </div>
      </section>
    </>
  );
}

// ─── 2. The uploader ────────────────────────────────────────────────────────

function Uploader({ problem, onSource }: { problem: string; onSource: (s: ProgramSource) => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [opening, setOpening] = useState(false);
  const [over, setOver] = useState(false);
  const pick = async (file?: File | null) => {
    if (!file) return;
    setError("");
    setOpening(true);
    try {
      onSource(await readProgramFile(file));
    } catch (err) {
      setError(err instanceof FileProblem ? err.message : "I could not open that file. Try another one, or paste the program.");
    } finally {
      setOpening(false);
    }
  };
  return (
    <>
      <h1 className="bo-title">Send me one week.</h1>
      <p className="ml-lede mt-3 max-w-xl">If you have more than one week, send it all. I can then see if it gets harder.</p>
      <Problem text={error || problem} />
      <div className="grid lg:grid-cols-2 gap-4 mt-8">
        <label
          className={`rounded-xl p-6 sm:p-10 min-h-[220px] flex flex-col items-center justify-center text-center cursor-pointer border-2 border-dashed focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ink ${over ? "border-ink bg-stone" : "border-[#C9C6BA] bg-oat hover:border-ink"}`}
          onDragOver={e => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={e => { e.preventDefault(); setOver(false); void pick(e.dataTransfer.files[0]); }}
        >
          {opening ? <Loader2 className="w-9 h-9 animate-spin" aria-hidden="true" /> : <FileUp className="w-9 h-9" strokeWidth={1.75} aria-hidden="true" />}
          <span className="font-heading font-bold text-[22px] leading-tight mt-4">{opening ? "Opening your file" : "Choose a file or photo"}</span>
          <span className="text-[15px] text-mute mt-2">PDF, spreadsheet (.xlsx, .csv), photo or screenshot</span>
          <input type="file" accept={ACCEPT} className="sr-only" disabled={opening} onChange={e => { void pick(e.target.files?.[0]); e.target.value = ""; }} />
        </label>
        <form className="bg-oat rounded-xl p-5 sm:p-6 flex flex-col" onSubmit={e => { e.preventDefault(); if (text.trim().length < 10) return setError("Paste at least two exercises, one on each line."); onSource({ text: text.trim().slice(0, 60_000) }); }}>
          <label htmlFor="program-text" className="font-heading font-bold text-[22px] leading-tight">Or paste it</label>
          <textarea id="program-text" className="ml-input mt-3 flex-1 min-h-[200px] leading-relaxed" value={text} onChange={e => setText(e.target.value)} spellCheck={false} placeholder={"Monday\nBack squat 4x5 at 75%\nBench press 4x8\n\nThursday\nDeadlift 3x5"} />
          <button type="submit" className="ml-btn ml-btn-dark mt-3" disabled={opening}>Use this</button>
        </form>
      </div>
      <p className="ml-small mt-4">Google's AI reads your file. I do not keep the file, only the exercises in it.</p>
    </>
  );
}

// ─── 3. Two questions, and "did I read this right?" ─────────────────────────

type Chosen = Program & { days: { name: string; items: (Program["days"][number]["items"][number] & { chosen?: boolean })[] }[] };

function Chips<T extends string>({ label, options, value, onPick }: { label: string; options: Record<T, string>; value: T | null; onPick: (v: T) => void }) {
  return (
    <fieldset>
      <legend className="font-heading font-bold text-[20px] leading-tight mb-3">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {(Object.keys(options) as T[]).map(k => (
          <button key={k} type="button" aria-pressed={value === k} onClick={() => onPick(k)} className={`min-h-12 px-4 py-2 rounded-lg border text-base font-medium text-left leading-tight ${value === k ? "bg-ink text-ivory border-ink" : "bg-ivory text-ink border-[#C9C6BA] hover:border-ink"}`}>
            {options[k]}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function Confirm({ program, setProgram, busy, error, onBack, onDone }: { program: Chosen | null; setProgram: (p: Chosen) => void; busy: boolean; error: string; onBack: () => void; onDone: (goal: Goal, harder: Harder) => void }) {
  const [goal, setGoal] = useState<Goal | null>(null);
  const [harder, setHarder] = useState<Harder | null>(null);
  const set = (d: number, i: number, movement: Movement) => {
    if (!program) return;
    setProgram({ ...program, days: program.days.map((day, x) => (x !== d ? day : { ...day, items: day.items.map((e, y) => (y === i ? { ...e, movement, chosen: true } : e)) })) });
  };
  const unsure = program?.days.flatMap(d => d.items).filter(e => e.movement === "none").length ?? 0;
  return (
    <>
      <h1 className="bo-title">Two quick questions.</h1>
      <div className="grid lg:grid-cols-2 gap-8 mt-8">
        <Chips label="What is the program for?" options={GOALS} value={goal} onPick={setGoal} />
        <Chips label="How does it get harder?" options={HARDER} value={harder} onPick={setHarder} />
      </div>
      <div className="mt-12" aria-live="polite">
        {!program ? (
          <p className="bg-oat rounded-xl p-6 sm:p-8 flex items-center gap-4 text-[17px]"><Loader2 className="w-6 h-6 animate-spin shrink-0" aria-hidden="true" /> Reading your program. A photo or PDF can take up to a minute.</p>
        ) : (
          <>
            <h2 className="ml-h2">Did I read this right?</h2>
            <p className="ml-lede mt-2">Change the type on anything I got wrong.{unsure ? ` I'm not sure about ${unsure === 1 ? "one exercise" : `${unsure} exercises`}.` : ""}{program.weeks > 1 ? ` I found ${program.weeks} weeks. This is week 1.` : ""}</p>
            <div className="columns-1 md:columns-2 gap-4 mt-6">
              {program.days.map((day, d) => (
                <section key={d} className="bg-oat rounded-xl p-5 mb-4 break-inside-avoid">
                  <h3 className="ml-h3 mb-2 [overflow-wrap:anywhere]">{day.name}</h3>
                  {day.items.map((e, i) => (
                    <div key={i} className="grid grid-cols-[1fr_9.5rem] gap-3 items-center py-2 border-t border-line">
                      <p className="min-w-0 leading-snug">
                        <span className="font-medium [overflow-wrap:anywhere]">{e.name}</span>
                        <span className="block text-[13px] text-mute">
                          {e.minutes ? `${e.minutes} min` : `${e.sets} sets${e.reps ? ` x ${e.reps}` : ""}${e.pct ? ` at ${e.pct}%` : e.kg ? ` at ${e.kg} kg` : ""}`}{e.guessed ? ". No sets written, so I count 3" : ""}
                        </span>
                      </p>
                      <select aria-label={`Type for ${e.name}`} value={e.movement} onChange={ev => set(d, i, ev.target.value as Movement)} className={`h-11 w-full rounded-lg bg-ivory px-2 text-[15px] ${e.movement === "none" ? "border-2 border-signal" : "border border-[#C9C6BA]"}`}>
                        {MOVEMENTS.map(m => <option key={m} value={m}>{MOVEMENT_LABEL[m]}</option>)}
                      </select>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </>
        )}
      </div>
      <Problem text={error} />
      <div className="flex flex-col sm:flex-row gap-3 mt-6">
        <button type="button" className="ml-btn ml-btn-dark" disabled={!program || !goal || !harder || busy} onClick={() => onDone(goal!, harder!)}>{busy ? "Making your report" : "Show my report"}</button>
        <button type="button" className="ml-btn" disabled={busy} onClick={onBack}>Send a different file</button>
      </div>
      {program && (!goal || !harder) && <p className="ml-small mt-3">Answer the two questions at the top first.</p>}
    </>
  );
}

// ─── 4. The report ──────────────────────────────────────────────────────────

/** What a buyer sees after paying: thanks, the questions, and what happens next. */
function AfterPayment({ token, answered }: { token: string; answered: boolean }) {
  const [a, setA] = useState<Record<string, string>>({});
  const save = trpc.programCheck.answers.useMutation();
  const done = answered || save.isSuccess;
  const ready = REWRITE_QUESTIONS.every(q => a[q.id]?.trim());
  const steps = ["You paid", "You answer seven questions", "I write your 4 week program", "I email you a spreadsheet within 3 working days"];
  return (
    <section className="rounded-xl p-5 sm:p-10 bg-[#CCDED5] mb-10">
      <div className="grid grid-cols-[1fr_110px] sm:grid-cols-[1fr_240px] gap-4 items-center">
        <div>
          <h1 className="bo-title">{done ? "I have what I need." : "Thanks. You're in."}</h1>
          <p className="text-[17px] leading-[1.5] mt-3 max-w-xl">{done ? "I will email you your 4 week program as a spreadsheet within 3 working days. If I have a question, I will email you before that." : `Your payment went through and a confirmation is in your email. I have your program. I need seven short answers before I write. ${REWRITE.delivery}`}</p>
        </div>
        <PlayInView><PageArt /></PlayInView>
      </div>
      <ol className="grid grid-cols-2 lg:grid-cols-4 gap-2 mt-6">
        {steps.map((s, i) => {
          const ok = i === 0 || (i === 1 && done);
          return <li key={s} className={`rounded-lg p-4 text-[15px] leading-snug font-medium ${ok ? "bg-ink text-ivory" : "bg-ivory text-ink"}`}><span className="block font-heading font-bold text-2xl mb-1">{ok ? <Check className="w-6 h-6" aria-label="Done" /> : i + 1}</span>{s}</li>;
        })}
      </ol>
      {!done && (
        <form className="grid gap-7 mt-8" onSubmit={e => { e.preventDefault(); if (ready) save.mutate({ token, answers: a }); }}>
          {REWRITE_QUESTIONS.map(q =>
            "options" in q ? (
              <fieldset key={q.id}>
                <legend className="font-heading font-bold text-xl mb-3">{q.q}</legend>
                <div className="flex flex-wrap gap-2">
                  {q.options.map(o => <button key={o} type="button" aria-pressed={a[q.id] === o} onClick={() => setA(x => ({ ...x, [q.id]: o }))} className={`min-h-12 min-w-12 px-4 rounded-lg text-base font-medium ${a[q.id] === o ? "bg-ink text-ivory" : "bg-ivory text-ink"}`}>{o}</button>)}
                </div>
              </fieldset>
            ) : (
              <label key={q.id} className="block">
                <span className="block font-heading font-bold text-xl">{q.q}</span>
                <span className="block text-[15px] text-body mt-1 mb-3">{q.hint}</span>
                <textarea rows={3} maxLength={1500} value={a[q.id] ?? ""} onChange={e => setA(x => ({ ...x, [q.id]: e.target.value }))} className="w-full rounded-lg bg-ivory p-4 text-base text-ink border border-ink/20" />
              </label>
            )
          )}
          <div>
            <button type="submit" className="ml-btn ml-btn-dark w-full sm:w-auto disabled:opacity-50" disabled={!ready || save.isPending}>{save.isPending ? "Sending" : "Send my answers"}</button>
            {!ready && <p className="ml-small mt-3">Answer all seven to send.</p>}
            {save.isError && <Problem text="That did not send. Your answers are still here, so try again." />}
          </div>
        </form>
      )}
    </section>
  );
}

function ReportPage({ report, name, token, paid, answered, note, onAgain }: { report: Report; name?: string | null; token: string; paid?: boolean; answered?: boolean; note: string; onAgain?: () => void }) {
  const want = trpc.programCheck.want.useMutation({ onSuccess: r => { if (r.url) window.location.href = r.url; else if (r.paid) window.location.href = `/program-check/${token}`; } });
  const leaving = want.isPending || Boolean(want.data?.url || want.data?.paid);
  return (
    <>
      {paid && <AfterPayment token={token} answered={Boolean(answered)} />}
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 mb-8">
        <div className="max-w-2xl">
          <p className="ml-meta mb-3">{name ? `${name}, your program report` : "Your program report"}</p>
          {paid ? <h2 className="bo-title">{report.headline}</h2> : <h1 className="bo-title">{report.headline}</h1>}
        </div>
        <p className="font-heading font-bold text-[84px] sm:text-[120px] leading-[.8] tracking-[-0.05em]">{report.passed}<span className="text-[.32em] text-mute tracking-[-0.02em]"> of {checkCount(report)} good</span></p>
      </div>
      <p className="ml-small mb-6">{note}</p>
      <ReportSummary report={report} />
      <ProgramReportView report={report} />
      {!paid && <div className="mt-4"><RewriteOffer report={report} asked={want.isSuccess && !leaving} busy={leaving} onWant={() => want.mutate({ token })} /></div>}
      {want.isError && <Problem text="That did not send. Email marin@marinlazic.coach and I will reply." />}
      <section className="mt-4 rounded-xl p-5 sm:p-10 bg-[#CCDED5] grid grid-cols-[1fr_120px] sm:grid-cols-[1fr_240px] gap-x-4 gap-y-5 items-center">
        <div>
          <h2 className="ml-h2">Got another program?</h2>
          <p className="text-[17px] leading-[1.5] mt-2">Your next block, or a training partner's.</p>
        </div>
        <PlayInView><PageArt /></PlayInView>
        <div className="col-span-2">
          {onAgain ? <button type="button" className="ml-btn ml-btn-dark w-full sm:w-auto" onClick={onAgain}>Check another program</button> : <a className="ml-btn ml-btn-dark w-full sm:w-auto" href="/program-check">Check another program</a>}
        </div>
      </section>
      <p className="ml-small mt-6 max-w-xl">This checks what is written in your program. It does not know your technique, your injuries or your health.</p>
    </>
  );
}

const READ_PROBLEM = {
  unreadable: "I could not find a program in that. Try a clearer photo, or paste it with one exercise on each line.",
  busy: "I can't read files right now. Paste the program instead and it will work.",
  limit: "You have sent a lot of files with this link. Start again with your email to send more.",
} as const;

export default function ProgramCheck() {
  const [token, setToken] = useState<string | null>(null);
  const [step, setStep] = useState<"land" | "upload" | "confirm" | "report">("land");
  const [program, setProgram] = useState<Chosen | null>(null);
  const [problem, setProblem] = useState("");
  const [result, setResult] = useState<{ report: Report; emailed: boolean } | null>(null);
  const read = trpc.programCheck.read.useMutation();
  const make = trpc.programCheck.report.useMutation();
  // A slow read from an earlier file must not replace a newer one.
  const turn = useRef(0);

  useEffect(() => {
    const t = store.get();
    if (t) { setToken(t); setStep("upload"); }
  }, []);
  const go = (s: typeof step) => { setStep(s); window.scrollTo({ top: 0, behavior: "auto" }); };
  const restart = () => { store.set(null); setToken(null); setProblem(""); go("land"); };

  const send = async (source: ProgramSource) => {
    const mine = ++turn.current;
    setProgram(null);
    setProblem("");
    go("confirm");
    try {
      const r = await read.mutateAsync({ token: token!, source });
      if (mine !== turn.current) return;
      if (r.ok) return setProgram(r.program);
      setProblem(READ_PROBLEM[r.reason]);
      if (r.reason === "limit") { store.set(null); setToken(null); return go("land"); }
    } catch (err: any) {
      if (mine !== turn.current) return;
      if (err?.data?.code === "NOT_FOUND") return restart();
      setProblem("That did not send. Check your connection and try again.");
    }
    go("upload");
  };
  const finish = (goal: Goal, harder: Harder) => {
    setProblem("");
    make.mutate({ token: token!, goal, harder, program: program! }, {
      onSuccess: r => { setResult(r); go("report"); },
      onError: e => (e.data?.code === "NOT_FOUND" ? restart() : setProblem(e.data?.code === "BAD_REQUEST" ? "I need at least two exercises I can recognise. Set the type on the ones marked in orange." : "That did not work. Try again in a moment.")),
    });
  };

  return (
    <Page>
      {step === "land" && <>{problem && <Problem text={problem} />}<Landing onToken={t => { store.set(t); setToken(t); setProblem(""); go("upload"); }} /></>}
      {step === "upload" && <Uploader problem={problem} onSource={send} />}
      {step === "confirm" && <Confirm program={program} setProgram={setProgram} busy={make.isPending} error={problem} onBack={() => { turn.current++; setProblem(""); go("upload"); }} onDone={finish} />}
      {step === "report" && result && (
        <ReportPage report={result.report} token={token!} note={result.emailed ? "I emailed you a copy. If you do not see it, look in spam or promotions." : "The email copy did not send. Keep this page open, or take a screenshot."} onAgain={() => { setProgram(null); setProblem(""); go("upload"); }} />
      )}
    </Page>
  );
}

export function ProgramCheckReport() {
  const { token = "" } = useParams<{ token: string }>();
  const q = trpc.programCheck.get.useQuery({ token }, { enabled: token.length >= 20, retry: false });
  const pay = trpc.programCheck.paid.useMutation();
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    // Back from Stripe. The webhook usually gets there first; this covers the times it does not.
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (!sessionId) return;
    window.history.replaceState(null, "", window.location.pathname);
    setChecking(true);
    pay.mutateAsync({ token, sessionId }).catch(() => undefined).then(() => q.refetch()).finally(() => setChecking(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (checking) return <Page><p className="flex items-center gap-3 text-[17px]" role="status"><Loader2 className="w-6 h-6 animate-spin" aria-hidden="true" /> Checking your payment</p></Page>;
  if (q.isLoading) return <Page><Loader2 className="w-6 h-6 animate-spin" role="status" aria-label="Loading" /></Page>;
  if (!q.data)
    return (
      <Page>
        <h1 className="bo-title">Report not found</h1>
        <p className="ml-lede mt-4 mb-8 max-w-xl">This link has expired or is not right. Reports stay online for 90 days. You can check your program again at any time.</p>
        <a href="/program-check" className="ml-btn ml-btn-dark">Check my program</a>
      </Page>
    );
  const until = new Date(q.data.expiresAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
  return (
    <Page>
      {(pay.isError || pay.data?.paid === false) && !q.data.paid && <div className="mb-6"><Problem text="I could not confirm your payment yet. If you paid, you get an email from me in a few minutes. If it does not come, write to marin@marinlazic.coach." /></div>}
      <ReportPage report={q.data.report} name={q.data.name} token={token} paid={q.data.paid} answered={q.data.answered} note={`Online until ${until}.`} />
    </Page>
  );
}
