"use client";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Turnstile, takeToken } from "@/components/turnstile";
import { saveChatQuote } from "@/lib/chat-quote";
import { PERSON, QUOTE, STEPS, chatDetails, contactKind, nextStep, splitNameCompany, summary, type Answers } from "@/lib/chat-script";
import { shortenForDraft } from "@/lib/draft";
import { getStatus, openChat, subscribe, type ChatStatus } from "@/lib/tawk-widget";

type Entry = {
  kind: "bot" | "me" | "summary" | "handoff" | "sending" | "sent" | "failed";
  time: string;
  text?: string;
  replies?: readonly string[];
};
type Chat = { log: Entry[]; step: number; answers: Answers; done: boolean };

const central = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", minute: "2-digit" });
const now = () => central.format(new Date());
const ask = (step: number): Entry => ({ kind: "bot", text: STEPS[step].ask, replies: STEPS[step].replies, time: now() });
const handoff = (text: string): Entry[] => [{ kind: "bot", text, time: now() }, { kind: "handoff", time: now() }];
const fresh = (): Chat => ({ log: [ask(0)], step: 0, answers: {}, done: false });

/** The site's chat: a scripted quote assistant. "Chat with a person" hands over to tawk.to when it's set up. */
export function ChatAssistant({ tawkSrc }: { tawkSrc?: string }) {
  const tawk = useSyncExternalStore(subscribe, getStatus, (): ChatStatus => "idle");
  const [open, setOpen] = useState(false);
  const [chat, setChat] = useState<Chat | null>(null);
  const [draft, setDraft] = useState("");
  const logRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const launcherRef = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<"step" | "launcher" | null>(null);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
    if (!focusNext.current) return;
    // The button or field that had focus is gone after each step, so hand focus to the next thing to answer.
    const input = inputRef.current && !inputRef.current.disabled ? inputRef.current : null;
    const target =
      focusNext.current === "launcher" ? launcherRef.current : (log?.querySelector<HTMLElement>("[data-next] :is(button, a)") ?? input);
    focusNext.current = null;
    target?.focus({ preventScroll: true });
  }, [chat, open]);

  // The visitor chose a person and tawk.to's own window took over.
  if (tawk === "ready") return null;

  function show() {
    focusNext.current = "step";
    setChat((c) => c ?? fresh());
    setOpen(true);
  }

  function hide() {
    focusNext.current = "launcher";
    setOpen(false);
  }

  if (!open || !chat) {
    return (
      <div className="chat-dock">
        <button ref={launcherRef} type="button" className="button primary chat-launcher" onClick={show}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
          </svg>
          <span className="chat-label">Chat with us</span>
        </button>
      </div>
    );
  }

  const { log, step, answers, done } = chat;
  const typing = !done && !STEPS[step]?.replies;

  function add(entries: Entry[], patch?: Partial<Chat>) {
    focusNext.current = "step";
    setChat((c) => c && { ...c, ...patch, log: [...c.log, ...entries] });
  }

  async function answer(raw: string) {
    const text = raw.trim().slice(0, 300);
    if (!text || done) return;
    const me: Entry = { kind: "me", text, time: now() };
    const key = STEPS[step].key;
    if (key === "contact" && !contactKind(text)) {
      return add([me, { kind: "bot", text: "I need just a phone number or email, like 214-555-0100 or you@company.com.", time: now() }]);
    }
    const next = { ...answers, [key]: text };
    const following = nextStep(step, next);
    setDraft("");
    if (following < STEPS.length) {
      const readback: Entry[] = STEPS[following].readback ? [{ kind: "summary", time: now() }] : [];
      return add([me, ...readback, ask(following)], { answers: next, step: following });
    }

    // Only say it was sent once the server confirms it.
    add([me, { kind: "sending", time: now() }], { answers: next, step: following, done: true });
    let saved = false;
    try {
      const token = formRef.current ? await takeToken(formRef.current) : "";
      saved = (await saveChatQuote({ answers: next, turnstileToken: token })).saved;
    } catch {
      saved = false;
    }
    focusNext.current = "step";
    setChat((c) => c && { ...c, log: [...c.log.filter((e) => e.kind !== "sending"), { kind: saved ? "sent" : "failed", time: now() }] });
  }

  function pick(label: string) {
    if (label === PERSON) return add([{ kind: "me", text: label, time: now() }, ...handoff("Sure. Here's how to reach the SFG team.")]);
    if (step === 0 && label !== QUOTE) {
      return add([{ kind: "me", text: label, time: now() }, ...handoff("The team handles that directly. Here's how to reach them.")]);
    }
    answer(label);
  }

  const { name } = splitNameCompany(answers.nameCompany ?? "");
  const draftHref =
    "mailto:info@shipsfg.com?subject=" +
    encodeURIComponent("Quote request from the chat") +
    "&body=" +
    encodeURIComponent(
      ["Hello Strategic Freight Group,", "", shortenForDraft(chatDetails(answers)), `Name and company: ${answers.nameCompany ?? ""}`, `Phone or email: ${answers.contact ?? ""}`].join("\r\n"),
    );
  const last = log.length - 1;

  return (
    <section className="assistant" aria-label="Chat with Strategic Freight Group" onKeyDown={(e) => e.key === "Escape" && hide()}>
      <header className="assistant-head">
        <div className="assistant-top">
          <div>
            <h2>Strategic Freight Group</h2>
            <p className="assistant-status">Virtual assistant</p>
          </div>
          <button type="button" className="assistant-close" aria-label="Close chat" onClick={hide}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <button type="button" className="assistant-person" onClick={() => add(handoff("Sure. Here's how to reach the SFG team."))}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21a8 8 0 0 1 16 0" />
          </svg>
          {PERSON}
        </button>
      </header>

      <div ref={logRef} className="assistant-log" role="log" aria-live="polite">
        <p className="assistant-meta">Today · times in Central</p>
        {log.map((entry, i) => {
          const isLast = i === last;
          const next = isLast ? "" : undefined;
          const named = entry.kind !== "me" && entry.kind !== "sending" && (i === 0 || log[i - 1].kind === "me");
          return (
            <Fragment key={i}>
              {named && <p className="assistant-meta assistant-who">SFG assistant · {entry.time}</p>}
              {entry.kind === "bot" && <p className="assistant-bot">{entry.text}</p>}
              {entry.kind === "bot" && entry.replies && isLast && !done && (
                <div className="assistant-replies" data-next={next}>
                  {entry.replies.map((label) => (
                    <button key={label} type="button" className="assistant-option" onClick={() => pick(label)}>
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {entry.kind === "me" && (
                <p className="assistant-me">
                  <span className="vh">You: </span>
                  {entry.text}
                </p>
              )}
              {entry.kind === "summary" && (
                <div className="assistant-card">
                  <p>
                    <strong>Here&apos;s what I have:</strong>
                  </p>
                  <ul className="assistant-summary">
                    {summary(answers).map(([label, value]) => (
                      <li key={label}>
                        <span>{label}</span>
                        {value}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {entry.kind === "handoff" && (
                <div className="assistant-card" data-next={next}>
                  {tawkSrc && (
                    <button
                      type="button"
                      className="button primary"
                      // aria-disabled, not disabled: a disabled button drops keyboard focus, and a retry must stay one Enter away.
                      aria-disabled={tawk === "loading" || undefined}
                      aria-busy={tawk === "loading" || undefined}
                      onClick={() => openChat(tawkSrc)}
                    >
                      {tawk === "loading" ? "Opening chat…" : "Chat with a person"}
                    </button>
                  )}
                  {tawkSrc && tawk === "failed" && isLast && <p role="alert">The live chat couldn&apos;t load. Call or email us instead.</p>}
                  <a className="assistant-option" href="tel:+12144523026">Call (214) 452-3026</a>
                  <a className="assistant-option" href="mailto:info@shipsfg.com">Email info@shipsfg.com</a>
                  {isLast && !done && (
                    <button type="button" className="assistant-link" onClick={() => add([ask(step)])}>
                      Keep going with the assistant
                    </button>
                  )}
                </div>
              )}
              {entry.kind === "sending" && <p className="assistant-meta">Sending to SFG…</p>}
              {entry.kind === "sent" && (
                <>
                  <p className="assistant-bot">
                    Thanks{name ? `, ${name.split(" ")[0]}` : ""}. Your request is with SFG. The team will reach out with pricing and availability.
                  </p>
                  <div className="assistant-card" data-next={next}>
                    <p className="assistant-sent">
                      <span aria-hidden="true">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M5 12l5 5 9-10" />
                        </svg>
                      </span>
                      <span>
                        <strong>Sent to SFG at {entry.time} Central</strong>
                        The team will reach out at {answers.contact}.
                      </span>
                    </p>
                    <button
                      type="button"
                      className="assistant-option"
                      onClick={() => {
                        focusNext.current = "step";
                        setChat(fresh());
                      }}
                    >
                      Start a new request
                    </button>
                  </div>
                </>
              )}
              {entry.kind === "failed" && (
                <>
                  <p className="assistant-bot assistant-failed">
                    I couldn&apos;t send that to SFG. Please call 214-452-3026 or email info@shipsfg.com. Your answers are in the email below.
                  </p>
                  <div className="assistant-card" data-next={next}>
                    <a className="button primary" href={draftHref}>Email my answers to SFG</a>
                    <a className="assistant-option" href="tel:+12144523026">Call (214) 452-3026</a>
                  </div>
                </>
              )}
            </Fragment>
          );
        })}
      </div>

      <form
        ref={formRef}
        className="assistant-form"
        onSubmit={(e) => {
          e.preventDefault();
          answer(draft);
        }}
      >
        <Turnstile />
        <div className="assistant-row">
          <label htmlFor="assistant-answer" className="vh">Your answer</label>
          <input
            ref={inputRef}
            id="assistant-answer"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={done ? "Chat ended" : typing ? "Type your answer" : "Pick an option above"}
            disabled={!typing}
            autoComplete="off"
            maxLength={300}
          />
          <button type="submit" className="button primary assistant-send" aria-label="Send" disabled={!typing || !draft.trim()}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
        <p className="assistant-meta">
          We save your answers when you send them. See our <a href="/privacy">privacy notice</a>.
        </p>
      </form>
    </section>
  );
}
