// /members: the library for people who pay for the paper programs.
// Signed out: a box that emails a sign in link. Signed in: every program as a
// PDF, sorted by section, and the subscription details with a cancel button.
// Arriving from Stripe (?session_id=...) confirms the payment and signs in.
import { useEffect, useRef, useState } from "react";
import { ArrowRight, CheckCircle, AlertCircle, Download, Loader2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useAnalytics } from "@/hooks/useAnalytics";
import { SECTIONS } from "@shared/programs";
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
        <h1 className="ml-h2">Sign in to your programs.</h1>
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
              <a href="/pricing#paper" className="font-medium text-ink underline underline-offset-2">
                See programs on paper
              </a>
              .
            </p>
          </form>
        )}
      </div>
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
        track("purchase_completed", { product: "paper-subscription" });
        utils.members.me.invalidate();
      } else setConfirmFailed(true);
      window.history.replaceState(null, "", "/members");
    },
    onError: () => {
      setConfirmFailed(true);
      window.history.replaceState(null, "", "/members");
    },
  });
  const setCancel = trpc.members.setCancel.useMutation({ onSuccess: () => utils.members.me.invalidate() });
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
        <Label right={member ? member.email : "Programs on paper"}>Members</Label>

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
              Start it again to open the library. Your programs will be here when you come back.
            </p>
            <div className="flex flex-wrap gap-2 mt-6">
              <a href="/pricing#paper" className="ml-btn ml-btn-dark">
                See programs on paper <ArrowRight className="w-4 h-4" aria-hidden="true" />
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
                {welcome ? "You are in. Pick a program." : "Your programs."}
              </h1>
              <p className="ml-lede flex-[4_1_340px] min-w-0 max-w-[460px]">
                Every program I write, as a PDF. Pick one, print it or keep it on your phone, and write your loads on
                it.
              </p>
            </div>

            {SECTIONS.map(section => {
              const list = member.programs.filter(p => p.section === section.id);
              if (!list.length) return null;
              return (
                <section key={section.id} aria-label={section.title} className="mt-12 lg:mt-16">
                  <Label right={`${list.length} ${list.length === 1 ? "program" : "programs"}`}>{section.title}</Label>
                  <ul>
                    {list.map(p => (
                      <li key={p.slug} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4 border-b border-line">
                        <div className="min-w-0 flex-[1_1_320px]">
                          <p className="font-heading font-bold text-[19px] leading-tight tracking-[-0.01em]">{p.name}</p>
                          <p className="ml-small mt-1">{p.line}</p>
                        </div>
                        {p.ready ? (
                          <a
                            href={`/api/members/programs/${p.slug}/pdf`}
                            onClick={() => track("cta_click", { button: `member_pdf_${p.slug}` })}
                            className="ml-btn ml-btn-dark"
                          >
                            Download PDF <Download className="w-4 h-4" aria-hidden="true" />
                          </a>
                        ) : (
                          <span className="ml-tag">PDF coming</span>
                        )}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}

            <section aria-label="Your subscription" className="mt-14 lg:mt-[88px]">
              <Label right="Programs on paper">Your subscription</Label>
              <div className="bg-oat rounded-xl p-6 lg:p-8 mt-7 max-w-[640px]">
                <div className="ml-row border-t-0 pt-0">
                  <span>Email</span>
                  <span>{member.email}</span>
                </div>
                <div className="ml-row">
                  <span>{member.cancelAtPeriodEnd ? "Ends on" : "Next payment"}</span>
                  <span>{niceDate(member.currentPeriodEnd) || "Monthly"}</span>
                </div>
                {member.status === "past_due" ? (
                  <p className="mt-3 text-[15px] text-ink">
                    Your last payment did not go through. Stripe will try the card again. Email me if you need to
                    change the card.
                  </p>
                ) : null}
                <div className="flex flex-wrap gap-2 mt-5">
                  {member.cancelAtPeriodEnd ? (
                    <button type="button" disabled={setCancel.isPending} onClick={() => setCancel.mutate({ cancel: false })} className="ml-btn ml-btn-dark">
                      Keep my subscription
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={setCancel.isPending}
                      onClick={() => {
                        track("cta_click", { button: "member_cancel" });
                        setCancel.mutate({ cancel: true });
                      }}
                      className="ml-btn"
                    >
                      Cancel subscription
                    </button>
                  )}
                  <button type="button" onClick={() => signOut.mutate()} className="ml-btn">
                    Sign out
                  </button>
                </div>
                <p className="ml-small mt-4">
                  {member.cancelAtPeriodEnd
                    ? "You will not be charged again. The library stays open until the date above."
                    : "Cancel any time. You keep the library until the end of the month you paid for."}
                </p>
                {setCancel.error ? (
                  <p className="mt-3 flex items-center gap-2 text-sm text-ink" role="alert">
                    <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" /> That did not work. Email
                    marin@marinlazic.coach and I will sort it.
                  </p>
                ) : null}
              </div>
            </section>
          </>
        )}
      </main>
      <SiteFooter className="mt-[72px] lg:mt-24" />
    </div>
  );
}
