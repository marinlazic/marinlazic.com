// The site footer. Dec 2026: the Burnout design's footer, the same markup the
// Burnout pages use (client/src/burnout): the main pages as rows with a note,
// the social links and Privacy.
import React from "react";
import { FOOT_HTML } from "@/burnout/chrome-html";
import { ChromeStyle } from "./SiteNav";

// Made once so React never resets this markup on a re-render (React 19).
const FOOT_OBJ = { __html: FOOT_HTML };

export function SiteFooter({ className = "" }: { className?: string }) {
  return (
    <>
      <ChromeStyle />
      <footer
        className={`bo-chrome ${className}`}
        dangerouslySetInnerHTML={FOOT_OBJ}
      />
    </>
  );
}
