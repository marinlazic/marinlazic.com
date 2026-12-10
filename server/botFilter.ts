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
  "bot|crawl|spider|slurp|facebookexternalhit|preview|headless|lighthouse|monitor|uptime|probe|scanner|curl|wget|python-requests|node-fetch|axios|postman|okhttp|go-http-client|marinlazic-smoke";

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

const NOT_BOT = sql`(${analyticsEvents.userAgent} is null or ${analyticsEvents.userAgent} !~* ${BOT_UA_PATTERN})`;

/** Events that carry the owner mark. */
export const OWNER_EVENT = sql`(coalesce(${analyticsEvents.eventData}, '') like ${"%" + OWNER_MARK + "%"})`;

/** Events from before the mark that look like Marin's own. */
export const OWNER_GUESS_EVENT = sql`(${analyticsEvents.createdAt} < ${OWNER_MARK_SINCE} and coalesce(${analyticsEvents.userAgent}, '') ~ ${OWNER_GUESS_UA_PATTERN} and coalesce(${analyticsEvents.referrer}, '') = '' and coalesce(${analyticsEvents.eventData}, '') not like '%"utm_source"%')`;

/** Not a robot, but Marin's own: what the dashboard reports as "left out". */
export const OWN_VISIT_EVENT = sql`(${NOT_BOT} and (${OWNER_EVENT} or ${OWNER_GUESS_EVENT}))`;

/** Drop crawlers, the smoke test and Marin's own visits from a query over analytics_events. */
export const HUMAN_EVENT = sql`(${NOT_BOT} and not ${OWNER_EVENT} and not ${OWNER_GUESS_EVENT})`;
