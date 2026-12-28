// Styles for the Burnout header and footer on pages that are not built from
// the Burnout engine. Every rule sits under .bo-chrome, so nothing reaches the
// page content. Matches client/src/burnout/styles.ts.
export const CHROME_CSS = `
.bo-chrome{--iv:#faf9f5;--ink:#141413;--body:#3d3d3a;--oat:#f0eee6;--stone:#e6e3da;--line:#dddbd0;--ash:#b0aea5;--bnav:64px;font-family:Inter,sans-serif}
.bo-chrome .pg{max-width:1440px;margin:0 auto;padding:0 64px}
.bo-chrome .wm{font-family:'DM Sans',Inter,sans-serif;font-weight:700;color:var(--ink);font-size:21px;text-decoration:none;white-space:nowrap;margin:0}
.bo-chrome .btn{display:inline-flex;align-items:center;justify-content:center;gap:10px;height:40px;padding:0 16px;border-radius:8px;background:var(--ink);color:var(--iv);font:500 15px Inter,sans-serif;border:0;text-decoration:none;cursor:pointer;white-space:nowrap;transition:background .15s}
.bo-chrome .btn:hover{background:var(--body)}
.bo-chrome .ar{display:inline-flex}
.bo-chrome .ar svg{transition:transform .2s}
.bo-chrome .btn:hover .ar svg{transform:translateX(3px)}
header.bo-chrome{position:sticky;top:0;z-index:50;height:var(--bnav);background:var(--iv);border-bottom:1px solid var(--line)}
header.bo-chrome .pg{height:100%;display:flex;align-items:center;justify-content:space-between;gap:16px}
.bo-chrome .nl{display:flex;gap:8px;align-items:center}
.bo-chrome .nl a:not(.btn){text-decoration:none;font:500 15px Inter,sans-serif;padding:8px 12px;border-radius:8px;background:var(--oat);color:var(--ink)}
.bo-chrome .nl a:not(.btn):hover{background:var(--stone)}
.bo-chrome .nmore{position:relative}
.bo-chrome .nmore summary{list-style:none;cursor:pointer;font:500 15px Inter,sans-serif;padding:8px 12px;border-radius:8px;background:var(--oat);color:var(--ink)}
.bo-chrome .nmore summary::-webkit-details-marker{display:none}
.bo-chrome .nmore .mb{display:none}
.bo-chrome .nmenu{position:absolute;right:0;top:calc(100% + 8px);background:var(--iv);border:1px solid var(--line);border-radius:12px;padding:8px;min-width:220px;display:grid;gap:2px}
.bo-chrome .nmenu a{text-decoration:none;font:500 16px Inter,sans-serif;color:var(--ink);padding:10px 12px;border-radius:8px;background:none!important}
.bo-chrome .nmenu a:hover{background:var(--oat)!important}
.bo-chrome .nmenu .mo{display:none}
footer.bo-chrome{background:var(--ink);color:var(--ash);padding:56px 0 100px}
footer.bo-chrome a{color:var(--iv);text-decoration:none}
footer.bo-chrome .wm{color:var(--iv)}
.bo-chrome .fg2{display:grid;grid-template-columns:1fr 2fr;gap:48px}
.bo-chrome .flinks{list-style:none;margin:0;padding:0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 32px}
.bo-chrome .flinks a{display:flex;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.12);font:500 16px Inter,sans-serif}
.bo-chrome .flinks span{opacity:.6;font-size:14px}
.bo-chrome .fbot{display:flex;flex-wrap:wrap;justify-content:space-between;gap:16px;margin-top:40px;padding-top:20px;border-top:1px solid rgba(255,255,255,.12);font:500 14px Inter,sans-serif}
.bo-chrome .fsoc{display:flex;flex-wrap:wrap;gap:20px}
@media (max-width:1024px){
 .bo-chrome .pg{padding:0 32px}
 .bo-chrome .nl a:not(.btn){display:none}
 .bo-chrome .nl .nmenu a{display:block!important}
 .bo-chrome .nmore .dk{display:none}.bo-chrome .nmore .mb{display:inline}
}
@media (max-width:760px){
 .bo-chrome{--bnav:56px}
 .bo-chrome .pg{padding:0 20px}
 .bo-chrome .wm{font-size:19px}
 .bo-chrome .nl .btn{height:38px;padding:0 12px;font-size:14px}
 .bo-chrome .nl .btn .ar{display:none}
 .bo-chrome .fg2{grid-template-columns:1fr;gap:28px}
 .bo-chrome .flinks{grid-template-columns:1fr}
}
@media (max-width:385px){
 header.bo-chrome .pg{padding:0 14px;gap:8px}
 .bo-chrome .wm{font-size:17px}
 .bo-chrome .nl{gap:6px}
 .bo-chrome .nl .btn{padding:0 10px;font-size:13px}
 .bo-chrome .nmore summary{padding:8px 10px;font-size:14px}
}
`;
