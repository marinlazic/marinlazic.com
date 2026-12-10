// The four ways to train with Marin, with prices. One list, used by the
// pricing page and by the price rows in the contact section on the home page.
// Prices are in Australian dollars. Marin's decision on 10 Dec 2026 was to
// show prices on the site.
//
// "paper" and "app" are subscriptions that are not open yet: there is no
// checkout for them, so their buttons add the person to a list instead.
export type OfferId = "paper" | "app" | "gold" | "enterprise";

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
};

export const OFFERS: Offer[] = [
  { id: "paper", title: "Programs on paper", short: "Paper", row: "Programs on paper", price: "$19", period: "a month", opening: true },
  { id: "app", title: "Programs in the app", short: "App", row: "Programs in the app", price: "$69", period: "a month", opening: true },
  { id: "gold", title: "Gold", short: "Gold", row: "Gold, 1:1 coaching", price: "$1,500", period: "a month" },
  { id: "enterprise", title: "Enterprise", short: "Enterprise", row: "Enterprise, for teams", price: "By quote" },
];

/** "$19 a month", "By quote". */
export function offerPrice(o: Offer) {
  return o.period ? `${o.price} ${o.period}` : o.price;
}

export const COACHING_PRICE = offerPrice(OFFERS[2]);
