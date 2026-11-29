// tawk.to retries any non-2xx for up to 12 h with the same X-Hook-Event-Id, so every status is a
// retry decision. 503 (config unset), 401 (bad signature) and 500 (insert failed) can land once fixed.
// Everything else is 200, including duplicates (23505) and signed bodies we can't parse.
// No "@/" imports, so `node --test` loads this file as is. No `runtime` export: cacheComponents forbids it.
import { createClient } from "@supabase/supabase-js";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

type Json = Record<string, unknown>;

type ChatBackupRow = {
  event_id: string;
  kind: "chat" | "ticket";
  tawk_id: string | null;
  visitor_email: string | null;
  visitor_name: string | null;
  transcript: string;
  payload: Json;
};

type Verdict =
  | { kind: "forged" }
  | { kind: "unreadable"; event_id: string }
  | { kind: "ignored" }
  | { kind: "store"; row: ChatBackupRow };

const centralTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/Chicago",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

const roles = new Map<unknown, string>([
  ["v", "Visitor"],
  ["a", "Agent"],
  ["s", "System"],
]);

export async function POST(request: Request): Promise<Response> {
  const secret = process.env.TAWK_WEBHOOK_SECRET;
  if (!secret) {
    console.error("Chat backup not saved: TAWK_WEBHOOK_SECRET is not set.");
    return reply(503);
  }

  // tawk.to signs the bytes it sent. request.text() would decode and re-encode them.
  const verdict = readDelivery(Buffer.from(await request.arrayBuffer()), request.headers, secret);
  if (verdict.kind === "forged") {
    console.error("Chat backup rejected: bad X-Tawk-Signature.");
    return reply(401);
  }
  // tawk.to signed it, so a retry would resend the same bytes for 12 h.
  if (verdict.kind === "unreadable") {
    console.error("Chat backup skipped: signed body is not a JSON object:", verdict.event_id);
    return reply(200);
  }
  if (verdict.kind === "ignored") return reply(200);

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error("Chat backup not saved: SUPABASE_URL / SUPABASE_ANON_KEY are not set.");
    return reply(503);
  }

  const { row } = verdict;
  try {
    const supabase = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    // No .select(): anon has no read policy. 10 s answers well inside tawk.to's 30 s timeout.
    const { error } = await supabase
      .from("chat_backups")
      .insert(row)
      .abortSignal(AbortSignal.timeout(10000));
    // 23505: this event_id is already stored, so this is a retry of a delivery we saved.
    // Only error.message is logged: details can echo the row, which holds the chat.
    if (error && error.code !== "23505") {
      console.error("Chat backup not saved:", row.event_id, error.message);
      return reply(500);
    }
    return reply(200);
  } catch (error) {
    console.error("Chat backup not saved:", row.event_id, error instanceof Error ? error.message : String(error));
    return reply(500);
  }
}

function readDelivery(raw: Buffer, headers: Headers, secret: string): Verdict {
  if (!signedBy(secret, raw, headers.get("x-tawk-signature"))) return { kind: "forged" };

  // A retry resends the same bytes, so their hash is a stable dedupe key if the header is ever missing.
  const event_id =
    headers.get("x-hook-event-id")?.trim() || `sha256:${createHash("sha256").update(raw).digest("hex")}`;
  let body: unknown;
  try {
    body = JSON.parse(raw.toString("utf8"));
  } catch {
    return { kind: "unreadable", event_id };
  }
  if (!isJson(body)) return { kind: "unreadable", event_id };

  if (body.event === "chat:transcript_created") {
    const tawk_id = text(child(body, "chat").id);
    return { kind: "store", row: { event_id, kind: "chat", tawk_id, ...fromTranscript(body), payload: body } };
  }
  if (body.event === "ticket:create") {
    const tawk_id = text(child(body, "ticket").id);
    return { kind: "store", row: { event_id, kind: "ticket", tawk_id, ...fromTicket(body), payload: body } };
  }
  return { kind: "ignored" };
}

function signedBy(secret: string, raw: Buffer, header: string | null): boolean {
  if (!header) return false;
  const expected = createHmac("sha1", secret).update(raw).digest();
  // Hex decoding stops at the first non-hex character, so junk comes out short and fails the length check.
  const given = Buffer.from(header.trim(), "hex");
  return given.length === expected.length && timingSafeEqual(given, expected);
}

// Field names come from tawk.to's docs and are unverified. A missing field becomes null or an empty
// line, never a rejection: a non-2xx would make tawk.to retry for 12 h and then drop the chat.
function fromTranscript(body: Json): Pick<ChatBackupRow, "visitor_email" | "visitor_name" | "transcript"> {
  const chat = child(body, "chat");
  const visitor = child(chat, "visitor");
  const messages = Array.isArray(chat.messages) ? chat.messages : [];
  return {
    visitor_email: text(visitor.email),
    visitor_name: text(visitor.name),
    transcript: messages
      .map((item) => {
        const message = isJson(item) ? item : {};
        const sender = child(message, "sender");
        return `${central(message.time)}  ${speaker(sender.t, text(sender.n))}: ${text(message.msg) ?? ""}`;
      })
      .join("\n"),
  };
}

function fromTicket(body: Json): Pick<ChatBackupRow, "visitor_email" | "visitor_name" | "transcript"> {
  const requester = child(body, "requester");
  const ticket = child(body, "ticket");
  return {
    visitor_email: text(requester.email),
    visitor_name: text(requester.name),
    transcript: `Subject: ${text(ticket.subject) ?? "(none)"}\n\n${text(ticket.message) ?? ""}`,
  };
}

function speaker(type: unknown, name: string | null): string {
  const role = roles.get(type) ?? text(type) ?? "Unknown";
  return name ? `${role} (${name})` : role;
}

// Staff are in Texas. A time we can't parse is shown as sent, so nothing is hidden.
function central(time: unknown): string {
  const raw = text(time) ?? "";
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? raw : centralTime.format(date);
}

function isJson(value: unknown): value is Json {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function child(parent: Json, key: string): Json {
  const value = parent[key];
  return isJson(value) ? value : {};
}

// tawk.to ids may be numeric.
function text(value: unknown): string | null {
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function reply(status: 200 | 401 | 500 | 503): Response {
  return new Response(null, { status });
}
