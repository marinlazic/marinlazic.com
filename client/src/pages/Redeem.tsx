// /redeem: activate a gift voucher. The QR on the voucher opens this page
// with ?code= filled in. Basic and coaching go on to a Stripe page that asks
// for no card; a program gift is handed to Marin, who sends the Bridge link.
import { useEffect, useState } from "react";
import { ArrowRight, AlertCircle, CheckCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";
import { GIFT_STEPS, normaliseGiftCode } from "@shared/gifts";
import { presentSvg } from "@shared/giftArt";

const PRESENT = { __html: presentSvg() };

export default function Redeem() {
  const { track } = useAnalytics();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);
  useEffect(() => {
    const c = new URLSearchParams(window.location.search).get("code");
    if (c) setCode(c);
  }, []);
  const clean = normaliseGiftCode(code);
  const lookup = trpc.gifts.lookup.useQuery({ code: clean }, { enabled: /^ML-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(clean), retry: false });
  const redeem = trpc.gifts.redeem.useMutation({
    onSuccess: r => {
      if (!r.ok) return setError(r.reason);
      if (r.next === "checkout") window.location.href = r.url;
      else setDone(r.programName);
    },
    onError: () => setError("Something went wrong. Try again in a minute."),
  });
  const g = lookup.data;

  function go(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Please enter a valid email address.");
    track("cta_click", { button: "gift_redeem" });
    redeem.mutate({ code: clean, email: email.trim() });
  }

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-16">
        <div className="ml-label"><span>Gift voucher</span><span className="font-sans font-medium text-mute">Activate</span></div>
        <div className="grid gap-10 lg:gap-14 mt-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] items-start">
          <div className="min-w-0">
            <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.04] text-[clamp(36px,5vw,64px)]">Activate your gift.</h1>
            {done ? (
              <div className="bg-white border border-line rounded-xl p-6 mt-8">
                <p className="flex items-center gap-2 font-heading font-bold text-[20px]"><CheckCircle className="w-5 h-5 gv-red" aria-hidden="true" /> You're in.</p>
                <p className="text-body mt-3">Your gift is activated: {done}. I will email you the link to the program in the Bridge app within one business day.</p>
              </div>
            ) : (
              <form onSubmit={go} className="bg-white border border-line rounded-xl p-6 lg:p-8 mt-8" noValidate>
                <div className="gv-stripe -mx-6 lg:-mx-8 -mt-6 lg:-mt-8 mb-6 rounded-t-xl overflow-hidden" aria-hidden="true"><i /><i /><i /></div>
                <label htmlFor="r-code" className="block text-[13px] font-medium text-mute mb-1.5">Voucher code</label>
                <input id="r-code" value={code} onChange={e => setCode(e.target.value)} placeholder="ML-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" className="ml-input w-full tracking-[0.06em]" />
                {g ? (
                  <p className={`text-[14px] mt-2 ${g.expired || g.redeemed || g.refunded ? "text-ink" : "text-body"}`}>
                    {g.redeemed ? "This code has already been activated." : g.refunded ? "This gift was refunded." : g.expired ? `This code ran out on ${g.validUntil}.` : `${g.title}, for ${g.recipientName}${g.buyerName ? `, from ${g.buyerName}` : ""}. Valid until ${g.validUntil}.`}
                  </p>
                ) : lookup.isFetched && lookup.data === null ? (
                  <p className="text-[14px] mt-2 text-ink">I can't find that code. Check it against the voucher.</p>
                ) : null}
                <label htmlFor="r-email" className="block text-[13px] font-medium text-mute mt-4 mb-1.5">Your email</label>
                <input id="r-email" type="email" value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="your@email.com" className="ml-input w-full" />
                <button type="submit" disabled={redeem.isPending} className="ml-btn ml-btn-dark w-full mt-5 justify-center">
                  {redeem.isPending ? (<><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Activating</>) : (<>Activate <ArrowRight className="w-4 h-4" aria-hidden="true" /></>)}
                </button>
                {error ? <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert"><AlertCircle className="w-4 h-4 shrink-0 gv-red" aria-hidden="true" /> {error}</p> : null}
                <p className="ml-small mt-4">Basic and coaching: the next page is Stripe. It asks for no card and charges nothing. Your gift runs for the months it covers, then stops by itself.</p>
              </form>
            )}
            <ol className="grid gap-4 mt-10">
              {GIFT_STEPS.map((s, i) => (
                <li key={s.h} className="grid grid-cols-[44px_minmax(0,1fr)] border-t border-line pt-4">
                  <b className="font-heading text-[28px] leading-none gv-red">{i + 1}</b>
                  <span><b className="font-heading text-ink">{s.h}</b><br /><span className="text-body">{s.t}</span></span>
                </li>
              ))}
            </ol>
          </div>
          <div className="gv-art aspect-[4/3] min-w-0" dangerouslySetInnerHTML={PRESENT} />
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
