import { applicationLines, type Application } from "./application-rules.ts";
import { button, confirmation, day, emailPage, escape, firstName, mailto, muted, quoteBlock, rows, section, type Field } from "./email-layout.ts";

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

export function applicationConfirmation({ name, hasResume }: { name: string; hasResume: boolean }, sentAt = new Date()) {
  return confirmation({
    subject: "We received your application",
    name,
    heading: "We have your application.",
    lead: "We’ll review it and reach out at this email address.",
    facts: [
      // The form is only for the office team: drivers sign up through the onboarding packet.
      ["Team", "Office team"],
      ["Résumé", hasResume ? "Included" : "Not included"],
      ["Sent", day(sentAt)],
    ],
    next: [
      "If your experience is a fit, we’ll contact you about next steps.",
      "To add anything, like an updated résumé, just reply to this email.",
    ],
    why: "You’re getting this because someone applied to join our team at shipsfg.com with this email address. If that wasn’t you, you can ignore it.",
  });
}
