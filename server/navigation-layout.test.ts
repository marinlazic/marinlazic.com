import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("../client/src/hooks/useAnalytics", () => ({
  useAnalytics: () => ({ track: vi.fn() }),
}));

import { Nav } from "../client/src/pages/Home";

// Dec 2026: the site header is the Burnout design's header (client/src/burnout).
// The main pages show as pills, the rest sit under More (Menu on phones), and
// the assessment button is always visible.
function navigation() {
  return renderToStaticMarkup(createElement(Nav));
}
const hrefs = (html: string) => [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);

describe("Site header layout and destinations", () => {
  it("keeps the name as the home link", () => {
    const html = navigation();
    expect(html).toContain('aria-label="Main navigation"');
    expect(html).toMatch(/<a class="wm" href="\/">Marin Lazic<\/a>/);
  });

  it("keeps a menu for the pages that do not fit, and the assessment button", () => {
    const html = navigation();
    expect(html).toContain('<details class="nmore">');
    expect(html).toContain("<summary>");
    expect(html).toMatch(/<a class="btn" href="\/assessment">Take the assessment/);
  });

  it("keeps every existing navigation and conversion destination", () => {
    const links = hrefs(navigation());
    for (const href of [
      "/library",
      "/executive-health-performance",
      "/pricing",
      "/corporate-health-performance",
      "/resources",
      "/about",
      "/speaking",
      "/#contact",
      "/apply",
      "/assessment",
      "/insights",
    ]) {
      expect(links).toContain(href);
    }
  });
});
