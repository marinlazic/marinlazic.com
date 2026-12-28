// Share images (og:image) for the site's pages, in the site style.
// The PNGs are made by scripts/og-images.ts into client/public/images/og/.
// Articles keep their own photo. /assessment and /free-assessment keep
// /images/site/og-assessment.png.

export type OgPage = {
  pill: string;
  /** A big dictionary word with its sound and kind, or a plain title instead. */
  word?: string;
  say?: string;
  kind?: string;
  title?: string;
  def: string;
  sub: string;
  /** A drawing under client/public, or "tree" for the Christmas tree. */
  art: string;
};

export const OG_PAGES: Record<string, OgPage> = {
  "/": {
    pill: "Sydney and online",
    word: "performance",
    say: "/pəˈfɔːməns/",
    kind: "noun",
    def: "Coaching for people who run things.",
    sub: "Training, sleep and recovery that hold up through a heavy year.",
    art: "images/site/home-hero-wide.svg",
  },
  "/about": {
    pill: "Strength and conditioning coach",
    word: "about",
    say: "/əˈbaʊt/",
    kind: "preposition",
    def: "I'm Marin Lazic.",
    sub: "Strength and conditioning coach at Paris 2024. Founder of Otion. I coach founders and CEOs.",
    art: "images/site/marin-about.svg",
  },
  "/executive-health-performance": {
    pill: "1:1 coaching",
    word: "coaching",
    say: "/ˈkəʊtʃɪŋ/",
    kind: "noun",
    def: "Train two to three times a week.",
    sub: "Get stronger for years. Online coaching for founders and executives. Minimum 3 months.",
    art: "images/site/coaching-hero.svg",
  },
  "/corporate-health-performance": {
    pill: "Teams",
    word: "corporate",
    say: "/ˈkɔːpərət/",
    kind: "adjective",
    def: "Health and performance for leadership teams.",
    sub: "Movement, training, sleep and recovery around work, through Otion.",
    art: "images/site/corporate-hero.svg",
  },
  "/training-for-long-term-health": {
    pill: "Free to read",
    word: "longevity",
    say: "/lɒnˈdʒevəti/",
    kind: "noun",
    def: "Training for long term health.",
    sub: "Strength, aerobic fitness, VO2 max and sleep. Evidence, without lifespan promises.",
    art: "images/site/win-back-squat.svg",
  },
  "/privacy": {
    pill: "Privacy",
    word: "privacy",
    say: "/ˈprɪvəsi/",
    kind: "noun",
    def: "How your data is used.",
    sub: "What the site collects, why, where it is kept and how to have it removed.",
    art: "images/site/guide-recover.svg",
  },
  "/insights": {
    pill: "Articles",
    word: "insights",
    say: "/ˈɪnsaɪts/",
    kind: "noun",
    def: "Performance insights.",
    sub: "Research linked articles on training, recovery, sleep and nutrition.",
    art: "images/site/newsletter.svg",
  },
  "/resources": {
    pill: "Free",
    word: "resources",
    say: "/rɪˈzɔːsɪz/",
    kind: "noun",
    def: "Watch, listen, read. All free.",
    sub: "Nine templates and checklists for movement, protein, fitness, sleep and recovery.",
    art: "images/site/guide-template.svg",
  },
  "/speaking": {
    pill: "Keynotes and workshops",
    word: "speaking",
    say: "/ˈspiːkɪŋ/",
    kind: "noun",
    def: "Olympic level performance science.",
    sub: "Keynotes for founders, CEOs and executives. HRV, recovery, sleep, jet lag and decisions.",
    art: "images/site/speaking-hero.svg",
  },
  "/library": {
    pill: "Programs from $81",
    word: "library",
    say: "/ˈlaɪbrəri/",
    kind: "noun",
    def: "Programs built around your life.",
    sub: "Programs for leaders, women, hobbies and water polo. Delivered in the Bridge app.",
    art: "images/site/win-trap-bar.svg",
  },
  "/pricing": {
    pill: "From $39 a month",
    word: "pricing",
    say: "/ˈpraɪsɪŋ/",
    kind: "noun",
    def: "Four ways to train with me.",
    sub: "Basic, the app, 1:1 coaching and teams. Prices in Australian dollars.",
    art: "images/site/pricing-paper.svg",
  },
  "/gift": {
    pill: "Gift vouchers from $81",
    word: "gift",
    say: "/ɡɪft/",
    kind: "noun",
    def: "Give them a stronger year.",
    sub: "Basic, one program or 3 months of coaching. The voucher arrives by email in minutes.",
    art: "tree",
  },
  "/apply": {
    pill: "1:1 coaching",
    word: "apply",
    say: "/əˈplaɪ/",
    kind: "verb",
    def: "Apply for coaching.",
    sub: "Short application. Personal email follow up. No sales call.",
    art: "images/site/apply-hero.svg",
  },
  "/call": {
    pill: "Enquiries",
    word: "call",
    say: "/kɔːl/",
    kind: "noun",
    def: "I'm not taking calls right now.",
    sub: "Send a message through the contact form, or take the free assessment.",
    art: "images/site/newsletter.svg",
  },
  "/recovery-guide": {
    pill: "Free guide",
    word: "recovery",
    say: "/rɪˈkʌvəri/",
    kind: "noun",
    def: "The Recovery Guide.",
    sub: "Match your recovery to the work you did. Four kinds of fatigue, and what to do after each.",
    art: "images/site/guide-sleep.svg",
  },
  "/program-check": {
    pill: "Free program check",
    title: "What is your program missing?",
    def: "",
    sub: "Send one week of training. Get a free report on five things.",
    art: "images/site/program-check.svg",
  },
  "/waitlist": {
    pill: "Waitlist",
    word: "waitlist",
    say: "/ˈweɪtlɪst/",
    kind: "noun",
    def: "Join the waitlist.",
    sub: "Register your interest in future training programs.",
    art: "images/site/pricing-app.svg",
  },
  "/program": {
    pill: "Training program",
    word: "program",
    say: "/ˈprəʊɡræm/",
    kind: "noun",
    def: "The Program.",
    sub: "Structured strength training, progression and recovery.",
    art: "images/site/win-kettlebell.svg",
  },
  "/bloodwork": {
    pill: "Coaching scope",
    word: "bloods",
    say: "/blʌdz/",
    kind: "noun",
    def: "Blood work and coaching.",
    sub: "Results belong with your doctor. Coaching supports the plan you agree on.",
    art: "images/site/guide-engine.svg",
  },
  "/hrv-program": {
    pill: "Conditioning",
    word: "hrv",
    say: "/ˌeɪtʃ ɑː ˈviː/",
    kind: "noun",
    def: "HRV guided conditioning.",
    sub: "Use your HRV trend alongside sleep, symptoms and training history.",
    art: "images/site/guide-routine.svg",
  },
};

/** The share image file name for a page path, e.g. "/library/x" -> "library-x.png". */
export function ogFileForPath(path: string): string | undefined {
  if (path === "/") return "home.png";
  const clean = path.replace(/^\/+|\/+$/g, "");
  if (!/^[a-z0-9/-]+$/.test(clean)) return undefined;
  return `${clean.replace(/\//g, "-")}.png`;
}

/** Public URL of a page's share image. */
export function ogImageUrl(path: string): string | undefined {
  const f = ogFileForPath(path);
  return f ? `/images/og/${f}` : undefined;
}
