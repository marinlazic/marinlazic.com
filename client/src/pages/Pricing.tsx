// /pricing: the four ways to train with Marin, with prices. Built from the
// approved "Marin Lazic Pricing Page" design (Dec 2026). The offers and their
// prices live in client/src/data/pricing.ts.
//
// Basic is open (BASIC_OPEN in shared/membership.ts), so its card shows the
// Subscribe buttons, also in the first HTML that search engines and AI tools
// read. The app is not open yet, so its button leads to a short list form.
import { WordHero } from "@/components/site/WordHero";
import { useAppSeatsLine } from "@/hooks/useAppSeats";
import { useState } from "react";
import { ArrowRight, CheckCircle, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { PROGRAMS } from "@shared/programs";
import { OFFERS, COACHING_FIRST_TOTAL, offerPrice, type OfferId } from "@/data/pricing";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

import { ConsentNote } from "@/components/ConsentNote";
import { BASIC_OPEN } from "@shared/membership";
import { APP_OPEN } from "@shared/appPlan";
import { seatsLeft } from "@shared/appSeats";
const BASIC = OFFERS.find(o => o.id === "basic")!;
const programPrices = PROGRAMS.map(p => p.price);
const ONE_PROGRAM = `$${Math.min(...programPrices)} to $${Math.max(...programPrices)}`;

type Card = {
  id: OfferId;
  img: string;
  alt: string;
  tag: string;
  meta: string;
  copy: string;
  rows: [string, string][];
  cta: string;
  href: string;
  dark?: boolean;
  /** Extra words after the price, e.g. the total for the minimum term. */
  priceNote?: string;
  /** A short line under the rows with a link, e.g. where to buy one program now. */
  note?: { text: string; link: string; href: string };
  /** One real number from a client's training log, shown beside the price. */
  proof?: { n: string; t: string; link: string; href: string };
};

const CARDS: Card[] = [
  {
    id: "basic",
    img: "/images/site/pricing-paper.svg",
    alt: "A drawing of two printed program sheets on yellow, with graph paper under them",
    tag: "Subscription",
    meta: "Built for your goal",
    copy: "Tell me your goal. You get a 4 week program built from your answers, as a PDF. A new one every 4 weeks.",
    rows: [
      ["Program", "Built from your answers"],
      ["New program", "Every 4 weeks"],
      ["Check ins", "1:1 coaching only"],
      ["Coach contact", "None"],
    ],
    cta: "Join the list",
    href: "#list",
    priceNote: `Or ${BASIC.yearly!.price} for a year, ${BASIC.yearly!.saving}. 14 day money back guarantee. Cancel any time from your member page.`,
  },
  {
    id: "app",
    img: "/images/site/pricing-app.svg",
    alt: "A drawing of a phone with a training list, on a paper sheet over dot paper and blue",
    tag: "Subscription",
    meta: "Bridge app",
    copy: "Programs I wrote, in the Bridge app. A video for every exercise. Your loads logged, so you see the bar go up.",
    rows: [
      ["New block", "Every 4 weeks"],
      ["Videos", "Every exercise"],
      ["Coach contact", "None"],
    ],
    cta: APP_OPEN ? "Start, $69 a month" : "Join the list",
    href: APP_OPEN ? "/app/start" : "#list",
    priceNote: APP_OPEN ? "Monthly. Cancel any time. See the steps before you pay." : "Subscription opens soon.",
    note: {
      text: `Want one program now? Buy it once in the Bridge app for ${ONE_PROGRAM}. One payment, no subscription.`,
      link: "See the programs",
      href: "/library",
    },
  },
  {
    id: "coaching",
    img: "/images/site/pricing-gold.svg",
    alt: "A drawing of a medal in light line on a dark field, with a green band on the left",
    tag: "Coaching",
    meta: "Founders and executives",
    copy: "I build the plan around your calendar. I read your log and your numbers and write the next block.",
    rows: [
      ["Minimum", "3 months"],
      ["Plan", "Written for you"],
      ["Applications", "Reviewed personally"],
    ],
    cta: "Apply for coaching",
    href: "/apply",
    dark: true,
    priceNote: `${COACHING_FIRST_TOTAL} for the first 3 months.`,
    // From COACHING_PROOF on the coaching page (a client's Bridge log, pulled 18 Oct 2026).
    proof: {
      n: "109 of 117",
      t: "planned sessions done by one client in the first year. From the training log.",
      link: "What coaching solves",
      href: "#solves",
    },
  },
  {
    id: "enterprise",
    img: "/images/site/pricing-teams.svg",
    alt: "A drawing of a row of lockers and a bench on green, with graph paper on the left",
    tag: "Teams",
    meta: "Corporate and sport",
    copy: "One program for the whole group. Each person takes the assessment. You get a report on the team.",
    rows: [
      ["For", "Leadership and sports teams"],
      ["Length", "12 weeks or a season"],
      ["Starts with", "An email"],
    ],
    cta: "Talk to me",
    href: "/?enquiry=corporate#contact",
  },
];

// Why the price jumps: what each one gives you, how much of Marin's time goes
// into you, and why it costs what it does. `time` is how many of the three
// marks are filled: 0 none, 2 shared across a team, 3 yours alone.
const WHY: { id: OfferId; gets: string[]; time: 0 | 2 | 3; timeLabel: string; why: string }[] = [
  {
    id: "basic",
    gets: [
      "A short goals form when you join",
      "A 4 week program built from your answers, as a PDF",
      "A new program every 4 weeks",
    ],
    time: 0,
    timeLabel: "None",
    why: "My system builds it from my method and your answers. I do not write it by hand and I do not read your log. So it costs the least.",
  },
  {
    id: "app",
    gets: ["Programs I wrote, in the Bridge app", "A video for every exercise", "Your loads logged and tracked", "A new block every 4 weeks"],
    time: 0,
    timeLabel: "None",
    why: "I write each program once and everyone on it gets the same one. You pay more than Basic because the app shows you how and keeps your numbers.",
  },
  {
    id: "coaching",
    gets: [
      "A program written by me, for you",
      "One plan for training, recovery, sleep and aerobic work",
      "I read your log and your numbers and write the next block",
      "The plan changes when your week does",
      "We test the main lifts so you see the change",
    ],
    time: 3,
    timeLabel: "Yours alone",
    why: "This is my time, on one person. I read what you did, decide what comes next and rewrite the plan around trips, heavy weeks and sore joints. I can only do that for a small number of people.",
  },
  {
    id: "enterprise",
    gets: ["One program for the whole group", "Each person takes the assessment", "A report on the team"],
    time: 2,
    timeLabel: "Shared across the team",
    why: "The price depends on how many people and for how long. So I quote it.",
  },
];

// The comparison table. true is "Yes", false is "No", a string is shown as is.
const TABLE: { label: string; cells: (boolean | string)[] }[] = [
  { label: "The program", cells: ["Built from your answers, PDF", "Written once, in the Bridge app", "Written by me, for you", "One for the team"] },
  { label: "Starts from your goal", cells: [true, false, true, "The team's goal"] },
  { label: "A video for every exercise", cells: [false, true, true, true] },
  { label: "Your loads logged and tracked", cells: [false, true, true, true] },
  { label: "A new block every 4 weeks", cells: [true, true, true, true] },
  { label: "Built around your calendar", cells: [false, false, true, "Around the team"] },
  { label: "I read your log and adjust", cells: [false, false, true, true] },
];

// What 1:1 coaching solves. Each "after" line comes from a client's Bridge log
// (pulled 18 Oct 2026). No names, no invented numbers.
const SOLVES = [
  {
    problem: "The diary wins.",
    before: "A big month hits and training stops.",
    after: "109 of 117 planned sessions done in the first year.",
  },
  {
    problem: "An injury means you stop.",
    before: "A sore shoulder or back ends the program.",
    after: "We trained around a bad shoulder with no overhead work. Six months later the trap bar deadlift was back to 131 kg for 5.",
  },
  {
    problem: "You lose muscle and bone in midlife.",
    before: "Strength drops a little every year, and no one is tracking it.",
    after: "At 50, a client deadlifts 130 kg at 54 kg bodyweight.",
  },
  {
    problem: "You don't know where to start.",
    before: "Heavy weights feel like someone else's thing.",
    after: "Five months of bodyweight and TRX, then a kettlebell deadlift that went from 18 kg to 28 kg.",
  },
];

function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="ml-label">
      <span>{children}</span>
      {right ? <span className="font-sans font-medium text-mute">{right}</span> : null}
    </div>
  );
}

