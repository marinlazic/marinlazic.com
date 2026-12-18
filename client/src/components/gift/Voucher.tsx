// The front of the gift voucher, drawn in the page. Matches the PDF in
// server/giftPdf.ts (same layout and Christmas colours). Used as a live
// preview on /gift and on the thank you page.
import { treeSvg, starSvg } from "@shared/giftArt";
import { giftLine, type GiftId } from "@shared/gifts";

const TREE = { __html: treeSvg(undefined, "meet") };
const STAR = { __html: starSvg(10) };

export function VoucherPreview(props: {
  gift: GiftId;
  programSlug?: string | null;
  recipientName: string;
  buyerName?: string | null;
  message?: string | null;
  code?: string;
  validUntil: string;
  className?: string;
}) {
  const first = props.recipientName.trim().split(/\s+/)[0] || "you";
  return (
    <div className={`gv-voucher ${props.className ?? ""}`} role="img" aria-label={`Gift voucher for ${first}`}>
      <div className="l">
        <div className="top">
          <b>Marin Lazic</b>
          <span>
            <span dangerouslySetInnerHTML={STAR} /> Gift voucher, Christmas 2026
          </span>
        </div>
        <div className="mid">
          <div className="k">For</div>
          <div className="for">{first}.</div>
          <div className="what">{giftLine(props.gift, props.programSlug)}</div>
          {props.message ? (
            <div className="msg">
              {props.message}
              {props.buyerName ? <i>From {props.buyerName}</i> : null}
            </div>
          ) : props.buyerName ? (
            <div className="msg">From {props.buyerName}</div>
          ) : null}
        </div>
        <div className="bot">
          <div className="qr">QR</div>
          <div className="code">
            Code<b>{props.code ?? "ML-XXXX-XXXX"}</b>
          </div>
          <div>
            Valid until<b>{props.validUntil}</b>Activate at marinlazic.com/redeem
          </div>
        </div>
      </div>
      <div className="r">
        <span dangerouslySetInnerHTML={TREE} />
        <div className="ribbon" />
      </div>
    </div>
  );
}
