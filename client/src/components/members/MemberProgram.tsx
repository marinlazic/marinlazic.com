// The Basic member's program: the goals form, then the program with its PDF.
import { useState } from "react";
import { AlertCircle, Download, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { EQUIPMENT, GOALS, LEVELS, LIMITS, type BasicGoals } from "@shared/basicProgram";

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
  const [limits, setLimits] = useState<BasicGoals["limits"]>(initial?.limits ?? []);
  const [sport, setSport] = useState(initial?.sport ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [error, setError] = useState("");
  const save = trpc.members.saveGoals.useMutation({
    onSuccess: s => {
      track("cta_click", { button: initial ? "member_goals_changed" : "member_goals_saved" });
      onDone(s as Summary);
    },
    onError: e => setError(e.message || "That did not work. Try again."),
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!goal || !level || !equipment || !days) {
      setError("Answer questions 1 to 4 first.");
      return;
    }
    save.mutate({ goal, level, equipment, days, limits, sport, notes });
  }

  return (
    <form onSubmit={submit} className="bg-oat rounded-xl p-5 lg:p-8 mt-7 max-w-[760px]">
      <h2 className="font-heading font-bold text-[24px] leading-tight">{initial ? "Change your answers." : "Six questions. Then your program."}</h2>
      <p className="ml-small mt-2">{initial ? "Your program is rebuilt from the new answers." : "It takes about a minute. Your 4 week program is built as soon as you press the button."}</p>
      <Q n={1} title="What do you want most from the next 4 weeks?">
        <Choice name="goal" options={GOALS} value={goal} onChange={setGoal} />
      </Q>
      <Q n={2} title="How much have you trained?">
        <Choice name="level" options={LEVELS} value={level} onChange={setLevel} />
      </Q>
      <Q n={3} title="Where do you train?">
        <Choice name="equipment" options={EQUIPMENT} value={equipment} onChange={setEquipment} />
      </Q>
      <Q n={4} title="How many days a week can you train?">
        <Choice name="days" options={[{ id: 2, label: "2 days" }, { id: 3, label: "3 days" }, { id: 4, label: "4 days" }] as const} value={days} onChange={setDays} />
      </Q>
      <Q n={5} title="Anything to work around? Tick any that apply.">
        <div className="flex flex-wrap gap-2">
          {LIMITS.map(l => (
            <label key={l.id} className={`flex items-center gap-2 rounded-lg border px-4 py-2.5 cursor-pointer text-[15px] ${limits.includes(l.id) ? "border-ink bg-ivory font-medium" : "border-line bg-white/60"}`}>
              <input
                type="checkbox"
                className="accent-black"
                checked={limits.includes(l.id)}
                onChange={() => setLimits(limits.includes(l.id) ? limits.filter(x => x !== l.id) : [...limits, l.id])}
              />
              {l.label}
            </label>
          ))}
        </div>
      </Q>
      <Q n={6} title="Anything else? (optional)">
        <input value={sport} onChange={e => setSport(e.target.value)} maxLength={80} placeholder="Your sport, if you play one" className="ml-input w-full" />
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          maxLength={500}
          rows={3}
          placeholder="An old injury, an event you are training for, anything I should know"
          className="ml-input w-full mt-2 h-auto py-3"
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
