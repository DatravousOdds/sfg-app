/**
 * Loads tawk.to on demand and owns the status the chat launcher draws from.
 *
 * The status lives at module scope, not in React, because it describes the document (is tawk.to's
 * script in it, has the widget rendered?) and must outlive any one mount of <ChatLauncher>.
 * No imports and no top-level DOM access, so `node --test` loads it and server rendering can import it.
 *
 * Status machine (every other transition is a no-op):
 *   idle    --openChat-->       loading   (inject the script unless one is still in flight; start the 8 s timer)
 *   failed  --openChat-->       loading   (retry: same as above)
 *   loading --Tawk onLoad-->    ready     (maximize, because the visitor is waiting)
 *   loading --script error-->   failed    (ad blocker or offline; fail now rather than at 8 s)
 *   loading --8 s, no onLoad--> failed
 *   failed  --Tawk onLoad-->    ready     (a late load: tawk.to's bubble takes the corner, the window stays closed)
 *
 * Invariants
 * - At most one tawk.to script in the document. A retry injects a new one only after the previous
 *   one fired `error` and was removed. A slow script is waited on again, never doubled.
 * - `ready` is terminal. From then on tawk.to's own bubble is the only launcher.
 * - maximize() runs only on the loading -> ready edge, so the chat never pops open unasked.
 */

export type ChatStatus = "idle" | "loading" | "failed" | "ready";

declare global {
  interface Window {
    Tawk_API?: { onLoad?: () => void; maximize?: () => void };
    Tawk_LoadStart?: Date;
  }
}

let status: ChatStatus = "idle";
let script: HTMLScriptElement | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

export function subscribe(onChange: () => void): () => void {
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

export function getStatus(): ChatStatus {
  return status;
}

/** @param src tawk.to's embed URL, https://embed.tawk.to/<property id>/<widget id> */
export function openChat(src: string): void {
  if (status === "loading" || status === "ready") return;
  set("loading");
  timer = setTimeout(() => {
    if (status === "loading") set("failed");
  }, 8000);
  if (script) return;

  // tawk.to's documented globals, set before its script runs.
  const api = (window.Tawk_API ??= {});
  window.Tawk_LoadStart = new Date();
  api.onLoad = () => {
    const waiting = status === "loading";
    set("ready");
    if (waiting) window.Tawk_API?.maximize?.();
  };

  const s = document.createElement("script");
  s.async = true;
  s.src = src;
  s.charset = "UTF-8";
  s.setAttribute("crossorigin", "*"); // as in tawk.to's own embed snippet
  s.onerror = () => {
    s.remove();
    script = null;
    clearTimeout(timer); // a leftover timer would cut a retry's 8 s short
    if (status === "loading") set("failed");
  };
  script = s;
  document.head.append(s);
}

function set(next: ChatStatus): void {
  status = next;
  for (const onChange of listeners) onChange();
}
