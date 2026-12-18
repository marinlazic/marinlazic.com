// /coaching/welcome: after payment for 1:1 online coaching.
// From Stripe (?session_id=...) it confirms the payment. From the welcome
// email (?t=...) it opens straight away. Then the start questions, which go to
// Marin by email. Answers from an earlier assessment are filled in and not
// asked again (shared/coachingPrefill.ts). See shared/coaching.ts.
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { COACHING_TIMELINE, SESSION_LENGTHS, TRAIN_WHERE, WEARABLES, type Intake } from "@shared/coaching";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const H2 = "font-heading font-bold text-[24px] leading-[1.1] tracking-[-0.02em] lg:text-[30px]";
const LABEL = "block font-heading font-semibold text-[16px] leading-snug text-ink mb-1";
const HINT = "block text-[14px] text-mute mb-2";
const FIELD = "ml-input w-full";
const AREA = "ml-input w-full min-h-[96px] py-3";
const CHIP = "px-3.5 py-2 rounded-full border text-[15px] transition-colors";

type Form = Omit<Intake, "daysPerWeek" | "sessionLength" | "wearable"> & {
  daysPerWeek: number | null;
  sessionLength: Intake["sessionLength"] | "";
  wearable: Intake["wearable"] | "";
};

function emptyForm(email: string, name: string): Form {
  return {
    name,
    location: "",
    timeZone: typeof Intl !== "undefined" ? Intl.DateTimeFormat().resolvedOptions().timeZone || "" : "",
    sport: "",
    goal: "",
    measure: "",
    keyDates: "",
    daysPerWeek: null,
    sessionLength: "",
    otherTraining: "",
    trainWhere: [],
    equipment: "",
    injuriesNow: "",
    injuriesPast: "",
    doctorLimit: false,
    doctorLimitDetails: "",
    numbers: "",
    wearable: "",
    appEmail: email,
    whatsapp: "",
    anythingElse: "",
  };
}

const KNOWN_LABELS: Partial<Record<keyof Intake, string>> = {
  name: "Name",
  sport: "Sport or training",
  goal: "Main goal",
  daysPerWeek: "Days a week",
  otherTraining: "Training so far",
  injuriesNow: "Injury or pain now",
  injuriesPast: "Past injuries",
  numbers: "Your numbers",
  wearable: "Wearable",
};

function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>{label}</label>
      {hint ? <span className={HINT}>{hint}</span> : null}
      {children}
    </div>
  );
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

function Timeline() {
  return (
    <ol className="grid gap-3">
      {COACHING_TIMELINE.map(step => (
        <li key={step.when} className="grid sm:grid-cols-[140px_minmax(0,1fr)] gap-1 sm:gap-5 border-t border-line pt-3">
          <span className="font-heading font-semibold">{step.when}</span>
          <span className="text-body leading-relaxed">{step.what}</span>
        </li>
      ))}
    </ol>
  );
}

