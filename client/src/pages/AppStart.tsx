// /app/start: where the $69 "Programs in the app" button on the pricing page
// goes. Written to the reader: their problem first, the programs they can
// pick, the exact steps from paying to training, then the price. Uses the
// site's own line drawings and moving week graphic, in the look of the
// approved newsletter. See shared/appPlan.ts. Online only, no calls.
// ?for=water-polo shows the water polo version: same plan and price, water polo
// words and pictures. It is hidden: only the water polo email links to it.
import { useState } from "react";
import { ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAppSeatsLine } from "@/hooks/useAppSeats";
import { APP_PLAN, APP_STEPS } from "@shared/appPlan";
import { APP_PROGRAMS, programArt, programPath } from "@shared/programs";
import { cardLine } from "@/data/programCards";
import { WeekGraphic } from "@/components/site/graphics";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const MONTHLY = `$${(APP_PLAN.priceInCents / 100).toLocaleString("en-AU")}`;

// The problem first, then what changes. Each gets a tile colour from the newsletter.
const PROBLEMS = [
  { tone: "bg-[#F6DE9B]", problem: "You make it up as you go.", fix: "Every session is written for you. Open the app, see the sets and reps, do them." },
  { tone: "bg-[#9CB8E6]", problem: "Your numbers haven't moved in months.", fix: "You log every set, so you see what you lifted last time and the bar goes up." },
  { tone: "bg-[#CFE0DA]", problem: "You're not sure you're doing it right.", fix: "Every exercise has a video. Watch it between sets." },
  { tone: "bg-stone", problem: "You start strong and stop after 2 weeks.", fix: "4 week blocks with a clear finish line. Then the next block starts." },
] as const;

// Water polo version of the page (?for=water-polo).
const WP_PROBLEMS = [
  { tone: "bg-[#F6DE9B]", problem: "Your club runs the pool. Nobody runs your gym.", fix: "Every gym session is written for you. Open the app, see the sets and reps, do them." },
  { tone: "bg-[#9CB8E6]", problem: "You get pushed off your spot.", fix: "You log every set, so you see what you lifted last time and the bar goes up." },
  { tone: "bg-[#CFE0DA]", problem: "Your shoulder keeps flaring up.", fix: "The water polo programs pull 3 times for every 1 push. Every exercise has a video." },
  { tone: "bg-stone", problem: "You start strong and stop after 2 weeks.", fix: "4 week blocks with a clear finish line. Then the next block starts." },
] as const;
const WP_PROGRAMS = [...APP_PROGRAMS.filter(p => p.slug.startsWith("water-polo")), ...APP_PROGRAMS.filter(p => !p.slug.startsWith("water-polo"))];

function isWaterPolo() {
  return new URLSearchParams(window.location.search).get("for") === "water-polo";
}

function Seats({ seats }: { seats: string | null }) {
  if (!seats) return null;
  return <span className="text-[13px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5 whitespace-nowrap">{seats}</span>;
}

function Checkout({ waterPolo }: { waterPolo: boolean }) {
  const { track } = useAnalytics();
  const plan = trpc.appPlan.plan.useQuery(undefined, { staleTime: 60_000 });
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get("email") || "");
  const [error, setError] = useState("");
  const checkout = trpc.appPlan.checkout.useMutation({
    onSuccess: ({ url }) => {
      if (url) window.location.href = url;
      else setError("Something went wrong. Please try again, or reply to any of my emails.");
    },
    onError: err => setError(err.message || "Something went wrong. Please try again, or reply to any of my emails."),
  });

  if (plan.data && !plan.data.open) {
    return (
      <div>
        <p className="font-medium">No spots left right now.</p>
        <a href="/pricing#list" className="ml-btn ml-btn-dark w-full mt-3 justify-center">
          Join the list <ArrowRight className="w-4 h-4" aria-hidden="true" />
        </a>
        <p className="ml-small mt-3">I email you when a spot opens.</p>
      </div>
    );
  }

  function start(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = email.trim();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Please enter a valid email address.");
      return;
    }
    track("cta_click", { button: waterPolo ? "app_checkout_water_polo" : "app_checkout" });
    track("checkout_started", { product: APP_PLAN.productId, interval: "month" });
    checkout.mutate(clean ? { email: clean } : undefined);
  }

  return (
    <form onSubmit={start}>
      <label htmlFor="app-email" className="block text-[13px] font-medium text-mute mb-1.5">
        Your email
      </label>
      <input
        id="app-email"
        type="email"
        autoComplete="email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        placeholder="your@email.com"
        className="ml-input w-full"
      />
      <button type="submit" disabled={checkout.isPending} className="ml-btn ml-btn-dark w-full mt-3 justify-center">
        {checkout.isPending ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Opening payment
          </>
        ) : (
          <>
            Start, {MONTHLY} a month <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </>
        )}
      </button>
      {error ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> {error}
        </p>
      ) : null}
      <p className="ml-small mt-3">Next: a few short questions and your WhatsApp number. About 2 minutes.</p>
      {waterPolo ? <p className="ml-small mt-2">Under 18? Ask a parent to read this page and pay.</p> : null}
    </form>
  );
}

