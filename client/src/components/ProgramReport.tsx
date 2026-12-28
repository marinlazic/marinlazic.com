// The report from the program check: five results, each with a drawing made
// from the person's own numbers, what was found and what to do. Used on
// /program-check, on the saved report page and as the sample on the landing page.
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { CHECK_TITLE, GOALS, MOVEMENT_LABEL, PLANES, PLANE_LABEL, PLANE_SETS, GROUND_SETS, REWRITE, STATUS_LABEL, checkCount, type CheckId, type Plane, type Report, type Status } from "@shared/programCheck";

const INK = "#141413";
const SIGNAL = "#FF5A36";
const BUTTER = "#F6DC98";
const SKY = "#8FB3E2";

/** Sets the order the parts of a drawing appear in. The motion is in index.css under "Program check drawings". */
const step = (i: number) => ({ "--i": i }) as CSSProperties;

/** Plays a drawing when it comes into view: once, or every time with `again`. With no JavaScript it is simply there. */
export function PlayInView({ children, again }: { children: ReactNode; again?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"" | "pc-wait" | "pc-play">("");
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Only hide what the person cannot see yet, so nothing on screen flashes.
    if (el.getBoundingClientRect().top > window.innerHeight * 0.8) setState("pc-wait");
    const seen = new IntersectionObserver(
      entries => {
        const shown = entries[entries.length - 1].isIntersecting;
        if (shown) setState("pc-play");
        if (shown && !again) seen.disconnect();
        if (!shown && again) setState("pc-wait");
      },
      { threshold: 0.35 }
    );
    seen.observe(el);
    return () => seen.disconnect();
  }, [again]);
  return <div ref={ref} className={state}>{children}</div>;
}

const tiltOf = (push: number, pull: number) => Math.max(-9, Math.min(9, (pull - push) * 1.1));

/** A barbell with one plate for every 2 sets. The heavier side drops. `from` is the tilt it starts at when it moves. */
export function BalanceArt({ push, pull, from = 0 }: { push: number; pull: number; from?: number }) {
  const tilt = tiltOf(push, pull);
  const plates = (n: number) => Math.min(8, Math.ceil(n / 2));
  const side = (n: number, dir: -1 | 1, fill: string) =>
    n === 0 ? (
      <rect x={dir < 0 ? 104 : 278} y={62} width={18} height={96} rx={5} fill="none" stroke={SIGNAL} strokeWidth={3} strokeDasharray="8 6" />
    ) : (
      Array.from({ length: plates(n) }, (_, i) => {
        const h = 96 - Math.max(0, i - 3) * 12;
        return <rect key={i} className="pc-pop" style={step(i)} x={dir < 0 ? 122 - (i + 1) * 13 : 278 + i * 13} y={110 - h / 2} width={10} height={h} rx={3} fill={fill} stroke={INK} strokeWidth={2} />;
      })
    );
  return (
    <svg viewBox="0 0 400 220" className="block w-full h-auto" role="img" aria-label={`Push ${push} sets, pull ${pull} sets`}>
      <path d="M200 116 L176 206 H224 Z" fill={INK} />
      <g className="pc-tilt" style={{ transform: `rotate(${tilt}deg)`, transformOrigin: "200px 110px", "--from": `${from}deg` } as CSSProperties}>
        <rect x={8} y={106} width={384} height={8} rx={4} fill={INK} />
        <rect x={122} y={96} width={8} height={28} rx={2} fill={INK} />
        <rect x={270} y={96} width={8} height={28} rx={2} fill={INK} />
        {side(push, -1, BUTTER)}
        {side(pull, 1, SKY)}
      </g>
    </svg>
  );
}

