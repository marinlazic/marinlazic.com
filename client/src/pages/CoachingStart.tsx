// /coaching/start: the page a lead gets after they say yes to 1:1 coaching.
// Not in the menu and not indexed. Marin sends the link by email, with
// ?email=their@address so the checkout is filled in.
// Online only: nothing in person, no calls. See shared/coaching.ts.
// ?for=water-polo shows the water polo version: A$525 a month and water polo
// copy. Sent to the Kit "Water Polo" list only; the pricing page is unchanged.
import { useState } from "react";
import { ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { COACHING_PLAN, COACHING_RATES, COACHING_TIMELINE, coachingRate } from "@shared/coaching";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

const H1 = "font-heading font-bold tracking-[-0.02em] leading-[1.04] text-[clamp(40px,6vw,84px)] text-balance";
const H2 = "font-heading font-bold text-[26px] leading-[1.1] tracking-[-0.02em] lg:text-[36px]";
const RULE = "mt-14 lg:mt-20 border-t border-ink pt-6 lg:pt-8";

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-AU")}`;

const WHAT_YOU_GET = [
  ["A program built for you", "In the Bridge Athletic app. Every session is on your phone with sets, reps, loads and video of each exercise."],
  ["Changed every week", "I see what you actually did, the loads and what you skipped, and change your next week from it."],
  ["WhatsApp with me", "Message me on WhatsApp: a trip, a sore joint, a bad week. I change your plan that week."],
  ["Your wearable, read weekly", "WHOOP, Garmin, Oura or Apple Watch. I look at resting heart rate, HRV and sleep next to your training."],
  ["Questions any day", "WhatsApp or email. I reply within 24 hours."],
] as const;

const MEASURES = ["Strength and power numbers", "Resting heart rate", "HRV", "Sleep"];

// The problems people bring, in their words. Same as the newsletter.
const SOUND_LIKE_YOU = [
  ["Your plan is gone by March", "A work trip, a sore back, three bad nights of sleep, and you're back to guessing in the gym."],
  ["You train, but nothing moves", "Same weights, same sessions. Nobody is reading what you did and changing the next week."],
  ["Something hurts", "You work around it, or you stop. I build your week around it and get you back to full."],
  ["You have no time to be your own coach", "You run a business or a team. Deciding what to train is one job too many."],
] as const;

// From clients' Bridge logs. Same numbers as the coaching page.
const RESULTS = [
  { img: "/images/site/win-trap-bar.svg", alt: "A drawing of a trap bar seen from above, with a short bar and a taller bar under it", stat: "85 kg to 130 kg", lift: "Trap bar deadlift", who: "Client one. Four years, 676 sessions." },
  { img: "/images/site/win-back-squat.svg", alt: "A drawing of an empty bar above a loaded bar, with a short bar and a taller bar under it", stat: "20 kg to 70 kg", lift: "Back squat", who: "Client two. Four years, 410 sessions." },
  { img: "/images/site/win-kettlebell.svg", alt: "A drawing of two kettlebells with a dotted line rising to an orange dot", stat: "109 of 117", lift: "Planned sessions done", who: "Client three. First year." },
] as const;

// Water polo version of the page (?for=water-polo).
const WP_SOUND_LIKE_YOU = [
  ["You get pushed off your spot", "Bigger players hold position and you can't. Strength from the gym fixes that."],
  ["Your shoulder keeps flaring up", "Throwing and swimming load the same joint all week. I build your gym work to protect it."],
  ["You don't know what to do in the gym", "Your club runs the pool sessions. Nobody tells you what to lift, how much, or when."],
  ["Your season wrecks your plan", "Games, travel, double sessions. Your gym week changes with them."],
] as const;

const WP_FIRST_MONTHS = [
  ["Month 1", "We test you and fix what's sore, often shoulders and hips. Your gym week fits around pool training and games."],
  ["Month 2", "You get stronger on your real week. I read your log and set your loads from what you lifted."],
  ["Month 3", "You push the load, then retest. You see your own numbers move."],
] as const;

const FIRST_MONTHS = [
  ["January", "We fix what's hurting or holding you back. Your week gets a shape that fits your work and your travel."],
  ["February", "You get stronger on your real week, not a perfect one. I read your log and set your loads from what you lifted."],
  ["March", "You push the load, then retest. You see your own numbers move."],
] as const;

export default function CoachingStart() {
  const { track } = useAnalytics();
  const [rate] = useState(() => coachingRate(new URLSearchParams(window.location.search).get("for")));
  const waterPolo = rate === "water-polo";
  const priceInCents = COACHING_RATES[rate].priceInCents;
  const MONTHLY = money(priceInCents);
  const FIRST_TOTAL = money(priceInCents * COACHING_PLAN.minMonths);
  const soundLikeYou = waterPolo ? WP_SOUND_LIKE_YOU : SOUND_LIKE_YOU;
  const firstMonths = waterPolo ? WP_FIRST_MONTHS : FIRST_MONTHS;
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
    track("cta_click", { button: waterPolo ? "coaching_checkout_water_polo" : "coaching_checkout" });
    checkout.mutate({ ...(clean ? { email: clean } : {}), ...(waterPolo ? { rate } : {}) });
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <div className="ml-label">
          <span>{waterPolo ? "1:1 online coaching for water polo" : "1:1 online coaching"}</span>
          <span className="font-sans font-medium text-mute">Start here</span>
        </div>

        <div className="mt-7 lg:mt-11 grid gap-10 lg:gap-[72px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] items-start">
          <div className="min-w-0">
            <h1 className={H1}>You do the training. I do the thinking.</h1>
            <p className="ml-lede mt-5 max-w-[560px]">
              {waterPolo
                ? "You tell me your pool schedule and your games. I build your gym training around them and change it every week from what you did. You train where you are, in any country. It all runs through the Bridge Athletic app and WhatsApp."
                : "You tell me what your year looks like. I build your training around it and change it every week from what you did. You train where you are, in any country. It all runs through the Bridge Athletic app and WhatsApp."}
            </p>

            <figure className="mt-10">
              <img
                src={waterPolo ? "/images/site/coaching-week-water-polo.jpg" : "/images/site/coaching-week-wide.svg"}
                alt={waterPolo
                  ? "A drawing of a training week planned around pool sessions and games, beside a water polo game in a harbour pool"
                  : "A drawing of a training week planned around work, sleep and travel"}
                width={1600}
                height={700}
                loading="eager"
                className="block w-full h-auto rounded-lg bg-oat"
              />
              <figcaption className="ml-small mt-2.5">{waterPolo ? "Your gym week, planned around pool sessions and games." : "Your week, planned around work, sleep and travel."}</figcaption>
            </figure>

            <section className={RULE} aria-labelledby="you">
              <h2 id="you" className={H2}>Sound like you?</h2>
              <dl className="mt-6 grid gap-5">
                {soundLikeYou.map(([title, body]) => (
                  <div key={title} className="grid sm:grid-cols-[220px_minmax(0,1fr)] gap-1 sm:gap-6 border-t border-line pt-4">
                    <dt className="font-heading font-semibold text-[17px]">{title}</dt>
                    <dd className="text-body leading-relaxed">{body}</dd>
                  </div>
                ))}
              </dl>
            </section>

            <section className={RULE} aria-labelledby="results">
              <h2 id="results" className={H2}>Three clients. Their real numbers.</h2>
              <ul className="mt-6 grid sm:grid-cols-3 gap-5">
                {RESULTS.map(r => (
                  <li key={r.stat}>
                    <img src={r.img} alt={r.alt} width={600} height={600} loading="lazy" className="block w-full aspect-square rounded-lg bg-oat" />
                    <p className="font-heading font-bold text-[28px] leading-none tracking-[-0.02em] mt-4">{r.stat}</p>
                    <p className="font-semibold text-[15px] mt-2">{r.lift}</p>
                    <p className="ml-small mt-1">{r.who}</p>
                  </li>
                ))}
              </ul>
              <p className="ml-small mt-3">From my clients' training logs in Bridge.</p>
            </section>

            <section className={RULE} aria-labelledby="months">
              <h2 id="months" className={H2}>Your first 3 months</h2>
              <ol className="mt-6 bg-oat rounded-xl p-6 grid gap-5">
                {firstMonths.map(([m, body], i) => (
                  <li key={m} className="grid grid-cols-[20px_minmax(0,1fr)] gap-3">
                    <span aria-hidden="true" className={`mt-2 block w-2.5 h-2.5 rounded-full ${i === firstMonths.length - 1 ? "bg-signal" : "bg-ink"}`} />
                    <p className="text-body leading-relaxed"><b className="text-ink">{m}.</b> {body}</p>
                  </li>
                ))}
              </ol>
            </section>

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

          <aside className="bg-oat rounded-xl overflow-hidden min-w-0 lg:sticky lg:top-8" aria-labelledby="price">
            {waterPolo ? (
              <img src="/images/email/wp-pitch.jpg" alt="A drawing of water polo tactics on a dark panel" width={1200} height={440} className="block w-full aspect-[16/9] object-cover" />
            ) : (
              <img src="/images/site/pricing-gold.svg" alt="A drawing of a medal on a dark panel" width={800} height={600} className="block w-full aspect-[16/9] object-cover object-[83%_50%]" />
            )}
            <div className="p-6 lg:p-8">
            <h2 id="price" className="font-heading font-bold text-[22px]">{waterPolo ? "1:1 coaching for water polo" : "1:1 online coaching"}</h2>
            <p className="mt-4">
              <span className="font-heading font-bold text-[48px] leading-none">{MONTHLY}</span>
              <span className="text-body ml-2">AUD a month</span>
            </p>
            <ul className="mt-5 grid gap-2 text-[15px] text-body leading-relaxed">
              <li>{COACHING_PLAN.minMonths} month minimum, {FIRST_TOTAL} over the first {COACHING_PLAN.minMonths} months.</li>
              <li>Then month to month. To stop, reply to any of my emails.</li>
              <li>Paid by card through Stripe, once a month.</li>
              <li>Online only. Nothing in person.</li>
              {waterPolo ? <li>Under 18? Ask a parent to read this page and pay.</li> : null}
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
              <p className="ml-small mt-4">After payment you answer the start questions. Done my assessment? Those answers carry over, so it's quicker.</p>
            </form>
            </div>
          </aside>
        </div>
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
