// "Which fits you?" on the assessment results page. All four ways to train,
// with prices, the best fit for their answers marked, and their pick saved
// on the lead so Marin knows who is ready and for what.
import { useState } from "react";
import { useAppSeatsLine } from "@/hooks/useAppSeats";
import { ArrowRight, Check } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { OFFERS, COACHING_FIRST_TOTAL, type OfferId } from "@/data/pricing";
import type { PlanPick } from "@shared/planPick";

const LINES: Record<OfferId, { line: string; cta: string }> = {
  basic: { line: "A 4 week program built from your answers. A new one every 4 weeks. Log your sessions online.", cta: "Start Basic" },
  app: { line: "My programs in the Bridge app, with a video for every exercise. Opens soon.", cta: "Put me on the list" },
  coaching: { line: `I build the plan around your calendar and write every block. 3 month minimum, ${COACHING_FIRST_TOTAL} to start.`, cta: "Apply for coaching" },
  enterprise: { line: "One program for a leadership or sports team, with a team report.", cta: "Talk to me" },
};

export function PlanPicker({
  best,
  reportToken,
  email,
  applyHref,
  onApply,
}: {
  best: OfferId;
  reportToken: string | null;
  email: string;
  applyHref: string;
  onApply: () => void;
}) {
  const { track } = useAnalytics();
  const [picked, setPicked] = useState<PlanPick | null>(null);
  const seats = useAppSeatsLine();
  const pick = trpc.assessment.pickPlan.useMutation();
  const checkout = trpc.members.checkout.useMutation({
    onSuccess: r => {
      if (r.url) window.location.href = r.url;
    },
  });

  const choose = async (p: PlanPick) => {
    setPicked(p);
    track("cta_click", { button: `results_pick_${p}` });
    if (reportToken) await pick.mutateAsync({ reportToken, plan: p }).catch(() => undefined);
    if (p === "basic") checkout.mutate({ interval: "month", email: email || undefined });
    else if (p === "coaching") {
      onApply();
      window.location.href = applyHref;
    } else if (p === "enterprise") window.location.href = "/?enquiry=corporate#contact";
  };

  const order: OfferId[] = [best, ...(["basic", "app", "coaching", "enterprise"] as OfferId[]).filter(id => id !== best)];

  return (
    <section aria-label="Which fits you?" className="mb-10">
      <h3 className="text-[13px] text-mute font-medium mb-3">Which fits you?</h3>
      <p className="text-base text-body leading-relaxed mb-6 max-w-2xl">Four ways to train with me. Prices in Australian dollars. Pick one and I will see it.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        {order.map(id => {
          const o = OFFERS.find(x => x.id === id)!;
          const isBest = id === best;
          const isPicked = picked === id;
          return (
            <div key={id} className={`rounded-xl p-5 lg:p-6 flex flex-col ${isBest ? "bg-ink text-ivory" : "bg-oat text-ink"}`}>
              <div className="flex items-center justify-between gap-3 mb-2">
                <p className={`text-[13px] font-medium ${isBest ? "text-ivory/70" : "text-mute"}`}>{o.title}</p>
                {isBest && <span className="text-[12px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5">Best fit for your answers</span>}
              </div>
              <p className="font-heading font-bold text-[30px] leading-none tracking-[-0.02em]">
                {o.price}
                {o.period && <span className={`text-[15px] font-normal ml-1.5 ${isBest ? "text-ivory/70" : "text-mute"}`}>{o.period}</span>}
              </p>
              {id === "app" && seats && (
                <p className="mt-2"><span className="text-[12px] font-semibold rounded-full bg-[#FFC20E] text-ink px-2.5 py-0.5">{seats}</span></p>
              )}
              <p className={`text-[15px] leading-normal mt-3 flex-1 ${isBest ? "text-ivory/85" : "text-body"}`}>{LINES[id].line}</p>
              <button
                type="button"
                disabled={pick.isPending || checkout.isPending}
                onClick={() => choose(id)}
                className={`inline-flex self-start items-center gap-2 rounded-lg px-5 py-3 min-h-[44px] text-[15px] font-medium transition-colors mt-5 disabled:opacity-60 ${isBest ? "bg-[#FFC20E] text-ink hover:bg-[#F2B700]" : "bg-stone text-ink hover:bg-[#D9D5C9]"}`}
              >
                {isPicked && id === "app" ? (
                  <>
                    <Check className="w-4 h-4" /> You are on the list
                  </>
                ) : isPicked && id === "basic" && checkout.isPending ? (
                  "Opening checkout..."
                ) : (
                  <>
                    {LINES[id].cta} <ArrowRight className="w-3 h-3" />
                  </>
                )}
              </button>
              {isPicked && id === "app" && <p className={`text-[13px] mt-2 ${isBest ? "text-ivory/70" : "text-mute"}`}>I will email you when it opens.</p>}
              {isPicked && id === "basic" && checkout.isError && <p className="text-[13px] mt-2 text-[#B42318]">The checkout did not open. Try again in a moment.</p>}
            </div>
          );
        })}
      </div>
      <p className="text-[13px] text-mute mt-4">
        {picked === "unsure" ? (
          "Noted. The options below are a good place to start."
        ) : (
          <button type="button" onClick={() => choose("unsure")} className="underline underline-offset-2 hover:text-ink">
            Not sure yet
          </button>
        )}
        {" · "}
        <a href="/pricing#the-four" className="underline underline-offset-2 hover:text-ink">
          Compare them side by side
        </a>
      </p>
    </section>
  );
}

