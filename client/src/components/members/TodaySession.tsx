// Basic tracker: today's session on /members. Built to feel like Marin's own
// training app: one column, big tap targets, ink when done, oat cards.
// Every ticked set is saved to the site at once (kg, reps, date).
import { useMemo, useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import type { BasicProgram, ProgramExercise } from "@shared/basicProgram";

type SetLog = { week: number; day: number; code: string; setIndex: number; kg: number | null; reps: number | null; doneOn: string };
type SessionLog = { week: number; day: number; sleep: number | null; energy: number | null; soreness: number | null; note: string | null; finishedOn: string };
type Slot = { week: number; day: number };

const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Estimated 1RM (Epley), rounded to 0.5 kg. */
export function e1rm(kg: number | null, reps: number | null): number | null {
  if (!kg || !reps || reps < 1 || reps > 15) return null;
  return Math.round(kg * (1 + reps / 30) * 2) / 2;
}

function firstNumber(s: string): number | null {
  const m = s.match(/\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
}

/** The kg target printed in the program ("Aim near 80 kg", "about 75 kg"), if any. */
function plannedKg(load: string): number | null {
  const m = load.match(/(\d+(?:\.\d+)?) kg/);
  return m ? Number(m[1]) : null;
}

const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

const key = (l: { week: number; day: number; code: string; setIndex: number }) => `${l.week}.${l.day}.${l.code}.${l.setIndex}`;

function Scale({ label, value, onChange }: { label: string; value?: number; onChange: (v: number) => void }) {
  return (
    <div className="grid grid-cols-[6.5em_repeat(5,minmax(0,1fr))] gap-1.5 items-center my-1.5">
      <span className="text-[13px] text-body">{label}</span>
      {[1, 2, 3, 4, 5].map(n => (
        <button
          key={n}
          type="button"
          aria-pressed={value === n}
          onClick={() => onChange(n)}
          className={`h-10 rounded-lg border text-[15px] ${value === n ? "bg-ink text-ivory border-ink" : "bg-ivory border-[#c9c6ba]"}`}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export function TodaySession({ programId, program }: { programId: number; program: BasicProgram }) {
  const { track } = useAnalytics();
  const utils = trpc.useUtils();
  const logs = trpc.members.logs.useQuery({ programId });
  const logSet = trpc.members.logSet.useMutation({ onSettled: () => utils.members.logs.invalidate({ programId }) });
  const finish = trpc.members.finishSession.useMutation({ onSuccess: () => utils.members.logs.invalidate({ programId }) });

  const slots: Slot[] = useMemo(() => {
    const out: Slot[] = [];
    for (let week = 1; week <= 4; week++) for (let day = 0; day < program.days.length; day++) out.push({ week, day });
    return out;
  }, [program.days.length]);

  const sets = logs.data?.sets ?? [];
  const sessions = logs.data?.sessions ?? [];
  const setMap = useMemo(() => new Map(sets.map(s => [key(s), s])), [sets]);
  const finished = (s: Slot) => sessions.some(x => x.week === s.week && x.day === s.day);
  const nextIndex = Math.max(0, slots.findIndex(s => !finished(s)));
  const allDone = slots.every(finished);

  const [viewIndex, setViewIndex] = useState<number | null>(null);
  const [drafts, setDrafts] = useState<Record<string, { kg: string; reps: string }>>({});
  const [feel, setFeel] = useState<{ sleep?: number; energy?: number; soreness?: number }>({});
  const [note, setNote] = useState("");
  const [finishing, setFinishing] = useState(false);

  const idx = viewIndex ?? (allDone ? slots.length - 1 : nextIndex);
  const slot = slots[idx];
  const day = program.days[slot.day];
  const wi = slot.week - 1;
  const sessionLog = sessions.find(x => x.week === slot.week && x.day === slot.day);

  // The kg to put in the box: the planned kg, else what they lifted last week on the same set.
  function suggestion(ex: ProgramExercise, setIndex: number): { kg: string; reps: string } {
    const w = ex.weeks[wi];
    const reps = firstNumber(w.reps);
    let kg = plannedKg(w.load);
    if (kg == null) {
      for (let back = slot.week - 1; back >= 1 && kg == null; back--) {
        const prev = setMap.get(key({ week: back, day: slot.day, code: ex.code, setIndex })) ?? setMap.get(key({ week: back, day: slot.day, code: ex.code, setIndex: 0 }));
        if (prev?.kg) kg = prev.kg;
      }
    }
    return { kg: kg != null ? String(kg) : "", reps: reps != null && !/second/.test(w.reps) ? String(reps) : "" };
  }

  function valueFor(ex: ProgramExercise, setIndex: number) {
    const k = key({ week: slot.week, day: slot.day, code: ex.code, setIndex });
    const logged = setMap.get(k);
    if (drafts[k]) return drafts[k];
    if (logged) return { kg: logged.kg != null ? String(logged.kg) : "", reps: logged.reps != null ? String(logged.reps) : "" };
    return suggestion(ex, setIndex);
  }

  function tick(ex: ProgramExercise, setIndex: number) {
    const k = key({ week: slot.week, day: slot.day, code: ex.code, setIndex });
    const done = setMap.has(k);
    const v = valueFor(ex, setIndex);
    const kg = ex.loadBox && v.kg ? Math.max(0, Number(v.kg)) : null;
    const reps = v.reps ? Math.max(0, Math.round(Number(v.reps))) : null;
    track("cta_click", { button: done ? "tracker_untick" : "tracker_tick" });
    logSet.mutate({ programId, week: slot.week, day: slot.day, code: ex.code, setIndex, kg: Number.isFinite(kg as number) ? kg : null, reps: Number.isFinite(reps as number) ? reps : null, doneOn: todayIso(), done: !done });
  }

  function bestE1rm(code: string, week: number, dayIndex: number): number | null {
    let best: number | null = null;
    for (const s of sets) {
      if (s.code !== code || s.week !== week || s.day !== dayIndex) continue;
      const v = e1rm(s.kg, s.reps);
      if (v && (!best || v > best)) best = v;
    }
    return best;
  }

  // Progress: for each day's main lift, week 1 e1RM against the best since.
  const progress = program.days.map((d, di) => {
    const main = d.pairs.flatMap(p => p.exercises).find(e => e.role === "main");
    if (!main || !main.loadBox) return null;
    const first = bestE1rm(main.code, 1, di);
    let latest: number | null = null;
    for (let w = 1; w <= 4; w++) {
      const v = bestE1rm(main.code, w, di);
      if (v && (!latest || v > latest)) latest = v;
    }
    return { name: main.name, first, latest };
  });
  const doneCount = slots.filter(finished).length;

  if (logs.isLoading) {
    return (
      <p className="mt-8 flex items-center gap-2 text-body">
        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Loading your session
      </p>
    );
  }

  const tag = sessionLog ? `Done ${new Date(sessionLog.finishedOn).toLocaleDateString("en-AU", { weekday: "short", day: "numeric", month: "short" })}` : idx === nextIndex ? "Up next" : idx < nextIndex ? "Skipped" : "Coming up";

  return (
    <section aria-label="Today" className="mt-10 max-w-[720px]">
      <div className="flex justify-between gap-4 border-y border-line py-3.5 font-heading font-bold text-[14px]">
        <span>Today</span>
        <span className="font-sans font-medium text-mute">
          {doneCount} of {slots.length} sessions done
        </span>
      </div>

      <div className="bg-oat rounded-xl p-6 lg:p-7 mt-6" aria-live="polite">
        <div className="flex justify-between items-baseline gap-3 flex-wrap">
          <h2 className="font-heading font-bold text-[28px] tracking-[-0.02em]">
            Week {slot.week}, {day.title.split(",")[0]}
          </h2>
          <span className="text-[13px] font-medium text-mute">{allDone && viewIndex == null ? "Block done. Test week is behind you." : tag}</span>
        </div>
        <p className="text-[15px] text-body mt-1">{cap(day.title.split(",").slice(1).join(",").trim())}. Tap a set when it is done.</p>

        {day.pairs.map((pair, pi) => (
          <div key={pi} className="mt-5">
            {pair.exercises.map(ex => {
              const w = ex.weeks[wi];
              const best = ex.role === "main" ? bestE1rm(ex.code, slot.week, slot.day) : null;
              const week1 = ex.role === "main" && slot.week > 1 ? bestE1rm(ex.code, 1, slot.day) : null;
              return (
                <div key={ex.code} className={`rounded-xl bg-ivory p-4 mt-2.5 ${ex.role === "main" ? "border-2 border-ink" : "border border-line"}`}>
                  <div className="flex justify-between items-baseline gap-3">
                    <p className="font-semibold text-[15px]">
                      <span className={`inline-block rounded px-1.5 mr-2 text-[12px] font-extrabold ${ex.role === "main" ? "bg-[#FFC20E]" : "bg-stone"}`}>{ex.code}</span>
                      {ex.name}
                    </p>
                    <span className="text-[12px] text-mute whitespace-nowrap">
                      {w.sets} x {w.reps}
                    </span>
                  </div>
                  {w.load ? <p className="text-[13px] text-body mt-1">{w.load}.</p> : null}
                  <div className="mt-2">
                    {Array.from({ length: w.sets }).map((_, si) => {
                      const k = key({ week: slot.week, day: slot.day, code: ex.code, setIndex: si });
                      const done = setMap.has(k);
                      const v = valueFor(ex, si);
                      const edit = (field: "kg" | "reps", val: string) => setDrafts({ ...drafts, [k]: { ...v, [field]: val.replace(/[^0-9.]/g, "") } });
                      return (
                        <div key={si} className="grid grid-cols-[2.2em_minmax(0,1fr)_minmax(0,1fr)_3em] gap-2 items-center py-1">
                          <span className="text-[13px] text-mute">{si + 1}</span>
                          {ex.loadBox ? (
                            <label className="relative">
                              <span className="sr-only">Set {si + 1} kg</span>
                              <input
                                inputMode="decimal"
                                value={v.kg}
                                onChange={e => edit("kg", e.target.value)}
                                placeholder="kg"
                                className={`h-11 w-full rounded-lg border px-2 pr-7 text-center text-[16px] ${done ? "border-ink font-semibold" : "border-[#c9c6ba] bg-ivory"}`}
                              />
                              <span className="absolute right-2 top-3 text-[12px] text-mute">kg</span>
                            </label>
                          ) : (
                            <span className="text-[13px] text-mute">{ex.role === "mobility" ? "Mobility" : "No load"}</span>
                          )}
                          <label className="relative">
                            <span className="sr-only">Set {si + 1} reps</span>
                            <input
                              inputMode="numeric"
                              value={v.reps}
                              onChange={e => edit("reps", e.target.value)}
                              placeholder={/second/.test(w.reps) ? "secs" : "reps"}
                              className={`h-11 w-full rounded-lg border px-2 pr-9 text-center text-[16px] ${done ? "border-ink font-semibold" : "border-[#c9c6ba] bg-ivory"}`}
                            />
                            <span className="absolute right-2 top-3 text-[12px] text-mute">{/second/.test(w.reps) ? "s" : "reps"}</span>
                          </label>
                          <button
                            type="button"
                            aria-pressed={done}
                            aria-label={done ? `Untick set ${si + 1}` : `Tick set ${si + 1}`}
                            onClick={() => tick(ex, si)}
                            className={`h-11 w-11 rounded-lg flex items-center justify-center ${done ? "bg-ink text-[#FFC20E]" : "border border-[#c9c6ba] bg-ivory"}`}
                          >
                            {done ? <Check className="w-5 h-5" aria-hidden="true" /> : null}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                  {best ? (
                    <p className="mt-2 text-[13px] rounded-lg bg-[#fff6d6] px-3 py-2">
                      Estimated 1RM: <b>{best} kg</b>
                      {week1 && best > week1 ? `, up ${Math.round((best - week1) * 2) / 2} kg on week 1` : week1 ? `. Week 1: ${week1} kg` : ""}
                    </p>
                  ) : null}
                </div>
              );
            })}
            <p className="text-[12px] text-mute mt-1.5">{pair.rest}</p>
          </div>
        ))}

        {sessionLog && !finishing ? (
          <p className="mt-6 text-[15px] text-body">
            Session done. Sleep {sessionLog.sleep ?? "-"}, energy {sessionLog.energy ?? "-"}, soreness {sessionLog.soreness ?? "-"}.{" "}
            <button type="button" onClick={() => setFinishing(true)} className="underline underline-offset-2">
              Change
            </button>
          </p>
        ) : finishing ? (
          <div className="mt-6 rounded-xl bg-ivory p-4">
            <p className="font-heading font-bold text-[18px]">How was it?</p>
            <p className="text-[13px] text-mute mb-2">1 is bad, 5 is great. For soreness, 1 is none, 5 is a lot.</p>
            <Scale label="Sleep" value={feel.sleep} onChange={v => setFeel(f => ({ ...f, sleep: v }))} />
            <Scale label="Energy" value={feel.energy} onChange={v => setFeel(f => ({ ...f, energy: v }))} />
            <Scale label="Soreness" value={feel.soreness} onChange={v => setFeel(f => ({ ...f, soreness: v }))} />
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={300} placeholder="Anything hurt, or a note for next time (optional)" className="ml-input w-full mt-2" />
            <div className="flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                disabled={finish.isPending}
                onClick={() => {
                  track("cta_click", { button: "tracker_finish" });
                  finish.mutate(
                    { programId, week: slot.week, day: slot.day, ...feel, note, finishedOn: todayIso() },
                    {
                      onSuccess: () => {
                        setFinishing(false);
                        setFeel({});
                        setNote("");
                        setDrafts({});
                        setViewIndex(null);
                      },
                    },
                  );
                }}
                className="ml-btn ml-btn-dark"
              >
                {finish.isPending ? "Saving" : "Save session"}
              </button>
              <button type="button" onClick={() => setFinishing(false)} className="ml-btn">
                Not yet
              </button>
            </div>
          </div>
        ) : (
          <button type="button" onClick={() => setFinishing(true)} className="ml-btn ml-btn-dark w-full mt-6">
            Finish session
          </button>
        )}

        {logSet.error || finish.error ? (
          <p className="mt-3 text-sm text-ink" role="alert">
            That did not save. Check your connection and tap again.
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2 mt-5">
          <button type="button" className="ml-btn" disabled={idx <= 0} onClick={() => setViewIndex(idx - 1)}>
            Previous
          </button>
          <button type="button" className="ml-btn" disabled={idx >= slots.length - 1} onClick={() => setViewIndex(idx + 1)}>
            Next
          </button>
          {viewIndex != null && viewIndex !== nextIndex ? (
            <button type="button" className="ml-btn ml-btn-dark" onClick={() => setViewIndex(null)}>
              Up next
            </button>
          ) : null}
        </div>
      </div>

      {progress.some(p => p) ? (
        <>
          <div className="flex justify-between gap-4 border-y border-line py-3.5 mt-12 font-heading font-bold text-[14px]">
            <span>Progress</span>
            <span className="font-sans font-medium text-mute">Estimated 1RM, kg</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 mt-4">
            {progress.map((p, i) =>
              p ? (
                <div key={i} className="bg-oat rounded-xl p-4">
                  <span className="block text-[13px] text-body">{p.name}</span>
                  <b className="block font-heading text-[28px] leading-tight">{p.latest ? `${p.latest}` : "-"}</b>
                  <small className="block text-[12px] text-mute">
                    {p.first && p.latest && p.latest > p.first ? `+${Math.round((p.latest - p.first) * 2) / 2} kg on week 1` : p.first ? `Week 1: ${p.first} kg` : "Log week 1 to set it"}
                  </small>
                </div>
              ) : null,
            )}
          </div>
        </>
      ) : null}
    </section>
  );
}
