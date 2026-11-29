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
import { adminClient, sendAlert } from "./server";

const bucket = "resumes";

/**
 * Step 1 of sending a résumé: a one-shot signed upload URL (2 hours, no overwrite) for a fresh
 * `<uuid>.<ext>` in the private bucket. The browser PUTs the file straight to Supabase Storage,
 * so it never passes through this server and no request-size limit applies.
 * `file` is only what the browser claims; the bucket limits check the real bytes.
 * Returns null when the claim breaks the rules or Supabase is unavailable (email-draft fallback).
 */
export async function prepareResumeUpload(file: { name: string; size: number }): Promise<{ path: string; url: string } | null> {
  const check = checkResume({ name: String(file?.name ?? ""), size: Number(file?.size) });
  if ("problem" in check) return null;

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

/**
 * Step 2, or the only step without a résumé. The order is the contract:
 * 1. parseApplication. Invalid -> not saved.
 * 2. With a résumé: download it, which proves the upload landed and gives the alert its
 *    attachment, then check its size and magic bytes. Any failure -> not saved, so a row never
 *    claims a résumé that isn't there and an applicant never loses the one they meant to send.
 * 3. Insert the row. Fails -> not saved, no alert; the uploaded file stays as an orphan.
 * 4. Alert the owner after the response. A failed alert never undoes the save.
 */
export async function saveApplication(input: ApplicationInput): Promise<{ saved: boolean }> {
  const app = parseApplication(input);
  if (!app) return { saved: false };

  let resume: { filename: string; content: Uint8Array } | undefined;
  try {
    const supabase = adminClient();
    if (!supabase) return { saved: false };
    // Timeouts, as in saveQuote: a hung call would leave the applicant on "Sending…" with no email-draft fallback.
    if (app.resumePath) {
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

  after(() =>
    sendAlert({
      from: "Strategic Freight Group Careers <careers@shipsfg.com>",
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
  );
  return { saved: true };
}
