"use client";

import { useState } from "react";
import { AddressInput } from "@/components/address-input";
import { Turnstile, takeToken } from "@/components/turnstile";
import { EMAIL, FIELDS, LIMITS, RESUME_ACCEPT, applicationLines, checkResume, type ApplicationField } from "@/lib/application-rules";
import { shortenForDraft } from "@/lib/draft";
import { sendApplication } from "@/lib/send-application";

const inbox = "info@shipsfg.com";
/** Drivers don't use this form: they fill out the onboarding packet on this outside site. */
const driverOnboarding = "https://carrierpacket.link/a/p";

type Status =
  | { kind: "editing" }
  | { kind: "sending" }
  /** Saving or uploading failed. `resumeName`: the file they chose, which they must now attach themselves. */
  | { kind: "draft"; href: string; resumeName: string | null }
  | { kind: "received"; firstName: string; email: string };

function draftHref(values: Record<ApplicationField, string>): string {
  const lines = applicationLines({ ...values, experience: shortenForDraft(values.experience) });
  const body = ["Hello Strategic Freight Group,", "", ...lines].join("\r\n");
  return `mailto:${inbox}?subject=${encodeURIComponent("Job Application - Strategic Freight Group")}&body=${encodeURIComponent(body)}`;
}

export function ApplicationForm() {
  const [status, setStatus] = useState<Status>({ kind: "editing" });
  const [resume, setResume] = useState<File | null>(null);
  const [team, setTeam] = useState<"office" | "driver" | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Enter on a focused radio submits the form, even while the office section is hidden.
    if (team !== "office") return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const data = new FormData(form);
    const values = Object.fromEntries(FIELDS.map((field) => [field, String(data.get(field) ?? "")])) as Record<
      ApplicationField,
      string
    >;
    setStatus({ kind: "sending" });
    if (await sendApplication(values, String(data.get("website") ?? ""), resume, () => takeToken(form))) {
      setResume(null);
      setStatus({ kind: "received", firstName: values.name.trim().split(/\s+/)[0], email: values.email.trim() });
    } else {
      setStatus({ kind: "draft", href: draftHref(values), resumeName: resume?.name ?? null });
    }
  }

  if (status.kind === "received") {
    return (
      // Focused on mount so screen readers land on the confirmation.
      <div className="quote-form application-received" role="status" tabIndex={-1} ref={(panel) => panel?.focus()}>
        <span className="received-icon" aria-hidden="true">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <h3>Application received</h3>
        <p>
          Thanks, {status.firstName}. We’ll review your application and reach out at <strong>{status.email}</strong>.
        </p>
        <p className="form-note">
          Questions in the meantime? Email <a className="contact-email" href={`mailto:${inbox}`}>{inbox}</a>.
        </p>
        <button className="text-button" type="button" onClick={() => setStatus({ kind: "editing" })}>
          Send another application
        </button>
      </div>
    );
  }

  return (
    <form className="quote-form" onSubmit={onSubmit} aria-labelledby="application-form-title">
      <h3 id="application-form-title">Let’s grow together.</h3>
      <fieldset className="team-pick">
        <legend>Which team are you joining?</legend>
        <div className="team-options">
          <label className="team-option">
            <input type="radio" name="team" checked={team === "office"} onChange={() => setTeam("office")} />
            <span>
              <strong>Office team</strong>
              <span>Sales, dispatch or operations. Apply right here.</span>
            </span>
          </label>
          <label className="team-option">
            <input type="radio" name="team" checked={team === "driver"} onChange={() => setTeam("driver")} />
            <span>
              <strong>Driver</strong>
              <span>Sign up through our onboarding packet.</span>
            </span>
          </label>
        </div>
      </fieldset>
      {team === null ? (
        <p className="form-note">
          Questions first? Email <a className="contact-email" href={`mailto:${inbox}`}>{inbox}</a>
        </p>
      ) : null}
      {team === "driver" ? (
        <div className="team-next">
          <p className="driver-title">Drivers onboard on carrierpacket.link</p>
          <p className="form-note" id="driver-onboarding-note">Fill out your information in our onboarding packet, not this form. It opens in a new tab.</p>
          <div className="form-submit">
            <a className="button primary" href={driverOnboarding} target="_blank" rel="noopener" aria-describedby="driver-onboarding-note">
              Start Driver Onboarding
              <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
                <path d="M4 12l8-8M5 4h7v7" />
              </svg>
            </a>
            <p className="form-note">
              Questions? Email <a className="contact-email" href={`mailto:${inbox}`}>{inbox}</a>
            </p>
          </div>
        </div>
      ) : null}
      {/* Hidden, not removed, so switching to Driver and back keeps what they typed. */}
      <div className="team-next" hidden={team !== "office"}>
        <p className="form-intro">Tell us about yourself and the role you want. Fields marked * are required.</p>
        <div className="hp" aria-hidden="true">
          <label htmlFor="application-website">Website</label>
          <input id="application-website" name="website" tabIndex={-1} autoComplete="off" />
        </div>
        <fieldset>
          <legend className="eyebrow">About you</legend>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="application-name">Your name *</label>
              <input id="application-name" name="name" autoComplete="name" maxLength={LIMITS.name} required />
            </div>
            <div className="form-field">
              <label htmlFor="application-email">Email *</label>
              <input id="application-email" name="email" type="email" autoComplete="email" pattern={EMAIL.source} maxLength={LIMITS.email} required />
            </div>
            <div className="form-field">
              <label htmlFor="application-phone">Phone</label>
              <input id="application-phone" name="phone" type="tel" autoComplete="tel" maxLength={LIMITS.phone} />
            </div>
            <div className="form-field">
              <label htmlFor="application-location">Location</label>
              <AddressInput cities id="application-location" name="location" placeholder="City, state" maxLength={LIMITS.location} />
            </div>
          </div>
        </fieldset>
        <fieldset>
          <legend className="eyebrow">The role you want</legend>
          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="application-role">Role or area of interest</label>
              <input id="application-role" name="role" placeholder="Sales, dispatch, operations…" maxLength={LIMITS.role} />
            </div>
            <div className="form-field">
              <label htmlFor="application-availability">Availability</label>
              <input id="application-availability" name="availability" placeholder="Start date, full or part-time" maxLength={LIMITS.availability} />
            </div>
            <div className="form-field form-wide">
              <label htmlFor="application-experience">Experience and a bit about you *</label>
              <textarea id="application-experience" name="experience" rows={5} placeholder="Past roles, skills, and what you’re looking for" maxLength={LIMITS.experience} required />
            </div>
            <ResumeField file={resume} onChange={setResume} />
          </div>
        </fieldset>
        <Turnstile />
        <div className="form-submit">
          <button className="button primary" type="submit" disabled={status.kind === "sending"}>
            {status.kind === "sending" ? "Sending…" : "Join Our Team"} <span aria-hidden="true">→</span>
          </button>
          <p className="form-note">
            Or email us at <a className="contact-email" href={`mailto:${inbox}`}>{inbox}</a>
          </p>
        </div>
        {status.kind === "draft" ? (
          <div className="quote-draft" role="alert">
            <p><strong>We couldn’t send your application online.</strong></p>
            <p>Your answers are in an email draft instead. Open it, then send it from your email app.</p>
            {status.resumeName ? <p><strong>Attach your résumé ({status.resumeName}) before you send it.</strong></p> : null}
            <a className="button primary" href={status.href}>Open Email Draft <span aria-hidden="true">→</span></a>
          </div>
        ) : null}
      </div>
    </form>
  );
}

