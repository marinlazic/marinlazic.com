// /app/welcome: after payment for Programs in the app.
// From Stripe (?session_id=...) it confirms the payment. From the welcome
// email (?t=...) it opens straight away. Then a few short questions and their
// WhatsApp number, which go to Marin by email. He says hello on WhatsApp and
// picks the program with them.
// See shared/appPlan.ts.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowRight, CheckCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import {
  APP_SETUP_TIME,
  APP_STEPS,
  APP_TRAIN_WHERE,
  BRIDGE_ANDROID_URL,
  BRIDGE_IOS_URL,
  PHONES,
  PICK_FOR_ME,
  appProgramName,
  type AppIntake,
  type AssessmentPrefill,
} from "@shared/appPlan";
import { APP_PROGRAMS, PROGRAMS, programArt } from "@shared/programs";
import { cardLine } from "@/data/programCards";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const H2 = "font-heading font-bold text-[24px] leading-[1.1] tracking-[-0.02em] lg:text-[30px]";
const LABEL = "block font-heading font-semibold text-[16px] leading-snug text-ink mb-1";
const HINT = "block text-[14px] text-mute mb-2";
const FIELD = "ml-input w-full";
const AREA = "ml-input w-full min-h-[96px] py-3";
const CHIP = "px-3.5 py-2 rounded-full border text-[15px] transition-colors";

type Form = Omit<AppIntake, "daysPerWeek" | "phone"> & { daysPerWeek: number | null; phone: AppIntake["phone"] | "" };

function emptyForm(email: string, name: string): Form {
  return { name, program: "", whatsapp: "", goal: "", appEmail: email, phone: "", daysPerWeek: null, trainWhere: [], injuries: "", anythingElse: "" };
}

