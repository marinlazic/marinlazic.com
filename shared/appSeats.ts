// Spots left on the $69 app tier. Every app member takes one athlete seat in
// Marin's Bridge plan, so the seats left in Bridge are the spots left to sell.
// Marin updates the number on /admin/system when Bridge changes. Until then the
// site uses the count read from Bridge on 10 Dec 2026: 92 of 100 seats used.
export type AppSeats = { total: number; used: number; checkedAt: string };

export const APP_SEATS_DEFAULT: AppSeats = { total: 100, used: 92, checkedAt: "2026-12-10" };
export const APP_SEATS_KEY = "app_seats";

export function seatsLeft(s: AppSeats): number {
  return Math.max(0, Math.floor(s.total) - Math.floor(s.used));
}

/** The words shown beside the $69 price. */
export function seatsLine(s: AppSeats): string {
  const left = seatsLeft(s);
  if (left === 0) return "No spots left";
  return left === 1 ? "1 spot left" : `${left} spots left`;
}

export function cleanSeats(input: Partial<AppSeats> | null | undefined): AppSeats {
  const total = Number(input?.total);
  const used = Number(input?.used);
  if (!Number.isFinite(total) || !Number.isFinite(used) || total < 1 || used < 0) return APP_SEATS_DEFAULT;
  return { total: Math.floor(total), used: Math.min(Math.floor(used), Math.floor(total)), checkedAt: String(input?.checkedAt || APP_SEATS_DEFAULT.checkedAt) };
}
