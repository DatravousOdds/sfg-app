// Rules for a job application, shared by the form (browser), the server actions and `npm test`
// (plain Node with type stripping). Keep this file import-free and directive-free.

/** Max characters per field. The form's `maxLength`s and the server's clipping both read this. */
export const LIMITS = {
  name: 100,
  email: 254,
  phone: 40,
  location: 160,
  role: 160,
  availability: 200,
  experience: 4000,
} as const;

export type ApplicationField = keyof typeof LIMITS;

/** Every field, in display order. */
export const FIELDS = Object.keys(LIMITS) as ApplicationField[];

/** Labels for the alert email and the email-draft fallback. */
export const LABELS: Record<ApplicationField, string> = {
  name: "Name",
  email: "Email",
  phone: "Phone",
  location: "Location",
  role: "Role or area of interest",
  availability: "Availability",
  experience: "Experience and a bit about you",
};

/** Same check as saveQuote and the form's `pattern` (compiled with the v flag, hence the escaped brackets).
 *  Refuses `<>()[]\,;:"`, which make "Prize<victim@x.co>" or a list: the applicant's confirmation goes here. */
const ATOM = String.raw`[^\s@<>\(\)\[\]\\,;:"]+`;
export const EMAIL = new RegExp(`^${ATOM}@${ATOM}\\.${ATOM}$`);

/** 5 MiB. Equal to file_size_limit on the "resumes" bucket (test-enforced). */
export const RESUME_MAX_BYTES = 5 * 1024 * 1024;

/** Allowed extensions and the Content-Type each is uploaded with. Equal to the bucket's allowed_mime_types (test-enforced). */
export const RESUME_TYPES = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
} as const;

export type ResumeExt = keyof typeof RESUME_TYPES;

export const RESUME_ACCEPT = Object.entries(RESUME_TYPES)
  .flatMap(([ext, mime]) => [`.${ext}`, mime])
  .join(",");

/** The only object names the server mints: `<uuid v4>.<ext>`. Anything else coming back from a
 *  client is rejected, so a client can't point a row at another object. */
export const RESUME_PATH = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\.(pdf|docx?)$/;

export type ResumeCheck = { ext: ResumeExt; contentType: (typeof RESUME_TYPES)[ResumeExt] } | { problem: string };

/**
 * Judges a file by extension and size and returns the Content-Type to upload it with.
 * Extension, not `file.type`: browsers report "" for .doc/.docx on machines without Office.
 * `problem` is shown to the applicant as-is.
 */
export function checkResume(file: { name: string; size: number }): ResumeCheck {
  const ext = file.name.slice(file.name.lastIndexOf(".") + 1).toLowerCase();
  if (!file.name.includes(".") || !Object.hasOwn(RESUME_TYPES, ext)) {
    return { problem: "Please choose a PDF, DOC or DOCX file." };
  }
  // Written as !(size > 0) so a NaN size from a hand-crafted request is refused too.
  if (!(file.size > 0)) return { problem: "That file is empty. Please choose another." };
  if (file.size > RESUME_MAX_BYTES) {
    // Rounded up, so 5 MiB plus one byte doesn't read as "5.0 MB".
    const mb = (Math.ceil(file.size / 104857.6) / 10).toFixed(1);
    return { problem: `That file is ${mb} MB. Please choose one up to 5 MB.` };
  }
  return { ext: ext as ResumeExt, contentType: RESUME_TYPES[ext as ResumeExt] };
}

const SIGNATURES: Record<ResumeExt, number[]> = {
  pdf: [0x25, 0x50, 0x44, 0x46, 0x2d], // "%PDF-"
  docx: [0x50, 0x4b, 0x03, 0x04], // ZIP local file header
  doc: [0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1], // OLE2 compound document
};

/**
 * True when the file starts with its format's magic bytes. The bucket only checks the declared
 * Content-Type; this checks the real bytes before the file is emailed to staff. It stops renamed
 * executables, not malicious documents (a .docx check passes any ZIP).
 */
export function looksLike(ext: ResumeExt, bytes: Uint8Array): boolean {
  return SIGNATURES[ext].every((byte, i) => bytes[i] === byte);
}

/** What the browser sends. Typed for the caller only: parseApplication trusts none of it. */
export type ApplicationInput = Record<ApplicationField, string> & {
  /** Honeypot. Hidden from people; bots fill it. */
  website: string;
  /** Object name from prepareResumeUpload after a successful upload, else null. */
  resumePath: string | null;
  /** Cloudflare Turnstile token. Checked only without a résumé; prepareResumeUpload checks it otherwise. */
  turnstileToken: string;
};

/** Trimmed and clipped to LIMITS; name, email and experience non-empty; email matches EMAIL;
 *  optional fields "" when blank; resumePath null or matching RESUME_PATH. */
export type Application = Record<ApplicationField, string> & { resumePath: string | null };

/**
 * The trust boundary for applications. Returns null for a filled honeypot, a non-object, a
 * missing required field, a bad email, or a resumePath the server could not have minted.
 * Non-string values count as "".
 */
export function parseApplication(input: unknown): Application | null {
  if (typeof input !== "object" || input === null) return null;
  const raw = input as Record<string, unknown>;
  const text = (key: string) => (typeof raw[key] === "string" ? raw[key].trim() : "");
  if (text("website")) return null;

  const values = Object.fromEntries(FIELDS.map((field) => [field, text(field).slice(0, LIMITS[field])])) as Record<
    ApplicationField,
    string
  >;
  if (!values.name || !values.experience || !EMAIL.test(values.email)) return null;

  const resumePath = raw.resumePath ?? null;
  if (resumePath !== null && (typeof resumePath !== "string" || !RESUME_PATH.test(resumePath))) return null;
  return { ...values, resumePath };
}

/**
 * "Label: value" lines for every field, blanks included, experience last as its own block.
 * Both the alert body and the email-draft body, so staff read one layout either way.
 */
export function applicationLines(values: Record<ApplicationField, string>): string[] {
  return [
    ...FIELDS.filter((field) => field !== "experience").map((field) => `${LABELS[field]}: ${values[field]}`),
    "",
    `${LABELS.experience}:`,
    values.experience,
  ];
}
