// The Basic member's program: the goals form, then the program with its PDF.
import { useState } from "react";
import { AlertCircle, Download, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { AGES, EQUIPMENT, GOALS, LEVELS, LIMITS, MINUTES, SEASONS, SEXES, STAGES, type BasicGoals } from "@shared/basicProgram";

type Summary = {
  goals: BasicGoals | null;
  current: { id: number; block: number; title: string; summary: string; createdAt: Date | string; nextAt: Date | string; days: { title: string; exercises: string[] }[] } | null;
  earlier: { id: number; block: number; title: string; createdAt: Date | string }[];
};

function niceDate(d: Date | string) {
  return new Date(d).toLocaleDateString("en-AU", { day: "numeric", month: "long" });
}

function Choice<T extends string | number>({ name, options, value, onChange }: { name: string; options: readonly { id: T; label: string }[]; value: T | undefined; onChange: (v: T) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map(o => (
        <label
          key={String(o.id)}
          className={`flex items-center gap-3 rounded-lg border px-4 py-3 cursor-pointer text-[15px] ${value === o.id ? "border-ink bg-ivory font-medium" : "border-line bg-white/60"}`}
        >
          <input type="radio" name={name} className="accent-black" checked={value === o.id} onChange={() => onChange(o.id)} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

function Q({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <fieldset className="py-5 border-b border-line">
      <legend className="font-heading font-bold text-[18px] mb-3">
        <span className="text-mute mr-2">{n}.</span>
        {title}
      </legend>
      {children}
    </fieldset>
  );
}

function GoalsForm({ initial, onDone, onCancel }: { initial: BasicGoals | null; onDone: (s: Summary) => void; onCancel?: () => void }) {
  const { track } = useAnalytics();
  const [goal, setGoal] = useState<BasicGoals["goal"] | undefined>(initial?.goal);
  const [level, setLevel] = useState<BasicGoals["level"] | undefined>(initial?.level);
  const [equipment, setEquipment] = useState<BasicGoals["equipment"] | undefined>(initial?.equipment);
  const [days, setDays] = useState<number | undefined>(initial?.days);
  const [minutes, setMinutes] = useState<number | undefined>(initial?.minutes);
  // undefined: not answered. true: "None". false: has at least one area.
  const [noInjury, setNoInjury] = useState<boolean | undefined>(initial ? initial.limits.length === 0 : undefined);
  const [limits, setLimits] = useState<BasicGoals["limits"]>(initial?.limits ?? []);
  const [injuryNote, setInjuryNote] = useState(initial?.injuryNote ?? "");
  const [age, setAge] = useState<BasicGoals["age"]>(initial?.age);
  const [sex, setSex] = useState<BasicGoals["sex"]>(initial?.sex);
  const [stage, setStage] = useState<BasicGoals["stage"]>(initial?.stage ?? "none");
  const [season, setSeason] = useState<BasicGoals["season"]>(initial?.season ?? "none");
  const [sport, setSport] = useState(initial?.sport ?? "");
  const [eventDate, setEventDate] = useState(initial?.eventDate ?? "");
  const [dislikes, setDislikes] = useState(initial?.dislikes ?? "");
  const [best, setBest] = useState<{ squat?: string; bench?: string; deadlift?: string }>({
    squat: initial?.best?.squat ? String(initial.best.squat) : "",
    bench: initial?.best?.bench ? String(initial.best.bench) : "",
    deadlift: initial?.best?.deadlift ? String(initial.best.deadlift) : "",
  });
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState("");
  const save = trpc.members.saveGoals.useMutation({
    onSuccess: s => {
      track("cta_click", { button: initial ? "member_goals_changed" : "member_goals_saved" });
      onDone(s as Summary);
    },
    onError: e => setError(e.message || "That did not work. Try again."),
  });

  const askStage = sex === "female" && (age === "40-49" || age === "50-59" || age === "60+");

  function toggleLimit(id: BasicGoals["limits"][number]) {
    const next = limits.includes(id) ? limits.filter(x => x !== id) : [...limits, id];
    setLimits(next);
    setNoInjury(next.length ? false : undefined);
  }

  function kg(v?: string) {
    const n = Number(v);
    return v && Number.isFinite(n) && n > 0 ? Math.min(n, 400) : undefined;
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!goal || !level || !equipment || !days || !minutes) {
      setError("Answer questions 1 to 5 first.");
      return;
    }
    if (noInjury === undefined) {
      setError("Question 6: pick None, or tick what to work around.");
      return;
    }
    if (!age || !sex) {
      setError("Questions 7 and 8 help me set the loads. Answer them first.");
      return;
    }
    save.mutate({
      goal,
      level,
      equipment,
      days,
      minutes,
      limits: noInjury ? [] : limits,
      injuryNote: noInjury ? "" : injuryNote,
      age,
      sex,
      stage: askStage ? stage : "none",
      season,
      sport: season === "none" ? "" : sport,
      eventDate,
      dislikes,
      best: equipment === "gym" ? { squat: kg(best.squat), bench: kg(best.bench), deadlift: kg(best.deadlift) } : {},
      notes,
    });
  }

  const pill = (on: boolean) => `flex items-center gap-2 rounded-lg border px-4 py-2.5 cursor-pointer text-[15px] ${on ? "border-ink bg-ivory font-medium" : "border-line bg-white/60"}`;
  let n = 0;
  const next = () => ++n;

  return (
    <form onSubmit={submit} className="bg-oat rounded-xl p-5 lg:p-8 mt-7 max-w-[760px]">
      <h2 className="font-heading font-bold text-[24px] leading-tight">{initial ? "Change your answers." : "A few questions. Then your program."}</h2>
      <p className="ml-small mt-2">
        {initial ? "Your program is rebuilt from the new answers." : "About 2 minutes. Your 4 week program is built as soon as you press the button."}
      </p>
      <Q n={next()} title="What do you want most from the next 4 weeks?">
        <Choice name="goal" options={GOALS} value={goal} onChange={setGoal} />
      </Q>
      <Q n={next()} title="How much have you trained?">
        <Choice name="level" options={LEVELS} value={level} onChange={setLevel} />
      </Q>
      <Q n={next()} title="Where do you train?">
        <Choice name="equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} />
      </Q>
      <Q n={next()} title="How many days a week can you train?">
        <Choice name="days" options={[{ id: 2, label: "2 days" }, { id: 3, label: "3 days" }, { id: 4, label: "4 days" }] as const} value={days} onChange={setDays} />
      </Q>
      <Q n={next()} title="How long is each session?">
        <Choice name="minutes" options={MINUTES} value={minutes as (typeof MINUTES)[number]["id"] | undefined} onChange={setMinutes} />
      </Q>
      <Q n={next()} title="Any injuries or niggles to work around?">
        <div className="flex flex-wrap gap-2">
          <label className={pill(noInjury === true)}>
            <input
              type="checkbox"
              className="accent-black"
              checked={noInjury === true}
              onChange={() => {
                setNoInjury(noInjury === true ? undefined : true);
                setLimits([]);
              }}
            />
            None
          </label>
          {LIMITS.map(l => (
            <label key={l.id} className={pill(limits.includes(l.id))}>
              <input type="checkbox" className="accent-black" checked={limits.includes(l.id)} onChange={() => toggleLimit(l.id)} />
              {l.label}
            </label>
          ))}
        </div>
        {noInjury === false ? (
          <input
            value={injuryNote}
            onChange={e => setInjuryNote(e.target.value)}
            maxLength={200}
            placeholder="What happened, and what hurts? For example: left knee, sore going down stairs"
            className="ml-input w-full mt-3"
          />
        ) : null}
      </Q>
      <Q n={next()} title="How old are you?">
        <Choice name="age" options={AGES} value={age} onChange={setAge} />
      </Q>
      <Q n={next()} title="Are you male or female?">
        <Choice name="sex" options={SEXES} value={sex} onChange={setSex} />
        {askStage ? (
          <div className="mt-4">
            <p className="text-[15px] font-medium mb-2">Are you in perimenopause or after menopause? It changes what your bones need.</p>
            <Choice name="stage" options={STAGES} value={stage} onChange={setStage} />
          </div>
        ) : null}
      </Q>
      <Q n={next()} title="Do you play a sport?">
        <Choice name="season" options={SEASONS} value={season} onChange={setSeason} />
        {season !== "none" ? (
          <input value={sport} onChange={e => setSport(e.target.value)} maxLength={80} placeholder="Which sport?" className="ml-input w-full mt-3" />
        ) : null}
      </Q>
      <Q n={next()} title="Training for an event or a date? (optional)">
        <input type="date" value={eventDate} onChange={e => setEventDate(e.target.value)} className="ml-input w-full sm:w-auto" aria-label="Event date" />
      </Q>
      <Q n={next()} title="Any exercises you hate? (optional)">
        <input value={dislikes} onChange={e => setDislikes(e.target.value)} maxLength={200} placeholder="For example: burpees, lunges" className="ml-input w-full" />
      </Q>
      {equipment === "gym" ? (
        <Q n={next()} title="Your best recent set of 5, in kg (optional)">
          <p className="ml-small -mt-1 mb-3">Skip any you do not know. With these, your PDF shows the kg to aim for, not only a percentage.</p>
          <div className="grid grid-cols-3 gap-2 max-w-[460px]">
            {(["squat", "bench", "deadlift"] as const).map(k => (
              <label key={k} className="text-[13px] font-medium text-mute">
                {k === "squat" ? "Squat" : k === "bench" ? "Bench press" : "Deadlift"}
                <input
                  inputMode="decimal"
                  value={best[k] ?? ""}
                  onChange={e => setBest({ ...best, [k]: e.target.value.replace(/[^0-9.]/g, "") })}
                  placeholder="kg"
                  className="ml-input w-full mt-1"
                />
              </label>
            ))}
          </div>
        </Q>
      ) : null}
      <Q n={next()} title="Anything else I should know? (optional)">
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="Your job, your sleep, what has worked before, what has not"
          className="ml-input w-full h-auto py-3"
        />
      </Q>
      {error ? (
        <p className="mt-4 flex items-center gap-2 text-sm text-ink" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2 mt-6">
        <button type="submit" disabled={save.isPending} className="ml-btn ml-btn-dark">
          {save.isPending ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Building your program
            </>
          ) : initial ? (
            "Rebuild my program"
          ) : (
            "Build my program"
          )}
        </button>
        {onCancel ? (
          <button type="button" onClick={onCancel} className="ml-btn">
            Keep my program
          </button>
        ) : null}
      </div>
    </form>
  );
}

export function MemberProgram({ summary }: { summary: Summary }) {
  const { track } = useAnalytics();
  const utils = trpc.useUtils();
  const [editing, setEditing] = useState(false);
  const [data, setData] = useState<Summary>(summary);
  const current = data.current;

  function done(s: Summary) {
    setData(s);
    setEditing(false);
    utils.members.me.invalidate();
  }

  if (!current) return <GoalsForm initial={null} onDone={done} />;
  if (editing) return <GoalsForm initial={data.goals} onDone={done} onCancel={() => setEditing(false)} />;

  return (
    <section aria-label="Your program" className="mt-10 lg:mt-14">
      <div className="bg-ink text-ivory rounded-xl p-6 lg:p-10 max-w-[860px]">
        <p className="text-[12px] uppercase tracking-[0.08em] text-[#FFC20E] font-semibold">Block {current.block} · Started {niceDate(current.createdAt)}</p>
        <h2 className="font-heading font-bold text-[clamp(28px,3.6vw,44px)] leading-[1.05] tracking-[-0.02em] mt-3">{current.title}</h2>
        <p className="mt-3 text-[16px] opacity-80">{current.summary}</p>
        <div className="flex flex-wrap gap-2 mt-6">
          <a
            href={`/api/members/program/${current.id}/pdf`}
            onClick={() => track("cta_click", { button: "member_program_pdf" })}
            className="ml-btn bg-[#FFC20E] text-ink border-[#FFC20E] hover:opacity-90"
          >
            Download my program (PDF) <Download className="w-4 h-4" aria-hidden="true" />
          </a>
          <button type="button" onClick={() => setEditing(true)} className="ml-btn border-white/40 text-ivory bg-transparent">
            Change my answers
          </button>
        </div>
        <p className="text-[13px] opacity-70 mt-4">
          The PDF takes about 10 seconds to make. Your check in comes in week 4. Your next program arrives on {niceDate(current.nextAt)}.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 mt-6 max-w-[860px]">
        {current.days.map(d => (
          <div key={d.title} className="border border-line rounded-xl p-5">
            <p className="font-heading font-bold text-[17px]">{d.title}</p>
            <ul className="mt-2 text-[14px] text-body leading-relaxed">
              {d.exercises.map(e => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {data.earlier.length ? (
        <div className="mt-8 max-w-[860px]">
          <p className="font-heading font-bold text-[17px]">Earlier programs</p>
          <ul className="mt-2">
            {data.earlier.map(p => (
              <li key={p.id} className="flex items-center justify-between py-3 border-b border-line text-[15px]">
                <span>
                  Block {p.block}, {niceDate(p.createdAt)}
                </span>
                <a href={`/api/members/program/${p.id}/pdf`} className="underline underline-offset-2">
                  PDF
                </a>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
