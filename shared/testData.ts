/**
 * The automated smoke test (scripts/smoke.mjs) fills in the real forms with a
 * "+smoke" address such as marin+smoke@marinlazic.coach. Rows written for such
 * an address are test data: they never go to Kit, never alert Marin, and are
 * removed at the end of each run and by the daily job.
 */
export const TEST_EMAIL_PATTERN = /\+(smoke|test\w*|e2etest)@|manus\.emailfix\.test|@sharklasers\.com$/i;

/**
 * SQL fragment for Postgres used by the purge. Narrower on purpose: only the
 * smoke test's own rows are ever deleted automatically; the older test
 * addresses from the Manus days are merely kept out of Kit, alerts and the
 * Follow up section.
 */
export const TEST_EMAIL_SQL_LIKE = "%+smoke@%";

export function isTestEmail(email: string | null | undefined): boolean {
  return Boolean(email) && TEST_EMAIL_PATTERN.test(String(email));
}

/**
 * The same rule as TEST_EMAIL_PATTERN, written for Postgres (used with ~*).
 * The dashboard uses it to keep test rows out of its counts. Nothing is
 * deleted by it.
 */
export const TEST_EMAIL_SQL_REGEX = "\\+(smoke|test\\w*|e2etest)@|manus\\.emailfix\\.test|@sharklasers\\.com$";

/** A value that is shaped like an email address, for Postgres (used with ~). */
export const EMAIL_SHAPE_SQL_REGEX = "^[^@[:space:]]+@[^@[:space:]]+\\.[^@[:space:]]+$";

const EMAIL_SHAPE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** marin+anything@domain is still marin@domain. */
export function withoutPlusTag(email: string): string {
  return email.trim().toLowerCase().replace(/\+[^@]*@/, "@");
}

/**
 * True for a row a real outside person made: the email is shaped like one, it
 * is not a test address, and it is not the owner's own address (with or
 * without a plus tag). Old test rows such as "notanemail" and "Test entry"
 * fail the shape test.
 */
export function isRealPersonEmail(email: string | null | undefined, ownerEmail?: string | null): boolean {
  const value = String(email ?? "").trim();
  if (!EMAIL_SHAPE.test(value)) return false;
  if (isTestEmail(value)) return false;
  if (ownerEmail && withoutPlusTag(value) === withoutPlusTag(ownerEmail)) return false;
  return true;
}
