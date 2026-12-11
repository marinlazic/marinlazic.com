// /members: the member page for people on the Basic plan.
// Signed out: a box that emails a sign in link. Signed in: every program as a
// PDF, sorted by section, and the subscription details with a cancel button.
// Arriving from Stripe (?session_id=...) confirms the payment and signs in.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { MemberProgram } from "@/components/members/MemberProgram";
import { Navigation } from "./InformationPage";
import { SiteFooter } from "@/components/site/SiteFooter";

function Label({ children, right }: { children: React.ReactNode; right?: React.ReactNode }) {
  return (
    <div className="ml-label">
      <span>{children}</span>
      {right ? <span className="font-sans font-medium text-mute">{right}</span> : null}
    </div>
  );
}

function niceDate(d: Date | string | null | undefined) {
  if (!d) return "";
  return new Date(d).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" });
}

function SignIn({ expired }: { expired: boolean }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const request = trpc.members.requestLink.useMutation({
    onSuccess: () => setSent(true),
    onError: err => setError(err.message || "Something went wrong. Please try again."),
  });

  function send(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    request.mutate({ email: email.trim() });
  }

  return (
    <div className="mt-7 lg:mt-11 grid gap-7 lg:gap-[72px] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] items-start">
      <div className="min-w-0">
        <h1 className="ml-h2">Sign in to your program.</h1>
        <p className="ml-lede mt-4 max-w-[520px]">
          No password. Enter the email you subscribed with and I will send you a link that signs you in.
        </p>
        {expired ? (
          <p className="mt-4 text-[15px] text-ink font-medium" role="status">
            That link has expired. Ask for a new one.
          </p>
        ) : null}
      </div>
      <div className="bg-oat rounded-xl p-5 lg:p-8 min-w-0">
        {sent ? (
          <div className="flex items-start gap-4 py-4">
            <CheckCircle className="w-6 h-6 text-ink shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-heading font-semibold text-xl mb-2">Check your email.</h2>
              <p className="text-body leading-relaxed">
                If that address has a subscription, the link is on its way. It works for 30 minutes.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={send}>
            <label htmlFor="member-email" className="block text-[13px] font-medium text-mute mb-1.5">
              Email
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="member-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="ml-input sm:flex-1"
              />
              <button type="submit" disabled={request.isPending} className="ml-btn ml-btn-dark">
                {request.isPending ? "Sending" : "Send my link"}
              </button>
            </div>
            {error ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> {error}
              </p>
            ) : null}
            <p className="ml-small mt-4">
              Not a member yet?{" "}
              <a href="/pricing#basic" className="font-medium text-ink underline underline-offset-2">
                See Basic
              </a>
              .
            </p>
          </form>
        )}
      </div>
    </div>
  );
}

type MemberInfo = {
  email: string;
  status: string;
  currentPeriodEnd: Date | string | null;
  cancelAtPeriodEnd: boolean;
  guaranteeEndsAt: Date | string | null;
};

