import { articles } from "./articlesData";
import { articleCitations, articleWordCount } from "./articleMetadata";
import { resources } from "../pages/ResourcePage";
import { PROGRAMS, SECTIONS, SHOW_PROGRAM_PRICES, findProgram, programPath } from "@shared/programs";
import { HOME_FAQS, APPLY_FAQS, ABOUT_FAQS, faqPlainText } from "@shared/siteFaq";
import { OFFERS, COACHING_FIRST_TOTAL } from "./pricing";
import { mediaSubjects, YOUTUBE_URL } from "./mediaData";
import { OG_PAGES, ogImageUrl } from "@shared/ogImages";

export const SITE_NAME = "Marin Lazic";
export const CANONICAL_ORIGIN = "https://marinlazic.com";
const PREVIOUS_CONTENT_DATE = "2026-10-12";
export const HOME_DESCRIPTION =
  "Performance coach for founders, training and recovery. Marin Lazic is the National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team and coaches founders from Sydney, online.";
export const DEFAULT_IMAGE =
  "/images/site/og-homepage-5TTgpTWqZd2uZue4W5vq6e.png";
const ASSESSMENT_IMAGE = "/images/site/og-assessment.png";
const ASSESSMENT_IMAGE_ALT =
  "Free performance assessment by Marin Lazic: see where you stand on sleep, stress, training and recovery";
const PERSON_ID = `${CANONICAL_ORIGIN}/#person`;
const WEBSITE_ID = `${CANONICAL_ORIGIN}/#website`;

// One plain line per offer for the search markup on /pricing.
const PRICING_OFFER_NOTES: Record<string, string> = {
  basic: "A 4 week training program built from your goals, as a PDF, with a new program every 4 weeks. A$39 a month or A$390 for a year. Open now, with a 14 day money back guarantee.",
  app: "Programs written by Marin in the Bridge app, with a video for every exercise, load tracking and a new block every 4 weeks. Monthly subscription, open now while spots last.",
  coaching: `1:1 executive performance coaching. A program written for you, read and adjusted by Marin. A$1,500 a month, minimum 3 months, A${COACHING_FIRST_TOTAL} for the first 3 months.`,
  enterprise: "One program for a leadership team or a sports team, with an assessment for each person and a team report. Price by quote.",
};

export type HeadMeta = {
  title: string;
  description: string;
  socialTitle?: string;
  socialDescription?: string;
  canonicalPath?: string;
  ogType?: "website" | "article";
  ogImage?: string;
  ogImageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  noindex?: boolean;
  notFound?: boolean;
  structuredData?: Record<string, unknown>;
};