function formatSize(bytes: number) {
  return bytes < 1048576 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
}

/**
 * Optional résumé: a drop zone plus "Choose file", a label for a visually hidden file input so
 * keyboard users get the native picker. `file` is the source of truth and only ever holds a file
 * checkResume accepted; a rejected pick or drop clears it and shows the problem at once.
 */
function ResumeField({ file, onChange }: { file: File | null; onChange: (file: File | null) => void }) {
  const [problem, setProblem] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  function take(picked: File | undefined) {
    if (!picked) return;
    const check = checkResume(picked);
    setProblem("problem" in check ? check.problem : null);
    onChange("problem" in check ? null : picked);
  }

  return (
    <div className="form-field form-wide">
      <label htmlFor="application-resume">Résumé (optional)</label>
      <div
        className={dragging ? "resume-drop dragging" : "resume-drop"}
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setDragging(false);
        }}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          take(event.dataTransfer.files[0]);
        }}
      >
        <input
          id="application-resume"
          type="file"
          accept={RESUME_ACCEPT}
          aria-describedby="application-resume-status"
          onChange={(event) => {
            take(event.currentTarget.files?.[0]);
            // Emptied after every pick, so picking the same file again still fires onChange.
            event.currentTarget.value = "";
          }}
        />
        <span className="resume-icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            {file ? (
              <>
                <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
                <path d="M14 3v5h5" />
              </>
            ) : (
              <>
                <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5" />
                <path d="M4 15v4a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-4" />
              </>
            )}
          </svg>
        </span>
        <div id="application-resume-status" className="resume-status">
          <p>{file ? file.name : "Drag your résumé here"}</p>
          <p>{file ? `${formatSize(file.size)} · Ready to send` : "PDF, DOC or DOCX, up to 5 MB."}</p>
        </div>
        <label className="button" htmlFor="application-resume">{file ? "Replace" : "Choose file"}</label>
        {file ? (
          <button className="text-button" type="button" onClick={() => onChange(null)}>
            Remove
          </button>
        ) : null}
      </div>
      {problem ? <p className="form-error" role="alert">{problem}</p> : null}
    </div>
  );
}
