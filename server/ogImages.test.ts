import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { OG_PAGES, ogImageUrl } from "../shared/ogImages";
import { PROGRAMS } from "../shared/programs";
import { PUBLIC_PAGES, getPageMeta } from "../client/src/data/siteMetadata";

const PUB = path.resolve(__dirname, "../client/public");
const exists = (url: string) => fs.existsSync(path.join(PUB, url));

describe("share images", () => {
  it("every page and program share image file exists", () => {
    const paths = [...Object.keys(OG_PAGES), ...PROGRAMS.map(p => `/library/${p.slug}`)];
    for (const p of paths) expect(exists(ogImageUrl(p)!), p).toBe(true);
  });

  it("no public page uses the old black share image", () => {
    for (const p of Object.keys(PUBLIC_PAGES)) {
      const head = getPageMeta(p);
      if (head.notFound) continue;
      expect(head.ogImage, p).not.toMatch(/og-homepage/);
      expect(exists(head.ogImage!), p).toBe(true);
    }
    for (const p of ["/resources/sleep", "/library/strength-for-runners"]) {
      expect(getPageMeta(p).ogImage).toBe(ogImageUrl(p));
    }
  });
});
