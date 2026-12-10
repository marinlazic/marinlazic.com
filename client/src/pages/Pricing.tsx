// /pricing: the four ways to train with Marin, with prices. Built from the
// approved "Marin Lazic Pricing Page" design (Dec 2026). The offers and their
// prices live in client/src/data/pricing.ts.
//
// Paper and the app are not open yet, so their buttons lead to a short list
// form on this page instead of a checkout. When they open, give each a real
// link and remove `opening` from the offer.
import { useState } from "react";
import { ArrowRight, CheckCircle, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { PROGRAMS } from "@shared/programs";
import { OFFERS, offerPrice, type OfferId } from "@/data/pricing";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

import { ConsentNote } from "@/components/ConsentNote";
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
};

const CARDS: Card[] = [
  {
    id: "paper",
    img: "/images/site/pricing-paper.svg",
    alt: "A drawing of two printed program sheets on yellow, with graph paper under them",
    tag: "Subscription",
    meta: "Paper programs",
    copy: "Every program I write, as a PDF. Print it or keep it on your phone. Sorted by goal, so you find yours fast.",
    rows: [
      ["Programs", String(PROGRAMS.length)],
      ["Format", "PDF, print or phone"],
      ["Coach contact", "None"],
    ],
    cta: "Join the list",
    href: "#list",
  },
  {
    id: "app",
    img: "/images/site/pricing-app.svg",
    alt: "A drawing of a phone with a training list, on a paper sheet over dot paper and blue",
    tag: "Subscription",
    meta: "Bridge app",
    copy: "The same programs in the Bridge app. A video for every exercise. Your loads logged, so you see the bar go up.",
    rows: [
      ["New block", "Every 4 weeks"],
      ["Videos", "Every exercise"],
      ["One program", ONE_PROGRAM],
    ],
    cta: "Join the list",
    href: "#list",
  },
  {
    id: "gold",
    img: "/images/site/pricing-gold.svg",
    alt: "A drawing of a medal in light line on a dark field, with a green band on the left",
    tag: "Coaching",
    meta: "Founders and executives",
    copy: "1:1 Executive Performance Coaching. I build the plan around your calendar. I read your log and write the next block.",
    rows: [
      ["Start", "12 weeks"],
      ["Plan", "Written for you"],
      ["Applications", "Reviewed personally"],
    ],
    cta: "Apply for coaching",
    href: "/apply",
    dark: true,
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
      ["Starts with", "A call"],
    ],
    cta: "Talk to me",
    href: "/?enquiry=corporate#contact",
  },
];

// The comparison table. true is "Yes", false is "No", a string is shown as is.
const TABLE: { label: string; cells: (boolean | string)[] }[] = [
  { label: "The program", cells: ["A PDF", "In the Bridge app", "Written for you", "One for the team"] },
  { label: "A video for every exercise", cells: [false, true, true, true] },
  { label: "Your loads logged and tracked", cells: [false, true, true, true] },
  { label: "A new block every 4 weeks", cells: [false, true, true, true] },
  { label: "Built around your calendar", cells: [false, false, true, "Around the team"] },
  { label: "I read your log and adjust", cells: [false, false, true, true] },
];

function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="ml-label">
      <span>{children}</span>
      {right ? <span className="font-sans font-medium text-mute">{right}</span> : null}
    </div>
  );
}

// Paper and the app are not open yet. This takes an email so Marin can send
// the link when they open. It uses the same lead form as the contact box.
function OpeningList({ offer, setOffer }: { offer: "paper" | "app"; setOffer: (o: "paper" | "app") => void }) {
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
      <Label right="Paper and the app">Opening soon</Label>
      <div className="mt-7 lg:mt-11 grid gap-7 lg:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
        <div className="min-w-0">
          <h2 className="ml-h2">Paper and the app are not open yet.</h2>
          <p className="ml-lede mt-4 max-w-[520px]">
            Leave your email and pick the one you want. I will send you the link the day it opens. No charge until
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
                  I will email you when {chosen.title.toLowerCase()} opens.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={send}>
              <fieldset>
                <legend className="block text-[13px] font-medium text-mute mb-1.5">Which one?</legend>
                <div className="flex flex-wrap gap-2">
                  {(["paper", "app"] as const).map(id => {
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
  const { track } = useAnalytics();
  const [listOffer, setListOffer] = useState<"paper" | "app">("paper");
  const th = "py-3.5 pr-4 border-t border-ink text-left font-heading font-bold text-sm";
  const rowHead = "py-3.5 pr-4 border-t border-line text-left font-medium text-ink";
  const cell = "py-3.5 pr-4 border-t border-line";

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <header>
          <div className="flex items-center justify-between gap-4 border-y border-ink py-3 text-[13px] font-semibold">
            <span>Pricing</span>
            <span className="font-normal text-mute">Prices in Australian dollars</span>
          </div>
          <div className="flex flex-wrap items-end gap-x-14 gap-y-8 mt-10 lg:mt-14">
            <h1 className="flex-[7_1_520px] min-w-0 font-heading font-bold tracking-[-0.035em] leading-[0.96] text-[clamp(46px,6.4vw,92px)] text-balance">
              Four ways to train with me.
            </h1>
            <p className="flex-[5_1_360px] min-w-0 max-w-[640px] font-heading text-[clamp(21px,1.9vw,27px)] leading-[1.32] text-body">
              Start with a program on paper. Move to the app. Or hand me the whole week.
            </p>
          </div>
        </header>

        <section aria-label="The four" className="mt-14 lg:mt-[72px]">
          <Label right="Paper, app, coaching, teams">The four</Label>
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
                    {o.period ? (
                      <span className="ml-small">
                        {o.period}
                        {o.opening ? ". Opens soon." : ""}
                      </span>
                    ) : null}
                  </p>
                  <div className="mt-auto pt-5">
                    {c.rows.map(([k, v]) => (
                      <div key={k} className="ml-row">
                        <span>{k}</span>
                        <span>{v}</span>
                      </div>
                    ))}
                    <a
                      href={c.href}
                      onClick={() => {
                        if (c.id === "paper" || c.id === "app") setListOffer(c.id);
                        track("cta_click", { button: `pricing_${c.id}` });
                      }}
                      className={`ml-btn w-full mt-1.5 ${c.dark ? "ml-btn-dark" : ""}`}
                    >
                      {c.cta} <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              );
            })}
          </div>
        </section>

        <section aria-label="What you get" className="mt-14 lg:mt-[88px]">
          <Label right="Side by side">What you get</Label>
          <div className="flex flex-wrap items-end gap-x-16 gap-y-5 mt-7 lg:mt-11">
            <h2 className="flex-[5_1_420px] min-w-0 font-heading font-bold tracking-[-0.02em] leading-[1.1] text-[clamp(30px,3.4vw,48px)] text-balance">
              Same coach. More of me each step.
            </h2>
            <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
              Paper gives you the program. The app shows you how and tracks it. Coaching builds it around you.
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

        <OpeningList offer={listOffer} setOffer={setListOffer} />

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
