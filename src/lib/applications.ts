"use server";

import { after } from "next/server";
import {
  RESUME_MAX_BYTES,
  applicationLines,
  checkResume,
  looksLike,
  parseApplication,
  type ApplicationInput,
  type ResumeExt,
} from "./application-rules";
import { applicationConfirmation } from "./quote-email";
import { adminClient, passedSpamCheck, sendAlert } from "./server";

const bucket = "resumes";

/**
 * A one-shot signed URL for the browser to PUT a résumé straight to the private bucket, so the
 * file never passes through this server. null means "use the email draft".
 */
export async function prepareResumeUpload(
  file: { name: string; size: number },
  website: string,
  turnstileToken: string,
): Promise<{ path: string; url: string } | null> {
  if (String(website ?? "").trim()) return null; // honeypot, as in saveApplication
  const check = checkResume({ name: String(file?.name ?? ""), size: Number(file?.size) });
  if ("problem" in check) return null;
  // Gates every write to the bucket: without it a script could fill Storage with 5 MB files.
  if (!(await passedSpamCheck(String(turnstileToken ?? "")))) return null;

  const path = `${crypto.randomUUID()}.${check.ext}`;
  try {
    const supabase = adminClient();
    if (!supabase) return null;
    const { data, error } = await supabase.storage.from(bucket).createSignedUploadUrl(path);
    if (error) {
      console.error("Résumé upload not prepared:", error.message);
      return null;
    }
    return { path, url: data.signedUrl };
  } catch (error) {
    console.error("Résumé upload not prepared:", error);
    return null;
  }
}

/** Saves an application, reading and checking its résumé first so a row never points at a missing or fake file. */
export async function saveApplication(input: ApplicationInput): Promise<{ saved: boolean }> {
  const app = parseApplication(input);
  if (!app) return { saved: false };
  // A résumé path only comes from prepareResumeUpload, which already ran the spam check, and is
  // an unguessable UUID. A second check right after the upload often asks the visitor to click.
  if (!app.resumePath && !(await passedSpamCheck(String(input.turnstileToken ?? "")))) return { saved: false };

  let resume: { filename: string; content: Uint8Array } | undefined;
  try {
    const supabase = adminClient();
    if (!supabase) return { saved: false };
    // Timeouts, as in saveQuote: a hung call would leave the applicant on "Sending…" with no email-draft fallback.
    if (app.resumePath) {
      // A replayed path would download up to 5 MB again only to hit the unique constraint.
      const { count, error: lookupError } = await supabase
        .from("job_applications")
        .select("id", { count: "exact", head: true })
        .eq("resume_path", app.resumePath)
        .abortSignal(AbortSignal.timeout(8000));
      if (lookupError || count) {
        console.error("Application not saved:", lookupError?.message ?? "résumé already saved.");
        return { saved: false };
      }
      const { data, error } = await supabase.storage
        .from(bucket)
        .download(app.resumePath, {}, { signal: AbortSignal.timeout(15000) });
      if (error) {
        console.error("Application not saved: résumé not readable:", error.message);
        return { saved: false };
      }
      const ext = app.resumePath.split(".")[1] as ResumeExt;
      const content = new Uint8Array(await data.arrayBuffer());
      if (content.length > RESUME_MAX_BYTES || !looksLike(ext, content)) {
        console.error("Application not saved: résumé failed the size or file-type check.");
        // Not a résumé, so don't keep it; this also makes replaying the path fail at the download.
        await supabase.storage.from(bucket).remove([app.resumePath]);
        return { saved: false };
      }
      resume = { filename: `Resume - ${app.name.replace(/[^\p{L}\p{N} .'-]/gu, "")}.${ext}`, content };
    }

    const { error } = await supabase.from("job_applications").insert({
      name: app.name,
      email: app.email,
      phone: app.phone || null,
      location: app.location || null,
      role: app.role || null,
      availability: app.availability || null,
      experience: app.experience,
      resume_path: app.resumePath,
    }).abortSignal(AbortSignal.timeout(8000));
    if (error) {
      console.error("Application not saved:", error.message);
      return { saved: false };
    }
  } catch (error) {
    console.error("Application not saved:", error);
    return { saved: false };
  }

  const from = "Strategic Freight Group Careers <careers@shipsfg.com>";
  after(() =>
    Promise.all([
      sendAlert({
        from,
        subject: `New job application: ${app.name}`,
        replyTo: app.email,
        text: [
          "Someone applied through the Join Our Team form on shipsfg.com.",
          "",
          ...applicationLines(app),
          "",
          resume ? "Résumé attached." : "No résumé was sent.",
          "Reply to this email to answer the applicant directly. The application is also saved in Supabase.",
        ].join("\n"),
        attachment: resume,
      }),
      // The applicant's copy. Their replies go to OWNER_EMAIL.
      sendAlert({ from, to: app.email, ...applicationConfirmation({ name: app.name, hasResume: Boolean(resume) }) }),
    ]),
  );
  return { saved: true };
}
