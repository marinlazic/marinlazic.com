// /gift/thanks: back from Stripe after buying a gift voucher. Saves the gift
// (if the webhook has not yet), shows the voucher and the download link.
import { useEffect, useState } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";
import { VoucherPreview } from "@/components/gift/Voucher";
import { starSvg } from "@shared/giftArt";

const STAR = { __html: starSvg(18) };

export default function GiftThanks() {
  const confirm = trpc.gifts.confirm.useMutation();
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("session_id");
    if (id) confirm.mutate({ sessionId: id });
    else setMissing(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const g = confirm.data && confirm.data.ok ? confirm.data : null;
  const first = g ? g.recipientName.trim().split(/\s+/)[0] : "";

  return (
    <div className="min-h-screen bg-ivory text-ink flex flex-col">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-16">
        <div className="gv-stripe rounded overflow-hidden" aria-hidden="true"><i /><i /><i /></div>
        {g ? (
          <div className="grid gap-10 lg:gap-14 mt-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] items-start">
            <div className="min-w-0">
              <p className="flex items-center gap-2 text-[14px] font-medium gv-red"><span dangerouslySetInnerHTML={STAR} /> Thank you</p>
              <h1 className="font-heading font-bold tracking-[-0.03em] leading-[1.04] text-[clamp(36px,5vw,64px)] mt-3">{first}'s gift is ready.</h1>
              <p className="ml-lede mt-5 max-w-[46ch]">The voucher is on its way to {g.buyerEmail}. You can also download it now. Print both pages: the front, and the steps to activate it on the back.</p>
              <a href={g.pdfUrl} className="ml-btn ml-btn-dark mt-6" target="_blank" rel="noreferrer">Download the voucher <ArrowRight className="w-4 h-4" aria-hidden="true" /></a>
              <div className="bg-white border border-line rounded-xl p-6 mt-8">
                <h2 className="font-heading font-bold text-[18px]">What happens next</h2>
                <ol className="mt-3 grid gap-3 text-body">
                  <li><b className="text-ink">25 December.</b> {g.sendChristmas ? `${first} also gets the voucher by email in the morning.` : `You give ${first} the voucher.`}</li>
                  <li><b className="text-ink">{g.welcomeDate}.</b> I email {first} at {g.recipientEmail} to say hello and help them activate it.</li>
                  <li><b className="text-ink">From there,</b> I look after them.</li>
                </ol>
                <p className="ml-small mt-4">Wrong email, or want me to wait? Reply to the email with your voucher. It comes to me.</p>
              </div>
            </div>
            <div className="min-w-0">
              <VoucherPreview gift={g.gift} programSlug={g.programSlug} recipientName={g.recipientName} buyerName={g.buyerName} message={g.message} code={g.code} validUntil={g.validUntil} />
              <p className="ml-small mt-3">Code {g.code}. Valid until {g.validUntil}.</p>
            </div>
          </div>
        ) : missing || (confirm.data && !confirm.data.ok) || confirm.isError ? (
          <div className="mt-10 max-w-[60ch]">
            <h1 className="font-heading font-bold text-[clamp(32px,4vw,52px)] leading-[1.05]">Your payment is being checked.</h1>
            <p className="ml-lede mt-4">If you paid, your voucher arrives by email in a few minutes. If it doesn't, reply to the Stripe receipt and I will sort it out.</p>
            <a href="/gift" className="ml-btn mt-6">Back to gifts</a>
          </div>
        ) : (
          <p className="mt-16 flex items-center gap-3 text-body"><Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Making your voucher</p>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
