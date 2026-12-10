import { describe, expect, it } from "vitest";
import { hasOwnerCookie, isOwnerRequest, markOwnerEvent } from "./ownerVisits";
import { OWNER_GUESS_UA_RE, OWNER_MARK, OWNER_MARK_SINCE, looksLikeOwnerBeforeMark } from "./botFilter";
import { EMAIL_SHAPE_SQL_REGEX, TEST_EMAIL_PATTERN, TEST_EMAIL_SQL_REGEX, isRealPersonEmail, withoutPlusTag } from "../shared/testData";

const MAC_CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";
const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1";

describe("owner mark on tracked events", () => {
  it("adds the mark for the owner and keeps the rest of the event", () => {
    const stored = markOwnerEvent(JSON.stringify({ path: "/assessment", referrer: "" }), true)!;
    expect(stored).toContain(OWNER_MARK);
    expect(JSON.parse(stored)).toEqual({ path: "/assessment", referrer: "", owner: true });
  });

  it("marks the owner even when the event has no data or broken data", () => {
    expect(markOwnerEvent(undefined, true)).toBe('{"owner":true}');
    expect(markOwnerEvent("not json", true)).toBe('{"owner":true}');
  });

  it("leaves a visitor's event exactly as sent", () => {
    const sent = JSON.stringify({ path: "/", utm_source: "ig" });
    expect(markOwnerEvent(sent, false)).toBe(sent);
    expect(markOwnerEvent(undefined, false)).toBeUndefined();
    expect(markOwnerEvent("not json", false)).toBe("not json");
  });

  it("does not let a visitor set the mark", () => {
    const stored = markOwnerEvent(JSON.stringify({ path: "/", owner: true }), false)!;
    expect(stored).not.toContain(OWNER_MARK);
    expect(JSON.parse(stored)).toEqual({ path: "/" });
  });

  it("reads the owner cookie and nothing that only looks like it", () => {
    expect(hasOwnerCookie("ml_owner=1")).toBe(true);
    expect(hasOwnerCookie("a=b; ml_owner=1; c=d")).toBe(true);
    expect(hasOwnerCookie("a=b;ml_owner=1")).toBe(true);
    expect(hasOwnerCookie("ml_owner=10")).toBe(false);
    expect(hasOwnerCookie("xml_owner=1")).toBe(false);
    expect(hasOwnerCookie("ml_owner=0")).toBe(false);
    expect(hasOwnerCookie(undefined)).toBe(false);
  });

  it("treats a signed in dashboard session or the cookie as the owner", () => {
    expect(isOwnerRequest({ headers: {} }, { role: "admin" })).toBe(true);
    expect(isOwnerRequest({ headers: { cookie: "ml_owner=1" } }, null)).toBe(true);
    expect(isOwnerRequest({ headers: {} }, { role: "user" })).toBe(false);
    expect(isOwnerRequest({ headers: {} }, null)).toBe(false);
  });
});

describe("owner visits from before the mark", () => {
  const before = new Date(OWNER_MARK_SINCE.getTime() - 86_400_000);
  const after = new Date(OWNER_MARK_SINCE.getTime() + 86_400_000);

  it("matches Chrome on a Mac only", () => {
    expect(OWNER_GUESS_UA_RE.test(MAC_CHROME)).toBe(true);
    expect(OWNER_GUESS_UA_RE.test(MAC_CHROME + " Edg/143.0.0.0")).toBe(false);
    expect(OWNER_GUESS_UA_RE.test(IPHONE)).toBe(false);
    expect(OWNER_GUESS_UA_RE.test(MAC_CHROME.replace("Macintosh; Intel Mac OS X 10_15_7", "Windows NT 10.0; Win64; x64"))).toBe(false);
  });

  it("leaves out a direct visit with no campaign tag", () => {
    expect(looksLikeOwnerBeforeMark({ createdAt: before, userAgent: MAC_CHROME, referrer: "", eventData: '{"path":"/"}' })).toBe(true);
    expect(looksLikeOwnerBeforeMark({ createdAt: before, userAgent: MAC_CHROME, referrer: null, eventData: null })).toBe(true);
  });

  it("keeps anyone who came from somewhere, used a tagged link, or is on another browser", () => {
    expect(looksLikeOwnerBeforeMark({ createdAt: before, userAgent: MAC_CHROME, referrer: "https://www.google.com/", eventData: "{}" })).toBe(false);
    expect(looksLikeOwnerBeforeMark({ createdAt: before, userAgent: MAC_CHROME, referrer: "", eventData: '{"utm_source":"ig"}' })).toBe(false);
    expect(looksLikeOwnerBeforeMark({ createdAt: before, userAgent: IPHONE, referrer: "", eventData: "{}" })).toBe(false);
  });

  it("stops guessing once the mark exists", () => {
    expect(looksLikeOwnerBeforeMark({ createdAt: after, userAgent: MAC_CHROME, referrer: "", eventData: "{}" })).toBe(false);
  });
});

describe("real person rule for dashboard counts", () => {
  const owner = "marin@example.coach";

  it("keeps real people", () => {
    expect(isRealPersonEmail("jacob@example.com", owner)).toBe(true);
    expect(isRealPersonEmail(" Nina@Agency.com.au ", owner)).toBe(true);
  });

  it("drops test addresses, broken addresses and the owner's own", () => {
    expect(isRealPersonEmail("marin+smoke@example.coach", owner)).toBe(false);
    expect(isRealPersonEmail("someone+test2@gmail.com", owner)).toBe(false);
    expect(isRealPersonEmail("x@sharklasers.com", owner)).toBe(false);
    expect(isRealPersonEmail("notanemail", owner)).toBe(false);
    expect(isRealPersonEmail("Test entry", owner)).toBe(false);
    expect(isRealPersonEmail("", owner)).toBe(false);
    expect(isRealPersonEmail(null, owner)).toBe(false);
    expect(isRealPersonEmail("Marin@Example.coach", owner)).toBe(false);
    expect(isRealPersonEmail("marin+anything@example.coach", owner)).toBe(false);
  });

  it("works with no owner address set", () => {
    expect(isRealPersonEmail("jacob@example.com", "")).toBe(true);
    expect(isRealPersonEmail("jacob@example.com", undefined)).toBe(true);
  });

  it("strips a plus tag", () => {
    expect(withoutPlusTag("Marin+Smoke@Example.coach")).toBe("marin@example.coach");
    expect(withoutPlusTag("marin@example.coach")).toBe("marin@example.coach");
  });

  it("keeps the database rules in step with the code rules", () => {
    // Postgres and JavaScript read these two patterns the same way: no
    // lookarounds, and [[:space:]] is the only class that differs.
    expect(TEST_EMAIL_SQL_REGEX).toBe(TEST_EMAIL_PATTERN.source);
    const shape = new RegExp(EMAIL_SHAPE_SQL_REGEX.replace(/\[:space:\]/g, "\\s"));
    for (const value of ["jacob@example.com", "a.b+c@d.co"]) expect(shape.test(value)).toBe(true);
    for (const value of ["notanemail", "Test entry", "a@b", "a b@c.com", ""]) expect(shape.test(value)).toBe(false);
  });
});
