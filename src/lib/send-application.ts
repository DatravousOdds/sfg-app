import { checkResume, type ApplicationField } from "./application-rules";
import { prepareResumeUpload, saveApplication } from "./applications";

/**
 * The browser side of applying. With a résumé: get an upload URL, PUT the file, then save, so a
 * failed upload saves nothing. One spam-check token per application: the upload step checks it
 * when there's a résumé, the save step when there isn't.
 * Any failure, including a throw (network, an action ID that rotated on deploy), is false.
 */
export async function sendApplication(
  values: Record<ApplicationField, string>,
  website: string,
  resume: File | null,
  takeToken: () => Promise<string>,
): Promise<boolean> {
  try {
    const token = await takeToken();
    let resumePath: string | null = null;
    if (resume) {
      const check = checkResume(resume);
      if ("problem" in check) return false;
      const ticket = await prepareResumeUpload({ name: resume.name, size: resume.size }, website, token);
      if (!ticket) return false;
      // Plain fetch keeps supabase-js and every Supabase key out of the browser; the URL's token is the authorization.
      // 2 minutes covers 5 MB on a slow phone connection; a stalled upload then falls back to the email draft.
      const res = await fetch(ticket.url, {
        method: "PUT",
        headers: { "content-type": check.contentType },
        body: resume,
        signal: AbortSignal.timeout(120_000),
      });
      if (!res.ok) return false;
      resumePath = ticket.path;
    }
    return (await saveApplication({ ...values, website, resumePath, turnstileToken: token })).saved;
  } catch {
    return false;
  }
}
