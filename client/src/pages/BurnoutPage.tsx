// The Burnout design (Dec 2026), for the home page, /library, /insights and
// /about. The markup, styles and engine are generated from the approved mockup
// (client/src/burnout). The server sends the full page markup, so search
// engines read it; the drawings, quiz, offers and lists are added in the
// browser. Email signups go to the same guide endpoint as the rest of the site,
// and every tap is logged through the site's own analytics.
import { useEffect, useRef } from "react";
import { trpc } from "@/lib/trpc";
import { useAnalytics, getSessionId } from "@/hooks/useAnalytics";
import { getAttribution } from "@/lib/attribution";
import { BURNOUT_VIEWS, HOME_FOOT } from "@/burnout/views";
import { Contact } from "./Home";
import { HOME_FAQS } from "@shared/siteFaq";
import { BURNOUT_CSS as burnoutCss } from "@/burnout/styles";

type View = keyof typeof BURNOUT_VIEWS;

// React 19 resets innerHTML whenever the dangerouslySetInnerHTML object
// changes identity, which would wipe everything the engine draws on the next
// re-render. These objects are made once, so React never touches the markup
// again after the first render.
const CSS_HTML = { __html: burnoutCss };
const VIEW_HTML = Object.fromEntries(
  Object.entries(BURNOUT_VIEWS).map(([k, v]) => [k, { __html: v }]),
) as Record<View, { __html: string }>;
const FOOT_HTML_OBJ = { __html: HOME_FOOT };

export default function BurnoutPage({ view }: { view: View }) {
  const root = useRef<HTMLDivElement>(null);
  const { track } = useAnalytics();
  const subscribe = trpc.guides.subscribe.useMutation();
  const trackRef = useRef(track);
  const subRef = useRef(subscribe.mutateAsync);
  trackRef.current = track;
  subRef.current = subscribe.mutateAsync;

  useEffect(() => {
    const path = window.location.pathname;
    let mounted = true;
    const dbg = (m: string) => {
      if (!/bodebug/.test(window.location.search)) return;
      const el = document.createElement("pre");
      el.className = "bo-debug";
      el.textContent = m;
      document.body.prepend(el);
    };
    dbg("effect ran");
    window.addEventListener("error", (e) => dbg("ERR " + e.message + " @" + e.filename + ":" + e.lineno));
    import("@/burnout/engine").then(({ mountBurnout }) => {
      dbg("engine loaded, mounted=" + mounted);
      if (!mounted) return;
      try { mountBurnout({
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
      }); dbg("mount done"); const rep = () => { const out: string[] = []; document.querySelectorAll(".stage").forEach((st) => { const e = st as HTMLElement; out.push("stage " + e.clientWidth + "x" + e.clientHeight + " css h=" + getComputedStyle(e).height + " top=" + getComputedStyle(e).top); }); document.querySelectorAll(".bxp").forEach((b) => { const e = b as HTMLElement; const im = e.querySelector("img"); const cs = getComputedStyle(e); out.push("bxp " + e.className + " w=" + e.style.width + " box=" + e.offsetWidth + "x" + e.offsetHeight + " op=" + cs.opacity + " tf=" + cs.transform + " vis=" + cs.visibility + " disp=" + cs.display + " img=" + (im ? im.naturalWidth + "/" + im.complete + " " + im.offsetWidth + "x" + im.offsetHeight + " op=" + getComputedStyle(im).opacity : "none")); }); const q = document.querySelector(".qz-q"); out.push("quiz=" + (q ? q.textContent : "none")); out.push("proof svg=" + document.querySelectorAll("[data-proof] svg").length + " menu=" + (document.querySelector("[data-menu2]")?.children.length ?? -1) + " forms=" + document.querySelectorAll("[data-form] input").length + " bodyPad=" + getComputedStyle(document.body).paddingTop); dbg(out.join("\n")); }; setTimeout(rep, 1500); setTimeout(rep, 6000); } catch (e) { dbg("MOUNT ERR " + String((e as Error)?.stack || e)); }
    }).catch((e) => dbg("IMPORT ERR " + String(e)));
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
                  <p>{f.a}</p>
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
