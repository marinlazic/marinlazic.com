// Turns the file a person picks into what the server can read: spreadsheets
// become text here in the browser, photos are made smaller, PDFs go as they are.

export type ProgramSource = { text: string } | { mime: "application/pdf" | "image/jpeg"; data: string };

/** A message written for the person, shown as it is. */
export class FileProblem extends Error {}

export const ACCEPT = ".pdf,.xlsx,.csv,.tsv,.txt,image/*,application/pdf";
// A request to the site can be 4.5 MB, and sending a file adds a third.
const MAX_PDF = 3_000_000;
const MAX_TEXT = 60_000;

const toBase64 = (blob: Blob) =>
  new Promise<string>((ok, no) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => no(new FileProblem("I could not open that file. Try again, or paste the program."));
    r.readAsDataURL(blob);
  });

/**
 * One spreadsheet cell as text. Excel turns "8-10" into a date, so dates are
 * written back as the two numbers, small one first, and marked.
 */
export function cellText(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) {
    const [a, b] = [v.getUTCDate(), v.getUTCMonth() + 1].sort((x, y) => x - y);
    return `${a}-${b} (date)`;
  }
  return String(v).replace(/\s+/g, " ").trim();
}

export function sheetsToText(sheets: { sheet: string; data: unknown[][] }[]): string {
  return sheets
    .map(s => {
      const rows = s.data.map(r => r.map(cellText).join("\t").trimEnd()).filter(r => r.trim());
      return rows.length ? (sheets.length > 1 ? `Sheet: ${s.sheet}\n` : "") + rows.join("\n") : "";
    })
    .filter(Boolean)
    .join("\n\n");
}

async function shrinkPhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    // Long phone screenshots keep more height so small text stays readable.
    const k = Math.min(1, 2400 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * k));
    c.height = Math.max(1, Math.round(img.naturalHeight * k));
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.6]) {
      const b = await new Promise<Blob | null>(ok => c.toBlob(ok, "image/jpeg", q));
      if (b && b.size < MAX_PDF) return b;
    }
    throw new Error("too big");
  } catch {
    throw new FileProblem("I could not open that photo. Take a screenshot of it and send that.");
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function readProgramFile(file: File): Promise<ProgramSource> {
  const ext = file.name.toLowerCase().split(".").pop() ?? "";
  if (file.type === "application/pdf" || ext === "pdf") {
    if (file.size > MAX_PDF) throw new FileProblem("That PDF is over 3 MB. Send a screenshot of one week, or paste it.");
    return { mime: "application/pdf", data: await toBase64(file) };
  }
  if (file.type.startsWith("image/") || ["heic", "heif"].includes(ext)) return { mime: "image/jpeg", data: await toBase64(await shrinkPhoto(file)) };
  if (ext === "xlsx") {
    let text = "";
    try {
      const { default: readExcel } = await import("read-excel-file/browser");
      text = sheetsToText((await readExcel(file)) as { sheet: string; data: unknown[][] }[]);
    } catch (err) {
      console.error("[ProgramCheck] Spreadsheet:", err);
      throw new FileProblem("I could not open that spreadsheet. Save it as a PDF and send that, or paste it.");
    }
    if (!text) throw new FileProblem("That spreadsheet looks empty. Try another file, or paste the program.");
    return { text: text.slice(0, MAX_TEXT) };
  }
  if (["csv", "tsv", "txt"].includes(ext) || file.type.startsWith("text/")) {
    const text = (await file.text()).trim();
    if (!text) throw new FileProblem("That file is empty. Try another one, or paste the program.");
    return { text: text.slice(0, MAX_TEXT) };
  }
  if (["xls", "numbers", "doc", "docx", "pages"].includes(ext)) throw new FileProblem("I can't open that type. Save it as a PDF and send that, or paste the program.");
  throw new FileProblem("Send a PDF, a spreadsheet (.xlsx or .csv) or a photo. Or paste the program.");
}