type Page = {
  title: string;
  description: string;
  label: string;
  socialTitle?: string;
  socialDescription?: string;
  schemaTitle?: string;
  schemaDescription?: string;
  noindex?: boolean;
  modified?: string;
  ogImage?: string;
  ogImageAlt?: string;
};
export const PUBLIC_PAGES: Record<string, Page> = {
  "/": {
    title: "Marin Lazic | Performance Coach for Founders, Training and Recovery | Sydney",
    description: HOME_DESCRIPTION,
    socialTitle: "Marin Lazic | Performance Coach for Founders, Training and Recovery",
    schemaTitle: "Marin Lazic | Health and Performance Coach for Executives, Sydney",
    schemaDescription: "Sydney health and performance coaching for founders and executives. Individual strength, aerobic fitness, sleep and recovery plans with Marin Lazic.",
    label: "Home",
    modified: "2026-12-11",
  },
  "/about": {
    title: "About Marin Lazic | Performance Coach for Founders, Training and Recovery",
    description:
      "Marin Lazic, performance coach for founders, training and recovery. National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team, Paris 2024, founder of Otion.",
    socialTitle: "About Marin Lazic | Coaching Background and Media",
    socialDescription: "Meet Sydney health and performance coach Marin Lazic. Australian Men's Water Polo strength and conditioning, Paris 2024 preparation and Otion.",
    schemaTitle: "About Marin Lazic | Coaching Background and Media",
    schemaDescription: "Meet Sydney health and performance coach Marin Lazic. Australian Men's Water Polo strength and conditioning, Paris 2024 preparation and Otion.",
    label: "About",
    modified: "2026-12-11",
  },
  "/privacy": {
    title: "Privacy | Marin Lazic",
    description:
      "What marinlazic.com collects, why, where it is kept and how to have it removed.",
    label: "Privacy",
    modified: "2026-11-18",
  },
  "/executive-health-performance": {
    title: "Executive Health and Performance Coaching | Marin Lazic",
    description:
      "Online coaching for founders and executives, based in Sydney. Individual training, sleep and recovery plans. Minimum 3 months.",
    label: "Executive health and performance",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/corporate-health-performance": {
    title: "Corporate Health and Performance, Otion | Marin Lazic",
    description:
      "Corporate athlete principles for leadership teams. Otion's health and performance coaching covers movement, training, sleep and recovery around work.",
    label: "Corporate health and performance",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/training-for-long-term-health": {
    title: "Training for Long Term Health | Marin Lazic",
    description:
      "Practical guides to strength, aerobic fitness, VO2 max, sleep and sustainable training. Evidence and clear limits, without lifespan promises.",
    label: "Training for long term health",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/insights": {
    title: "Health and Performance Insights | Marin Lazic",
    description:
      "Research linked guides to strength, aerobic fitness, sleep, HRV, nutrition and recovery for founders and busy professionals.",
    label: "Insights",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/resources": {
    title: "Free Training and Recovery Resources | Marin Lazic",
    description:
      "Nine practical training templates and checklists for movement, protein, aerobic fitness, sleep and recovery. Free coaching resources.",
    label: "Resources",
    modified: "2026-10-18",
  },
  "/speaking": {
    title: "Speaking: Performance Science for Business Leaders | Marin Lazic",
    description:
      "Keynotes and sessions for founders, CEOs and executives from the National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team. HRV, recovery, sleep, jet lag and decision making.",
    socialTitle: "Speaking | Marin Lazic",
    socialDescription:
      "Olympic level performance science for business leaders. Eight practical sessions on HRV, recovery, sleep, jet lag and training.",
    label: "Speaking",
    modified: "2026-10-20",
  },
  "/library": {
    title: "Training Program Library | Marin Lazic",
    description:
      "Training programs for leaders, founders and busy professionals from Marin Lazic, National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team. Women, hobby and water polo programs too. Delivered in the Bridge app.",
    socialTitle: "Program library | Marin Lazic",
    socialDescription:
      "Training programs you buy once and run in the Bridge app. Water polo programs are available now.",
    label: "Program library",
    modified: "2026-12-11",
  },
  "/pricing": {
    title: "Pricing | Marin Lazic",
    description:
      "Four ways to train with Marin Lazic: Basic, a program built from your goals, programs in the Bridge app, 1:1 coaching at $1,500 a month and programs for teams. Prices in Australian dollars.",
    socialTitle: "Pricing | Marin Lazic",
    socialDescription:
      "Four ways to train with Marin Lazic, with the price of each. Basic, app, 1:1 coaching and teams.",
    label: "Pricing",
    modified: "2026-12-10",
  },
  "/gift": {
    title: "Christmas Gift Vouchers | Marin Lazic",
    description:
      "Give a training program for Christmas. Basic from $117, one program from $81, or 3 months of 1:1 coaching. The voucher arrives by email in minutes, ready to print. Valid for 3 years. Prices in AUD.",
    socialTitle: "Christmas gift vouchers | Marin Lazic",
    socialDescription:
      "A training plan as a gift. The voucher arrives by email in minutes, ready to print. Valid for 3 years.",
    label: "Gift vouchers",
    modified: "2026-12-13",
  },
  "/apply": {
    title: "Apply for Executive Performance Coaching | Marin Lazic",
    description:
      "Apply for 1:1 coaching with Marin Lazic. Minimum 3 months. Personal email follow up, no sales call required.",
    label: "Apply for coaching",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/assessment": {
    title: "Free Performance Assessment | Marin Lazic",
    description:
      "Review your training, sleep, stress, nutrition and recovery. Get a coaching score and AI assisted report from your answers, not a medical diagnosis.",
    label: "Performance assessment",
    modified: PREVIOUS_CONTENT_DATE,
    ogImage: ASSESSMENT_IMAGE,
    ogImageAlt: ASSESSMENT_IMAGE_ALT,
  },
  "/free-assessment": {
    title: "Free Online Performance Assessment | Marin Lazic",
    description:
      "Start the free online training and recovery questionnaire or apply for coaching by email. No booking is needed for the questionnaire.",
    label: "Free assessment",
    modified: PREVIOUS_CONTENT_DATE,
    ogImage: ASSESSMENT_IMAGE,
    ogImageAlt: ASSESSMENT_IMAGE_ALT,
  },
  "/call": {
    title: "Coaching Enquiries | Marin Lazic",
    description:
      "Start a coaching enquiry by application and email. Online appointment booking is not currently available.",
    label: "Coaching enquiries",
    noindex: true,
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/recovery-guide": {
    title: "The Recovery Guide: Match Your Recovery to the Work You Did | Marin Lazic",
    description:
      "A free 34 page guide to the four kinds of fatigue (nervous system, muscles and joints, engine, head) and what to do after each: cold water, stretching, easy movement, breathing, light and sleep, with the numbers.",
    socialTitle: "The Recovery Guide | Free, 34 pages",
    socialDescription: "A heavy lifting day, a long run and a week of meetings each leave a different kind of fatigue. How to tell them apart and what to do about each one.",
    label: "Recovery Guide",
    modified: "2026-10-20",
  },
  "/program-check": {
    title: "Free Training Program Check: Find What Is Missing | Marin Lazic",
    description:
      "Send one week of your training program as a PDF, spreadsheet, photo or text. Get a free report on push and pull balance, planes of motion, progressive overload, volume and percentages, and ground to standing and carries.",
    socialTitle: "What is your program missing? | Free program check",
    socialDescription: "Send one week of training. Get a free report on push and pull, planes of motion, progressive overload, volume and loaded carries.",
    label: "Program check",
    modified: "2026-12-28",
  },
  "/waitlist": {
    title: "Program Updates Waitlist | Marin Lazic",
    description:
      "Register your interest in future training programs. Dates and availability will be confirmed before enrolment.",
    label: "Waitlist",
    noindex: true,
  },
  "/program": {
    title: "Structured Training Program | Marin Lazic",
    description:
      "An overview of structured strength training, progression and recovery with Marin Lazic. Enquire about the program that fits your goals.",
    label: "Training program",
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/bloodwork": {
    title: "Blood Work and Coaching Scope | Marin Lazic",
    description:
      "Blood test decisions and clinical interpretation belong with qualified healthcare professionals. Coaching can support an agreed training and lifestyle plan.",
    label: "Blood work",
    noindex: true,
    modified: PREVIOUS_CONTENT_DATE,
  },
  "/hrv-program": {
    title: "HRV Guided Conditioning | Marin Lazic",
    description:
      "Use personal HRV trends alongside sleep, symptoms and training history. Program dates and availability remain unconfirmed.",
    label: "HRV conditioning",
    noindex: true,
    modified: PREVIOUS_CONTENT_DATE,
  },
};

