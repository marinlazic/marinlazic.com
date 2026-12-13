// /gift: Christmas gift vouchers (Dec 2026). Four gifts at full price, paid
// once through Stripe. The buyer gets the voucher PDF by email in minutes and
// Marin emails the person on 27 December with how to activate it.
// How it all works: shared/gifts.ts.
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VoucherPreview } from "@/components/gift/Voucher";
import { GIFT_PROGRAMS, GIFT_STEPS, formatDateAu, giftExpiry, giftPriceInCents, type GiftId } from "@shared/gifts";
import { presentSvg, treeSvg, starSvg } from "@shared/giftArt";
import { PROGRAMS } from "@shared/programs";

const H1 = "font-heading font-bold tracking-[-0.035em] leading-[1.02] text-[clamp(40px,6vw,80px)] text-balance";
const H2 = "font-heading font-bold text-[28px] leading-[1.08] tracking-[-0.02em] lg:text-[40px] text-balance";
const money = (cents: number) => `$${(cents / 100).toLocaleString("en-AU")}`;
const PRICES = GIFT_PROGRAMS.map(p => p.price);
const PROGRAM_RANGE = `$${Math.min(...PRICES)} to $${Math.max(...PRICES)}`;

const TREE = { __html: treeSvg() };
const PRESENT = { __html: presentSvg() };
const STAR = { __html: starSvg(18) };
const BIG_STAR = { __html: starSvg(56) };

type Card = { id: GiftId; tag: string; title: string; price: string; per: string; points: string[]; pic: "present" | "tree" | "program" | "medal" };

const CARDS: Card[] = [
  { id: "basic3", tag: "Most given", title: "Basic, 3 months", price: money(giftPriceInCents("basic3")!), per: "3 x $39", points: ["A 4 week program built from their goals", "A new one every 4 weeks", "A PDF they can print or keep on their phone"], pic: "present" },
  { id: "basic12", tag: "A full year", title: "Basic, 1 year", price: money(giftPriceInCents("basic12")!), per: "same as the yearly plan", points: ["Everything in Basic, for 12 months", "13 programs over the year", "For the person who means it this time"], pic: "tree" },
  { id: "program", tag: "Pick their sport", title: "One program", price: PROGRAM_RANGE, per: "one payment", points: [`${GIFT_PROGRAMS.length} programs, from golf to menopause strength`, "A video for every exercise, in the Bridge app", "4 to 8 weeks"], pic: "program" },
  { id: "coaching", tag: "The whole thing", title: "1:1 coaching", price: money(giftPriceInCents("coaching")!), per: "first 3 months", points: ["A program written for them, in the Bridge app", "Changed every week from what they did", "A written check in every Monday"], pic: "medal" },
];

const FAQ: [string, string][] = [
  ["How fast does it arrive?", "In minutes. You get an email with the voucher as a PDF, ready to print. Page two has the steps to activate it."],
  ["Do they need to do anything on Christmas Day?", "No. They open it. On 27 December I email them with three steps to activate it. You can also tick a box and the voucher goes to them by email on Christmas morning."],
  ["How do they activate it?", "At marinlazic.com/redeem, or by scanning the code on the voucher. They enter the code and their email. Basic and coaching start straight away. For a program, I email them the Bridge link within one business day."],
  ["When does it run out?", "Three years from the day you buy it. The date is printed on the voucher. They pick when to start."],
  ["Will they be charged anything later?", "No. Basic and coaching run for the months you paid for and then stop by themselves. No card is asked for. If they want to keep going, they can add a card then."],
  ["What if coaching is not the right fit for them?", "Reply to the email with your voucher. If it is not the right fit, you get your money back."],
  ["Can I get a refund?", "Yes, within 14 days of buying, if the code has not been activated. Reply to the email with your voucher."],
];

function daysToChristmas(): number | null {
  const now = new Date();
  const xmas = new Date(now.getFullYear(), 11, 25);
  const d = Math.ceil((xmas.getTime() - now.getTime()) / 864e5);
  return d > 0 && d < 60 ? d : null;
}

