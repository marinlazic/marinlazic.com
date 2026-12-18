import { getSetting, setSetting } from "./settings";
import { APP_SEATS_KEY, cleanSeats, type AppSeats } from "../shared/appSeats";

export async function readAppSeats(): Promise<AppSeats> {
  try {
    return cleanSeats(await getSetting<AppSeats>(APP_SEATS_KEY));
  } catch {
    return cleanSeats(null);
  }
}

export async function writeAppSeats(input: { total: number; used: number }): Promise<AppSeats> {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Australia/Sydney" }).format(new Date());
  const s = cleanSeats({ ...input, checkedAt: today });
  await setSetting(APP_SEATS_KEY, s);
  return s;
}
