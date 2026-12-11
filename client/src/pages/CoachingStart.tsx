// /coaching/start: the page a lead gets after they say yes to 1:1 coaching.
// Not in the menu and not indexed. Marin sends the link by email, with
// ?email=their@address so the checkout is filled in.
// Online only: nothing in person, no calls. See shared/coaching.ts.
import { useState } from "react";
import { ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { COACHING_PLAN, COACHING_TIMELINE } from "@shared/coaching";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const H1 = "font-heading font-bold tracking-[-0.02em] leading-[1.04] text-[clamp(40px,6vw,84px)] text-balance";
const H2 = "font-heading font-bold text-[26px] leading-[1.1] tracking-[-0.02em] lg:text-[36px]";
const RULE = "mt-14 lg:mt-20 border-t border-ink pt-6 lg:pt-8";

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-AU")}`;
const MONTHLY = money(COACHING_PLAN.priceInCents);
const FIRST_TOTAL = money(COACHING_PLAN.priceInCents * COACHING_PLAN.minMonths);

const WHAT_YOU_GET = [
  ["A program built for you", "In the Bridge Athletic app. Every session is on your phone with sets, reps, loads and video of each exercise."],
  ["Changed every week", "I see what you actually did, the loads and what you skipped, and change your next week from it."],
  ["A weekly check in", "Every Monday you answer a few short questions by email. I reply in writing with what changes and why."],
  ["Your wearable, read weekly", "WHOOP, Garmin, Oura or Apple Watch. I look at resting heart rate, HRV and sleep next to your training."],
  ["Questions any day", "Email me. I reply within 24 hours."],
] as const;

const MEASURES = ["Strength and power numbers", "Resting heart rate", "HRV", "Sleep"];

export default function CoachingStart() {
  const { track } = useAnalytics();
  const [email, setEmail] = useState(() => new URLSearchParams(window.location.search).get("email") || "");
  const [error, setError] = useState("");
  const checkout = trpc.coaching.checkout.useMutation({
    onSuccess: ({ url }) => {
      if (url) window.location.href = url;
      else setError("Something went wrong. Please try again, or reply to my email.");
    },
    onError: () => setError("Something went wrong. Please try again, or reply to my email."),
  });

  function start(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const clean = email.trim();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Please enter a valid email address.");
      return;
    }
    track("cta_click", { button: "coaching_checkout" });
    checkout.mutate(clean ? { email: clean } : undefined);
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>1:1 online coaching</span>
          <span className="font-sans font-medium text-mute">Start here</span>
        </div>

        <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
          <div className="min-w-0">
            <h1 className={H1}>1:1 coaching, fully online.</h1>
            <p className="ml-lede mt-5 max-w-[560px]">
              You train where you are: your gym, your pool or at home, in any country. I build your program and change it
              every week from here. Nothing is in person. It all runs through the Bridge Athletic app and email.
            </p>

            <section className={RULE} aria-labelledby="get">
              <h2 id="get" className={H2}>What you get</h2>
              <dl className="mt-6 grid gap-5">
                {WHAT_YOU_GET.map(([title, body]) => (
                  <div key={title} className="grid sm:grid-cols-[200px_minmax(0,1fr)] gap-1 sm:gap-6 border-t border-line pt-4">
                    <dt className="font-heading font-semibold text-[17px]">{title}</dt>
                    <dd className="text-body leading-relaxed">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={RULE} aria-labelledby="measure">
              <h2 id="measure" className={H2}>How we know it is working</h2>
              <p className="text-body leading-relaxed mt-4 max-w-[560px]">
                We test in week 1 and again in week 12. Success is these four moving the right way:
              </p>
              <ul className="mt-4 grid sm:grid-cols-2 gap-2">
                {MEASURES.map(m => (
                  <li key={m} className="bg-oat rounded-lg px-4 py-3 font-medium">{m}</li>
                ))}
              </ul>
            </section>

            <section className={RULE} aria-labelledby="next">
              <h2 id="next" className={H2}>What happens after you start</h2>
              <ol className="mt-6 grid gap-4">
                {COACHING_TIMELINE.map(step => (
                  <li key={step.when} className="grid sm:grid-cols-[160px_minmax(0,1fr)] gap-1 sm:gap-6 border-t border-line pt-4">
                    <span className="font-heading font-semibold">{step.when}</span>
                    <span className="text-body leading-relaxed">{step.what}</span>
                  </li>
                ))}
              </ol>
            </section>
          </div>

          <aside className="bg-oat rounded-xl p-6 lg:p-8 min-w-0 lg:sticky lg:top-8" aria-labelledby="price">
            <h2 id="price" className="font-heading font-bold text-[22px]">1:1 online coaching</h2>
            <p className="mt-4">
              <span className="font-heading font-bold text-[48px] leading-none">{MONTHLY}</span>
              <span className="text-body ml-2">AUD a month</span>
            </p>
            <ul className="mt-5 grid gap-2 text-[15px] text-body leading-relaxed">
              <li>{COACHING_PLAN.minMonths} month minimum, {FIRST_TOTAL} over the first {COACHING_PLAN.minMonths} months.</li>
              <li>Then month to month. To stop, reply to any of my emails.</li>
              <li>Paid by card through Stripe, once a month.</li>
              <li>Online only. Nothing in person.</li>
            </ul>
            <form onSubmit={start} className="mt-6">
              <label htmlFor="coaching-email" className="block text-[13px] font-medium text-mute mb-1.5">
                Your email
              </label>
              <input
                id="coaching-email"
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
                    Start coaching <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
              {error ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> {error}
                </p>
              ) : null}
              <p className="ml-small mt-4">After payment you answer the start questions. They take about 8 minutes.</p>
            </form>
          </aside>
        </div>
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
