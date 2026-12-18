// /app/welcome: after payment for Programs in the app.
// From Stripe (?session_id=...) it confirms the payment. From the welcome
// email (?t=...) it opens straight away. Then 6 short questions, the program
// pick, which go to Marin by email with what to set up in Bridge.
// See shared/appPlan.ts.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import {
  APP_PROGRAM_CHOICES,
  APP_SETUP_TIME,
  APP_STEPS,
  APP_TRAIN_WHERE,
  BRIDGE_ANDROID_URL,
  BRIDGE_IOS_URL,
  PHONES,
  PICK_FOR_ME,
  appProgramName,
  type AppIntake,
} from "@shared/appPlan";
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
  return { name, program: "", goal: "", appEmail: email, phone: "", daysPerWeek: null, trainWhere: [], injuries: "", anythingElse: "" };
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

function Steps() {
  return (
    <ol className="grid gap-3">
      {APP_STEPS.map((step, i) => (
        <li key={step.title} className="grid sm:grid-cols-[150px_minmax(0,1fr)] gap-1 sm:gap-5 border-t border-line pt-3">
          <span className="font-heading font-semibold">
            {i + 1}. {step.title}
          </span>
          <span className="text-body leading-relaxed">{step.what}</span>
        </li>
      ))}
    </ol>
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

function Questions({ token, email, name, saved, onDone }: { token: string; email: string; name: string; saved: Partial<AppIntake> | null; onDone: () => void }) {
  const { track } = useAnalytics();
  const [f, setF] = useState<Form>(() => ({ ...emptyForm(email, name), ...(saved as Partial<Form> | null) }));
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

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const missing: string[] = [];
    if (!f.name.trim()) missing.push("your name");
    if (!f.program) missing.push("a program");
    if (f.program === PICK_FOR_ME && !f.goal.trim()) missing.push("your goal, so I can pick");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.appEmail.trim())) missing.push("an email for the app");
    if (!f.phone) missing.push("your phone");
    if (!f.daysPerWeek) missing.push("days a week");
    if (f.trainWhere.length === 0) missing.push("where you train");
    if (missing.length) {
      setError(`Please add ${missing.join(", ")}.`);
      return;
    }
    save.mutate({ ...f, token, daysPerWeek: f.daysPerWeek!, phone: f.phone as AppIntake["phone"] });
  }

  return (
    <form onSubmit={submit} className="grid gap-8 max-w-[720px]" noValidate>
      <div>
        <label htmlFor="name" className={LABEL}>1. Your name</label>
        <input id="name" className={FIELD} autoComplete="name" value={f.name} onChange={e => set("name", e.target.value)} />
      </div>

      <div>
        <label htmlFor="program" className={LABEL}>2. Which program?</label>
        <span className={HINT}>
          See them all in the{" "}
          <a href="/library" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">library</a>. Not sure? Pick
          the last option and tell me your goal.
        </span>
        <select id="program" className={FIELD} value={f.program} onChange={e => set("program", e.target.value)}>
          <option value="">Choose a program</option>
          {APP_PROGRAM_CHOICES.map(c => (
            <option key={c.slug} value={c.slug}>{c.name}</option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="goal" className={LABEL}>What do you want from the next 3 months?</label>
        <span className={HINT}>{f.program === PICK_FOR_ME ? "I pick your program from this." : "Optional. Helps me check the program fits."}</span>
        <textarea id="goal" className={AREA} value={f.goal} onChange={e => set("goal", e.target.value)} placeholder="Stronger legs for golf. Back to running without knee pain." />
      </div>

      <div>
        <label htmlFor="appEmail" className={LABEL}>3. Email for your Bridge invite</label>
        <span className={HINT}>You sign in to the app with this. Usually the same as the one you paid with.</span>
        <input id="appEmail" type="email" className={FIELD} value={f.appEmail} onChange={e => set("appEmail", e.target.value)} />
      </div>

      <div>
        <span className={LABEL}>4. Your phone</span>
        <Chips label="Phone" options={PHONES} value={f.phone ? [f.phone] : []} onPick={v => set("phone", v)} />
      </div>

      <div>
        <span className={LABEL}>5. How many days a week can you train?</span>
        <Chips label="Days a week" options={[2, 3, 4, 5] as const} value={f.daysPerWeek ? [f.daysPerWeek] : []} onPick={v => set("daysPerWeek", v)} />
      </div>

      <div>
        <span className={LABEL}>6. Where do you train?</span>
        <span className={HINT}>Pick all that apply.</span>
        <Chips
          label="Where you train"
          options={APP_TRAIN_WHERE}
          value={f.trainWhere}
          onPick={v => set("trainWhere", f.trainWhere.includes(v) ? f.trainWhere.filter(x => x !== v) : [...f.trainWhere, v])}
        />
      </div>

      <div>
        <label htmlFor="injuries" className={LABEL}>Any injury or pain right now?</label>
        <span className={HINT}>Leave blank if none.</span>
        <textarea id="injuries" className={AREA} value={f.injuries} onChange={e => set("injuries", e.target.value)} />
      </div>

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
          {save.isPending ? "Sending" : saved ? "Update my answers" : "Send"}
        </button>
        <p className="ml-small mt-3">Only I read these.</p>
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
          <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
            <div>
              <CheckCircle className="w-8 h-8" aria-hidden="true" />
              <h1 className="ml-h2 mt-4">{member?.setUp ? "You're set up." : "Got it. Now download the app."}</h1>
              <p className="ml-lede mt-4 max-w-[520px]">
                {saved?.program ? `You are on ${appProgramName(saved.program)}. ` : ""}
                {member?.setUp
                  ? "Your Bridge invite has been sent. Open it, set a password and sign in with the same email."
                  : `Your Bridge invite goes to ${saved?.appEmail ?? "your email"} ${APP_SETUP_TIME}. While you wait, get the app.`}
              </p>
              <div className="mt-6">
                <DownloadLinks />
                <p className="ml-small mt-3">It is called BridgeAthletic, and may show as BridgeTracker. Free.</p>
              </div>
              <button type="button" className="ml-btn mt-8" onClick={() => { setSent(false); setEditing(true); }}>
                Change my answers
              </button>
            </div>
            <section aria-labelledby="next">
              <h2 id="next" className={`${H2} mb-5`}>The steps</h2>
              <Steps />
            </section>
          </div>
        ) : member ? (
          <>
            <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
              <div>
                <h1 className="font-heading font-bold tracking-[-0.02em] leading-[1.04] text-[clamp(36px,5vw,68px)] text-balance">
                  {editing ? "Your answers." : "You're in. Pick your program."}
                </h1>
                <p className="ml-lede mt-4 max-w-[560px]">
                  6 short questions, about 2 minutes. Then I add you to my Bridge team and put your program on your account.
                </p>
              </div>
              <section aria-labelledby="next" className="bg-oat rounded-xl p-6">
                <h2 id="next" className="font-heading font-bold text-[20px] mb-4">The steps</h2>
                <Steps />
              </section>
            </div>
            <div className="mt-12 lg:mt-16">
              <Questions
                token={token}
                email={member.email}
                name={member.name || ""}
                saved={saved}
                onDone={() => { setEditing(false); setSent(true); intake.refetch(); }}
              />
            </div>
          </>
        ) : null}
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
