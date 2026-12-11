import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WordHero, PAGE_WORDS } from "@/components/site/WordHero";
import { CallRequest } from "@/components/CallRequest";
export default function BookACall() {
  return (
    <div className="min-h-screen bg-ivory text-black flex flex-col">
      <SiteNav />
      <main className="flex-1 max-w-3xl mx-auto w-full px-5 py-16 sm:py-24">
        <WordHero {...PAGE_WORDS["/book-a-call"]} def="Request a short call." />
        <p className="text-mute leading-relaxed mb-8">
          Tell me where to reach you and what you want to cover. I reply by email with a few times.
          It is not a sales pitch, and asking for a call does not enrol you in anything.
        </p>
        <CallRequest placement="call_page" heading="Request a short call." />
        <p className="text-sm text-mute mt-8">
          Prefer to start with your numbers? <a href="/assessment" className="underline underline-offset-2 text-ink">Take the free assessment</a>.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