function StartQuestions({ token, email, name, saved, prefill, onDone }: { token: string; email: string; name: string; saved: Partial<Intake> | null; prefill: Partial<Intake> | null; onDone: () => void }) {
  const { track } = useAnalytics();
  const [f, setF] = useState<Form>(() => ({ ...emptyForm(email, name), ...(saved ? null : (prefill as Partial<Form> | null)), ...(saved as Partial<Form> | null) }));
  // Answers the assessment already gave us are shown once, in a card, not asked again.
  const known = saved ? [] : (Object.keys(prefill ?? {}) as (keyof Intake)[]);
  const [showAll, setShowAll] = useState(false);
  const hide = (k: keyof Intake) => !showAll && known.includes(k);
  const [error, setError] = useState("");
  const save = trpc.coaching.saveIntake.useMutation({
    onSuccess: () => {
      track("cta_click", { button: "coaching_intake_sent" });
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
    if (!f.location.trim()) missing.push("where you live");
    if (!f.sport.trim()) missing.push("your sport");
    if (!f.goal.trim()) missing.push("your main goal");
    if (!f.daysPerWeek) missing.push("days a week");
    if (!f.sessionLength) missing.push("session length");
    if (f.trainWhere.length === 0) missing.push("where you train");
    if (!f.wearable) missing.push("your wearable");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.appEmail.trim())) missing.push("an email for the app");
    if (f.whatsapp.replace(/\D/g, "").length < 6) missing.push("your WhatsApp number");
    if (missing.length) {
      setError(`Please add ${missing.join(", ")}.`);
      return;
    }
    save.mutate({ ...f, token, daysPerWeek: f.daysPerWeek!, sessionLength: f.sessionLength as Intake["sessionLength"], wearable: f.wearable as Intake["wearable"] });
  }

  return (
    <form onSubmit={submit} className="grid gap-10 max-w-[720px]" noValidate>
      {known.length ? (
        <section className="rounded-xl bg-oat p-6" aria-labelledby="known">
          <p className="ml-label"><span>From your assessment</span></p>
          <h2 id="known" className="font-heading font-bold text-[22px] leading-tight mt-4">You already told me these. No need to answer them again.</h2>
          <dl className="mt-4 grid gap-2 text-[15px]">
            {known.map(k => (
              <div key={k} className="grid grid-cols-[150px_1fr] gap-3">
                <dt className="text-mute">{KNOWN_LABELS[k] ?? k}</dt>
                <dd className="text-ink whitespace-pre-line">{String(f[k as keyof Form] ?? "")}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="ml-btn mt-5" onClick={() => setShowAll(v => !v)}>
            {showAll ? "Hide these again" : "Something changed? Edit these"}
          </button>
        </section>
      ) : null}
      <fieldset className="grid gap-5">
        <legend className={`${H2} mb-5`}>1. You</legend>
        {hide("name") ? null : (
<Field id="name" label="Your name">
          <input id="name" className={FIELD} autoComplete="name" value={f.name} onChange={e => set("name", e.target.value)} />
        </Field>
        )}
        <Field id="location" label="Where do you live?" hint="City and country. I plan your week around your time zone.">
          <input id="location" className={FIELD} value={f.location} onChange={e => set("location", e.target.value)} placeholder="Amsterdam, Netherlands" />
        </Field>
        {hide("sport") ? null : (
<Field id="sport" label="Your sport, and your position or event" hint="Or your main activity if you don't compete.">
          <input id="sport" className={FIELD} value={f.sport} onChange={e => set("sport", e.target.value)} placeholder="Water polo, goalkeeper" />
        </Field>
        )}
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className={`${H2} mb-5`}>2. Your goal</legend>
        {hide("goal") ? null : (
<Field id="goal" label="What do you want in the next 90 days?" hint="Be specific. Stronger legs, a faster block, back to playing without pain.">
          <textarea id="goal" className={AREA} value={f.goal} onChange={e => set("goal", e.target.value)} />
        </Field>
        )}
        <Field id="measure" label="How will you know it worked?" hint="A number if you can. A lift, a time, a test, a weight. Optional.">
          <input id="measure" className={FIELD} value={f.measure} onChange={e => set("measure", e.target.value)} />
        </Field>
        <Field id="keyDates" label="Your season and key dates" hint="When the season starts, big games or events, travel, exams. Anything I should plan around.">
          <textarea id="keyDates" className={AREA} value={f.keyDates} onChange={e => set("keyDates", e.target.value)} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className={`${H2} mb-5`}>3. Your week</legend>
        {hide("daysPerWeek") ? null : (
<div>
          <span className={LABEL}>How many days a week can you do strength work?</span>
          <Chips label="Days a week" options={[1, 2, 3, 4, 5, 6] as const} value={f.daysPerWeek ? [f.daysPerWeek] : []} onPick={v => set("daysPerWeek", v)} />
        </div>
        )}
        <div>
          <span className={LABEL}>How long can each session be?</span>
          <Chips label="Session length" options={SESSION_LENGTHS} value={f.sessionLength ? [f.sessionLength] : []} onPick={v => set("sessionLength", v)} />
        </div>
        {hide("otherTraining") ? null : (
<Field id="otherTraining" label="What other training do you do each week?" hint="Team sessions, swimming, running, games. Roughly how many and how long.">
          <textarea id="otherTraining" className={AREA} value={f.otherTraining} onChange={e => set("otherTraining", e.target.value)} />
        </Field>
        )}
        <div>
          <span className={LABEL}>Where do you train?</span>
          <span className={HINT}>Pick all that apply.</span>
          <Chips
            label="Where you train"
            options={TRAIN_WHERE}
            value={f.trainWhere}
            onPick={v => set("trainWhere", f.trainWhere.includes(v) ? f.trainWhere.filter(x => x !== v) : [...f.trainWhere, v])}
          />
        </div>
        <Field id="equipment" label="Anything about the equipment?" hint="For a home gym, what you have. Anything your gym is missing. Optional.">
          <input id="equipment" className={FIELD} value={f.equipment} onChange={e => set("equipment", e.target.value)} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className={`${H2} mb-5`}>4. Injuries and health</legend>
        {hide("injuriesNow") ? null : (
<Field id="injuriesNow" label="Any injury or pain right now?" hint="Where it is, what makes it worse, how long you've had it. Leave blank if none.">
          <textarea id="injuriesNow" className={AREA} value={f.injuriesNow} onChange={e => set("injuriesNow", e.target.value)} />
        </Field>
        )}
        {hide("injuriesPast") ? null : (
<Field id="injuriesPast" label="Past injuries, surgery or concussions" hint="Even old ones. Leave blank if none.">
          <textarea id="injuriesPast" className={AREA} value={f.injuriesPast} onChange={e => set("injuriesPast", e.target.value)} />
        </Field>
        )}
        <div>
          <span className={LABEL}>Has a doctor told you to avoid or limit any exercise?</span>
          <Chips label="Doctor limit" options={["No", "Yes"] as const} value={[f.doctorLimit ? "Yes" : "No"]} onPick={v => set("doctorLimit", v === "Yes")} />
        </div>
        {f.doctorLimit ? (
          <Field id="doctorLimitDetails" label="What did they say?">
            <textarea id="doctorLimitDetails" className={AREA} value={f.doctorLimitDetails} onChange={e => set("doctorLimitDetails", e.target.value)} />
          </Field>
        ) : null}
      </fieldset>

      <fieldset className="grid gap-5">
        <legend className={`${H2} mb-5`}>5. Numbers and tracking</legend>
        {hide("numbers") ? null : (
<Field id="numbers" label="Any recent numbers?" hint="Best lifts, jump, sprint or swim times. Rough is fine. Optional. We test in week 1 anyway.">
          <textarea id="numbers" className={AREA} value={f.numbers} onChange={e => set("numbers", e.target.value)} />
        </Field>
        )}
        {hide("wearable") ? null : (
<div>
          <span className={LABEL}>What do you wear to track sleep and recovery?</span>
          <Chips label="Wearable" options={WEARABLES} value={f.wearable ? [f.wearable] : []} onPick={v => set("wearable", v)} />
        </div>
        )}
        <Field id="appEmail" label="Email for your Bridge Athletic app invite" hint="Usually the same as this one.">
          <input id="appEmail" type="email" className={FIELD} value={f.appEmail} onChange={e => set("appEmail", e.target.value)} />
        </Field>
        <Field id="whatsapp" label="Your WhatsApp number" hint="With country code, like +61 412 345 678. This is how we talk each week.">
          <input id="whatsapp" type="tel" autoComplete="tel" className={FIELD} value={f.whatsapp} onChange={e => set("whatsapp", e.target.value)} />
        </Field>
        <Field id="anythingElse" label="Anything else I should know?" hint="Work hours, travel, what has or hasn't worked before. Optional.">
          <textarea id="anythingElse" className={AREA} value={f.anythingElse} onChange={e => set("anythingElse", e.target.value)} />
        </Field>
      </fieldset>

      <div>
        {error ? (
          <p className="mb-4 flex items-start gap-2 text-[15px] text-ink" role="alert">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" /> {error}
          </p>
        ) : null}
        <button type="submit" disabled={save.isPending} className="ml-btn ml-btn-dark">
          {save.isPending ? "Sending" : saved ? "Update my answers" : "Send my answers"}
        </button>
        <p className="ml-small mt-3">Only I read these. They go to me by email.</p>
      </div>
    </form>
  );
}

export default function CoachingWelcome() {
  const started = useRef(false);
  const [token, setToken] = useState(() => new URLSearchParams(window.location.search).get("t") || "");
  const [fromStripe] = useState(() => Boolean(new URLSearchParams(window.location.search).get("session_id")));
  const [failed, setFailed] = useState(false);
  const [sent, setSent] = useState(false);
  const [editing, setEditing] = useState(false);
  const confirm = trpc.coaching.confirm.useMutation({
    onSuccess: res => {
      if (res.ok) {
        setToken(res.token);
        window.history.replaceState(null, "", `/coaching/welcome?t=${encodeURIComponent(res.token)}`);
      } else setFailed(true);
    },
    onError: () => setFailed(true),
  });
  const intake = trpc.coaching.intake.useQuery({ token }, { enabled: token.length > 10 });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const sessionId = new URLSearchParams(window.location.search).get("session_id");
    if (sessionId && !token) confirm.mutate({ sessionId });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const client = intake.data;
  const busy = confirm.isPending || (fromStripe && !token && confirm.isIdle) || (token && intake.isLoading);
  const answered = sent || (client?.answered && !editing);

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>1:1 online coaching</span>
          <span className="font-sans font-medium text-mute">{client?.email ?? "Welcome"}</span>
        </div>

        {busy ? (
          <p className="mt-11 flex items-center gap-3 text-body" role="status">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> {confirm.isPending ? "Confirming your payment" : "Loading"}
          </p>
        ) : failed || (token && !client) || !token ? (
          <div className="mt-11 max-w-[640px]">
            <h1 className="ml-h2">I could not open your start questions.</h1>
            <p className="ml-lede mt-4">
              If you paid, the link is in your welcome email. It can take a minute to arrive. If it isn't there, reply to any of my
              emails and I will send it again.
            </p>
          </div>
        ) : answered ? (
          <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
            <div>
              <CheckCircle className="w-8 h-8" aria-hidden="true" />
              <h1 className="ml-h2 mt-4">Got your answers.</h1>
              <p className="ml-lede mt-4 max-w-[520px]">
                I am building your first 2 weeks now. I will message you on WhatsApp, and your Bridge Athletic app invite arrives by email within 2 days.
              </p>
              <button type="button" className="ml-btn mt-6" onClick={() => { setSent(false); setEditing(true); }}>
                Change my answers
              </button>
            </div>
            <section aria-labelledby="next">
              <img src="/images/site/coaching-week-wide.svg" alt="A drawing of a training week planned around work, sleep and travel" width={1600} height={700} className="block w-full h-auto rounded-lg bg-oat mb-8" />
              <h2 id="next" className={`${H2} mb-5`}>What happens next</h2>
              <Timeline />
            </section>
          </div>
        ) : client ? (
          <>
            <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-start">
              <div>
                <h1 className="font-heading font-bold tracking-[-0.02em] leading-[1.04] text-[clamp(36px,5vw,68px)] text-balance">
                  {editing ? "Your start questions." : "You are in. Now the start questions."}
                </h1>
                <p className="ml-lede mt-4 max-w-[560px]">
                  {client.prefill && Object.keys(client.prefill).length
                    ? "Your assessment already answered part of this, so it takes about 4 minutes. I build your program from these. Your progress is not saved until you press send."
                    : "About 8 minutes. I build your program from these, so the more detail, the better it fits. Your progress is not saved until you press send."}
                </p>
              </div>
              <section aria-labelledby="next" className="bg-oat rounded-xl overflow-hidden">
                <img src="/images/site/pricing-gold.svg" alt="A drawing of a medal on a dark panel" width={800} height={600} className="block w-full aspect-[16/9] object-cover object-[83%_50%]" />
                <div className="p-6">
                <h2 id="next" className="font-heading font-bold text-[20px] mb-4">What happens next</h2>
                <Timeline />
                </div>
              </section>
            </div>
            <div className="mt-12 lg:mt-16">
              <StartQuestions
                token={token}
                email={client.email}
                name={client.name || ""}
                saved={(client.intake as Partial<Intake> | null) ?? null}
                prefill={(client.prefill as Partial<Intake> | null) ?? null}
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
