import { describe, expect, it } from "vitest";
import { APP_SEATS_DEFAULT, cleanSeats, seatsLeft, seatsLine } from "../shared/appSeats";

describe("app tier spots left", () => {
  it("starts from the Bridge count of 10 Dec: 92 of 100 used, 8 left", () => {
    expect(seatsLeft(APP_SEATS_DEFAULT)).toBe(8);
    expect(seatsLine(APP_SEATS_DEFAULT)).toBe("8 spots left");
  });
  it("says 1 spot and no spots plainly", () => {
    expect(seatsLine({ total: 100, used: 99, checkedAt: "x" })).toBe("1 spot left");
    expect(seatsLine({ total: 100, used: 100, checkedAt: "x" })).toBe("No spots left");
  });
  it("never shows a negative number or trusts a broken saved value", () => {
    expect(cleanSeats({ total: 100, used: 140 }).used).toBe(100);
    expect(cleanSeats({ total: 0, used: 1 })).toEqual(APP_SEATS_DEFAULT);
    expect(cleanSeats(null)).toEqual(APP_SEATS_DEFAULT);
  });
});
