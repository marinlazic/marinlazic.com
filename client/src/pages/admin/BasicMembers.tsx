// Basic members: who is training, who has gone quiet, and how their lifts move.
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { Empty, KpiCard, Panel, Spinner, btnGhost, fmtDate, td, th } from "./ui";

type Flag = { kind: string; text: string };

const FLAG_STYLE: Record<string, string> = {
  quiet: "bg-red-50 text-red-700 border-red-200",
  pain: "bg-red-50 text-red-700 border-red-200",
  down: "bg-amber-50 text-amber-800 border-amber-200",
  behind: "bg-amber-50 text-amber-800 border-amber-200",
  sore: "bg-amber-50 text-amber-800 border-amber-200",
  tired: "bg-amber-50 text-amber-800 border-amber-200",
};

function Flags({ flags }: { flags: Flag[] }) {
  if (!flags.length) return <span className="text-xs text-emerald-700">On track</span>;
  return (
    <div className="flex flex-col gap-1">
      {flags.map((f, i) => (
        <span key={i} className={`inline-block border px-2 py-0.5 text-[11px] leading-snug ${FLAG_STYLE[f.kind] ?? "border-black/10"}`}>
          {f.text}
        </span>
      ))}
    </div>
  );
}

function Bar({ done, expected, total }: { done: number; expected: number; total: number }) {
  return (
    <div className="w-32">
      <div className="relative h-1.5 bg-black/10">
        <div className="absolute inset-y-0 left-0 bg-black" style={{ width: `${(done / total) * 100}%` }} />
        {expected > 0 && <div className="absolute -top-1 -bottom-1 w-px bg-red-500" style={{ left: `${(expected / total) * 100}%` }} title="Where they should be" />}
      </div>
      <div className="text-[11px] text-black/50 mt-1">
        {done} of {total} done{expected ? `, ${expected} due` : ""}
      </div>
    </div>
  );
}

/** "today", "yesterday" or "5 days ago" from a YYYY-MM-DD date. */
function daysAgo(ymd: string): string {
  const d = new Date();
  const today = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const [y, m, dd] = ymd.split("-").map(Number);
  const n = Math.round((today - Date.UTC(y, m - 1, dd)) / 86400000);
  return n <= 0 ? "today" : n === 1 ? "yesterday" : `${n} days ago`;
}

const kgChange = (c: number | null) => (c == null ? "-" : c > 0 ? `+${c} kg` : c < 0 ? `${c} kg` : "0 kg");

