// The Burnout design's page opener (Dec 2026): one big lowercase word, said
// like a dictionary entry, then the page's own heading as the definition. The
// heading text stays inside the h1, so search engines and AI tools still read
// the page's real heading. Styles live in index.css (.bo-hero).
import React from "react";
import type { ReactNode } from "react";

type Props = {
  word: string;
  say: string;
  kind: string;
  def: ReactNode;
  lede?: ReactNode;
  children?: ReactNode;
};

export function WordHero({ word, say, kind, def, lede, children }: Props) {
  // Longer words get a smaller size so every word fits the screen.
  const vw = Math.min(16, 132 / Math.max(word.length, 1));
  return (
    <header className="bo-hero">
      <h1>
        <span className="bo-word" style={{ fontSize: `clamp(44px, ${vw.toFixed(2)}vw, 270px)` }}>
          {word}
        </span>
        <span className="bo-say" aria-hidden="true">
          {say} <i>{kind}</i>
        </span>
        <span className="bo-def">{def}</span>
      </h1>
      {lede && <p className="bo-lede">{lede}</p>}
      {children && <div className="bo-act">{children}</div>}
    </header>
  );
}

// The word for each page that has its own opener. British pronunciation, to
// match burn·out on the home page.
export const PAGE_WORDS: Record<string, { word: string; say: string; kind: string }> = {
  "/pricing": { word: "pricing", say: "/ˈpraɪsɪŋ/", kind: "noun" },
  "/executive-health-performance": { word: "coaching", say: "/ˈkəʊtʃɪŋ/", kind: "noun" },
  "/corporate-health-performance": { word: "corporate", say: "/ˈkɔːpərət/", kind: "adjective" },
  "/training-for-long-term-health": { word: "longevity", say: "/lɒnˈdʒevəti/", kind: "noun" },
  "/privacy": { word: "privacy", say: "/ˈprɪvəsi/", kind: "noun" },
  "/speaking": { word: "speaking", say: "/ˈspiːkɪŋ/", kind: "noun" },
  "/resources": { word: "resources", say: "/rɪˈzɔːsɪz/", kind: "noun" },
  "/recovery-guide": { word: "recovery", say: "/rɪˈkʌvəri/", kind: "noun" },
  "/program-check": { word: "gap", say: "/ɡæp/", kind: "noun" },
  "/apply": { word: "apply", say: "/əˈplaɪ/", kind: "verb" },
  "/free-assessment": { word: "assessment", say: "/əˈsesmənt/", kind: "noun" },
  "/assessment": { word: "assessment", say: "/əˈsesmənt/", kind: "noun" },
  "/waitlist": { word: "waitlist", say: "/ˈweɪtlɪst/", kind: "noun" },
  "/program": { word: "program", say: "/ˈprəʊɡræm/", kind: "noun" },
  "/book-a-call": { word: "call", say: "/kɔːl/", kind: "noun" },
  "/blood-work": { word: "bloods", say: "/blʌdz/", kind: "noun" },
  "/hrv-conditioning": { word: "hrv", say: "/ˌeɪtʃ ɑː ˈviː/", kind: "noun" },
  "/not-found": { word: "lost", say: "/lɒst/", kind: "adjective" },
};
