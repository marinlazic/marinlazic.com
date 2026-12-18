// /app/start: where the $69 "Programs in the app" button on the pricing page
// goes. It says what problem the plan solves, the exact steps from paying to
// training, and starts the Stripe checkout. See shared/appPlan.ts.
// Online only, no calls.
import { useState } from "react";
import { ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { useAppSeatsLine } from "@/hooks/useAppSeats";
import { APP_PLAN, APP_STEPS } from "@shared/appPlan";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const H1 = "font-heading font-bold tracking-[-0.02em] leading-[1.04] text-[clamp(40px,6vw,84px)] text-balance";
const H2 = "font-heading font-bold text-[26px] leading-[1.1] tracking-[-0.02em] lg:text-[36px]";
const RULE = "mt-14 lg:mt-20 border-t border-ink pt-6 lg:pt-8";

const MONTHLY = `$${(APP_PLAN.priceInCents / 100).toLocaleString("en-AU")}`;

// The problem first, then what fixes it. Written to the reader.
const PROBLEMS = [
  ["You make it up as you go", "You walk into the gym and pick whatever feels right. Your program tells you what to do, every session, set by set."],
  ["Your numbers haven't moved in months", "You log every set in the app, so you see the bar go up week by week."],
  ["You're not sure you're doing it right", "Every exercise has a video. Watch it between sets."],
  ["You start strong and drop off after 2 weeks", "Each block is 4 weeks with a clear finish line. Then the next one starts."],
] as const;

export default function AppStart() {
  const { track } = useAnalytics();
  const seats = useAppSeatsLine();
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
  const closed = plan.data ? !plan.data.open : false;

  function start(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = email.trim();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Please enter a valid email address.");
      return;
    }
    track("cta_click", { button: "app_checkout" });
    track("checkout_started", { product: APP_PLAN.productId, interval: "month" });
    checkout.mutate(clean ? { email: clean } : undefined);
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>Programs in the app</span>
          <span className="font-sans font-medium text-mute">{seats ?? "How it works"}</span>
        </div>

        <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
          <div className="min-w-0">
            <h1 className={H1}>Stop guessing in the gym.</h1>
            <p className="ml-lede mt-5 max-w-[560px]">
              You pick one of my programs. I put it in the Bridge Athletic app on your phone. You open it, do the session, log what
              you lift. That's it. You can be training within a day of paying.
            </p>

            <section className={RULE} aria-labelledby="problems">
              <h2 id="problems" className={H2}>Sound like you?</h2>
              <dl className="mt-6 grid gap-5">
                {PROBLEMS.map(([problem, fix]) => (
                  <div key={problem} className="grid sm:grid-cols-[240px_minmax(0,1fr)] gap-1 sm:gap-6 border-t border-line pt-4">
                    <dt className="font-heading font-semibold text-[17px]">{problem}</dt>
                    <dd className="text-body leading-relaxed">{fix}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={RULE} aria-labelledby="steps">
              <h2 id="steps" className={H2}>What happens, step by step</h2>
              <ol className="mt-6 grid gap-4">
                {APP_STEPS.map((step, i) => (
                  <li key={step.title} className="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-1 sm:gap-6 border-t border-line pt-4">
                    <span className="font-heading font-semibold">
                      {i + 1}. {step.title}
                    </span>
                    <span className="text-body leading-relaxed">{step.what}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className={RULE} aria-labelledby="fit">
              <h2 id="fit" className={H2}>Is it for you?</h2>
              <p className="text-body leading-relaxed mt-4 max-w-[560px]">
                Yes, if you want a proven program and you'll do the work. No, if you want me to change your plan every week around your
                travel, injuries and season. That is{" "}
                <a href="/apply" className="font-medium text-ink underline underline-offset-2">
                  1:1 coaching
                </a>
                .
              </p>
            </section>
          </div>

          <aside className="bg-oat rounded-xl p-6 lg:p-8 min-w-0 lg:sticky lg:top-8" aria-labelledby="price">
            <h2 id="price" className="font-heading font-bold text-[22px]">Programs in the app</h2>
            <p className="mt-4">
              <span className="font-heading font-bold text-[48px] leading-none">{MONTHLY}</span>
              <span className="text-body ml-2">AUD a month</span>
            </p>
            {seats ? (
              <p className="mt-3">
                <span className="text-[13px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5">{seats}</span>
              </p>
            ) : null}
            <ul className="mt-5 grid gap-2 text-[15px] text-body leading-relaxed">
              <li>One of my programs in the Bridge Athletic app.</li>
              <li>A video for every exercise. Your loads logged.</li>
              <li>A new block every 4 weeks.</li>
              <li>Paid by card through Stripe, once a month. Cancel any time by replying to any of my emails.</li>
            </ul>
            {closed ? (
              <div className="mt-6">
                <p className="font-medium">No spots left right now.</p>
                <a href="/pricing#list" className="ml-btn ml-btn-dark w-full mt-3 justify-center">
                  Join the list <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <p className="ml-small mt-3">I email you when a spot opens.</p>
              </div>
            ) : (
              <form onSubmit={start} className="mt-6">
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
                <p className="ml-small mt-4">After payment you pick your program. It takes about 2 minutes.</p>
              </form>
            )}
          </aside>
        </div>
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
