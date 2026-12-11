import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WordHero, PAGE_WORDS } from "@/components/site/WordHero";
import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { CheckCircle, Loader2 } from "lucide-react";

import { ConsentNote } from "@/components/ConsentNote";
export default function Waitlist() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState("");

  const joinWaitlist = trpc.leads.submit.useMutation();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (!email.trim() || !name.trim()) {
      setError("Name and email are required.");
      return;
    }

    try {
      await joinWaitlist.mutateAsync({
        name: name.trim(),
        email: email.trim(),
        source: "waitlist",
      });
      setSubmitted(true);
    } catch {
      setError("Something went wrong. Try again.");
    }
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-ivory flex flex-col">
        <SiteNav />
        <main className="flex-1 flex items-center justify-center px-5 py-16">
          <div className="max-w-lg w-full text-center">
            <CheckCircle className="w-16 h-16 text-black mx-auto mb-8" />
            <WordHero {...PAGE_WORDS["/waitlist"]} def="You are on the list." />
            <p className="text-base text-mute leading-relaxed mb-8">
              Your interest has been recorded. Pricing, dates, availability and
              inclusions will be confirmed before enrolment.
            </p>
            <a
              href="/"
              className="inline-flex items-center px-8 py-4 text-[15px] font-medium text-ink hover:text-black transition-colors bg-stone rounded-lg hover:bg-[#D9D5C9]"
            >
              Back to Site
            </a>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-ivory flex flex-col">
      <SiteNav />

      <main className="flex-1 flex items-center justify-center px-5 py-12 sm:py-16">
        <div className="max-w-2xl w-full">
          <WordHero {...PAGE_WORDS["/waitlist"]} def="Join the Waitlist." />
          <p className="text-base text-mute leading-relaxed mb-10 max-w-xl">
            Register interest in future structured training programmes. Joining
            the waitlist does not enrol you or take payment. Details and
            availability are not yet confirmed.
          </p>

          <div className="space-y-6 mb-10">
            <div>
              <h2 className="text-[13px] text-mute font-medium mb-3">
                What the program is
              </h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    The intended focus is strength and aerobic conditioning with
                    a manageable training plan.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    Sleep and recovery habits can support the training plan.
                    Final inclusions will be confirmed before enrolment.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    Training should fit your available time, starting fitness
                    and individual context.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <h2 className="text-[13px] text-mute font-medium mb-3">
                What the waitlist gets you
              </h2>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    An email update if a programme becomes available.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    Pricing, dates and delivery details before you decide.
                  </p>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-1.5 h-1.5 bg-ink rounded-full mt-2 shrink-0" />
                  <p className="text-sm text-body leading-relaxed">
                    Registering interest is not a purchase or a commitment to
                    join.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-[13px] text-mute font-medium mb-2">
                Name
              </label>
              <input
                type="text"
                value={name}
                onChange={e => setName(e.target.value)}
                placeholder="Your name"
                className="w-full border border-[#C9C6BA] px-5 py-4 text-sm focus:outline-none focus:border-black transition-colors bg-transparent placeholder:text-[#8A887F]"
              />
            </div>
            <div>
              <label className="block text-[13px] text-mute font-medium mb-2">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="your@email.com"
                className="w-full border border-[#C9C6BA] px-5 py-4 text-sm focus:outline-none focus:border-black transition-colors bg-transparent placeholder:text-[#8A887F]"
              />
            </div>
            {error && <p className="text-red-600 text-xs">{error}</p>}
            <button
              type="submit"
              disabled={joinWaitlist.isPending}
              className="w-full bg-ink text-ivory rounded-lg hover:bg-[#3D3D3A] text-[15px] font-medium py-4 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {joinWaitlist.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                "Join the Waitlist"
              )}
            </button>
            <ConsentNote />
          </form>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