export default function AppStart() {
  const seats = useAppSeatsLine();
  const { track } = useAnalytics();
  const [waterPolo] = useState(isWaterPolo);
  const problems = waterPolo ? WP_PROBLEMS : PROBLEMS;
  const programs = waterPolo ? WP_PROGRAMS : APP_PROGRAMS;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>{waterPolo ? "Gym programs for water polo, in the app" : "Programs in the app"}</span>
          <span className="font-sans font-medium text-mute">A$69 a month</span>
        </div>

        {/* Hero: words left, drawings and price right. */}
        <section className="mt-8 lg:mt-12 grid gap-8 lg:gap-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] items-center">
          <div className="min-w-0">
            <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.0] text-[clamp(44px,6.4vw,92px)] text-balance">
              Stop guessing in the gym<span className="text-[#FF5A36]">.</span>
            </h1>
            <p className="ml-lede mt-6 max-w-[540px]">
              {waterPolo ? "You train in the pool all week. Then you walk into the gym and make it up. " : ""}I message you on WhatsApp, find out what you want and pick the right program with you. I put it in the Bridge Athletic app on
              your phone. You open it, do the session and log what you lift.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <a href="#start" onClick={() => track("cta_click", { button: "app_hero_start" })} className="ml-btn ml-btn-dark">
                Start, {MONTHLY} a month <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <a href="#steps" className="ml-btn">
                See the 5 steps
              </a>
              <Seats seats={seats} />
            </div>
          </div>
          <div className="grid grid-cols-[1.25fr_1fr] gap-3 min-w-0">
            <div className="row-span-2 rounded-[14px] overflow-hidden bg-[#9CB8E6]">
              {waterPolo ? (
                <img src="/images/email/wp-photo-goal.jpg" alt="A water polo goal at the end of a pool" width={600} height={400} className="block w-full h-full object-cover" />
              ) : (
                <img src="/images/site/coaching-week-phone.svg" alt="A drawing of a phone showing a training week" width={1000} height={1100} className="block w-full h-full object-cover" />
              )}
            </div>
            <div className="rounded-[14px] overflow-hidden bg-oat">
              {waterPolo ? (
                <img src="/images/email/wp-photo-game.jpg" alt="A water polo game in a harbour pool" width={584} height={438} className="block w-full h-auto" />
              ) : (
                <img src="/images/site/pricing-app.svg" alt="A drawing of a phone with a training list on paper" width={1200} height={800} className="block w-full h-auto" />
              )}
            </div>
            <div className="rounded-[14px] bg-ink text-ivory p-5 flex flex-col justify-end">
              <p className="font-heading font-bold text-[38px] leading-none">A{MONTHLY}</p>
              <p className="text-[13px] text-[#C9C6BA] mt-2">a month. Cancel any time.</p>
            </div>
          </div>
        </section>

        {/* The problem. */}
        <section className="mt-16 lg:mt-24" aria-labelledby="problems">
          <div className="ml-label">
            <span id="problems">Sound like you?</span>
            <span className="font-sans font-medium text-mute">What changes</span>
          </div>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {problems.map(p => (
              <li key={p.problem} className="rounded-[14px] overflow-hidden bg-oat flex flex-col">
                <div className={`${p.tone} px-5 pt-5 pb-8`}>
                  <p className="font-heading font-bold text-[22px] leading-[1.15] tracking-[-0.01em]">{p.problem}</p>
                </div>
                <p className="px-5 py-4 text-[15px] leading-relaxed text-body">{p.fix}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* The programs. */}
        <section className="mt-16 lg:mt-24" aria-labelledby="programs">
          <div className="ml-label">
            <span id="programs">The programs</span>
            <span className="font-sans font-medium text-mute">{waterPolo ? "Water polo programs first. Not sure? I pick." : `${APP_PROGRAMS.length} programs. Not sure? I pick.`}</span>
          </div>
          <ul className="mt-6 grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
            {programs.map(p => (
              <li key={p.slug} className="rounded-[14px] overflow-hidden bg-oat flex flex-col">
                <img src={programArt(p)} alt="" loading="lazy" width={600} height={400} className="block w-full aspect-[3/2] object-cover bg-stone" />
                <div className="p-4 flex flex-col flex-1">
                  <a
                    href={programPath(p)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-heading font-semibold text-[15px] leading-snug hover:underline underline-offset-2"
                  >
                    {p.name}
                  </a>
                  <p className="ml-small mt-1.5 line-clamp-3">{cardLine(p)}</p>
                  <p className="text-[12px] font-medium text-mute mt-auto pt-3">{p.weeks} weeks</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* The steps, beside the moving week. */}
        <section id="steps" className="mt-16 lg:mt-24 scroll-mt-24" aria-labelledby="steps-h">
          <div className="ml-label">
            <span id="steps-h">From paying to training</span>
            <span className="font-sans font-medium text-mute">5 steps</span>
          </div>
          <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)] items-stretch">
            <ol className="bg-oat rounded-[14px] p-6 lg:p-8 grid gap-5">
              {APP_STEPS.map((s, i) => (
                <li key={s.title} className="grid grid-cols-[28px_minmax(0,1fr)] gap-4">
                  <span
                    className={`mt-0.5 h-7 w-7 rounded-full grid place-items-center text-[13px] font-bold ${i === APP_STEPS.length - 1 ? "bg-[#FF5A36] text-white" : "bg-ink text-ivory"}`}
                    aria-hidden="true"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-heading font-bold text-[19px]">{s.title}</p>
                    <p className="text-[15px] leading-relaxed text-body mt-1">{s.what}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div className="bg-oat rounded-[14px] p-4 grid place-items-center min-h-[280px]">
              <div className="w-full max-w-[420px]">
                <WeekGraphic />
              </div>
            </div>
          </div>
        </section>

        {/* Two offer cards, like the newsletter. */}
        <section id="start" className="mt-16 lg:mt-24 scroll-mt-24" aria-labelledby="start-h">
          <div className="ml-label">
            <span id="start-h">Start today</span>
            <Seats seats={seats} />
          </div>
          <div className="mt-6 grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-stretch">
            <article className="rounded-[14px] overflow-hidden bg-oat flex flex-col">
              <div className="bg-[#F6DE9B]">
                <img src={waterPolo ? "/images/email/wp-programs.jpg" : "/images/site/pricing-paper.svg"} alt="" width={1200} height={waterPolo ? 520 : 800} className="block w-full h-[220px] lg:h-[260px] object-cover" />
              </div>
              <div className="p-6 lg:p-8 grid gap-6 md:grid-cols-2">
                <div>
                  <p className="text-[12px] font-bold tracking-[0.08em] uppercase text-mute">Programs in the app</p>
                  <p className="mt-2">
                    <span className="font-heading font-bold text-[44px] leading-none">A{MONTHLY}</span>
                    <span className="text-body ml-2">a month</span>
                  </p>
                  <ul className="mt-4 grid gap-1.5 text-[15px] text-body">
                    <li>One of my programs, in the Bridge app</li>
                    <li>A video for every exercise</li>
                    <li>Your loads logged</li>
                    <li>A new block every 4 weeks</li>
                    <li>Cancel any time, by email</li>
                  </ul>
                </div>
                <div className="self-end">
                  <Checkout waterPolo={waterPolo} />
                </div>
              </div>
            </article>
            <article className="rounded-[14px] overflow-hidden bg-ink text-ivory flex flex-col">
              <img src={waterPolo ? "/images/email/wp-pitch.jpg" : "/images/site/pricing-gold.svg"} alt="" width={1200} height={waterPolo ? 440 : 800} className="block w-full h-[220px] lg:h-[260px] object-cover" />
              <div className="p-6 lg:p-8 flex flex-col flex-1">
                <p className="text-[12px] font-bold tracking-[0.08em] uppercase text-[#FF5A36]">Want more than a program?</p>
                <p className="font-heading font-bold text-[26px] leading-[1.15] mt-2">{waterPolo ? "1:1 coaching for water polo, A$525 a month" : "1:1 coaching"}</p>
                <p className="text-[15px] leading-relaxed text-[#C9C6BA] mt-3 mb-6">
                  The app plan is a program that works, but I don't change it week to week for you. If you want your plan written around
                  {waterPolo ? " your pool sessions, games and injuries, that is 1:1." : " your travel, injuries and season, that is 1:1."}
                </p>
                <a
                  href={waterPolo ? "/coaching/start?for=water-polo" : "/apply"}
                  onClick={() => track("cta_click", { button: waterPolo ? "app_to_coaching_water_polo" : "app_to_coaching" })}
                  className="ml-btn bg-ivory text-ink mt-auto self-start"
                >
                  See 1:1 coaching <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            </article>
          </div>
        </section>

        {/* Sign off. */}
        <section className="mt-16 lg:mt-20 border-t border-line pt-8 grid grid-cols-[88px_minmax(0,1fr)] gap-5 items-center max-w-[720px]">
          <img src="/images/site/marin-about.svg" alt="A drawing of Marin Lazic" width={800} height={1000} className="w-[88px] h-auto rounded-[14px] bg-oat" />
          <div>
            <p className="text-[15px] leading-relaxed text-body">Questions before you start? Email me. I read every one.</p>
            <p className="font-heading font-bold mt-2">Marin</p>
            <p className="ml-small">S&amp;C lead, Australian men's water polo. Paris 2024.</p>
          </div>
        </section>
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