function Chips<T extends string | number>({ options, value, onPick, label }: { options: readonly T[]; value: T[]; onPick: (v: T) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label={label}>
      {options.map(o => {
        const on = value.includes(o);
        return (
          <button
            key={String(o)}
            type="button"
            aria-pressed={on}
            onClick={() => onPick(o)}
            className={`${CHIP} ${on ? "bg-ink text-ivory border-ink" : "bg-white border-line hover:border-ink"}`}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

function Steps({ done }: { done: number }) {
  return (
    <ol className="bg-oat rounded-[14px] p-6 lg:p-8 grid gap-5">
      {APP_STEPS.map((step, i) => {
        const isDone = i < done;
        const isNext = i === done;
        return (
          <li key={step.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-4">
            <span
              className={`mt-0.5 h-7 w-7 rounded-full grid place-items-center text-[13px] font-bold ${
                isDone ? "bg-ink text-ivory" : isNext ? "bg-[#FF5A36] text-white" : "border-2 border-ink text-ink"
              }`}
              aria-hidden="true"
            >
              {isDone ? "✓" : i + 1}
            </span>
            <div className={isDone ? "opacity-60" : ""}>
              <p className="font-heading font-bold text-[19px]">
                {step.title}
                {isNext ? <span className="ml-2 align-middle text-[12px] font-semibold rounded-full bg-[#FFC20E] px-2 py-0.5">Now</span> : null}
              </p>
              <p className="text-[15px] leading-relaxed text-body mt-1">{step.what}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function HeroTiles({ program }: { program?: string }) {
  const p = program ? PROGRAMS.find(x => x.slug === program) : undefined;
  return (
    <div className="grid grid-cols-[1.25fr_1fr] gap-3 min-w-0">
      <div className="row-span-2 rounded-[14px] overflow-hidden bg-[#9CB8E6]">
        <img
          src={p ? programArt(p) : "/images/site/coaching-week-phone.svg"}
          alt={p ? "" : "A drawing of a phone showing a training week"}
          className="block w-full h-full object-cover"
        />
      </div>
      <div className="rounded-[14px] overflow-hidden bg-oat">
        <img src="/images/site/pricing-app.svg" alt="" width={1200} height={800} className="block w-full h-auto" />
      </div>
      <div className="rounded-[14px] bg-ink text-ivory p-5 flex flex-col justify-end">
        <p className="font-heading font-bold text-[20px] leading-tight">{p ? p.name : "Your program, on your phone"}</p>
        <p className="text-[13px] text-[#C9C6BA] mt-2">{p ? `${p.weeks} weeks. A video for every exercise.` : "A video for every exercise."}</p>
      </div>
    </div>
  );
}

function DownloadLinks() {
  return (
    <div className="flex flex-wrap gap-3">
      <a href={BRIDGE_IOS_URL} target="_blank" rel="noopener noreferrer" className="ml-btn ml-btn-dark">
        iPhone: App Store
      </a>
      <a href={BRIDGE_ANDROID_URL} target="_blank" rel="noopener noreferrer" className="ml-btn">
        Android: Google Play
      </a>
    </div>
  );
}

function ProgramPicker({ value, suggested, onPick }: { value: string; suggested?: string; onPick: (slug: string) => void }) {
  const cards = [...APP_PROGRAMS].sort((a, b) => (a.slug === suggested ? -1 : b.slug === suggested ? 1 : 0));
  return (
    <div role="radiogroup" aria-label="Program" className="grid gap-3 grid-cols-2 md:grid-cols-3">
      {cards.map(p => {
        const on = value === p.slug;
        return (
          <button
            key={p.slug}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onPick(p.slug)}
            className={`text-left rounded-[14px] overflow-hidden bg-oat flex flex-col border-2 transition-colors ${on ? "border-ink" : "border-transparent hover:border-line"}`}
          >
            <span className="relative block">
              <img src={programArt(p)} alt="" loading="lazy" width={600} height={400} className="block w-full aspect-[3/2] object-cover bg-stone" />
              {p.slug === suggested ? (
                <span className="absolute left-2 top-2 text-[12px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5">Fits your assessment</span>
              ) : null}
              {on ? <CheckCircle className="absolute right-2 top-2 w-6 h-6 text-ink bg-ivory rounded-full" aria-hidden="true" /> : null}
            </span>
            <span className="p-3.5 block">
              <span className="block font-heading font-semibold text-[15px] leading-snug">{p.name}</span>
              <span className="block ml-small mt-1 line-clamp-2">{cardLine(p)}</span>
            </span>
          </button>
        );
      })}
      <button
        type="button"
        role="radio"
        aria-checked={value === PICK_FOR_ME}
        onClick={() => onPick(PICK_FOR_ME)}
        className={`text-left rounded-[14px] bg-ink text-ivory p-5 flex flex-col justify-end min-h-[180px] border-2 ${value === PICK_FOR_ME ? "border-[#FF5A36]" : "border-transparent"}`}
      >
        <span className="font-heading font-bold text-[22px] leading-tight">Not sure?</span>
        <span className="text-[14px] text-[#C9C6BA] mt-1.5">Tell me your goal below and I pick for you.</span>
      </button>
    </div>
  );
}

function Questions({
  token,
  email,
  name,
  saved,
  fromAssessment,
  onDone,
}: {
  token: string;
  email: string;
  name: string;
  saved: Partial<AppIntake> | null;
  fromAssessment: AssessmentPrefill | null;
  onDone: () => void;
}) {
  const { track } = useAnalytics();
  const [f, setF] = useState<Form>(() => ({ ...emptyForm(email, name), ...(fromAssessment?.prefill as Partial<Form> | undefined), ...(saved as Partial<Form> | null) }));
  const [showAll, setShowAll] = useState(!fromAssessment || Boolean(saved));
  const [error, setError] = useState("");
  const save = trpc.appPlan.saveIntake.useMutation({
    onSuccess: () => {
      track("cta_click", { button: "app_intake_sent" });
      window.scrollTo({ top: 0 });
      onDone();
    },
    onError: err => setError(err.message || "Something went wrong. Please try again."),
  });
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF(prev => ({ ...prev, [k]: v }));
  let n = 0;
  const num = () => `${++n}. `;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const missing: string[] = [];
    if (!f.name.trim()) missing.push("your name");
    if (f.whatsapp.replace(/\D/g, "").length < 6) missing.push("your WhatsApp number");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.appEmail.trim())) missing.push("an email for the app");
    if (!f.phone) missing.push("your phone");
    if (!f.daysPerWeek) missing.push("days a week");
    if (f.trainWhere.length === 0) missing.push("where you train");
    if (missing.length) {
      if (!f.daysPerWeek || !f.name.trim()) setShowAll(true);
      setError(`Please add ${missing.join(", ")}.`);
      return;
    }
    save.mutate({ ...f, program: f.program || PICK_FOR_ME, token, daysPerWeek: f.daysPerWeek!, phone: f.phone as AppIntake["phone"] });
  }

  return (
    <form onSubmit={submit} className="grid gap-10" noValidate>
      {fromAssessment ? (
        <section className="rounded-[14px] overflow-hidden grid md:grid-cols-[220px_minmax(0,1fr)] bg-oat max-w-[920px]">
          <div className="bg-[#CFE0DA] grid place-items-center p-4">
            <img src="/images/site/pricing-paper.svg" alt="" width={1200} height={800} className="block w-full h-auto" />
          </div>
          <div className="p-6">
            <p className="font-heading font-bold text-[22px] leading-tight">You already told me a lot.</p>
            <p className="text-[15px] text-body mt-2">
              From your assessment on {new Date(fromAssessment.date).toLocaleDateString("en-AU", { day: "numeric", month: "long" })}. I filled these
              in, so you only answer what's new.
            </p>
            <dl className="mt-4 grid gap-1.5 text-[15px]">
              {fromAssessment.lines.map(([k, v]) => (
                <div key={k} className="flex flex-wrap gap-x-2">
                  <dt className="text-mute">{k}:</dt>
                  <dd className="font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            {!showAll ? (
              <button type="button" className="mt-4 text-[14px] font-medium underline underline-offset-2" onClick={() => setShowAll(true)}>
                Change these
              </button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div>
        <label htmlFor="whatsapp" className={`${H2} block mb-2`}>{num()}Your WhatsApp number</label>
        <span className={HINT}>I message you here {APP_SETUP_TIME} to say hello and pick the right program with you.</span>
        <input id="whatsapp" type="tel" autoComplete="tel" className={`${FIELD} max-w-[420px]`} value={f.whatsapp} onChange={e => set("whatsapp", e.target.value)} placeholder="+61 4xx xxx xxx" />
      </div>

      <div>
        <p className={`${H2} mb-2`}>{num()}Which program looks right?</p>
        <p className={`${HINT} mb-4`}>
          {fromAssessment?.prefill.program ? "Optional. The one that fits your assessment is first and picked. We confirm it on WhatsApp." : "Optional. Tap one if it looks right. Not sure? Leave it and we pick on WhatsApp."}
        </p>
        <ProgramPicker value={f.program} suggested={fromAssessment?.prefill.program} onPick={v => set("program", v)} />
      </div>

      <div className="grid gap-8 max-w-[720px]">
        {showAll ? (
          <>
            <div>
              <label htmlFor="name" className={LABEL}>Your name</label>
              <input id="name" className={FIELD} autoComplete="name" value={f.name} onChange={e => set("name", e.target.value)} />
            </div>
            <div>
              <label htmlFor="goal" className={LABEL}>What do you want from the next 3 months?</label>
              <span className={HINT}>Optional. Gives me a head start before I message you.</span>
              <textarea id="goal" className={AREA} value={f.goal} onChange={e => set("goal", e.target.value)} placeholder="Stronger legs for golf. Back to running without knee pain." />
            </div>
            <div>
              <span className={LABEL}>How many days a week can you train?</span>
              <Chips label="Days a week" options={[2, 3, 4, 5] as const} value={f.daysPerWeek ? [f.daysPerWeek] : []} onPick={v => set("daysPerWeek", v)} />
            </div>
          </>
        ) : null}

        <div>
          <label htmlFor="appEmail" className={`${H2} block mb-2`}>{num()}Email for your Bridge invite</label>
          <span className={HINT}>You sign in to the app with this. Usually the one you paid with.</span>
          <input id="appEmail" type="email" className={FIELD} value={f.appEmail} onChange={e => set("appEmail", e.target.value)} />
        </div>

        <div>
          <p className={`${H2} mb-3`}>{num()}Your phone</p>
          <Chips label="Phone" options={PHONES} value={f.phone ? [f.phone] : []} onPick={v => set("phone", v)} />
        </div>

        <div>
          <p className={`${H2} mb-2`}>{num()}Where do you train?</p>
          <span className={HINT}>Pick all that apply.</span>
          <Chips
            label="Where you train"
            options={APP_TRAIN_WHERE}
            value={f.trainWhere}
            onPick={v => set("trainWhere", f.trainWhere.includes(v) ? f.trainWhere.filter(x => x !== v) : [...f.trainWhere, v])}
          />
        </div>

        {showAll ? (
          <div>
            <label htmlFor="injuries" className={LABEL}>Any injury or pain right now?</label>
            <span className={HINT}>Leave blank if none.</span>
            <textarea id="injuries" className={AREA} value={f.injuries} onChange={e => set("injuries", e.target.value)} />
          </div>
        ) : null}

        <div>
          <label htmlFor="anythingElse" className={LABEL}>Anything else I should know?</label>
          <span className={HINT}>Optional.</span>
          <textarea id="anythingElse" className={AREA} value={f.anythingElse} onChange={e => set("anythingElse", e.target.value)} />
        </div>

        <div>
          {error ? (
            <p className="mb-4 flex items-start gap-2 text-[15px] text-ink" role="alert">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" /> {error}
            </p>
          ) : null}
          <button type="submit" disabled={save.isPending} className="ml-btn ml-btn-dark">
            {save.isPending ? "Sending" : saved ? "Update my answers" : "Send"} <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <p className="ml-small mt-3">Only I read these.</p>
        </div>
      </div>
    </form>
  );
}

export default function AppWelcome() {
  const started = useRef(false);
  const [token, setToken] = useState(() => new URLSearchParams(window.location.search).get("t") || "");
  const [fromStripe] = useState(() => Boolean(new URLSearchParams(window.location.search).get("session_id")));
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const [editing, setEditing] = useState(false);
  const confirm = trpc.appPlan.confirm.useMutation({
    onSuccess: res => {
      if (res.ok) {
        setToken(res.token);
        window.history.replaceState(null, "", `/app/welcome?t=${encodeURIComponent(res.token)}`);
      } else setFailed(true);
    },
    onError: () => setFailed(true),
  });
  const intake = trpc.appPlan.intake.useQuery({ token }, { enabled: token.length > 10 });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (sessionId && !token) confirm.mutate({ sessionId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const member = intake.data;
  const busy = confirm.isPending || (fromStripe && !token && confirm.isIdle) || (token && intake.isLoading);
  const answered = sent || (member?.answered && !editing);
  const saved = (member?.intake as Partial<AppIntake> | null) ?? null;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>Programs in the app</span>
          <span className="font-sans font-medium text-mute">{member?.email ?? "Welcome"}</span>
        </div>

        {busy ? (
          <p className="mt-11 flex items-center gap-3 text-body" role="status">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> {confirm.isPending ? "Confirming your payment" : "Loading"}
          </p>
        ) : failed || (token && !member) || !token ? (
          <div className="mt-11 max-w-[640px]">
            <h1 className="ml-h2">I could not open this page.</h1>
            <p className="ml-lede mt-4">
              If you paid, the link is in your welcome email. It can take a minute to arrive. If it isn't there, reply to any of my
              emails and I will send it again.
            </p>
          </div>
        ) : answered ? (
          <>
            <section className="mt-8 lg:mt-12 grid gap-8 lg:gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center">
              <div>
                <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.0] text-[clamp(40px,5.6vw,80px)] text-balance">
                  {member?.setUp ? "You're set up" : "Got it. Talk soon on WhatsApp"}
                  <span className="text-[#FF5A36]">.</span>
                </h1>
                <p className="ml-lede mt-5 max-w-[520px]">
                  {member?.setUp
                    ? `${saved?.program && saved.program !== PICK_FOR_ME ? `You are on ${appProgramName(saved.program)}. ` : ""}Your Bridge invite has been sent. Open it, set a password and sign in with the same email.`
                    : `I'll message you on WhatsApp ${APP_SETUP_TIME} to say hello and pick the right program with you. Then your Bridge invite goes to ${saved?.appEmail ?? "your email"}. The app shows your program only after you accept that invite.`}
                </p>
                <div className="mt-7">
                  <DownloadLinks />
                  <p className="ml-small mt-3">It is called BridgeAthletic, and may show as BridgeTracker. Free.</p>
                </div>
                <button type="button" className="text-[14px] font-medium underline underline-offset-2 mt-6" onClick={() => { setSent(false); setEditing(true); }}>
                  Change my answers
                </button>
              </div>
              <HeroTiles program={saved?.program} />
            </section>
            <section className="mt-14 lg:mt-20" aria-labelledby="next">
              <div className="ml-label">
                <span id="next">The steps</span>
                <span className="font-sans font-medium text-mute">{member?.setUp ? "4 of 5 done" : "2 of 5 done"}</span>
              </div>
              <div className="mt-6 max-w-[860px]">
                <Steps done={member?.setUp ? 4 : 2} />
              </div>
            </section>
          </>
        ) : member ? (
          <>
            <section className="mt-8 lg:mt-12 grid gap-8 lg:gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center">
              <div>
                <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.0] text-[clamp(40px,5.6vw,80px)] text-balance">
                  {editing ? "Your answers" : "You're in. Tell me about you"}
                  <span className="text-[#FF5A36]">.</span>
                </h1>
                <p className="ml-lede mt-5 max-w-[540px]">
                  {member.fromAssessment ? "A few quick answers, under a minute." : "A few short questions, about 2 minutes."} Then I message you on
                  WhatsApp to say hello and we pick the right program.
                </p>
              </div>
              <HeroTiles />
            </section>
            <div className="mt-12 lg:mt-16">
              <Questions
                token={token}
                email={member.email}
                name={member.name || ""}
                saved={saved}
                fromAssessment={(member.fromAssessment as AssessmentPrefill | null) ?? null}
                onDone={() => { setEditing(false); setSent(true); intake.refetch(); }}
              />
            </div>
            <section className="mt-16 lg:mt-20" aria-labelledby="next">
              <div className="ml-label">
                <span id="next">The steps</span>
                <span className="font-sans font-medium text-mute">1 of 5 done</span>
              </div>
              <div className="mt-6 max-w-[860px]">
                <Steps done={1} />
              </div>
            </section>
          </>
        ) : null}
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
