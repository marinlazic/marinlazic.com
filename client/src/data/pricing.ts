// The four ways to train with Marin, with prices. One list, used by the
// pricing page and by the price rows in the contact section on the home page.
// Prices are in Australian dollars. Marin's decision on 10 Dec 2026 was to
// show prices on the site.
//
// "basic" and "app" are subscriptions that are not open yet: there is no
// checkout for them, so their buttons add the person to a list instead.
import { APP_OPEN } from "@shared/appPlan";

export type OfferId = "basic" | "app" | "coaching" | "enterprise";

export type Offer = {
  id: OfferId;
  /** Card title on the pricing page. */
  title: string;
  /** Short name used in the comparison table. */
  short: string;
  /** Name used in the price rows in the contact section. */
  row: string;
  /** Shown big on the card, e.g. "$19". "By quote" has no period. */
  price: string;
  period?: string;
  /** True while the offer cannot be bought yet. */
  opening?: boolean;
  /** The price as a number of Australian dollars, for search markup. None for a quote. */
  amount?: number;
  /** One year paid up front, where the offer has it. */
  yearly?: { price: string; amount: number; saving: string };
};

export const OFFERS: Offer[] = [
  { id: "basic", title: "Basic", short: "Basic", row: "Basic", price: "$39", period: "a month", amount: 39, yearly: { price: "$390", amount: 390, saving: "2 months free" } },
  { id: "app", title: "Programs in the app", short: "App", row: "Programs in the app", price: "$69", period: "a month", opening: !APP_OPEN, amount: 69 },
  { id: "coaching", title: "1:1 coaching", short: "1:1 coaching", row: "1:1 coaching", price: "$1,500", period: "a month", amount: 1500 },
  { id: "enterprise", title: "Enterprise", short: "Enterprise", row: "Enterprise, for teams", price: "By quote" },
];

/** "$19 a month", "By quote". */
export function offerPrice(o: Offer) {
  return o.period ? `${o.price} ${o.period}` : o.price;
}

export const COACHING_PRICE = offerPrice(OFFERS[2]);

/** Coaching has a 3 month minimum. This is what the first 3 months come to. */
export const COACHING_MIN_MONTHS = 3;
export const COACHING_FIRST_TOTAL = `$${(OFFERS[2].amount! * COACHING_MIN_MONTHS).toLocaleString("en-AU")}`;
