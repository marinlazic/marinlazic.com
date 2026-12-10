/**
 * The line under every form that collects an email. It tells the person,
 * before they send, that they will get follow up email and the weekly email,
 * so the site has their consent under the Spam Act 2003. Keep the wording in
 * step with CONSENT_WORDING in shared/consent.ts, which Kit records.
 */
export function ConsentNote({ className = "" }: { className?: string }) {
  return (
    <p className={`ml-small mt-3 ${className}`}>
      I will follow up by email, and you also get my weekly email. Unsubscribe any time.{" "}
      <a href="/privacy" className="underline underline-offset-2">
        Privacy
      </a>
      .
    </p>
  );
}
