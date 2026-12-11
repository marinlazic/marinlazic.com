// The site header, used on every public page. Dec 2026: the Burnout design's
// header, the same markup the Burnout pages use (client/src/burnout), so every
// page shares one menu. Every destination the old header had is still here:
// the main pages as pills, About, Insights, Speaking, Contact and Apply under
// More (Menu on small screens), and the assessment button.
import React from "react";
import { useEffect, useRef } from "react";
import { useAnalytics } from "@/hooks/useAnalytics";
import { NAV_HTML } from "@/burnout/chrome-html";
import { CHROME_CSS } from "@/burnout/chrome";

// Made once so React never resets this markup on a re-render (React 19).
const CHROME_OBJ = { __html: CHROME_CSS };

// Made once so React never resets this markup on a re-render (React 19).
const NAV_OBJ = { __html: NAV_HTML };

export const NAV_LEFT = [
  { label: "Programs", href: "/library" },
  { label: "Coaching", href: "/executive-health-performance" },
  { label: "Pricing", href: "/pricing" },
  { label: "Corporate", href: "/corporate-health-performance" },
  { label: "Resources", href: "/resources" },
];

export const NAV_RIGHT = [
  { label: "About", href: "/about" },
  { label: "Speaking", href: "/speaking" },
  { label: "Contact", href: "/#contact" },
];

export function ChromeStyle() {
  return <style dangerouslySetInnerHTML={CHROME_OBJ} />;
}

export function SiteNav() {
  const ref = useRef<HTMLElement>(null);
  const { track } = useAnalytics();
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest("a");
      if (!a) return;
      if (a.classList.contains("btn")) track("cta_click", { button: "nav_check_score" });
      const menu = el.querySelector("details");
      if (menu) menu.open = false;
    };
    el.addEventListener("click", onClick);
    return () => el.removeEventListener("click", onClick);
  }, [track]);
  return (
    <>
      <ChromeStyle />
      <header
        ref={ref}
        aria-label="Main navigation"
        className="bo-chrome"
        dangerouslySetInnerHTML={NAV_OBJ}
      />
    </>
  );
}
