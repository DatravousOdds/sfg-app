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
    if (status === "loading") set("failed");
  };
  script = s;
  document.head.append(s);
}

function set(next: ChatStatus): void {
  if (next !== "loading") clearTimeout(timer);
  status = next;
  for (const onChange of listeners) onChange();
}