function Detail({ id, onClose }: { id: number; onClose: () => void }) {
  const q = trpc.admin.members.detail.useQuery({ id });
  if (q.isLoading) return <Spinner />;
  const d = q.data;
  if (!d) return <Empty>Member not found</Empty>;
  const name = d.member.name || d.member.email;
  if (!d.program || !d.summary) {
    return (
      <Panel title={name} right={<button className={btnGhost} onClick={onClose}>Close</button>}>
        <p className="p-5 text-sm text-black/60">No program yet. They have not answered the goals questions on /members.</p>
      </Panel>
    );
  }
  const p = d.program;
  const s = d.summary;
  const sessionDone = (w: number, di: number) => d.sessions.find(x => x.week === w && x.day === di);
  return (
    <Panel
      title={`${name}: ${p.title}`}
      right={
        <div className="flex items-center gap-4">
          <a className={btnGhost} href={`/api/members/program/${p.id}/pdf`}>PDF</a>
          <button className={btnGhost} onClick={onClose}>Close</button>
        </div>
      }
    >
      <div className="p-5 space-y-6">
        <p className="text-sm text-black/60">
          {d.member.email}. Block {p.block}, started {fmtDate(p.startedAt)}, {s.week > 4 ? "block over" : `week ${s.week} of 4`}. {p.summary}
        </p>
        {s.flags.length > 0 && <Flags flags={s.flags} />}

        <div className="grid md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-[10px] tracking-[0.15em] uppercase text-black/40 mb-2">Sessions</h4>
            <table className="text-xs">
              <thead>
                <tr>
                  <th className="pr-3 text-left font-normal text-black/40" />
                  {[1, 2, 3, 4].map(w => (
                    <th key={w} className="px-2 font-normal text-black/40">Wk {w}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {p.days.map((day, di) => (
                  <tr key={di}>
                    <td className="pr-3 py-1 text-black/60">{day.title}</td>
                    {[1, 2, 3, 4].map(w => {
                      const done = sessionDone(w, di);
                      return (
                        <td key={w} className="px-2 py-1 text-center">
                          <span
                            title={done ? `${done.finishedOn}. Sleep ${done.sleep ?? "-"}, energy ${done.energy ?? "-"}, soreness ${done.soreness ?? "-"}` : "Not done"}
                            className={`inline-block w-5 h-5 ${done ? "bg-black" : "border border-black/15"}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="text-xs text-black/50 mt-3">
              Last 3 sessions: sleep {s.feel.sleep ?? "-"}, energy {s.feel.energy ?? "-"}, soreness {s.feel.soreness ?? "-"} (out of 5).
            </p>
          </div>
          <div>
            <h4 className="text-[10px] tracking-[0.15em] uppercase text-black/40 mb-2">Main lifts, estimated 1RM</h4>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-black/10">
                  <th className={th}>Lift</th>
                  <th className={th}>Week 1</th>
                  <th className={th}>Best since</th>
                  <th className={th}>Change</th>
                </tr>
              </thead>
              <tbody>
                {s.lifts.map(l => (
                  <tr key={`${l.day}${l.code}`} className="border-b border-black/5">
                    <td className={td}>{l.name}</td>
                    <td className={td}>{l.week1 != null ? `${l.week1} kg` : "-"}</td>
                    <td className={td}>{l.best != null ? `${l.best} kg (wk ${l.bestWeek})` : "-"}</td>
                    <td className={`${td} ${l.change != null && l.change > 0 ? "text-emerald-700" : l.change != null && l.change < 0 ? "text-red-700" : ""}`}>{kgChange(l.change)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {s.notes.length > 0 && (
          <div>
            <h4 className="text-[10px] tracking-[0.15em] uppercase text-black/40 mb-2">Their notes</h4>
            <ul className="space-y-1 text-sm">
              {s.notes.map((n, i) => (
                <li key={i}>
                  <span className="text-black/40 text-xs mr-2">{n.on}, wk {n.week} day {n.day + 1}</span>
                  {n.note}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <h4 className="text-[10px] tracking-[0.15em] uppercase text-black/40 mb-2">Every set logged ({d.sets.length})</h4>
          {d.sets.length === 0 ? (
            <p className="text-sm text-black/50">Nothing logged yet.</p>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-xs">
                <thead className="sticky top-0 bg-white">
                  <tr className="border-b border-black/10">
                    <th className={th}>Date</th>
                    <th className={th}>Week</th>
                    <th className={th}>Day</th>
                    <th className={th}>Exercise</th>
                    <th className={th}>Set</th>
                    <th className={th}>kg</th>
                    <th className={th}>Reps</th>
                  </tr>
                </thead>
                <tbody>
                  {[...d.sets]
                    .sort((a, b) => a.week - b.week || a.day - b.day || a.code.localeCompare(b.code) || a.setIndex - b.setIndex)
                    .map((x, i) => {
                      const ex = p.days[x.day]?.pairs.flatMap(pp => pp.exercises).find(e => e.code === x.code);
                      return (
                        <tr key={i} className="border-b border-black/5">
                          <td className="px-4 py-1.5">{x.doneOn}</td>
                          <td className="px-4 py-1.5">{x.week}</td>
                          <td className="px-4 py-1.5">{x.day + 1}</td>
                          <td className="px-4 py-1.5">{x.code} {ex?.name ?? ""}</td>
                          <td className="px-4 py-1.5">{x.setIndex + 1}</td>
                          <td className="px-4 py-1.5">{x.kg ?? "-"}</td>
                          <td className="px-4 py-1.5">{x.reps ?? "-"}</td>
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Panel>
  );
}

export function BasicMembers() {
  const q = trpc.admin.members.list.useQuery();
  const [open, setOpen] = useState<number | null>(null);
  if (q.isLoading) return <Spinner />;
  const rows = q.data ?? [];
  const active = rows.filter(r => r.access);
  const withProgram = active.filter(r => r.summary);
  const flagged = withProgram.filter(r => r.summary!.flags.length > 0);
  const weekAgo = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10);
  const loggedThisWeek = withProgram.filter(r => r.summary!.lastLogOn && r.summary!.lastLogOn >= weekAgo);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Active members" value={String(active.length)} hint={`${rows.length - active.length} ended`} />
        <KpiCard label="Have a program" value={String(withProgram.length)} hint={`${active.length - withProgram.length} still to answer the questions`} />
        <KpiCard label="Logged in last 7 days" value={String(loggedThisWeek.length)} />
        <KpiCard label="Need a look" value={String(flagged.length)} hint="Quiet, behind, pain, lifts down" />
      </div>

      {open != null && <Detail id={open} onClose={() => setOpen(null)} />}

      <Panel title="Basic members">
        {rows.length === 0 ? (
          <Empty>No members yet</Empty>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-black/10 bg-white">
                  <th className={th}>Member</th>
                  <th className={th}>Block</th>
                  <th className={th}>Sessions</th>
                  <th className={th}>Lifts since week 1</th>
                  <th className={th}>Last log</th>
                  <th className={th}>Flags</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(r => (
                  <tr key={r.id} className={`border-b border-black/5 hover:bg-white cursor-pointer ${open === r.id ? "bg-white" : ""} ${r.access ? "" : "opacity-50"}`} onClick={() => setOpen(r.id)}>
                    <td className={td}>
                      <div className="font-medium">{r.name || r.email}</div>
                      <div className="text-xs text-black/50">{r.email}</div>
                      <div className="text-[11px] text-black/40">
                        Joined {fmtDate(r.joinedAt)}
                        {r.refunded ? ", refunded" : r.cancelAtPeriodEnd ? ", cancelling" : !r.access ? `, ${r.status}` : ""}
                      </div>
                    </td>
                    <td className={`${td} text-xs`}>
                      {r.program ? (
                        <>
                          <div>Block {r.program.block}, {r.summary!.week > 4 ? "over" : `week ${r.summary!.week}`}</div>
                          <div className="text-black/50">{r.program.title.replace(/\. Block \d+\.?$/, "")}</div>
                        </>
                      ) : (
                        <span className="text-black/40">No program yet</span>
                      )}
                    </td>
                    <td className={td}>{r.summary && <Bar done={r.summary.sessionsDone} expected={r.summary.sessionsExpected} total={r.summary.sessionsTotal} />}</td>
                    <td className={`${td} text-xs`}>
                      {r.summary?.lifts.map(l => (
                        <div key={`${l.day}${l.code}`}>
                          <span className="text-black/60">{l.name}:</span>{" "}
                          <span className={l.change != null && l.change > 0 ? "text-emerald-700" : l.change != null && l.change < 0 ? "text-red-700" : ""}>{l.week1 == null ? "not tested" : l.change == null ? `${l.week1} kg in week 1` : kgChange(l.change)}</span>
                        </div>
                      ))}
                    </td>
                    <td className={`${td} text-xs whitespace-nowrap`}>{r.summary?.lastLogOn ? daysAgo(r.summary.lastLogOn) : <span className="text-black/40">never</span>}</td>
                    <td className={td}>{r.summary && r.access ? <Flags flags={r.summary.flags} /> : null}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
      <p className="text-xs text-black/50">
        You get an email when a member reports pain or soreness of 4 or 5, and when someone reaches 14 days with nothing logged.
      </p>
    </div>
  );
}
