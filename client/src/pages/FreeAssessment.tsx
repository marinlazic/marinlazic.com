import { SiteNav } from "@/components/site/SiteNav";
import { SiteFooter } from "@/components/site/SiteFooter";
import { WordHero, PAGE_WORDS } from "@/components/site/WordHero";
export default function FreeAssessment() {
  return (
    <div className="min-h-screen bg-ivory text-black flex flex-col">
      <SiteNav />
      <main className="flex-1 max-w-3xl mx-auto w-full px-5 py-16 sm:py-24">
        <WordHero {...PAGE_WORDS["/free-assessment"]} def="Free online performance assessment." />
        <p className="text-mute leading-relaxed mb-8">
          Review your goals, training, sleep, stress, nutrition and recovery.
          The questionnaire produces a coaching score and an AI assisted report
          from your answers. It is a starting point for discussion, not a
          medical diagnosis.
        </p>
        <h2 className="font-heading text-xl font-bold mb-4">
          No booking needed
        </h2>
        <p className="text-sm text-mute leading-relaxed mb-10">
          Start the questionnaire below. If you want to work with Marin, you can
          also apply directly and follow up by email. Appointment booking is not
          currently available.
        </p>
        <div className="flex flex-wrap gap-4">
          <a
            href="/assessment"
            className="bg-ink text-ivory rounded-lg hover:bg-[#3D3D3A] px-7 py-4 text-[15px] tracking-wider"
          >
            Start the free assessment
          </a>
          <a
            href="/apply"
            className="px-7 py-4 text-[15px] tracking-wider bg-stone text-ink rounded-lg hover:bg-[#D9D5C9]"
          >
            Apply for coaching
          </a>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
