import { beforeEach, describe, expect, it, vi } from "vitest";

// The recorder writes through trackEvent. Capture what it would store.
const stored: Array<{ eventType: string; eventData?: string | null }> = [];
vi.mock("./db", async importOriginal => {
  const actual = await importOriginal<typeof import("./db")>();
  return {
    ...actual,
    trackEvent: vi.fn(async (row: { eventType: string; eventData?: string | null }) => {
      stored.push(row);
    }),
  };
});

import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type Cookie = { name: string; value: string; options: Record<string, unknown> };

function context(opts: { role?: "admin" | "user"; cookie?: string }): { ctx: TrpcContext; cookies: Cookie[] } {
  const cookies: Cookie[] = [];
  const user = opts.role
    ? ({
        id: 1,
        openId: "sample-user",
        email: "sample@example.com",
        name: "Sample User",
        loginMethod: "password",
        role: opts.role,
        createdAt: new Date(),
        updatedAt: new Date(),
        lastSignedIn: new Date(),
      } as NonNullable<TrpcContext["user"]>)
    : null;
  const ctx: TrpcContext = {
    user,
    req: {
      protocol: "https",
      headers: { "user-agent": "vitest", ...(opts.cookie ? { cookie: opts.cookie } : {}) },
    } as TrpcContext["req"],
    res: {
      cookie: (name: string, value: string, options: Record<string, unknown>) => {
        cookies.push({ name, value, options });
      },
    } as unknown as TrpcContext["res"],
  };
  return { ctx, cookies };
}

const event = { eventType: "page_view", eventData: JSON.stringify({ path: "/assessment", referrer: "" }), sessionId: "s1", referrer: "" };

describe("analytics.track and the owner's own visits", () => {
  beforeEach(() => {
    stored.length = 0;
  });

  it("stores a visitor's event unchanged and sets no cookie", async () => {
    const { ctx, cookies } = context({});
    await appRouter.createCaller(ctx).analytics.track(event);
    expect(stored).toHaveLength(1);
    expect(stored[0].eventData).toBe(event.eventData);
    expect(cookies).toHaveLength(0);
  });

  it("marks an event from a browser signed in to the dashboard and remembers the browser", async () => {
    const { ctx, cookies } = context({ role: "admin" });
    await appRouter.createCaller(ctx).analytics.track(event);
    expect(JSON.parse(stored[0].eventData!)).toEqual({ path: "/assessment", referrer: "", owner: true });
    expect(cookies).toHaveLength(1);
    expect(cookies[0].name).toBe("ml_owner");
    expect(cookies[0].value).toBe("1");
    expect(cookies[0].options.httpOnly).toBe(true);
    expect(cookies[0].options.secure).toBe(true);
  });

  it("still marks the browser after sign out, from the cookie alone", async () => {
    const { ctx, cookies } = context({ cookie: "ml_owner=1" });
    await appRouter.createCaller(ctx).analytics.track(event);
    expect(JSON.parse(stored[0].eventData!).owner).toBe(true);
    expect(cookies).toHaveLength(0);
  });

  it("does not mark a signed in account that is not the admin", async () => {
    const { ctx } = context({ role: "user" });
    await appRouter.createCaller(ctx).analytics.track(event);
    expect(stored[0].eventData).toBe(event.eventData);
  });

  it("removes a mark a visitor tries to send", async () => {
    const { ctx } = context({});
    await appRouter.createCaller(ctx).analytics.track({ ...event, eventData: JSON.stringify({ path: "/", owner: true }) });
    expect(JSON.parse(stored[0].eventData!)).toEqual({ path: "/" });
  });

  it("records the event even if the response cannot set a cookie", async () => {
    const { ctx } = context({ role: "admin" });
    (ctx.res as unknown as { cookie: unknown }).cookie = () => {
      throw new Error("headers already sent");
    };
    await appRouter.createCaller(ctx).analytics.track(event);
    expect(stored).toHaveLength(1);
    expect(JSON.parse(stored[0].eventData!).owner).toBe(true);
  });
});
