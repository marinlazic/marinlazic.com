import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WordHero, PAGE_WORDS } from "@/components/site/WordHero";

// Marin is not taking calls (18 Dec 2026). Old links to /call and /book-a-call
// still land here, and the page sends people to email and the assessment.
export default function BookACall() {
  return (
    <div className="min-h-screen bg-ivory text-black flex flex-col">
      <SiteNav />
      <main className="flex-1 max-w-3xl mx-auto w-full px-5 py-16 sm:py-24">
        <WordHero {...PAGE_WORDS["/book-a-call"]} def="I'm not taking calls right now." />
        <p className="text-body text-base leading-relaxed mb-8">
          Everything happens by email. Send me your question and I'll reply myself.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="/#contact"
            className="inline-flex items-center justify-center rounded-lg px-6 py-3 min-h-[48px] text-base font-medium bg-ink text-ivory hover:bg-[#3D3D3A] no-underline"
          >
            Send me a question
          </a>
          <a
            href="/assessment"
            className="inline-flex items-center justify-center rounded-lg px-6 py-3 min-h-[48px] text-base font-medium bg-stone text-ink hover:bg-[#D9D5C9] no-underline"
          >
            Take the free assessment
          </a>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