// The subscription box: next payment, cancel, and the 14 day money-back guarantee.
function Subscription({ member }: { member: MemberInfo }) {
  const { track } = useAnalytics();
  const utils = trpc.useUtils();
  const [leaving, setLeaving] = useState<null | "cancel" | "refund">(null);
  const [reason, setReason] = useState("");
  const [refunded, setRefunded] = useState(false);
  const setCancel = trpc.members.setCancel.useMutation({
    onSuccess: () => {
      setLeaving(null);
      utils.members.me.invalidate();
    },
  });
  const refund = trpc.members.refund.useMutation({
    onSuccess: () => {
      setRefunded(true);
      track("cta_click", { button: "member_refund_done" });
    },
  });
  const failed = setCancel.error || refund.error;

  if (refunded) {
    return (
      <div className="bg-oat rounded-xl p-6 lg:p-8 mt-7 max-w-[640px]">
        <h2 className="font-heading font-bold text-[22px]">Your money is on its way back.</h2>
        <p className="text-body mt-3 leading-relaxed">
          The refund is done and your subscription has ended. Banks take 5 to 10 days to show it. Thanks for giving it a go.
        </p>
        <button type="button" onClick={() => utils.members.me.invalidate()} className="ml-btn mt-5">
          OK
        </button>
      </div>
    );
  }

  return (
    <div className="bg-oat rounded-xl p-6 lg:p-8 mt-7 max-w-[640px]">
      <div className="ml-row border-t-0 pt-0">
        <span>Email</span>
        <span>{member.email}</span>
      </div>
      <div className="ml-row">
        <span>{member.cancelAtPeriodEnd ? "Ends on" : "Next payment"}</span>
        <span>{niceDate(member.currentPeriodEnd) || "Monthly"}</span>
      </div>
      {member.guaranteeEndsAt ? (
        <div className="ml-row">
          <span>Money-back guarantee</span>
          <span>Until {niceDate(member.guaranteeEndsAt)}</span>
        </div>
      ) : null}
      {member.status === "past_due" ? (
        <p className="mt-3 text-[15px] text-ink">
          Your last payment did not go through. Stripe will try the card again. Email me if you need to change the card.
        </p>
      ) : null}

      {leaving ? (
        <div className="mt-5">
          <label htmlFor="leave-reason" className="block text-[15px] font-medium mb-2">
            {leaving === "refund" ? "Before you go: what did not work for you? (optional)" : "Why are you leaving? (optional)"}
          </label>
          <textarea
            id="leave-reason"
            value={reason}
            onChange={e => setReason(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="One line helps me make it better"
            className="ml-input w-full h-auto py-3"
          />
          <div className="flex flex-wrap gap-2 mt-3">
            {leaving === "refund" ? (
              <button
                type="button"
                disabled={refund.isPending}
                onClick={() => {
                  track("cta_click", { button: "member_refund" });
                  refund.mutate({ reason });
                }}
                className="ml-btn ml-btn-dark"
              >
                {refund.isPending ? "Refunding" : "Refund me and end my subscription"}
              </button>
            ) : (
              <button
                type="button"
                disabled={setCancel.isPending}
                onClick={() => {
                  track("cta_click", { button: "member_cancel" });
                  setCancel.mutate({ cancel: true, reason });
                }}
                className="ml-btn ml-btn-dark"
              >
                {setCancel.isPending ? "Cancelling" : "Confirm cancel"}
              </button>
            )}
            <button type="button" onClick={() => setLeaving(null)} className="ml-btn">
              Keep my subscription
            </button>
          </div>
          <p className="ml-small mt-3">
            {leaving === "refund"
              ? "You get your first payment back in full and your member page closes now."
              : "You will not be charged again. Your member page and program stay open until the end of the time you paid for."}
          </p>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2 mt-5">
            {member.cancelAtPeriodEnd ? (
              <button type="button" disabled={setCancel.isPending} onClick={() => setCancel.mutate({ cancel: false })} className="ml-btn ml-btn-dark">
                Keep my subscription
              </button>
            ) : (
              <button type="button" onClick={() => setLeaving("cancel")} className="ml-btn">
                Cancel subscription
              </button>
            )}
            {member.guaranteeEndsAt ? (
              <button type="button" onClick={() => setLeaving("refund")} className="ml-btn">
                Refund me
              </button>
            ) : null}
          </div>
          <p className="ml-small mt-4">
            {member.cancelAtPeriodEnd
              ? "You will not be charged again. Your member page stays open until the date above."
              : member.guaranteeEndsAt
                ? `Cancel any time. Not for you? Press Refund me before ${niceDate(member.guaranteeEndsAt)} and you get your first payment back.`
                : "Cancel any time. You keep your member page until the end of the time you paid for."}
          </p>
        </>
      )}
      {failed ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert">
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> That did not work. Email marin@marinlazic.coach and I
          will sort it.
        </p>
      ) : null}
    </div>
  );
}

export default function Members() {
  const { track } = useAnalytics();
  const utils = trpc.useUtils();
  const me = trpc.members.me.useQuery(undefined, { retry: false });
  const [welcome, setWelcome] = useState(false);
  const [confirmFailed, setConfirmFailed] = useState(false);
  const [expired, setExpired] = useState(false);
  const started = useRef(false);

  const confirm = trpc.members.confirm.useMutation({
    onSuccess: r => {
      if (r.ok) {
        setWelcome(true);
        track("purchase_completed", { product: "basic-subscription" });
        utils.members.me.invalidate();
      } else setConfirmFailed(true);
      window.history.replaceState(null, "", "/members");
    },
    onError: () => {
      setConfirmFailed(true);
      window.history.replaceState(null, "", "/members");
    },
  });
  const signOut = trpc.members.signOut.useMutation({ onSuccess: () => utils.members.me.invalidate() });

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get("session_id");
    if (sessionId) confirm.mutate({ sessionId });
    if (params.get("link") === "expired") setExpired(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const member = me.data;
  const busy = me.isLoading || confirm.isPending;

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-ink">
      <Navigation />
      <main className="flex-1 ml-wrap pt-10 pb-2">
        <Label right={member ? member.email : "Basic"}>Members</Label>

        {busy ? (
          <p className="mt-11 flex items-center gap-3 text-body" role="status">
            <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> {confirm.isPending ? "Confirming your payment" : "Loading"}
          </p>
        ) : !member ? (
          <>
            {confirmFailed ? (
              <p className="mt-7 flex items-start gap-2 text-[15px] text-ink" role="alert">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
                I could not confirm that payment yet. If you paid, your sign in link is in your email. Or enter your
                email below.
              </p>
            ) : null}
            <SignIn expired={expired} />
          </>
        ) : !member.access ? (
          <div className="mt-7 lg:mt-11 max-w-[640px]">
            <h1 className="ml-h2">Your subscription has ended.</h1>
            <p className="ml-lede mt-4">
              Start it again and your programs will be here when you come back.
            </p>
            <div className="flex flex-wrap gap-2 mt-6">
              <a href="/pricing#basic" className="ml-btn ml-btn-dark">
                See Basic <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </a>
              <button type="button" onClick={() => signOut.mutate()} className="ml-btn">
                Sign out
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-end gap-x-16 gap-y-5 mt-7 lg:mt-11">
              <h1 className="flex-[5_1_420px] min-w-0 font-heading font-bold tracking-[-0.02em] leading-[1.06] text-[clamp(36px,5vw,72px)] text-balance">
                {member.programs?.current ? "Your program." : welcome ? "You are in. Now your program." : "Your program."}
              </h1>
              <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
                A 4 week program built from your answers, as a PDF. Print it or keep it on your phone, and write your
                loads on it. A new one every 4 weeks.
              </p>
            </div>

            {member.programs ? <MemberProgram summary={member.programs} /> : null}

            <section aria-label="Your subscription" className="mt-14 lg:mt-[88px]">
              <Label right="Basic">Your subscription</Label>
              <Subscription member={member} />
            </section>
          </>
        )}
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
