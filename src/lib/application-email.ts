import { applicationLines, type Application } from "./application-rules.ts";
import { button, emailPage, escape, link, mailto, muted, paragraph, quoteBlock, rows, section, type Field } from "./email-layout.ts";

/** First name for a greeting, or "" when the name doesn't look like one (a URL or a sentence typed in to spam). */
export function firstName(name: string) {
  const first = name.normalize("NFC").trim().split(/\s+/)[0] ?? "";
  // \p{M}: combining marks, as in Devanagari names or a decomposed "é".
  return /^\p{L}[\p{L}\p{M}'’-]{0,29}$/u.test(first) ? first : "";
}

/** The owner's alert for a new application. */
export function applicationAlertEmail(app: Application, resumeFile: string | null) {
  const role = [app.role, app.location].filter(Boolean).join(" · ");
  const applied = [`Applied${app.role ? ` for ${app.role}` : ""}`, app.location].filter(Boolean).join(" · ");
  const position: Field[] = [
    ["Role", app.role],
    ["Availability", app.availability],
  ];

  const text = [
    "Someone applied through the Join Our Team form on shipsfg.com.",
    "",
    ...applicationLines(app),
    "",
    resumeFile ? "Résumé attached." : "No résumé was sent.",
    "Reply to this email to answer the applicant directly. The application is also saved in Supabase.",
  ].join("\n");

  const html = emailPage({
    preview: role || "Join Our Team form",
    title: app.name,
    subtitle: applied,
    body: [
      section("Contact", rows([["Email", app.email], ["Phone", app.phone], ["Location", app.location]])),
      position.some(([, value]) => value) ? section("Position", rows(position)) : "",
      section("Experience", quoteBlock(app.experience)),
      section(
        "Résumé",
        `<p style="margin:0;font-size:15px">${resumeFile ? `Attached: <strong>${escape(resumeFile)}</strong>` : `<span style="color:${muted}">None sent. Ask for one when you reply.</span>`}</p>`,
      ),
      button(mailto(app.email), `Reply to ${firstName(app.name) || app.name}`),
    ].join("\n"),
    footer: "Sent from the Join Our Team form on shipsfg.com. Replying goes straight to the applicant. The application is also saved in Supabase.",
  });

  return { subject: `New job application: ${app.name}`, text, html };
}

/**
 * The applicant's "we got it" email. It goes to an address a visitor typed, so apart from a
 * first name it repeats nothing they wrote: the form can't be used to mail someone else a message.
 */
export function applicationThanksEmail(app: Application, sentResume: boolean) {
  const first = firstName(app.name);
  const resume = sentResume
    ? "Your résumé came through too."
    : "You didn’t attach a résumé. If you have one, reply to this email with it attached.";

  const text = [
    first ? `Hi ${first},` : "Hi,",
    "",
    "Thanks for applying to Strategic Freight Group. We received your application, and our team will review it and get back to you.",
    "",
    resume,
    "",
    "Questions in the meantime? Just reply to this email.",
    "",
    "The Strategic Freight Group team",
    "https://shipsfg.com",
    "",
    "You're getting this because this email address was used to apply on shipsfg.com. If that wasn't you, you can ignore it.",
  ].join("\n");

  const html = emailPage({
    preview: "We received your application. Our team will review it and get back to you.",
    title: first ? `Thanks for applying, ${first}.` : "Thanks for applying.",
    body: [
      paragraph("We received your application, and our team will review it and get back to you."),
      paragraph(escape(resume)),
      paragraph("Questions in the meantime? Just reply to this email."),
      paragraph(`The Strategic Freight Group team<br>${link("https://shipsfg.com", "shipsfg.com")}`),
    ].join("\n"),
    footer: "You’re getting this because this email address was used to apply on shipsfg.com. If that wasn’t you, you can ignore it.",
  });

  return { subject: "Thanks for applying to Strategic Freight Group", text, html };
}
