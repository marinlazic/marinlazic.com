// The Burnout design (Dec 2026), for the home page, /library, /insights and
// /about. The markup, styles and engine are generated from the approved mockup
// (client/src/burnout). The server sends the full page markup, so search
// engines read it; the drawings, quiz, offers and lists are added in the
// browser. Email signups go to the same guide endpoint as the rest of the site,
// and every tap is logged through the site's own analytics.
import { useEffect, useRef } from "react";
import { seatsLine } from "@shared/appSeats";
import { trpc } from "@/lib/trpc";
import { useAnalytics, getSessionId } from "@/hooks/useAnalytics";
import { getAttribution } from "@/lib/attribution";
import { BURNOUT_VIEWS, HOME_FOOT } from "@/burnout/views";
import { Contact } from "./Home";
import { HOME_FAQS } from "@shared/siteFaq";
import { BURNOUT_CSS as burnoutCss } from "@/burnout/styles";

type View = keyof typeof BURNOUT_VIEWS;

// An answer can hold paragraphs (blank line) and list lines ("- Label: text").
function FaqAnswer({ text }: { text: string }) {
  return (
    <>
      {text.split("\n\n").map((block, i) => {
        const lines = block.split("\n");
        if (lines.every(l => l.startsWith("- "))) {
          return (
            <ul className="afq-list" key={i}>
              {lines.map(l => {
                const t = l.slice(2);
                const c = t.indexOf(": ");
                return (
                  <li key={t}>
                    {c > 0 ? <><b>{t.slice(0, c)}</b>{t.slice(c)}</> : t}
                  </li>
                );
              })}
            </ul>
          );
        }
        const c = block.indexOf(": ");
        if (c > 0 && c < 30) return <p key={i}><b>{block.slice(0, c)}</b>{block.slice(c)}</p>;
        return <p key={i}>{block}</p>;
      })}
    </>
  );
}

// React 19 resets innerHTML whenever the dangerouslySetInnerHTML object
// changes identity, which would wipe everything the engine draws on the next
// re-render. These objects are made once, so React never touches the markup
// again after the first render.
// .sec and .cta set "padding: X 0 0", which wipes the side padding of .pg on
// wide screens. Put the 64px sides back above the tablet breakpoint.
const PAD_FIX = "@media (min-width:1025px){.pg.sec,.pg.cta{padding-left:64px;padding-right:64px}}.iword{padding-bottom:.12em}.afq p+p,.afq ul+p,.afq p+ul{margin-top:12px}.afq-list{list-style:none;padding:0;margin:12px 0 0}.afq-list li{padding:10px 0;border-top:1px solid rgba(0,0,0,.08)}.afq-list li:first-child{border-top:0}.afq b{font-weight:700;color:#141412}";
const CSS_HTML = { __html: burnoutCss + PAD_FIX };
const VIEW_HTML = Object.fromEntries(
  Object.entries(BURNOUT_VIEWS).map(([k, v]) => [k, { __html: v }]),
) as Record<View, { __html: string }>;
const FOOT_HTML_OBJ = { __html: HOME_FOOT };

export default function BurnoutPage({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null);
  const { track } = useAnalytics();
  const subscribe = trpc.guides.subscribe.useMutation();
  const utils = trpc.useUtils();
  const trackRef = useRef(track);
  const subRef = useRef(subscribe.mutateAsync);
  trackRef.current = track;
  subRef.current = subscribe.mutateAsync;

  useEffect(() => {
    const path = window.location.pathname;
    let mounted = true;
    import("@/burnout/engine").then(({ mountBurnout }) => {
      if (!mounted) return;
      mountBurnout({
        seatsLine: () => utils.appSeats.fetch().then(seatsLine),
        track: (name: string, data?: Record<string, unknown>) => trackRef.current(name, data as never),
        subscribe: ({ email, firstName, placement }: { email: string; firstName?: string; placement: string }) => {
          const a = getAttribution();
          return subRef.current({
            guide: "recovery",
            email,
            firstName,
            placement,
            sessionId: getSessionId() || undefined,
            landingPath: a.landingPath,
            referrer: a.referrer,
            utmSource: a.utm_source,
            utmMedium: a.utm_medium,
            utmCampaign: a.utm_campaign,
          });
        },
      });
    });
    return () => {
      mounted = false;
      // The engine owns global listeners and styles for the whole window. When
      // the visitor moves to a page in the old design inside the app, load that
      // page fresh so nothing carries over.
      setTimeout(() => {
        if (window.location.pathname !== path) window.location.reload();
      }, 0);
    };
  }, []);

  return (
    <>
      <style dangerouslySetInnerHTML={CSS_HTML} />
      <div ref={root} className="bo" dangerouslySetInnerHTML={VIEW_HTML[view]} />
      {view === "home" && (
        <>
          <section className="pg sec" aria-label="Questions">
            <div className="lab">
              Questions <span>Coaching with Marin</span>
            </div>
            <h2 className="h2" style={{ marginTop: 24 }}>
              Health and performance coaching in Sydney and online.
            </h2>
            <div className="afqs">
              {HOME_FAQS.map(f => (
                <details className="afq" key={f.q}>
                  <summary>{f.q}</summary>
                  <FaqAnswer text={f.a} />
                </details>
              ))}
            </div>
          </section>
          <div className="bg-ivory text-ink">
            <div className="ml-wrap pb-20 lg:pb-28">
              <Contact />
            </div>
          </div>
          <div className="bo" dangerouslySetInnerHTML={FOOT_HTML_OBJ} />
        </>
      )}
    </>
  );
}

export const BurnoutHome = () => <BurnoutPage view="home" />;
export const BurnoutPrograms = () => <BurnoutPage view="programs" />;
export const BurnoutInsights = () => <BurnoutPage view="insights" />;
export const BurnoutAbout = () => <BurnoutPage view="about" />;
