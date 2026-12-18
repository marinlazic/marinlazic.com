// Answers can hold paragraphs (blank line) and list lines ("- Label: text").
// Search data gets the same words as one plain paragraph.
export const faqPlainText = (a: string) =>
  a.replace(/^- /, "").replace(/\n+- /g, " ").replace(/\n+/g, " ");

export const HOME_FAQS = [
  {
    q: "What is executive health and performance coaching?",
    a: "Coaching helps founders and executives build a practical plan for strength, aerobic fitness, sleep and recovery. Marin adapts the plan to your workload, training history and progress. It does not replace medical care.",
  },
  {
    q: "How much does coaching with Marin Lazic cost?",
    a: "There are six ways to start, from free to 1:1. Prices are in Australian dollars.\n\n- Free: the Performance Assessment. See where you stand.\n- One program: bought once in the Bridge app, $81 to $204.\n- Basic: $39 a month, or $390 a year. A program built for your goal, updated once a month.\n- Programs in the app: $69 a month. Programs Marin wrote, with a video for every exercise and your loads logged. Open now, limited spots.\n- 1:1 coaching: $1,500 a month, 3 month minimum. That is $4,500 for the first 3 months.\n- Teams: one program for your whole team, by quote.\n\nWhy 1:1 is popular: it is what people get the most value out of. You get Marin, not just a program. Your program is updated whenever you need it, around travel, sickness and stress. You get daily WhatsApp access, frequent check ins, your nutrition and testing of the main lifts. And people keep training. One client did 109 of 117 planned sessions in the first year.\n\nEvery price is on the pricing page.",
  },
  {
    q: "Who is this coaching for?",
    a: "Founders, CEOs, business owners and senior professionals who want a training and recovery plan that fits a demanding schedule. Your goals, health context and available time are considered before coaching starts.",
  },
  {
    q: "Is coaching delivered online?",
    a: "Yes. Individual coaching is delivered online, with training programs in Bridge Athletic and remote communication. Marin is based in Sydney, Australia.",
  },
  {
    q: "What is Marin's coaching background?",
    a: "Marin is the National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team. His work includes preparation for Paris 2024 and the LA28 pathway. He is also the founder of Otion, a health and performance company.",
  },
  {
    q: "How do I apply for coaching?",
    a: "Complete the short application at the Apply page. Marin reviews it personally and follows up by email. A sales call is not required. Availability and the coaching plan are confirmed before you commit.",
  },
  {
    q: "What does the free performance assessment include?",
    a: "The online questionnaire covers your goals, sleep, stress, training, injuries, nutrition and recovery. It produces a coaching score, a category breakdown and an AI assisted report. The score is based on your answers, not a clinical diagnosis.",
  },
  {
    q: "Who is Marin Lazic?",
    a: "Marin Lazic is a performance coach for founders, training and recovery. He is the National Lead Strength and Conditioning Coach for the Australian Men's Water Polo Team and the founder of Otion. He coaches from Sydney, online.",
  },
  {
    q: "What is Otion?",
    a: "Otion is Marin Lazic's health and performance company, founded in 2023. It delivers coaching programs to founders, executives and organisations.",
  },
];

export const APPLY_FAQS = [
  {
    q: "What is the coaching investment?",
    a: "1:1 coaching is $1,500 a month in Australian dollars, with a minimum of 3 months. That is $4,500 for the first 3 months. Submitting the application does not charge you or enrol you in coaching.",
  },
  {
    q: "What happens after I apply?",
    a: "Marin reads the application and follows up by email. You can discuss your goals, the coaching plan and availability before deciding whether to start.",
  },
  {
    q: "Do I need to book a sales call?",
    a: "No. The application and initial follow up can be handled by email.",
  },
  {
    q: "Can coaching diagnose a health problem?",
    a: "No. Coaching covers training and health behaviours. Persistent fatigue, pain, sleep problems or mental health concerns may need assessment by a qualified healthcare professional.",
  },
];

// The About page questions (Dec 2026). Shown on /about and marked up for search.
export const ABOUT_FAQS = [
  { q: "Who is Marin Lazic?", a: "A strength and conditioning coach in Sydney. He coaches Olympic athletes and 30+ executives, founders and leaders." },
  { q: "What does Marin coach?", a: "Strength, energy and recovery for busy people. Training, sleep and stress planned into one week, built in the Bridge app." },
  { q: "Does Marin coach online?", a: "Yes. Programs live in the Bridge app on your phone, so you can train anywhere, including hotel gyms." },
  { q: "What qualifications does Marin have?", a: "ASCA Level 2 accredited strength and conditioning coach. Certificate IV in Fitness. TRX Master Trainer. Institute of Motion certified." },
  { q: "Where is Marin based?", a: "Sydney's Northern Beaches, Australia. He coaches clients worldwide online." },
  { q: "How do I start?", a: "Take the free Performance Assessment. It takes a few taps and shows where to start." },
];