/** A person with an arrow for the direction the plane moves in. */
function PlaneFigure({ plane, on }: { plane: Plane; on: boolean }) {
  const c = on ? INK : SIGNAL;
  const arrow = {
    sagittal: "M34 104 H86 M34 104 l9 -7 M34 104 l9 7 M86 104 l-9 -7 M86 104 l-9 7",
    frontal: "M10 60 H38 M10 60 l9 -7 M10 60 l9 7 M82 60 H110 M110 60 l-9 -7 M110 60 l-9 7",
    transverse: "M32 74 C32 90 88 90 88 74 M88 74 l-9 5 M88 74 l5 9 M32 66 C32 54 44 52 48 51",
  }[plane];
  const side = plane === "sagittal";
  return (
    <svg viewBox="0 0 120 116" className="block h-24 mx-auto" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <circle cx={60} cy={18} r={9} fill={on ? BUTTER : "none"} stroke={INK} strokeWidth={3} />
      <path d={side ? "M60 27 V60 M60 60 L50 92 M60 60 L72 90 M60 36 L74 52 M60 36 L48 52" : "M60 27 V60 M60 60 L49 92 M60 60 L71 92 M60 36 L44 52 M60 36 L76 52"} stroke={INK} strokeWidth={5} />
      <path className={on ? "pc-nudge" : "pc-march"} d={arrow} stroke={c} strokeWidth={4} strokeDasharray={on ? undefined : "6 6"} />
    </svg>
  );
}

export function PlanesArt({ sets }: { sets: Record<Plane, number> }) {
  return (
    <div className="grid grid-cols-3 gap-2 sm:gap-3">
      {PLANES.map((p, i) => {
        const ok = sets[p] >= PLANE_SETS;
        return (
          <div key={p} style={step(i * 4)} className={`pc-pop rounded-lg px-1 py-4 text-center ${ok ? "bg-ivory" : "border-2 border-dashed border-signal"}`}>
            <PlaneFigure plane={p} on={ok} />
            <p className="font-heading font-bold text-3xl leading-none text-ink mt-3">{sets[p]}</p>
            <p className="text-[13px] font-medium text-ink mt-1">{PLANE_LABEL[p].name}</p>
            <p className="text-[13px] text-mute leading-tight">{PLANE_LABEL[p].plain}</p>
          </div>
        );
      })}
    </div>
  );
}

/** Four weeks as rising stacks. Flat and dashed when the program does not go up. */
export function OverloadArt({ status }: { status: Status }) {
  const up = status === "good";
  return (
    <svg viewBox="0 0 400 200" className="block w-full h-auto" role="img" aria-label={up ? "Four weeks, each one harder" : "Four weeks, all the same"}>
      {[0, 1, 2, 3].map(w => (
        <g key={w}>
          {Array.from({ length: 3 + w }, (_, i) => {
            const real = up || i < 3;
            return <rect key={i} className="pc-pop" style={step(w * 4 + i)} x={16 + w * 96} y={146 - i * 25} width={80} height={20} rx={4} fill={real ? BUTTER : "none"} stroke={real ? INK : SIGNAL} strokeWidth={2.5} strokeDasharray={real ? undefined : "8 6"} />;
          })}
          <text x={56 + w * 96} y={190} textAnchor="middle" fontSize={15} fill={INK} fontFamily="Inter, sans-serif">Week {w + 1}</text>
        </g>
      ))}
    </svg>
  );
}

