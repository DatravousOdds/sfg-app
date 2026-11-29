"use client";

import { useSyncExternalStore } from "react";
import { getStatus, openChat, subscribe, type ChatStatus } from "@/lib/tawk-widget";

export function ChatLauncher({ src }: { src: string }) {
  const status = useSyncExternalStore(subscribe, getStatus, (): ChatStatus => "idle");
  if (status === "ready") return null;
  const loading = status === "loading";

  return (
    <div className="chat-dock">
      {status === "failed" && (
        <p className="chat-error" role="alert">
          <strong>Chat couldn’t load.</strong>{" "}
          Email <a href="mailto:info@shipsfg.com">info@shipsfg.com</a> or call <a href="tel:+12144523026">(214) 452-3026</a>.
        </p>
      )}
      <button
        type="button"
        className="button primary chat-launcher"
        // Loading uses aria-disabled, not `disabled`: a disabled button drops keyboard focus to <body>, and the retry after a failure must stay one Enter away.
        aria-disabled={loading || undefined}
        aria-busy={loading || undefined}
        onClick={() => openChat(src)}
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
        </svg>
        <span className="chat-dots" aria-hidden="true">…</span>
        <span className="chat-label">{loading ? "Opening chat…" : "Chat with us"}</span>
      </button>
    </div>
  );
}