// Basic and the app are not open yet. This takes an email so Marin can send
// the link when they open. It uses the same lead form as the contact box.
function OpeningList({ offer, setOffer }: { offer: "basic" | "app"; setOffer: (o: "basic" | "app") => void }) {
  const { track } = useAnalytics();
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const chosen = OFFERS.find(o => o.id === offer)!;

  const submit = trpc.leads.submit.useMutation({
    onSuccess: () => {
      setDone(true);
      setError("");
      track("lead_submitted", { kind: "pricing_list", offer });
    },
    onError: err => setError(err.message || "Something went wrong. Please try again."),
  });

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    track("cta_click", { button: `pricing_list_${offer}` });
    submit.mutate({
      email: email.trim(),
      source: `pricing-list-${offer}`,
      message: `Wants to know when ${chosen.title} opens (${offerPrice(chosen)}). Sent from the pricing page.`,
    });
  }

  return (
    <section id="list" className="mt-14 lg:mt-[88px] scroll-mt-24">
      <Label right={offer === "basic" ? "Basic and the app" : "The app"}>Opening soon</Label>
      <div className="mt-7 lg:mt-11 grid gap-7 lg:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
        <div className="min-w-0">
          <h2 className="ml-h2">{offer === "basic" ? "Basic and the app are not open yet." : "The app is not open yet."}</h2>
          <p className="ml-lede mt-4 max-w-[520px]">
            Leave your email and I will send you the link the day it opens. No charge until
            then.
          </p>
        </div>
        <div className="bg-oat rounded-xl p-5 lg:p-8 min-w-0">
          {done ? (
            <div className="flex items-start gap-4 py-4">
              <CheckCircle className="w-6 h-6 text-ink shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h3 className="font-heading font-semibold text-xl mb-2">You are on the list.</h3>
                <p className="text-body leading-relaxed">
                  I will email you the day it opens.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={send}>
              <fieldset>
                <legend className="block text-[13px] font-medium text-mute mb-1.5">Which one?</legend>
                <div className="flex flex-wrap gap-2">
                  {(offer === "basic" ? (["basic", "app"] as const) : (["app"] as const)).map(id => {
                    const o = OFFERS.find(x => x.id === id)!;
                    const on = offer === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => setOffer(id)}
                        className={`ml-pill min-h-11 ${on ? "ml-pill-dark" : "bg-stone"}`}
                      >
                        {o.title}, {offerPrice(o)}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
              <label htmlFor="pricing-list-email" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">
                Email
              </label>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  id="pricing-list-email"
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  autoComplete="email"
                  required
                  className="ml-input sm:flex-1"
                />
                <button type="submit" disabled={submit.isPending} className="ml-btn ml-btn-dark">
                  {submit.isPending ? "Sending..." : "Join the list"}
                </button>
              </div>
              {error && (
                <div className="flex items-center gap-2 mt-3 text-ink text-sm" role="alert">
                  <AlertCircle className="w-4 h-4" aria-hidden="true" />
                  {error}
                </div>
              )}
              <ConsentNote />
            </form>
          )}
        </div>
      </div>
    </section>
  );
}

export default function Pricing() {
  const seats = useAppSeatsLine();
  const seatCount = trpc.appSeats.useQuery(undefined, { staleTime: 5 * 60_000 });
  const appFull = seatCount.data ? seatsLeft(seatCount.data) === 0 : false;
  const { track } = useAnalytics();
  const [listOffer, setListOffer] = useState<"basic" | "app">("app");
  // Basic: shows real Subscribe buttons once it is open (or to
  // a signed in admin before that, for the test purchase).
  const basicPlan = trpc.members.plan.useQuery(undefined, { retry: false, staleTime: 60_000 });
  const basicCheckout = trpc.members.checkout.useMutation({
    onSuccess: r => {
      if (r.url) window.location.href = r.url;
    },
  });
  const th = "py-3.5 pr-4 border-t border-ink text-left font-heading font-bold text-sm";
  const rowHead = "py-3.5 pr-4 border-t border-line text-left font-medium text-ink";
  const cell = "py-3.5 pr-4 border-t border-line";

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <WordHero
          word="pricing"
          say="/ˈpraɪsɪŋ/"
          kind="noun"
          def="Four ways to train with me."
          lede="Start with Basic. Move to the app. Or hand me the whole week. Prices in Australian dollars."
        />

        <section id="the-four" aria-label="The four" className="mt-14 lg:mt-[72px]">
          <Label right="Basic, app, coaching, teams">The four</Label>
          <div className="flex flex-wrap items-stretch gap-3 lg:gap-4 mt-6 lg:mt-8">
            {CARDS.map(c => {
              const o = OFFERS.find(x => x.id === c.id)!;
              return (
                <article key={c.id} id={c.id} className="ml-card flex-[1_1_264px] scroll-mt-24">
                  <img
                    src={c.img}
                    alt={c.alt}
                    width={1200}
                    height={800}
                    loading="eager"
                    decoding="async"
                    className="block w-full h-auto aspect-[3/2] rounded-lg bg-oat object-cover"
                  />
                  <div className="ml-meta flex-wrap mt-5">
                    <span className="ml-tag">{c.tag}</span>
                    <span>{c.meta}</span>
                  </div>
                  <h2 className="font-heading font-bold text-[23px] leading-[1.2] tracking-[-0.01em] mt-3.5">{o.title}</h2>
                  <p className="text-[15px] leading-normal text-body mt-2.5">{c.copy}</p>
                  <p className="flex flex-wrap items-baseline gap-x-2 gap-y-1 mt-5">
                    <span className="font-heading font-bold text-[34px] leading-none tracking-[-0.02em]">{o.price}</span>
                    {o.period ? <span className="ml-small">{o.period}</span> : null}
                    {c.id === "app" && seats ? <span className="text-[13px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5 self-center">{seats}</span> : null}
                  </p>
                  {c.priceNote ? <p className="text-[15px] leading-snug font-medium text-ink mt-2">{c.priceNote}</p> : null}
                  {c.proof ? (
                    <div className="mt-5 bg-ivory rounded-lg p-4">
                      <p className="font-heading font-bold text-[22px] leading-none tracking-[-0.01em]">{c.proof.n}</p>
                      <p className="ml-small mt-2">{c.proof.t}</p>
                      <a
                        href={c.proof.href}
                        onClick={() => track("cta_click", { button: `pricing_${c.id}_proof` })}
                        className="inline-flex items-center min-h-11 text-[13px] font-medium text-ink underline underline-offset-2"
                      >
                        {c.proof.link}
                      </a>
                    </div>
                  ) : null}
                  <div className="mt-auto pt-5">
                    {c.rows.map(([k, v]) => (
                      <div key={k} className="ml-row">
                        <span>{k}</span>
                        <span>{v}</span>
                      </div>
                    ))}
                    {c.note ? (
                      <p className="ml-small border-t border-line pt-3 pb-2">
                        {c.note.text}{" "}
                        <a
                          href={c.note.href}
                          onClick={() => track("cta_click", { button: `pricing_${c.id}_note` })}
                          className="font-medium text-ink underline underline-offset-2"
                        >
                          {c.note.link}
                        </a>
                        .
                      </p>
                    ) : null}
                    {c.id === "basic" && (basicPlan.data ? basicPlan.data.canBuy : BASIC_OPEN) ? (
                      <>
                        <button
                          type="button"
                          disabled={basicCheckout.isPending}
                          onClick={() => {
                            track("cta_click", { button: "pricing_basic_subscribe_month" });
                            track("checkout_started", { product: "basic-subscription", interval: "month" });
                            basicCheckout.mutate({ interval: "month" });
                          }}
                          className="ml-btn ml-btn-dark w-full mt-1.5"
                        >
                          Subscribe, {offerPrice(BASIC)} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={basicCheckout.isPending}
                          onClick={() => {
                            track("cta_click", { button: "pricing_basic_subscribe_year" });
                            track("checkout_started", { product: "basic-subscription", interval: "year" });
                            basicCheckout.mutate({ interval: "year" });
                          }}
                          className="ml-btn w-full mt-2"
                        >
                          Pay for a year, {BASIC.yearly!.price} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                        </button>
                        {basicCheckout.error ? (
                          <p className="ml-small mt-2" role="alert">
                            The checkout did not open. Try again in a moment.
                          </p>
                        ) : null}
                        <p className="ml-small mt-3">
                          Already a member?{" "}
                          <a href="/members" className="font-medium text-ink underline underline-offset-2">
                            Sign in
                          </a>
                          .
                        </p>
                      </>
                    ) : (
                      <a
                        href={c.href}
                        onClick={() => {
                          if (c.id === "basic" || c.id === "app") setListOffer(c.id);
                          track("cta_click", { button: `pricing_${c.id}` });
                        }}
                        className={`ml-btn w-full mt-1.5 ${c.dark ? "ml-btn-dark" : ""}`}
                      >
                        {c.cta} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section id="solves" aria-label="What coaching solves" className="mt-14 lg:mt-[88px] scroll-mt-24">
          <Label right="From my clients' training logs">What coaching solves</Label>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-5 mt-7 lg:mt-11">
            <h2 className="flex-[5_1_420px] min-w-0 font-heading font-bold tracking-[-0.02em] leading-[1.1] text-[clamp(30px,3.4vw,48px)] text-balance">
              The job was never just getting stronger.
            </h2>
            <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
              Training that holds up through your calendar, your back and your 50s.
            </p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-0 mt-8 lg:mt-11">
            {SOLVES.map(x => (
              <li key={x.problem} className="min-w-0 border-t-2 border-ink pt-4 pb-10 lg:pb-0">
                <p className="font-heading font-bold text-[21px] leading-tight tracking-[-0.01em]">{x.problem}</p>
                <p className="text-[13px] font-semibold text-mute mt-6">Before</p>
                <p className="text-[15px] leading-normal text-body mt-1.5">{x.before}</p>
                <p className="text-[13px] font-semibold text-mute mt-5">After</p>
                <p className="text-[15px] leading-normal text-ink font-medium mt-1.5">{x.after}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="why" aria-label="Why the price jumps" className="mt-14 lg:mt-[88px] scroll-mt-24">
          <Label right="What you get, and why it costs that">Why the price jumps</Label>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-5 mt-7 lg:mt-11">
            <h2 className="flex-[5_1_420px] min-w-0 font-heading font-bold tracking-[-0.02em] leading-[1.1] text-[clamp(30px,3.4vw,48px)] text-balance">
              Basic and the app are programs. Coaching is a coach.
            </h2>
            <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
              $69 to $1,500 is a big step. The price follows my time. Basic is built by my system. An app program is
              written once and used by everyone. Coaching is written by me for one person and changes when their week
              does.
            </p>
          </div>
          <ol className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-6 gap-y-0 mt-8 lg:mt-11">
            {WHY.map(w => {
              const o = OFFERS.find(x => x.id === w.id)!;
              return (
                <li key={w.id} className="min-w-0 grid grid-rows-subgrid row-span-4 border-t-2 border-ink pt-4 pb-10 lg:pb-0">
                  <div>
                    <p className="font-heading font-bold text-[21px] leading-tight tracking-[-0.01em]">{o.title}</p>
                    <p className="font-heading font-bold text-[34px] leading-none tracking-[-0.02em] mt-3">
                      {o.price}
                      {o.period ? <span className="font-sans font-normal text-[13px] tracking-normal text-mute"> {o.period}</span> : null}
                    </p>
                    {w.id === "app" && seats ? <p className="mt-2"><span className="text-[13px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5">{seats}</span></p> : null}
                  </div>
                  <div className="pt-6">
                    <p className="text-[13px] font-semibold text-mute">My time on you</p>
                    <p className="flex items-center gap-2.5 mt-2 text-[15px] font-medium text-ink">
                      <span className="flex gap-1" aria-hidden="true">
                        {[1, 2, 3].map(i => (
                          <span key={i} className={`block w-4 h-4 rounded-[3px] ${i <= w.time ? "bg-ink" : "bg-stone"}`} />
                        ))}
                      </span>
                      {w.timeLabel}
                    </p>
                  </div>
                  <div className="pt-6">
                    <p className="text-[13px] font-semibold text-mute">You get</p>
                    <ul className="mt-1">
                      {w.gets.map(g => (
                        <li key={g} className="border-t border-line py-2.5 text-[15px] leading-snug text-ink">
                          {g}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="pt-6">
                    <p className="text-[13px] font-semibold text-mute">Why this price</p>
                    <p className="text-[15px] leading-normal text-body mt-1.5">{w.why}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </section>

        <section aria-label="What you get" className="mt-14 lg:mt-[88px]">
          <Label right="Side by side">What you get</Label>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-5 mt-7 lg:mt-11">
            <h2 className="flex-[5_1_420px] min-w-0 font-heading font-bold tracking-[-0.02em] leading-[1.1] text-[clamp(30px,3.4vw,48px)] text-balance">
              Same coach. More of me each step.
            </h2>
            <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
              Basic builds a program from your answers. The app shows you how and tracks it. Coaching is me, reading your log.
            </p>
          </div>
          <div className="overflow-x-auto mt-8 lg:mt-10">
            <table className="w-full min-w-[820px] border-collapse text-[15px] leading-snug tabular-nums">
              <thead>
                <tr>
                  <th scope="col" className={`${th} w-[28%]`}>
                    <span className="sr-only">What you get</span>
                  </th>
                  {OFFERS.map(o => (
                    <th key={o.id} scope="col" className={th}>
                      {o.short}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {TABLE.map(r => (
                  <tr key={r.label}>
                    <th scope="row" className={rowHead}>
                      {r.label}
                    </th>
                    {r.cells.map((v, i) => (
                      <td
                        key={i}
                        className={`${cell} ${v === true ? "text-ink font-medium" : v === false ? "text-mute" : "text-body"}`}
                      >
                        {v === true ? "Yes" : v === false ? "No" : v}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr>
                  <th scope="row" className={`${rowHead} border-b`}>
                    Price
                  </th>
                  {OFFERS.map(o => (
                    <td key={o.id} className={`${cell} border-b text-ink font-medium`}>
                      {offerPrice(o)}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {!APP_OPEN || appFull ? <OpeningList offer={listOffer} setOffer={setListOffer} /> : null}

        <section aria-label="The Performance Assessment" className="mt-14 lg:mt-[88px]">
          <div className="bg-oat rounded-xl p-6 sm:p-10 flex flex-wrap items-center justify-between gap-x-12 gap-y-6">
            <div className="flex-[1_1_420px] min-w-0">
              <div className="ml-meta">
                <span className="ml-tag">Free</span>
                <span>Assessment</span>
              </div>
              <h2 className="font-heading font-bold text-[clamp(28px,3.2vw,46px)] leading-[1.08] tracking-[-0.02em] mt-4">
                Not sure which one fits?
              </h2>
              <p className="ml-lede mt-3 max-w-[560px]">
                The Performance Assessment shows where you stand and points you to the right one. About 5 minutes.
              </p>
            </div>
            <a
              href="/assessment"
              onClick={() => track("cta_click", { button: "pricing_assessment" })}
              className="ml-btn ml-btn-dark w-full sm:w-auto"
            >
              Take the assessment <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