export function VolumeArt({ v, barsOnly }: { v: Report["checks"]["volume"]; barsOnly?: boolean }) {
  const total = v.zones.heavy + v.zones.medium + v.zones.light;
  const zones = [
    { k: "Heavy", d: "80% and up", n: v.zones.heavy, c: INK },
    { k: "Medium", d: "65 to 79%", n: v.zones.medium, c: SKY },
    { k: "Light", d: "under 65%", n: v.zones.light, c: BUTTER },
  ];
  return (
    <div>
      <div className="grid gap-2">
        {v.rows.map((r, row) => (
          <div key={r.movement} className="grid grid-cols-[7.2rem_1fr_3.6rem] items-center gap-2 text-sm">
            <span className="font-medium text-ink">{MOVEMENT_LABEL[r.movement]}</span>
            <span className="flex gap-[3px] h-6" aria-hidden="true">
              {Array.from({ length: Math.min(16, Math.max(r.sets, r.target)) }, (_, i) => (
                <i key={i} style={step(row * 2 + i)} className={`pc-pop flex-1 max-w-3 rounded-[3px] ${i < r.sets ? "bg-[#F6DC98] border-[1.5px] border-ink" : "border-[1.5px] border-dashed border-signal"}`} />
              ))}
            </span>
            <span className="text-right text-mute"><b className="text-ink">{r.sets}</b>{r.sets < r.target ? ` of ${r.target}` : ""}</span>
          </div>
        ))}
      </div>
      {total > 0 && !barsOnly && (
        <div className="mt-6">
          <div className="flex h-9 rounded-md overflow-hidden border-2 border-ink" role="img" aria-label={zones.map(z => `${z.k} ${z.n} sets`).join(", ")}>
            {zones.map(z => z.n > 0 && <i key={z.k} style={{ width: `${(z.n / total) * 100}%`, background: z.c }} />)}
          </div>
          <div className="grid grid-cols-3 gap-2 mt-2">
            {zones.map(z => (
              <p key={z.k} className="text-[13px] leading-snug text-mute">
                <b className="text-ink">{z.k} {Math.round((z.n / total) * 100)}%</b>
                <br />
                {z.d}
              </p>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Lying, half kneeling, standing: and a person walking with a weight in each hand. */
export function GroundArt({ getUps, carries }: { getUps: number; carries: number }) {
  const panels = [
    { name: "Ground to standing", plain: "Floor to feet", n: getUps },
    { name: "Loaded carries", plain: "Walk with weight", n: carries },
  ];
  return (
    <div className="grid grid-cols-2 gap-2 sm:gap-3">
      {panels.map((p, i) => {
        const ok = p.n >= GROUND_SETS;
        const head = ok ? BUTTER : "none";
        const c = ok ? INK : SIGNAL;
        return (
          <div key={p.name} className={`rounded-lg px-1 py-4 text-center ${ok ? "bg-ivory" : "border-2 border-dashed border-signal"}`}>
            <svg viewBox="0 0 180 116" className="block h-24 w-full mx-auto" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
              {i === 0 ? (
                <>
                  <g className="pc-pop" style={step(2)}>
                    <circle cx={16} cy={94} r={8} fill={head} stroke={INK} strokeWidth={3} />
                    <path d="M25 96 H44 L54 84 L62 100" stroke={INK} strokeWidth={5} />
                  </g>
                  <g className="pc-pop" style={step(9)}>
                    <circle cx={94} cy={46} r={8} fill={head} stroke={INK} strokeWidth={3} />
                    <path d="M94 55 V78 L110 80 V101 M94 78 L88 100 H76 M94 62 L106 72" stroke={INK} strokeWidth={5} />
                  </g>
                  <g className="pc-pop" style={step(16)}>
                    <circle cx={156} cy={18} r={8} fill={head} stroke={INK} strokeWidth={3} />
                    <path d="M156 27 V62 M156 62 L148 101 M156 62 L165 101 M156 36 L145 54 M156 36 L167 54" stroke={INK} strokeWidth={5} />
                  </g>
                  <path className="pc-march" d="M40 66 L68 34 M68 34 l-12 3 M68 34 l-2 12" stroke={c} strokeWidth={4} strokeDasharray={ok ? undefined : "6 6"} />
                </>
              ) : (
                <>
                  <g className="pc-walk">
                  <circle cx={82} cy={16} r={9} fill={head} stroke={INK} strokeWidth={3} />
                  <path d="M82 25 V60 M82 60 L66 101 M82 60 L98 80 L100 101 M82 34 L62 62 M82 34 L102 62" stroke={INK} strokeWidth={5} />
                  <rect x={50} y={62} width={22} height={18} rx={4} fill={head} stroke={INK} strokeWidth={3} />
                  <rect x={92} y={62} width={22} height={18} rx={4} fill={ok ? BUTTER : "#F0EEE6"} stroke={INK} strokeWidth={3} />
                  </g>
                  <path className="pc-march" d="M126 40 H164 M164 40 l-10 -8 M164 40 l-10 8" stroke={c} strokeWidth={4} strokeDasharray={ok ? undefined : "6 6"} />
                </>
              )}
            </svg>
            <p className="font-heading font-bold text-3xl leading-none text-ink mt-3">{p.n}</p>
            <p className="text-[13px] font-medium text-ink mt-1">{p.name}</p>
            <p className="text-[13px] text-mute leading-tight">{p.plain}</p>
          </div>
        );
      })}
    </div>
  );
}

function StatusTag({ s }: { s: Status }) {
  const c = { good: "bg-[#CCDED5] text-ink", fix: "bg-ink text-ivory", missing: "bg-[#FF5A36] text-ink" }[s];
  return <span className={`rounded-md px-2.5 py-1 text-[13px] font-medium whitespace-nowrap ${c}`}>{STATUS_LABEL[s]}</span>;
}

function Check({ id, n, c, art, children }: { id: CheckId; n: number; c: { status: Status; finding: string; fix: string }; art: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20 bg-oat rounded-xl p-5 sm:p-8 grid lg:grid-cols-2 gap-6 lg:gap-12 items-center" aria-labelledby={`check-${id}`}>
      <div className="min-w-0 max-w-[460px] w-full mx-auto"><PlayInView>{art}</PlayInView></div>
      <div className="min-w-0">
        <div className="flex items-start justify-between gap-3">
          <h2 id={`check-${id}`} className="font-heading font-bold text-[26px] sm:text-[32px] leading-[1.1] tracking-[-0.02em] text-ink">
            {n}. {CHECK_TITLE[id]}
          </h2>
          <StatusTag s={c.status} />
        </div>
        <p className="text-[17px] leading-[1.5] text-body mt-3">{c.finding}</p>
        {children}
        <p className="text-[17px] leading-[1.5] text-ink mt-4 pt-4 border-t border-line">
          <b>What to do.</b> {c.fix}
        </p>
      </div>
    </section>
  );
}

const ORDER: CheckId[] = ["balance", "planes", "overload", "volume", "ground"];

/** Every result in one list at the top, so nothing is missed on a phone. Each row jumps to its drawing. */
export function ReportSummary({ report }: { report: Report }) {
  return (
    <ol className="mb-6 border-b border-line">
      {ORDER.filter(id => report.checks[id]).map((id, i) => (
        <li key={id}>
          <a href={`#${id}`} className="flex items-center justify-between gap-3 min-h-12 py-2 border-t border-line text-[17px] font-medium text-ink">
            {i + 1}. {CHECK_TITLE[id]}
            <StatusTag s={report.checks[id]!.status} />
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ProgramReportView({ report }: { report: Report }) {
  const { balance, planes, overload, volume, ground } = report.checks;
  return (
    <div className="grid gap-4">
      <Check
        id="balance"
        n={1}
        c={balance}
        art={
          <>
            <BalanceArt push={balance.push} pull={balance.pull} />
            <div className="flex justify-between text-sm text-mute -mt-2">
              <span><b className="font-heading text-3xl text-ink">{balance.push}</b> push sets</span>
              <span><b className="font-heading text-3xl text-ink">{balance.pull}</b> pull sets</span>
            </div>
          </>
        }
      >
        {balance.detail && <p className="text-[15px] text-mute mt-2">{balance.detail}</p>}
      </Check>
      <Check id="planes" n={2} c={planes} art={<PlanesArt sets={planes.sets} />}>
        <p className="text-[15px] text-mute mt-2">Sets a week in each direction. Bench press counts as forward and back.</p>
      </Check>
      <Check id="overload" n={3} c={overload} art={<OverloadArt status={overload.status} />}>
        {overload.evidence.length > 0 && (
          <ul className="mt-3 grid gap-1.5 text-[15px] text-body">
            {overload.evidence.map(e => <li key={e} className="border-l-2 border-ink pl-3">{e}</li>)}
          </ul>
        )}
      </Check>
      {overload.plan.length > 0 && (
        <div className="bg-oat rounded-xl p-5 sm:p-8">
          <h3 className="ml-h3">Your next four weeks</h3>
          <p className="text-base text-body mt-1">This is how it looks with your own lifts.</p>
          <div className="mt-4 grid gap-5">
            {overload.plan.map(r => (
              <div key={r.lift}>
                <p className="font-medium text-ink mb-2">{r.lift}</p>
                <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {r.weeks.map((w, i) => (
                    <li key={i} className="bg-ivory rounded-lg p-3 text-[15px] leading-snug text-ink">
                      <span className="block text-[13px] text-mute">Week {i + 1}</span>
                      {w}
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
          <p className="ml-small mt-4">Only move up when every rep in the week before was clean.</p>
        </div>
      )}
      <Check id="volume" n={4} c={volume} art={<VolumeArt v={volume} />}>
        <p className="text-[15px] text-mute mt-2">
          Sets a week for your goal: {GOALS[report.goal].toLowerCase()}.
          {volume.estimated ? " Percentages are of your one rep max. Where your program gives none, I work them out from your reps, so they are a guide." : " Percentages are of your one rep max."}
        </p>
      </Check>
      {ground && (
        <Check id="ground" n={5} c={ground} art={<GroundArt getUps={ground.getUps} carries={ground.carries} />}>
          <p className="text-[15px] text-mute mt-2">Sets a week. Getting off the floor and carrying things are what you do outside the gym.</p>
        </Check>
      )}
    </div>
  );
}

/** The offer under the report. Someone with a good program is told to stay on it. */
/** The person's own report with the weak checks brought up to target: what a rewrite changes. */
function fixedScenes({ checks: c }: Report): Scene[] {
  const { push, pull } = c.balance;
  const level = Math.max(push, pull, 2);
  const planes = Object.fromEntries(PLANES.map(p => [p, Math.max(c.planes.sets[p], PLANE_SETS)])) as Record<Plane, number>;
  const scenes: Scene[] = [
    { id: "balance", status: "good", line: "Pull matches push.", art: <BalanceArt push={level} pull={level} from={tiltOf(push, pull)} /> },
    { id: "planes", status: "good", line: "All three planes, every week.", art: <PlanesArt sets={planes} /> },
    { id: "overload", status: "good", line: "A little more every week.", art: <OverloadArt status="good" /> },
    { id: "volume", status: "good", line: "Every movement gets its sets.", art: <VolumeArt v={{ ...c.volume, rows: c.volume.rows.map(r => ({ ...r, sets: Math.max(r.sets, r.target) })) }} barsOnly /> },
  ];
  if (c.ground) scenes.push({ id: "ground", status: "good", line: "Off the floor, and carrying.", art: <GroundArt getUps={Math.max(c.ground.getUps, GROUND_SETS)} carries={Math.max(c.ground.carries, GROUND_SETS)} /> });
  return scenes.filter(x => c[x.id]!.status !== "good");
}

export function RewriteOffer({ report, asked, busy, onWant }: { report: Report; asked: boolean; busy?: boolean; onWant: () => void }) {
  const few = report.passed >= checkCount(report) - 1;
  const fixed = fixedScenes(report);
  return (
    <section className={`rounded-xl p-5 sm:p-10 grid gap-6 lg:gap-12 items-center text-ink ${fixed.length ? "lg:grid-cols-2" : ""}`} style={{ background: SKY }}>
      <div>
        <h2 className="ml-h2">{few ? "You do not need a new program." : "Want me to write it?"}</h2>
        <p className="text-[17px] leading-[1.5] mt-3 max-w-xl">
          {few ? "Fix the small things above and stay on it. When you want your next block, I can write it." : "I keep what works in your program and fix the rest. You get a 4 week program, built around your days and your gym."}
        </p>
        {asked ? (
          <p className="bg-ivory rounded-lg p-5 mt-6" role="status"><b>Got it.</b> The payment page did not open, but I have your request and I will email you.</p>
        ) : (
          <>
            <p className="mt-6 mb-4"><b className="block font-heading text-5xl tracking-[-0.03em] mb-2">{REWRITE.price}</b> <span className="font-medium">4 week program. One payment.</span></p>
            <button type="button" className={`ml-btn w-full sm:w-auto ${few ? "!bg-ivory" : "ml-btn-dark"}`} disabled={busy} onClick={onWant}>
              {busy ? "Opening checkout" : "Write it for me"}
            </button>
            <p className="text-[15px] mt-3">Pay on a secure Stripe page, then answer seven short questions. {REWRITE.delivery}</p>
          </>
        )}
      </div>
      {fixed.length > 0 && (
        <div className="min-w-0 max-lg:order-first">
          <p className="font-medium mb-2">Your program after a rewrite</p>
          <Reel scenes={fixed} label="Your program after a rewrite" />
        </div>
      )}
    </section>
  );
}

const SCENE_MS = 3600;
/** One line on a phone, so the panel keeps its height. */
const SHORT: Partial<Record<CheckId, string>> = { volume: "Volume", ground: "Ground and carries" };

type Scene = { id: CheckId; status: Status; line: string; art: ReactNode };

/** The moving panel at the top of /program-check, drawn from the sample report. */
export function ReportReel({ report }: { report: Report }) {
  const c = report.checks;
  const scenes = ([
    { id: "balance", line: `${c.balance.push} push sets. ${c.balance.pull} pull sets.`, art: <BalanceArt push={c.balance.push} pull={c.balance.pull} /> },
    { id: "planes", line: "Plenty forward and back. No rotation.", art: <PlanesArt sets={c.planes.sets} /> },
    { id: "overload", line: "Same weight, same reps, every week.", art: <OverloadArt status={c.overload.status} /> },
    { id: "volume", line: "Some movements never get trained.", art: <VolumeArt v={c.volume} barsOnly /> },
    { id: "ground", line: "Never off the floor. Never carrying.", art: <GroundArt getUps={c.ground!.getUps} carries={c.ground!.carries} /> },
  ] as Omit<Scene, "status">[]).map(x => ({ ...x, status: c[x.id]!.status }));
  return <Reel scenes={scenes} label="Sample report" />;
}

/** One drawing after another. Tapping a bar shows that drawing and stops the rotation. */
function Reel({ scenes, label }: { scenes: Scene[]; label: string }) {
  const [at, setAt] = useState(0);
  const [auto, setAuto] = useState(false);
  useEffect(() => setAuto(!window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  useEffect(() => {
    if (!auto || scenes.length < 2) return;
    const t = window.setInterval(() => setAt(i => (i + 1) % scenes.length), SCENE_MS);
    return () => window.clearInterval(t);
  }, [auto, scenes.length]);
  const scene = scenes[at];
  return (
    <div className="bg-oat rounded-xl p-4 sm:p-7 text-left" role="group" aria-label={label}>
      <div className="flex items-center justify-between gap-3">
        <p className="font-heading font-bold text-[19px] sm:text-[24px] leading-tight tracking-[-0.02em]">{SHORT[scene.id] ?? CHECK_TITLE[scene.id]}</p>
        <StatusTag s={scene.status} />
      </div>
      <div key={scene.id} className="pc-play h-[240px] sm:h-[280px] flex items-center">
        <div className="w-full max-w-[400px] mx-auto">{scene.art}</div>
      </div>
      <p className="text-[15px] sm:text-base text-body">{scene.line}</p>
      {scenes.length > 1 && <div className="flex gap-1.5 mt-2">
        {scenes.map((s, i) => (
          <button key={s.id} type="button" aria-label={`Show ${CHECK_TITLE[s.id]}`} aria-pressed={i === at} onClick={() => { setAuto(false); setAt(i); }} className="h-11 flex-1 flex items-center">
            <span className={`block h-1.5 w-full rounded-full ${i === at ? "bg-ink" : "bg-[#C9C6BA]"}`} />
          </button>
        ))}
      </div>}
    </div>
  );
}

/** A training page with a tick that lands on it. */
export function PageArt() {
  return (
    <svg viewBox="0 0 220 150" className="block w-full h-auto" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
      <rect className="pc-pop" style={step(0)} x={92} y={12} width={96} height={122} rx={8} fill={SKY} stroke={INK} strokeWidth={3} />
      <rect className="pc-pop" style={step(3)} x={38} y={18} width={96} height={122} rx={8} fill="#FAF9F5" stroke={INK} strokeWidth={3} />
      {[44, 66, 88, 110].map((y, i) => <path key={y} className="pc-pop" style={step(6 + i * 2)} d={`M54 ${y} H${[116, 98, 110, 90][i]}`} stroke={INK} strokeWidth={5} />)}
      <g className="pc-pop" style={step(16)}>
        <circle cx={140} cy={112} r={24} fill={BUTTER} stroke={INK} strokeWidth={3} />
        <path d="M129 113 l8 8 l14 -17" stroke={INK} strokeWidth={5} />
      </g>
    </svg>
  );
}

/** Someone walks across the footer with a weight in each hand, then stops. */
export function CarryWalk() {
  return (
    <PlayInView again>
      <div className="relative h-[124px] border-b-2 border-ivory overflow-hidden" aria-hidden="true">
        <svg viewBox="40 0 84 104" className="pc-cross absolute bottom-0 h-[112px]" fill="none" strokeLinecap="round" strokeLinejoin="round" stroke="#FAF9F5" strokeWidth={5}>
          <path className="pc-leg" d="M82 60 L68 101" />
          <path className="pc-leg pc-leg-b" d="M82 60 L96 101" />
          <path d="M82 25 V60 M82 34 L62 62 M82 34 L102 62" />
          <circle cx={82} cy={16} r={9} fill={BUTTER} strokeWidth={3} />
          <rect x={50} y={62} width={22} height={18} rx={4} fill={BUTTER} strokeWidth={3} />
          <rect x={92} y={62} width={22} height={18} rx={4} fill={BUTTER} strokeWidth={3} />
        </svg>
      </div>
    </PlayInView>
  );
}
