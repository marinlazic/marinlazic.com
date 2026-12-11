# Burnout design (Dec 2026)

The home page, /library, /insights and /about use the Burnout design Marin approved
as a mockup on 11 Dec 2026. These files are generated from that mockup:

- views.ts: the page markup for each page, with the header and footer, sent by the server.
  Plain lists of programs, articles and client results are baked in for search engines
  and AI tools; the engine replaces them with the drawn cards in the browser.
- styles.ts: the design's styles, loaded only on those pages.
- engine.ts: drawings, scroll scenes, the quiz, the offers row and modal, and the
  programs, insights and about renderers. mountBurnout runs once per page load.
- chrome-html.ts and chrome.ts: the same header and footer, used by SiteNav and
  SiteFooter on every other page.

Email signups go to trpc guides.subscribe (Recovery Guide, Kit), taps go to the
site's analytics events. Client results name no one and carry no injury details;
add those only with each client's okay.