export default function Gift() {
  const { track } = useAnalytics();
  const [gift, setGift] = useState<GiftId>("basic3");
  const [programSlug, setProgramSlug] = useState(GIFT_PROGRAMS.find(p => p.slug === "the-corporate-athlete")?.slug ?? GIFT_PROGRAMS[0].slug);
  const [recipientName, setRecipientName] = useState("");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [buyerName, setBuyerName] = useState("");
  const [message, setMessage] = useState("");
  const [sendChristmas, setSendChristmas] = useState(false);
  const [error, setError] = useState("");
  const [days, setDays] = useState<number | null>(null);
  useEffect(() => setDays(daysToChristmas()), []);

  const checkout = trpc.gifts.checkout.useMutation({
    onSuccess: ({ url }) => {
      if (url) window.location.href = url;
      else setError("Something went wrong. Please try again.");
    },
    onError: e => setError(e.message?.length && e.message.length < 120 ? e.message : "Something went wrong. Please try again."),
  });

  const price = giftPriceInCents(gift, programSlug);
  const validUntil = useMemo(() => formatDateAu(giftExpiry(new Date())), []);

  function choose(id: GiftId) {
    setGift(id);
    track("cta_click", { button: `gift_choose_${id}` });
    document.getElementById("buy")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function pay(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!recipientName.trim()) return setError("Add their first name. It goes on the voucher.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipientEmail.trim())) return setError("Add their email, so I can help them start on 27 December.");
    track("checkout_started", { product: `gift-${gift}` });
    checkout.mutate({
      gift,
      programSlug: gift === "program" ? programSlug : undefined,
      recipientName: recipientName.trim(),
      recipientEmail: recipientEmail.trim(),
      buyerName: buyerName.trim() || undefined,
      message: message.trim() || undefined,
      sendChristmas,
    });
  }

  const programImage = (slug: string) => PROGRAMS.find(p => p.slug === slug)?.image;

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <Navigation />
      <main className="flex-1">
        {/* Hero on pine */}
        <section className="ml-wrap pt-6 lg:pt-8">
          <div className="gv-pine rounded-xl overflow-hidden grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
            <div className="p-7 sm:p-10 lg:p-14 flex flex-col justify-center min-w-0">
              <p className="flex items-center gap-2 text-[14px] font-medium text-[#FFC20E]">
                <span dangerouslySetInnerHTML={STAR} /> Christmas gift vouchers
              </p>
              <h1 className={`${H1} text-white mt-4`}>Give them a stronger year.</h1>
              <p className="text-[18px] leading-relaxed mt-5 max-w-[34ch] text-[#F1EADD]">
                A training plan from a strength and conditioning coach. The voucher lands in your inbox in minutes, ready to print and put under the tree.
              </p>
              <div className="flex flex-wrap gap-3 mt-7">
                <a href="#gifts" className="ml-btn gv-gold-btn">Choose a gift <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
                <a href="#how" className="ml-btn bg-transparent text-white border border-[#F1EADD]/50 hover:bg-white/10">How it works</a>
              </div>
              <p className="text-[13px] mt-5 text-[#F1EADD]/80">Prices in Australian dollars. Full price, no sale. Valid for 3 years.</p>
            </div>
            <div className="gv-art rounded-none min-h-[280px] lg:min-h-[520px]" dangerouslySetInnerHTML={TREE} />
          </div>
        </section>

        {/* The deadline strip */}
        <section className="ml-wrap mt-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 border border-line rounded-xl overflow-hidden bg-white">
            {[
              ["Minutes", "Email delivery, any day up to Christmas", false],
              ["27 Dec", "I email them to help them start", true],
              ["3 years", "To use it. They pick the start date.", false],
              ["No post", "Parcel post closes 21 Dec. Email does not.", true],
            ].map(([big, small, red], i) => (
              <div key={String(big)} className={`p-5 lg:p-6 ${i % 2 ? "border-l" : ""} ${i > 1 ? "border-t lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""} border-line`}>
                <b className={`block font-heading text-[22px] lg:text-[26px] ${red ? "gv-red" : "text-ink"}`}>{big}</b>
                <span className="text-[14px] text-mute">{small}</span>
              </div>
            ))}
          </div>
        </section>

        {/* The gifts */}
        <section id="gifts" className="ml-wrap mt-16 lg:mt-24 scroll-mt-24">
          <div className="ml-label"><span>The gifts</span><span className="font-sans font-medium text-mute">Four ways to give it</span></div>
          <h2 className={`${H2} mt-6 max-w-[20ch]`}>Pick how much of me they get.</h2>
          <p className="text-body mt-3 max-w-[56ch]">Same prices as the pricing page. A gift costs what the real thing costs.</p>
          <div className="grid gap-4 mt-8 sm:grid-cols-2 xl:grid-cols-4">
            {CARDS.map(c => (
              <article key={c.id} className={`bg-white border border-line rounded-xl overflow-hidden flex flex-col min-w-0 ${gift === c.id ? "gv-pick" : ""}`}>
                <div className="aspect-[3/2] overflow-hidden bg-[#1E4A36]">
                  {c.pic === "present" ? <div className="gv-art rounded-none h-full" dangerouslySetInnerHTML={PRESENT} /> : null}
                  {c.pic === "tree" ? <div className="gv-art rounded-none h-full" dangerouslySetInnerHTML={TREE} /> : null}
                  {c.pic === "program" ? <img src={programImage(programSlug) ?? "/images/site/pricing-app.svg"} alt="" className="w-full h-full object-cover" loading="lazy" /> : null}
                  {c.pic === "medal" ? <img src="/images/site/pricing-gold.svg" alt="" className="w-full h-full object-cover" loading="lazy" /> : null}
                </div>
                <div className="p-5 flex flex-col gap-2 flex-1">
                  <small className="text-[13px] gv-red font-medium">{c.tag}</small>
                  <h3 className="font-heading font-bold text-[20px]">{c.title}</h3>
                  <p className="font-heading font-bold text-[28px] tracking-[-0.02em] leading-tight">
                    {c.price} <span className="font-sans font-normal text-[14px] text-mute tracking-normal">{c.per}</span>
                  </p>
                  <ul className="list-disc pl-5 text-[14px] text-body grid gap-1">
                    {c.points.map(p => <li key={p}>{p}</li>)}
                  </ul>
                  <button type="button" onClick={() => choose(c.id)} className={`ml-btn mt-auto justify-center ${gift === c.id ? "ml-btn-dark" : ""}`}>
                    {gift === c.id ? "Chosen" : "Give this"}
                  </button>
                </div>
              </article>
            ))}
          </div>
          <p className="ml-small mt-4">Buying for a leadership team? <a href="/corporate-health-performance" className="underline underline-offset-2">Talk to me about team gifts.</a></p>
        </section>

        {/* Buy */}
        <section id="buy" className="ml-wrap mt-16 lg:mt-24 scroll-mt-24">
          <div className="ml-label"><span>Your gift</span><span className="font-sans font-medium text-mute">Two minutes</span></div>
          <div className="grid gap-8 lg:gap-14 mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
            <form onSubmit={pay} className="bg-white border border-line rounded-xl p-6 lg:p-8 min-w-0" noValidate>
              <div className="gv-stripe -mx-6 lg:-mx-8 -mt-6 lg:-mt-8 mb-6 rounded-t-xl overflow-hidden" aria-hidden="true"><i /><i /><i /></div>
              <fieldset>
                <legend className="text-[13px] font-medium text-mute mb-2">Gift</legend>
                <div className="grid grid-cols-2 gap-2">
                  {CARDS.map(c => (
                    <label key={c.id} className={`border rounded-lg px-3 py-2.5 cursor-pointer text-[14px] min-h-[44px] flex flex-col justify-center ${gift === c.id ? "border-ink bg-ink text-ivory" : "border-line bg-white"}`}>
                      <input type="radio" name="gift" value={c.id} checked={gift === c.id} onChange={() => setGift(c.id)} className="sr-only" />
                      <span className="font-medium">{c.title}</span>
                      <span className={gift === c.id ? "text-ivory/75" : "text-mute"}>{c.id === "program" ? PROGRAM_RANGE : c.price}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {gift === "program" ? (
                <>
                  <label htmlFor="gift-program" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">Program</label>
                  <select id="gift-program" value={programSlug} onChange={e => setProgramSlug(e.target.value)} className="ml-input w-full">
                    {GIFT_PROGRAMS.map(p => <option key={p.slug} value={p.slug}>{p.name}, {p.weeks} weeks, ${p.price}</option>)}
                  </select>
                </>
              ) : null}
              <label htmlFor="gift-to" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">Their first name</label>
              <input id="gift-to" value={recipientName} onChange={e => setRecipientName(e.target.value)} maxLength={120} autoComplete="off" className="ml-input w-full" placeholder="Sarah" />
              <label htmlFor="gift-email" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">Their email</label>
              <input id="gift-email" type="email" value={recipientEmail} onChange={e => setRecipientEmail(e.target.value)} maxLength={320} autoComplete="off" className="ml-input w-full" placeholder="sarah@email.com" />
              <p className="ml-small mt-1.5">I email them on 27 December, after the presents are open, to help them start. Nothing goes to them before Christmas.</p>
              <label htmlFor="gift-from" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">From</label>
              <input id="gift-from" value={buyerName} onChange={e => setBuyerName(e.target.value)} maxLength={120} autoComplete="name" className="ml-input w-full" placeholder="Your name" />
              <label htmlFor="gift-note" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">A note on the voucher <span className="font-normal">(optional)</span></label>
              <textarea id="gift-note" value={message} onChange={e => setMessage(e.target.value)} maxLength={300} rows={3} className="ml-input w-full min-h-[84px]" placeholder={'No more "I\'ll start in January." This time you have a plan.'} />
              <label className="flex gap-3 items-start mt-4 text-[14px] cursor-pointer">
                <input type="checkbox" checked={sendChristmas} onChange={e => setSendChristmas(e.target.checked)} className="w-5 h-5 mt-0.5 accent-[#C8102E] shrink-0" />
                <span>Also email them the voucher on Christmas morning. For people you won't see on the day.</span>
              </label>
              <div className="flex justify-between items-baseline border-t border-line mt-6 pt-4">
                <span className="text-body">Total, AUD</span>
                <b className="font-heading text-[28px]">{price ? money(price) : ""}</b>
              </div>
              <button type="submit" disabled={checkout.isPending} className="ml-btn ml-btn-dark w-full mt-3 justify-center">
                {checkout.isPending ? (<><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Opening payment</>) : (<>Pay with card <ArrowRight className="w-4 h-4" aria-hidden="true" /></>)}
              </button>
              {error ? (
                <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert"><AlertCircle className="w-4 h-4 shrink-0 gv-red" aria-hidden="true" /> {error}</p>
              ) : null}
              <p className="ml-small mt-3">Paid once through Stripe. Your receipt and the voucher come to the email you use there.</p>
            </form>
            <div className="min-w-0 lg:sticky lg:top-8">
              <VoucherPreview gift={gift} programSlug={programSlug} recipientName={recipientName || "Sarah"} buyerName={buyerName || null} message={message || null} validUntil={validUntil} />
              <p className="ml-small mt-3">Your voucher, as you type. Two A5 pages: this front, and the steps to activate it on the back.</p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="ml-wrap mt-16 lg:mt-24 scroll-mt-24">
          <div className="ml-label"><span>How it works</span><span className="font-sans font-medium text-mute">Three steps</span></div>
          <h2 className={`${H2} mt-6`}>Two minutes for you. A year for them.</h2>
          <ol className="grid gap-6 mt-8 md:grid-cols-3 border-t border-line">
            {[
              ["Choose the gift", "Pick one of the four. Add their name, their email and a note."],
              ["Print the voucher", "It lands in your inbox in minutes. Fold it into a card, or tick the box and it goes to them on Christmas morning."],
              ["I take it from there", "On 27 December I email them to say hello and walk them through starting."],
            ].map(([h, t], i) => (
              <li key={h} className="pt-5">
                <b className="block font-heading text-[44px] leading-none gv-red">{i + 1}</b>
                <h3 className="font-heading font-bold text-[18px] mt-3">{h}</h3>
                <p className="text-body mt-1.5">{t}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Activate */}
        <section id="activate" className="ml-wrap mt-16 lg:mt-24 scroll-mt-24">
          <div className="gv-pine rounded-xl p-7 sm:p-10 lg:p-14 relative overflow-hidden">
            <div className="absolute right-6 top-6 opacity-90" dangerouslySetInnerHTML={BIG_STAR} aria-hidden="true" />
            <p className="text-[14px] font-medium text-[#FFC20E]">Got a voucher?</p>
            <h2 className={`${H2} text-white mt-3`}>Activate it in three steps.</h2>
            <ol className="grid gap-6 mt-8 md:grid-cols-3">
              {GIFT_STEPS.map((s, i) => (
                <li key={s.h}>
                  <b className="block font-heading text-[40px] leading-none text-[#FFC20E]">{i + 1}</b>
                  <h3 className="font-heading font-bold text-[18px] text-white mt-3">{s.h}</h3>
                  <p className="mt-1.5 text-[#F1EADD]">{s.t}</p>
                </li>
              ))}
            </ol>
            <a href="/redeem" className="ml-btn gv-gold-btn mt-8">Activate my voucher <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
          </div>
        </section>

        {/* FAQ */}
        <section className="ml-wrap mt-16 lg:mt-24">
          <div className="ml-label"><span>Questions</span><span className="font-sans font-medium text-mute">Before you buy</span></div>
          <div className="mt-4">
            {FAQ.map(([q, a]) => (
              <details key={q} className="border-t border-line py-4 group">
                <summary className="cursor-pointer font-medium text-ink text-[17px] min-h-[28px]">{q}</summary>
                <p className="text-body mt-2 max-w-[70ch]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* Last call, on holly red */}
        <section className="ml-wrap mt-16 lg:mt-24 mb-16">
          <div className="gv-holly rounded-xl p-7 sm:p-10 lg:p-14">
            <h2 className={`${H2} text-white max-w-[24ch]`}>{days ? `Christmas is in ${days} ${days === 1 ? "day" : "days"}. ` : ""}Email is still open.</h2>
            <p className="mt-3 text-white/90 max-w-[52ch]">Buy it on Christmas Eve and it is still in your inbox in minutes.</p>
            <a href="#gifts" className="ml-btn gv-gold-btn mt-6">Choose a gift <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
