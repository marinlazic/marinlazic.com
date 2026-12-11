/**
 * Telling Marin's own visits apart from everyone else's.
 *
 * A browser that is signed in to /admin sends the session cookie with every
 * request, including the tracker's. Events from such a browser are stored
 * with "owner": true and every dashboard query leaves them out (botFilter.ts).
 *
 * The session cookie goes when he signs out, so the first marked event also
 * sets a plain one year cookie, ml_owner. It holds no secret. All it can do is
 * keep that browser's visits out of the numbers.
 *
 * To leave a phone or a second browser out: sign in to /admin on it once.
 * To be counted again, for a test of the tracker: use a private window.
 */
import type { Request, Response } from "express";
import { ONE_YEAR_MS } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";

export const OWNER_COOKIE = "ml_owner";

export function hasOwnerCookie(cookieHeader: string | undefined | null): boolean {
  return /(?:^|;\s*)ml_owner=1(?:\s*;|\s*$)/.test(cookieHeader ?? "");
}

/** True when the request comes from a browser that is, or has been, signed in to the dashboard. */
export function isOwnerRequest(req: Pick<Request, "headers">, user: { role?: string | null } | null | undefined): boolean {
  return user?.role === "admin" || hasOwnerCookie(req.headers.cookie);
}

/** Remember this browser after sign out. Safe to call on every owner request. */
export function rememberOwnerBrowser(req: Request, res: Response): void {
  if (hasOwnerCookie(req.headers.cookie)) return;
  try {
    res.cookie(OWNER_COOKIE, "1", { ...getSessionCookieOptions(req), maxAge: ONE_YEAR_MS });
  } catch {
    // A cookie that cannot be set must never break the tracker.
  }
}

/**
 * Returns the event data to store. A visitor can never set the mark: any
 * "owner" key sent by the browser is removed. For the owner the mark is added.
 */
export function markOwnerEvent(eventData: string | undefined, owner: boolean): string | undefined {
  let parsed: Record<string, unknown> | null = null;
  if (eventData) {
    try {
      const value = JSON.parse(eventData);
      if (value && typeof value === "object" && !Array.isArray(value)) parsed = value as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }
  const hadKey = Boolean(parsed && "owner" in parsed);
  if (parsed && hadKey) delete parsed.owner;
  if (owner) return JSON.stringify({ ...(parsed ?? {}), owner: true });
  if (hadKey) return JSON.stringify(parsed);
  return eventData;
}