export const ALIASES: Record<string, string> = {
  "/book-a-call": "/call",
  "/blood-work": "/bloodwork",
  "/hrv-conditioning": "/hrv-program",
  // The Media page was removed on 19 Nov 2026. The podcast and clips are on Resources.
  "/media": "/resources",
};
export function resourcePath(resource: (typeof resources)[number]) {
  return `/resources/${resource.aliases?.[0] ?? resource.slug}`;
}
export function cleanPath(url: string) {
  let path = url.split("?")[0];
  try {
    path = decodeURI(path);
  } catch {
    /* retain malformed path */
  }
  return path.replace(/\/+$/, "") || "/";
}
export function canonicalPathFor(url: string): string {
  const path = cleanPath(url);
  if (ALIASES[path]) return ALIASES[path];
  const match = path.match(/^\/resources\/([^/]+)$/);
  const resource =
    match &&
    resources.find(r => r.slug === match[1] || r.aliases?.includes(match[1]));
  return resource ? resourcePath(resource) : path;
}
const person = {
  "@type": "Person",
  "@id": "https://marinlazic.com/#person",
  name: "Marin Lazic",
  url: "https://marinlazic.com/about",
  image: `${CANONICAL_ORIGIN}/images/site/marin-lazic-portrait-800.jpg`,
  jobTitle:
    "Performance Coach for Founders, Training and Recovery; National Lead Strength and Conditioning Coach, Australian Men's Water Polo Team; Founder, Otion",
  description:
    "Performance coach for founders, training and recovery. National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team since 2021, including the Paris 2024 Olympic Games. Founder of Otion. Based in Sydney, coaching online.",
  worksFor: [
    {
      "@type": "SportsOrganization",
      name: "Water Polo Australia",
      url: "https://waterpoloaustralia.com.au",
    },
    {
      "@type": "Organization",
      name: "Otion",
      url: "https://marinlazic.com/corporate-health-performance",
    },
  ],
  hasCredential: [
    {
      "@type": "EducationalOccupationalCredential",
      name: "ASCA Level 2 Strength and Conditioning Coach",
      credentialCategory: "Professional accreditation",
      recognizedBy: {
        "@type": "Organization",
        name: "Australian Strength and Conditioning Association",
        url: "https://www.strengthandconditioning.org",
      },
    },
    {
      "@type": "EducationalOccupationalCredential",
      name: "Certificate IV in Fitness",
      credentialCategory: "Vocational qualification",
    },
    {
      "@type": "EducationalOccupationalCredential",
      name: "TRX Master Trainer",
      credentialCategory: "Professional certification",
    },
  ],
  knowsAbout: [
    "Strength and conditioning",
    "Water polo",
    "Olympic athlete preparation",
    "Executive health and performance",
    "Burnout recovery",
    "Kettlebell training",
    "Heart rate variability",
    "Sleep and recovery",
    "Periodisation",
    "Aerobic fitness and VO2 max",
    "Jet lag and travel recovery",
  ],
  memberOf: {
    "@type": "Organization",
    name: "Australian Strength and Conditioning Association",
  },
  homeLocation: {
    "@type": "Place",
    address: {
      "@type": "PostalAddress",
      addressLocality: "Sydney",
      addressRegion: "NSW",
      addressCountry: "AU",
    },
  },
  sameAs: [
    "https://www.linkedin.com/in/marinlazic",
    "https://www.instagram.com/marinlazic",
    "https://x.com/marinlazic",
    "https://marinlazic.substack.com",
    YOUTUBE_URL,
    "https://thereadystate.com/trs_podcast/solving-performance-anxiety-happy-athletes-marin-lazic/",
  ],
  subjectOf: mediaSubjects,
};
function faqGraph(faqs: { q: string; a: string }[], path: string) {
  return {
    "@type": "FAQPage",
    "@id": `${CANONICAL_ORIGIN}${path}#faq`,
    mainEntity: faqs.map(f => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: faqPlainText(f.a) },
    })),
  };
}
function breadcrumb(items: { name: string; path: string }[]) {
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: `${CANONICAL_ORIGIN}${item.path}`,
    })),
  };
}
// Tab titles for private pages that people reach from emails.
const PRIVATE_TITLES: Record<string, string> = {
  "/coaching/start": `Start 1:1 coaching | ${SITE_NAME}`,
  "/coaching/welcome": `Welcome to 1:1 coaching | ${SITE_NAME}`,
};

