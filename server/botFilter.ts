/**
 * Who counts as a visitor.
 *
 * Crawlers, link previewers and the site's own smoke test all hit real pages
 * and used to land in the numbers: on 21 Oct 2026 half of the 160 "visits" in
 * a 30 day window were bots. Every analytics query filters on HUMAN_EVENT so
 * the dashboard counts people.
 *
 * Marin's own visits are left out too (10 Dec 2026). He works on the site
 * every day, and each browser tab is a new "visitor", so his tabs and the
 * checks run in his Chrome had swamped the real numbers. See ownerVisits.ts
 * for how an event gets the owner mark.
 *
 * A row with no user agent is kept. Browsers always send one, so an empty
 * value means the event was recorded without the header rather than that a
 * robot was hiding.
 */
import { sql } from "drizzle-orm";
import { analyticsEvents } from "../drizzle/schema";

/** Matched against the user agent, case insensitive, in Postgres and in Node. */
export const BOT_UA_PATTERN =
  "bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|monitor|uptime|probe|scanner|curl|wget|python-requests|node-fetch|axios|postman|okhttp|go-http-client|marinlazic-smoke|lightpanda|dataprovider|google-safety";

export const BOT_UA_RE = new RegExp(BOT_UA_PATTERN, "i");

export function isBotUa(ua: string | null | undefined): boolean {
  return Boolean(ua) && BOT_UA_RE.test(String(ua));
}

/**
 * The server writes this into event_data when the event came from a browser
 * signed in to the dashboard. Only the server sets it (see markOwnerEvent).
 */
export const OWNER_MARK = '"owner":true';

/**
 * The mark exists from this moment. Earlier events carry nothing that says
 * whose they were, so older visits are judged by shape: a direct visit, with
 * no campaign tag, from Chrome on a Mac, which is what Marin works in. That
 * can hide the odd real visitor who matches, so it is an estimate, and it only
 * applies to events recorded before this time.
 */
export const OWNER_MARK_SINCE = new Date("2026-12-10T04:00:00Z");

/** Chrome on a Mac, and nothing else (Edge, Opera and friends add a token at the end). */
export const OWNER_GUESS_UA_PATTERN =
  "^Mozilla/5\\.0 \\(Macintosh; Intel Mac OS X [0-9_]+\\) AppleWebKit/537\\.36 \\(KHTML, like Gecko\\) Chrome/[0-9.]+ Safari/537\\.36$";

export const OWNER_GUESS_UA_RE = new RegExp(OWNER_GUESS_UA_PATTERN);

/** The same test as OWNER_GUESS_EVENT, for unit tests and for reading one row in Node. */
export function looksLikeOwnerBeforeMark(row: {
  createdAt: Date;
  userAgent?: string | null;
  referrer?: string | null;
  eventData?: string | null;
}): boolean {
  return (
    row.createdAt < OWNER_MARK_SINCE &&
    OWNER_GUESS_UA_RE.test(row.userAgent ?? "") &&
    !(row.referrer ?? "") &&
    !(row.eventData ?? "").includes('"utm_source"')
  );
}

/**
 * Automatic visitors that send an ordinary browser string.
 *
 * The 10 Dec 2026 check found 216 of 297 "visitors" in 30 days were Chrome on
 * Windows that never arrived from anywhere: 106 on one version twelve releases
 * old that loaded the home page about five times a day, 40 on Chrome 99. Real
 * Chrome updates itself within days and reports its version as N.0.0.0, so a
 * desktop Chrome that is well behind, or that reports a full build number, is
 * a script or a crawler. The rule only ever applies to a direct visit: anyone
 * who arrives from a search, a post or a tagged link is counted, whatever the
 * browser.
 *
 * Chrome ships a new version about every four weeks. CHROME_BASE_VERSION was
 * the current one on CHROME_BASE_DATE, and the expected version moves on from
 * there. If the counts ever look too low, check these two against a current
 * Chrome first.
 */
export const CHROME_BASE_VERSION = 158;
export const CHROME_BASE_DATE = new Date("2026-12-10T00:00:00Z");
/** How many versions behind a real person's Chrome may be. */
export const CHROME_ALLOWED_LAG = 2;
const FOUR_WEEKS_S = 28 * 86_400;

