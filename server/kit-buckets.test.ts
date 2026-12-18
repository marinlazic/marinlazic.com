import { afterEach, describe, expect, it, vi } from "vitest";
import { assessmentCompleteTags, bucketForLead, KIT_SOURCE_TAGS } from "./kit";

describe("bucketForLead", () => {
  it("puts each form in its own bucket", () => {
    expect(bucketForLead("direct")).toBe("contact");
    expect(bucketForLead("instagram")).toBe("contact");
    expect(bucketForLead(undefined)).toBe("contact");
    expect(bucketForLead("corporate-enquiry", true)).toBe("corporate");
    expect(bucketForLead("speaking-enquiry", false, true)).toBe("speaking");
    expect(bucketForLead("call-request-assessment_results")).toBe("callRequest");
    expect(bucketForLead("call-request-call_page")).toBe("callRequest");
    expect(bucketForLead("pricing-list-paper")).toBe("waitlistPaper");
    expect(bucketForLead("pricing-list-app")).toBe("waitlistApp");
    expect(bucketForLead("waitlist")).toBe("waitlist");
  });
});

describe("Kit tags per form", () => {
  afterEach(() => vi.unstubAllGlobals());

  async function tagsSentFor(run: (kit: typeof import("./kit")) => void) {
    process.env.KIT_API_KEY = "test-key";
    vi.resetModules();
    const created: string[] = [];
    const fields: Record<string, string>[] = [];
    const taggedIds: number[] = [];
    let nextId = 100;
    vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
      const path = String(url).replace("https://api.kit.com/v4", "");
      const method = init?.method ?? "GET";
      if (method === "POST" && path === "/subscribers") return Response.json({ subscriber: { id: 1 } });
      if (method === "GET" && path.startsWith("/tags")) return Response.json({ tags: [] });
      if (method === "POST" && path === "/tags") {
        created.push(JSON.parse(String(init?.body)).name);
        return Response.json({ tag: { id: nextId++ } });
      }
      const tagged = path.match(/^\/tags\/(\d+)\/subscribers$/);
      if (method === "POST" && tagged) taggedIds.push(Number(tagged[1]));
      if (method === "GET" && path.startsWith("/custom_fields")) return Response.json({ custom_fields: [] });
      if (method === "PUT" && path === "/subscribers/1") fields.push(JSON.parse(String(init?.body)).fields);
      return Response.json({});
    }));
    const kit = await import("./kit");
    run(kit);
    await kit.flushKit();
    return { created, fields, taggedIds };
  }

  it("tags a waitlist sign up with its offer, not as an enquiry", async () => {
    const { created, fields } = await tagsSentFor(k => k.kitOnLead("a@example.com", "A", "waitlistPaper"));
    expect(created).toEqual([KIT_SOURCE_TAGS.waitlistPaper]);
    expect(fields[0].last_source).toBe("source-waitlist-paper");
    expect(fields[0].email_consent).toContain("source-waitlist-paper");
  });

  it("keeps the old enquiry tags on a corporate enquiry", async () => {
    const { created } = await tagsSentFor(k => k.kitOnLead("b@example.com", "B", "corporate"));
    expect(created).toEqual(["source-corporate", "enquiry", "corporate_enquiry"]);
  });

  it("tags a custom program request apart from a coaching application", async () => {
    const { created, taggedIds } = await tagsSentFor(k => k.kitOnApplicationSubmit("c@example.com", "C", true));
    expect(created).toEqual(["source-custom-program"]);
    expect(taggedIds).toEqual([100]); // only the new tag, not application-submitted (20240217)
  });

  it("tags the assessment as its source from the first email", async () => {
    const { created } = await tagsSentFor(k => k.kitOnEmailCapture("d@example.com", "D"));
    expect(created).toEqual(["assessment-started", "source-assessment"]);
  });
});

describe("assessmentCompleteTags", () => {
  it("adds the Water Polo tag only for water polo players", () => {
    expect(assessmentCompleteTags("water-polo")).toContain("Water Polo");
    expect(assessmentCompleteTags("Water Polo")).toContain("Water Polo");
    expect(assessmentCompleteTags("swimming")).not.toContain("Water Polo");
    expect(assessmentCompleteTags(undefined)).toEqual(["assessment-completed", "source-assessment"]);
  });
});
