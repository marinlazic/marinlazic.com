// Marin is not offering calls (18 Dec 2026). The results email and the public
// pages that used to offer one must not, and the results email keeps his
// Olympic line.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { buildAssessmentEmailHtml } from "./email";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

describe("no calls offered", () => {
  it("results email keeps the Olympic line and offers no call", () => {
    const html = buildAssessmentEmailHtml("Sam Test", { occupation: "athlete" }, true, "https://marinlazic.com/report/x");
    expect(html).toContain("the same framework I use with Olympic athletes");
    expect(html).not.toMatch(/\bcall\b/i);
  });

  it("report page, program pages and the call page show no call request", () => {
    for (const p of ["client/src/pages/Report.tsx", "client/src/pages/ProgramDetails.tsx", "client/src/pages/BookACall.tsx"]) {
      expect(read(p)).not.toContain("CallRequest");
    }
  });

  it("lead reply drafts are told never to suggest a call", () => {
    const src = read("server/followup.ts");
    expect(src).toContain("never suggest, offer or mention a call");
    expect(src).not.toContain("a short call");
  });
});