const DESKTOP_RE = /Windows NT|Macintosh|X11/;
const CHROME_REDUCED_RE = /Chrome\/[0-9]+\.0\.0\.0( |$)/;

/** The oldest desktop Chrome a real direct visitor is expected to have at this moment. */
export function oldestExpectedChrome(at: Date): number {
  const versionsSinceBase = Math.floor((at.getTime() - CHROME_BASE_DATE.getTime()) / 1000 / FOUR_WEEKS_S);
  return CHROME_BASE_VERSION - CHROME_ALLOWED_LAG + versionsSinceBase;
}

/** The same test as AUTOMATED_GUESS_EVENT, for unit tests and for reading one row in Node. */
export function looksAutomated(row: {
  createdAt: Date;
  userAgent?: string | null;
  referrer?: string | null;
  eventData?: string | null;
}): boolean {
  const ua = row.userAgent ?? "";
  if (!DESKTOP_RE.test(ua) || /Mobile/.test(ua)) return false;
  if ((row.referrer ?? "") || (row.eventData ?? "").includes('"utm_source"')) return false;
  const major = /Chrome\/([0-9]{1,4})/.exec(ua);
  if (!major) return false;
  return !CHROME_REDUCED_RE.test(ua) || Number(major[1]) < oldestExpectedChrome(row.createdAt);
}

const NOT_BOT = sql`(${analyticsEvents.userAgent} is null or ${analyticsEvents.userAgent} !~* ${BOT_UA_PATTERN})`;

const DIRECT_VISIT = sql`(coalesce(${analyticsEvents.referrer}, '') = '' and coalesce(${analyticsEvents.eventData}, '') not like '%"utm_source"%')`;

/** Events that carry the owner mark. */
export const OWNER_EVENT = sql`(coalesce(${analyticsEvents.eventData}, '') like ${"%" + OWNER_MARK + "%"})`;

/** Events from before the mark that look like Marin's own. */
export const OWNER_GUESS_EVENT = sql`(${analyticsEvents.createdAt} < ${OWNER_MARK_SINCE} and coalesce(${analyticsEvents.userAgent}, '') ~ ${OWNER_GUESS_UA_PATTERN} and ${DIRECT_VISIT})`;

const OLDEST_EXPECTED_CHROME = sql`(${sql.raw(String(CHROME_BASE_VERSION - CHROME_ALLOWED_LAG))} + floor(extract(epoch from (${analyticsEvents.createdAt} - timestamptz '${sql.raw(CHROME_BASE_DATE.toISOString())}')) / ${sql.raw(String(FOUR_WEEKS_S))}))`;

/** A direct visit from a desktop Chrome that is out of date or reports a full build number. */
export const AUTOMATED_GUESS_EVENT = sql`(coalesce(
  ${analyticsEvents.userAgent} ~ 'Windows NT|Macintosh|X11' and ${analyticsEvents.userAgent} !~ 'Mobile'
  and ${DIRECT_VISIT}
  and ${analyticsEvents.userAgent} ~ 'Chrome/[0-9]'
  and (${analyticsEvents.userAgent} !~ 'Chrome/[0-9]+\\.0\\.0\\.0( |$)'
       or (substring(${analyticsEvents.userAgent} from 'Chrome/([0-9]{1,4})'))::int < ${OLDEST_EXPECTED_CHROME}),
  false))`;

/** Not a known robot, but Marin's own: the first figure in the dashboard's "left out" line. */
export const OWN_VISIT_EVENT = sql`(${NOT_BOT} and (${OWNER_EVENT} or ${OWNER_GUESS_EVENT}))`;

/** Not a known robot and not Marin, but automatic all the same: the second figure. */
export const AUTOMATED_VISIT_EVENT = sql`(${NOT_BOT} and not ${OWNER_EVENT} and not ${OWNER_GUESS_EVENT} and ${AUTOMATED_GUESS_EVENT})`;

/** Drop crawlers, the smoke test, Marin's own visits and automatic visits from a query over analytics_events. */
export const HUMAN_EVENT = sql`(${NOT_BOT} and not ${OWNER_EVENT} and not ${OWNER_GUESS_EVENT} and not ${AUTOMATED_GUESS_EVENT})`;
