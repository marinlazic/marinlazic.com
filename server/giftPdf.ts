// The printable gift voucher: two A5 landscape pages in one PDF.
// Front: who it is for, what it is, the code and a QR to /redeem, beside the
// Christmas tree drawing. Back: the three activation steps on pine.
// Rendered from HTML with the same headless Chromium as the other PDFs.
import QRCode from "qrcode";
import { launchBrowser } from "./pdf";
import { GIFT_STEPS, formatDateAu, giftLine, type GiftId } from "../shared/gifts";
import { XMAS, starSvg, treeSvg } from "../shared/giftArt";

export type VoucherData = {
  code: string;
  gift: GiftId;
  programSlug?: string | null;
  recipientName: string;
  buyerName?: string | null;
  message?: string | null;
  expiresAt: Date;
  origin: string;
};

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function redeemUrl(origin: string, code: string) {
  return `${origin}/redeem?code=${encodeURIComponent(code)}`;
}

export async function buildVoucherHtml(v: VoucherData): Promise<string> {
  const qr = await QRCode.toString(redeemUrl(v.origin, v.code), { type: "svg", margin: 0, color: { dark: XMAS.ink, light: "#ffffff" } });
  const first = v.recipientName.trim().split(/\s+/)[0] || "you";
  const valid = formatDateAu(v.expiresAt);
  return `<!DOCTYPE html><html lang="en-AU"><head><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@500;700&family=Inter:wght@400;500;600&display=swap" rel="stylesheet">
<style>
@page{size:210mm 148mm;margin:0}
*{box-sizing:border-box;margin:0}
body{font-family:Inter,Helvetica,Arial,sans-serif;color:#3D3D3A;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;height:148mm;overflow:hidden;page-break-after:always;position:relative}
.page:last-child{page-break-after:auto}
.front{display:grid;grid-template-columns:118mm 92mm;background:${XMAS.ivory}}
.l{padding:11mm 10mm 9mm 11mm;display:flex;flex-direction:column}
.top{display:flex;justify-content:space-between;align-items:center;border-bottom:0.5mm solid ${XMAS.ink};padding-bottom:2.6mm}
.top b{font:700 13pt 'DM Sans',Helvetica,sans-serif;color:${XMAS.ink}}
.top span{font:500 8pt Inter,Helvetica,sans-serif;color:${XMAS.holly};display:flex;align-items:center;gap:1.5mm}
.mid{flex:1;display:flex;flex-direction:column;justify-content:center}
.k{font:500 9pt Inter,sans-serif;color:#5E5D59}
.for{font:700 40pt/1 'DM Sans',Helvetica,sans-serif;color:${XMAS.ink};letter-spacing:-1.6pt;margin:1mm 0 3mm}
.what{font:500 10.5pt/1.4 Inter,sans-serif;color:${XMAS.ink};max-width:92mm}
.msg{font:400 9.5pt/1.5 Inter,sans-serif;border-left:0.9mm solid ${XMAS.holly};padding-left:3mm;margin-top:4mm;max-width:92mm}
.msg i{display:block;font-style:normal;color:#5E5D59;margin-top:1mm}
.bot{display:grid;grid-template-columns:19mm auto 1fr;gap:4mm;align-items:center;border-top:0.25mm solid #DDDBD0;padding-top:3.5mm}
.bot svg{width:19mm;height:19mm;display:block}
.bot div{font:400 7.5pt/1.4 Inter,sans-serif;color:#5E5D59}
.bot b{display:block;font:600 9pt Inter,sans-serif;color:${XMAS.ink}}
.bot .code b{white-space:nowrap;font:700 12pt 'DM Sans',sans-serif;letter-spacing:0.6pt;color:${XMAS.holly}}
.r{position:relative;overflow:hidden}
.r > svg{position:absolute;inset:0;width:100%;height:100%}
.ribbon{position:absolute;left:0;top:0;bottom:0;width:4mm;background:${XMAS.holly}}
.ribbon::after{content:"";position:absolute;left:1.5mm;top:0;bottom:0;width:1mm;background:${XMAS.gold}}
.back{background:${XMAS.pine};color:${XMAS.chalk};padding:12mm 13mm 10mm;display:flex;flex-direction:column}
.back .top{border-color:${XMAS.chalk}}
.back .top b{color:${XMAS.chalk}}
.back .top span{color:${XMAS.gold}}
.steps{flex:1;display:grid;grid-template-columns:repeat(3,1fr);gap:8mm;align-content:center}
.steps i{display:block;font:700 34pt/1 'DM Sans',sans-serif;font-style:normal;color:${XMAS.gold};margin-bottom:3mm}
.steps h4{font:700 12pt/1.25 'DM Sans',sans-serif;color:#fff;margin-bottom:2mm}
.steps p{font:400 9pt/1.5 Inter,sans-serif;color:${XMAS.chalk}}
.fine{display:flex;justify-content:space-between;gap:8mm;border-top:0.25mm solid rgba(241,234,221,.4);padding-top:3.5mm;font:400 7.5pt/1.5 Inter,sans-serif;color:${XMAS.chalk}}
</style></head><body>
<section class="page front">
  <div class="l">
    <div class="top"><b>Marin Lazic</b><span>${starSvg(11)} Gift voucher, Christmas 2026</span></div>
    <div class="mid">
      <div class="k">For</div>
      <div class="for">${esc(first)}.</div>
      <div class="what">${esc(giftLine(v.gift, v.programSlug))}</div>
      ${v.message ? `<div class="msg">${esc(v.message)}${v.buyerName ? `<i>From ${esc(v.buyerName)}</i>` : ""}</div>` : v.buyerName ? `<div class="msg">From ${esc(v.buyerName)}</div>` : ""}
    </div>
    <div class="bot">
      ${qr}
      <div class="code">Code<b>${esc(v.code)}</b></div>
      <div>Valid until<b>${esc(valid)}</b>Activate at marinlazic.com/redeem</div>
    </div>
  </div>
  <div class="r">${treeSvg(undefined, "meet")}<div class="ribbon"></div></div>
</section>
<section class="page back">
  <div class="top"><b>How to activate</b><span>${starSvg(11)} Takes two minutes</span></div>
  <div class="steps">${GIFT_STEPS.map((s, i) => `<div><i>${i + 1}</i><h4>${esc(s.h)}</h4><p>${esc(s.t)}</p></div>`).join("")}</div>
  <div class="fine"><span>I will email you on 27 December with these steps too.<br>Questions? Reply to that email. It comes to me.</span><span>Code ${esc(v.code)}. Valid until ${esc(valid)}.<br>No fees. Not redeemable for cash. marinlazic.com</span></div>
</section>
</body></html>`;
}

export async function renderVoucherPdf(v: VoucherData): Promise<Buffer> {
  const html = await buildVoucherHtml(v);
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: "networkidle0", timeout: 20_000 }).catch(async () => {
      // Fonts did not load in time: render with the fallback fonts rather than fail.
      await page.setContent(html, { waitUntil: "load" });
    });
    const pdf = await page.pdf({ width: "210mm", height: "148mm", printBackground: true, margin: { top: "0", right: "0", bottom: "0", left: "0" } });
    return Buffer.from(pdf);
  } finally {
    await browser.close();
  }
}