export function getPageMeta(url: string): HeadMeta {
  const path = canonicalPathFor(url);
  // Programs in the app: private pages with their own tab title.
  if (path === "/app/start" || path === "/app/welcome") {
    return { title: `Programs in the app | ${SITE_NAME}`, description: "Private account and transaction pages.", noindex: true };
  }
  if (
    path === "/admin" ||
    path.startsWith("/admin/") ||
    path.startsWith("/payment/") ||
    path === "/members" ||
    path === "/gift/thanks" ||
    path === "/redeem" ||
    path.startsWith("/coaching/") ||
    path.startsWith("/app/") ||
    path.startsWith("/report/") ||
    path.startsWith("/program-check/")
  ) {
    return {
      title: PRIVATE_TITLES[path] ?? SITE_NAME,
      description: "Private account and transaction pages.",
      noindex: true,
    };
  }
  const article = path.match(/^\/insights\/([^/]+)$/);
  const record = article && articles.find(a => a.slug === article[1]);
  const resource = resources.find(r => resourcePath(r) === path);
  const program = path.startsWith("/library/")
    ? findProgram(path.slice("/library/".length))
    : undefined;
  const page = PUBLIC_PAGES[path];
  if (!page && !record && !resource && !program)
    return {
      title: `Page not found | ${SITE_NAME}`,
      description:
        "This page is unavailable. Browse Insights or return to the homepage.",
      notFound: true,
      noindex: true,
    };
  const head: HeadMeta = {
    title: record
      ? `${record.seoTitle ?? record.title} | ${SITE_NAME}`
      : program
        ? `${program.name}: ${program.weeks} Week Program | ${SITE_NAME}`
      : resource
        ? `${resource.title} | ${SITE_NAME}`
        : page!.title,
    description: record
      ? record.excerpt
      : program
        ? program.description
      : resource
        ? resource.intro
        : page!.description,
    ...(page?.socialTitle ? { socialTitle: page.socialTitle } : {}),
    ...(page?.socialDescription ? { socialDescription: page.socialDescription } : {}),
    canonicalPath: path,
    ogType: record ? "article" : "website",
    ogImage: record
      ? record.image
      : page?.ogImage ??
        (program || resource || OG_PAGES[path] ? ogImageUrl(path) : undefined) ??
        DEFAULT_IMAGE,
    ogImageAlt: record
      ? record.title
      : page?.ogImageAlt
        ? page.ogImageAlt
      : program
        ? program.name
      : resource
        ? resource.title
        : "Marin Lazic, health and performance coach",
    noindex: page?.noindex,
    publishedTime: record ? record.date : undefined,
    modifiedTime: record?.dateModified ? record.dateModified : undefined,
  };
  const graph: Record<string, unknown>[] = [
    {
      "@type": "WebSite",
      "@id": WEBSITE_ID,
      name: SITE_NAME,
      url: `${CANONICAL_ORIGIN}/`,
      publisher: { "@id": PERSON_ID },
    },
    person,
    {
      "@type": record
        ? "WebPage"
        : path === "/about"
          ? "AboutPage"
          : path === "/insights" || path === "/resources" || path === "/library"
            ? "CollectionPage"
            : "WebPage",
      "@id": `${CANONICAL_ORIGIN}${path}#webpage`,
      url: `${CANONICAL_ORIGIN}${path}`,
      name: page?.schemaTitle ?? head.title,
      description: page?.schemaDescription ?? head.description,
      isPartOf: { "@id": WEBSITE_ID },
      inLanguage: "en-AU",
    },
  ];
  if (record) {
    graph.push({
      "@type": "BlogPosting",
      "@id": `${CANONICAL_ORIGIN}${path}#article`,
      headline: record.title,
      description: record.excerpt,
      image: record.image.startsWith("/") ? `${CANONICAL_ORIGIN}${record.image}` : record.image,
      keywords: [...record.tags],
      about: record.tags.slice(0, 3).map(name => ({ "@type": "Thing", name })),
      isAccessibleForFree: true,
      wordCount: articleWordCount(record.content),
      citation: articleCitations(record.content),
      datePublished: record.date,
      ...(record.dateModified ? { dateModified: record.dateModified } : {}),
      author: { "@id": PERSON_ID },
      publisher: { "@id": PERSON_ID },
      mainEntityOfPage: { "@id": `${CANONICAL_ORIGIN}${path}#webpage` },
      inLanguage: "en-AU",
    });
    graph.push(
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Insights", path: "/insights" },
        { name: record.title, path },
      ])
    );
  } else if (resource) {
    graph.push(
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Resources", path: "/resources" },
        { name: resource.title, path },
      ])
    );
  } else if (program) {
    graph.push(
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Program library", path: "/library" },
        { name: program.name, path },
      ])
    );
  } else if (
    [
      "/about",
      "/privacy",
      "/library",
      "/pricing",
      "/resources",
      "/recovery-guide",
      "/program-check",
      "/speaking",
      "/executive-health-performance",
      "/corporate-health-performance",
      "/training-for-long-term-health",
    ].includes(path)
  ) {
    graph.push(
      breadcrumb([
        { name: "Home", path: "/" },
        { name: page!.label, path },
      ])
    );
  }
  if (path === "/") graph.push(faqGraph(HOME_FAQS, path));
  if (path === "/apply") graph.push(faqGraph(APPLY_FAQS, path));
  if (path === "/about") graph.push(faqGraph(ABOUT_FAQS, path));
  if (path === "/" || path === "/executive-health-performance")
    graph.push({
      "@type": "Service",
      "@id": `${CANONICAL_ORIGIN}/#executive-service`,
      name: "1:1 Executive Performance Coaching",
      serviceType: "Executive health and performance coaching",
      provider: { "@id": PERSON_ID },
      url: `${CANONICAL_ORIGIN}/executive-health-performance`,
      offers: {
        "@type": "Offer",
        url: `${CANONICAL_ORIGIN}/apply`,
        price: "1500.00",
        priceCurrency: "AUD",
        description: `Monthly 1:1 coaching, A$1,500 a month. Minimum commitment 3 months, A${COACHING_FIRST_TOTAL} for the first 3 months.`,
      },
    });
  if (path === "/pricing")
    graph.push({
      "@type": "OfferCatalog",
      "@id": `${CANONICAL_ORIGIN}/pricing#offers`,
      name: "Ways to train with Marin Lazic",
      url: `${CANONICAL_ORIGIN}/pricing`,
      itemListElement: OFFERS.map(o => ({
        "@type": "Offer",
        "@id": `${CANONICAL_ORIGIN}/pricing#${o.id}`,
        name: o.title,
        url: o.id === "coaching" ? `${CANONICAL_ORIGIN}/apply` : `${CANONICAL_ORIGIN}/pricing#${o.id}`,
        seller: { "@id": PERSON_ID },
        description: PRICING_OFFER_NOTES[o.id],
        ...(o.amount
          ? {
              price: o.amount.toFixed(2),
              priceCurrency: "AUD",
              priceSpecification: {
                "@type": "UnitPriceSpecification",
                price: o.amount.toFixed(2),
                priceCurrency: "AUD",
                billingDuration: "P1M",
                referenceQuantity: { "@type": "QuantitativeValue", value: 1, unitCode: "MON" },
              },
            }
          : {}),
        availability: o.opening ? "https://schema.org/PreOrder" : "https://schema.org/InStock",
      })),
    });
  if (path === "/library")
    graph.push({
      "@type": "ItemList",
      "@id": `${CANONICAL_ORIGIN}/library#list`,
      name: "Training programs by Marin Lazic",
      itemListElement: PROGRAMS.map((p, i) => ({
        "@type": "ListItem",
        position: i + 1,
        url: `${CANONICAL_ORIGIN}${programPath(p)}`,
        name: p.name,
      })),
    });
  if (program) {
    const url = `${CANONICAL_ORIGIN}${path}`;
    graph.push({
      "@type": "Product",
      "@id": `${url}#product`,
      name: program.name,
      description: program.description,
      image: `${CANONICAL_ORIGIN}${program.image}`,
      category: SECTIONS.find(s => s.id === program.section)?.title,
      brand: { "@id": PERSON_ID },
      url,
      offers: {
        "@type": "Offer",
        availability: "https://schema.org/InStock",
        ...(SHOW_PROGRAM_PRICES ? { price: program.price.toFixed(2), priceCurrency: "AUD" } : {}),
        url: program.buyUrl,
        seller: { "@id": PERSON_ID },
      },
    });
    graph.push(faqGraph(program.faqs, path));
  }
  if (path === "/speaking")
    graph.push({
      "@type": "Service",
      "@id": `${CANONICAL_ORIGIN}/speaking#service`,
      name: "Keynote speaking on health and performance",
      serviceType: "Keynote speaking and leadership sessions",
      provider: { "@id": PERSON_ID },
      url: `${CANONICAL_ORIGIN}/speaking`,
      audience: { "@type": "Audience", audienceType: "Founders, CEOs and executives" },
    });
  if (path === "/corporate-health-performance")
    graph.push({
      "@type": "Service",
      name: "Otion Corporate Health and Performance",
      provider: {
        "@type": "Organization",
        name: "Otion",
        founder: { "@id": PERSON_ID },
      },
      url: `${CANONICAL_ORIGIN}${path}`,
    });
  head.structuredData = { "@context": "https://schema.org", "@graph": graph };
  return head;
}

export function sitemapEntries() {
  return [
    ...Object.entries(PUBLIC_PAGES)
      .filter(([, p]) => !p.noindex)
      .map(([path, p]) => ({ path, lastmod: p.modified })),
    ...articles.map(a => ({
      path: `/insights/${a.slug}`,
      lastmod: a.dateModified || a.date,
    })),
    ...resources.map(r => ({
      path: resourcePath(r),
      lastmod: PREVIOUS_CONTENT_DATE,
    })),
    ...PROGRAMS.map(p => ({ path: programPath(p), lastmod: p.modified })),
  ];
}
