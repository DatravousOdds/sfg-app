import assert from "node:assert/strict";
import { createHash, createHmac } from "node:crypto";
import { beforeEach, mock, test } from "node:test";

let insertResult: { error: { message: string; code?: string } | null } = { error: null };
let insertThrows = false;
const inserted: { table: string; row: Record<string, unknown> }[] = [];
let logs: unknown[][] = [];

mock.module("@supabase/supabase-js", {
  namedExports: {
    createClient: () => ({
      from: (table: string) => ({
        insert: (row: Record<string, unknown>) => {
          inserted.push({ table, row });
          return {
            abortSignal: async () => {
              if (insertThrows) throw new Error("fetch failed");
              return insertResult;
            },
          };
        },
      }),
    }),
  },
});

const { POST } = await import("./route.ts");

const SECRET = "whsec_test";

const sign = (raw: string, secret = SECRET) => createHmac("sha1", secret).update(raw).digest("hex");

function send(
  body: unknown,
  opts: { secret?: string; signature?: string | null; eventId?: string | null; raw?: string } = {},
) {
  const raw = opts.raw ?? JSON.stringify(body);
  const headers = new Headers({ "content-type": "application/json" });
  const signature = opts.signature === undefined ? sign(raw, opts.secret) : opts.signature;
  if (signature !== null) headers.set("x-tawk-signature", signature);
  if (opts.eventId !== null) headers.set("x-hook-event-id", opts.eventId ?? "evt_1");
  return POST(new Request("https://shipsfg.test/api/tawk-webhook", { method: "POST", headers, body: raw }));
}

const transcript = {
  event: "chat:transcript_created",
  time: "2026-11-29T16:05:00.000Z",
  property: { id: "p1", name: "SFG" },
  chat: {
    id: "c1",
    visitor: { name: "Jane", email: "jane@shipper.test", city: "Dallas", country: "US" },
    messages: [
      { sender: { t: "v", n: "Jane", id: "v1" }, type: "msg", msg: "Need a dry van Dallas to Tulsa", time: "2026-11-29T16:01:00.000Z" },
      { sender: { t: "a", n: "Sam", id: "a1" }, type: "msg", msg: "Sure, what day?", time: "2026-11-29T16:02:00.000Z" },
    ],
  },
};

const ticket = {
  event: "ticket:create",
  time: "2026-11-29T23:30:00.000Z",
  property: { id: "p1", name: "SFG" },
  requester: { name: "", email: "late@shipper.test" },
  ticket: { id: "t1", humanId: 12, subject: "Flatbed Monday", message: "Two loads of steel, Houston to Austin." },
};

beforeEach(() => {
  insertResult = { error: null };
  insertThrows = false;
  inserted.length = 0;
  logs = [];
  process.env.TAWK_WEBHOOK_SECRET = SECRET;
  process.env.SUPABASE_URL = "https://db.test";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test";
  mock.method(console, "error", (...args: unknown[]) => logs.push(args));
});

test("stores a signed transcript with readable Central-time lines and the whole payload", async () => {
  const res = await send(transcript);
  assert.equal(res.status, 200);
  assert.equal(inserted.length, 1);
  assert.equal(inserted[0].table, "chat_backups");
  const { transcript: lines, ...row } = inserted[0].row;
  assert.deepEqual(row, {
    event_id: "evt_1",
    kind: "chat",
    tawk_id: "c1",
    visitor_email: "jane@shipper.test",
    visitor_name: "Jane",
    payload: transcript,
  });
  assert.match(
    lines as string,
    /^Nov 29, 10:01\sAM CST {2}Visitor \(Jane\): Need a dry van Dallas to Tulsa\nNov 29, 10:02\sAM CST {2}Agent \(Sam\): Sure, what day\?$/,
  );
});

test("stores a signed after-hours ticket, with a blank name as null", async () => {
  const res = await send(ticket);
  assert.equal(res.status, 200);
  assert.deepEqual(inserted, [
    {
      table: "chat_backups",
      row: {
        event_id: "evt_1",
        kind: "ticket",
        tawk_id: "t1",
        visitor_email: "late@shipper.test",
        visitor_name: null,
        transcript: "Subject: Flatbed Monday\n\nTwo loads of steel, Houston to Austin.",
        payload: ticket,
      },
    },
  ]);
});

for (const [why, opts] of [
  ["the signature header is missing", { signature: null }],
  ["the signature is for another secret", { secret: "wrong" }],
  ["the signature is not hex", { signature: "zz" }],
] as const) {
  test(`rejects with 401 and stores nothing when ${why}`, async () => {
    const res = await send(transcript, opts);
    assert.equal(res.status, 401);
    assert.equal(inserted.length, 0);
  });
}

test("rejects with 401 when the body changes after signing", async () => {
  const original = JSON.stringify(transcript);
  const res = await send(null, { raw: original.replace("{", "{ "), signature: sign(original) });
  assert.equal(res.status, 401);
  assert.equal(inserted.length, 0);
});

for (const event of ["chat:start", "chat:end", "visitor:new_event"]) {
  test(`acknowledges ${event} with 200 and stores nothing`, async () => {
    const res = await send({ event, chat: { id: "c1" } });
    assert.equal(res.status, 200);
    assert.equal(inserted.length, 0);
  });
}

for (const raw of ["not json", "[1, 2]"]) {
  test(`acknowledges a signed body that is not a JSON object (${raw}) with 200, stores nothing, and logs`, async () => {
    const res = await send(null, { raw });
    assert.equal(res.status, 200);
    assert.equal(inserted.length, 0);
    assert.equal(logs.length, 1);
  });
}

test("treats a duplicate delivery (insert error 23505) as already saved", async () => {
  insertResult = { error: { message: "duplicate key value violates unique constraint", code: "23505" } };
  const res = await send(transcript);
  assert.equal(res.status, 200);
});

test("answers 500 when the insert fails, logging the event id but no chat content", async () => {
  insertResult = { error: { message: 'relation "chat_backups" does not exist', code: "42P01" } };
  const res = await send(transcript);
  assert.equal(res.status, 500);
  const logged = JSON.stringify(logs);
  assert.match(logged, /evt_1/);
  assert.doesNotMatch(logged, /jane@shipper\.test|Jane|dry van/);
});

test("answers 500 when the insert throws", async () => {
  insertThrows = true;
  const res = await send(transcript);
  assert.equal(res.status, 500);
});

for (const name of ["TAWK_WEBHOOK_SECRET", "SUPABASE_URL", "SUPABASE_SECRET_KEY"]) {
  test(`answers 503 and stores nothing when ${name} is unset`, async () => {
    delete process.env[name];
    const res = await send(transcript);
    assert.equal(res.status, 503);
    assert.equal(inserted.length, 0);
  });
}

test("without X-Hook-Event-Id, keys the row on the body's sha256, the same on a resend", async () => {
  const expected = `sha256:${createHash("sha256").update(JSON.stringify(transcript)).digest("hex")}`;
  assert.equal((await send(transcript, { eventId: null })).status, 200);
  assert.equal((await send(transcript, { eventId: null })).status, 200);
  assert.deepEqual(
    inserted.map(({ row }) => row.event_id),
    [expected, expected],
  );
});

test("stores a transcript missing chat.visitor and chat.messages, with nulls and the payload intact", async () => {
  const drifted = { event: "chat:transcript_created", chat: { id: 7 } };
  const res = await send(drifted);
  assert.equal(res.status, 200);
  assert.deepEqual(inserted[0].row, {
    event_id: "evt_1",
    kind: "chat",
    tawk_id: "7",
    visitor_email: null,
    visitor_name: null,
    transcript: "",
    payload: drifted,
  });
});

test("stores a transcript whose messages have unexpected shapes, hiding nothing that was sent", async () => {
  const drifted = {
    event: "chat:transcript_created",
    chat: { id: "c2", messages: [null, "oops", { sender: { t: "bot" }, msg: "Hello there", time: "later" }] },
  };
  const res = await send(drifted);
  assert.equal(res.status, 200);
  const lines = String(inserted[0].row.transcript).split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[2], /later.*bot.*Hello there/);
  assert.deepEqual(inserted[0].row.payload, drifted);
});

test("strips NUL characters, which Postgres can't store, from every stored string", async () => {
  const withNul = structuredClone(transcript);
  withNul.chat.visitor.name = "Ja\u0000ne";
  withNul.chat.messages[0].msg = "Dry van\u0000 please";
  const res = await send(withNul);
  assert.equal(res.status, 200);
  const { row } = inserted[0];
  assert.equal(row.visitor_name, "Jane");
  assert.match(String(row.transcript), /Dry van please/);
  assert.doesNotMatch(JSON.stringify(row), /\\u0000/);
});

test("rejects a body over 1 MB with 413 before reading it", async () => {
  const raw = JSON.stringify(transcript);
  const headers = new Headers({ "content-length": "1000001", "x-tawk-signature": sign(raw), "x-hook-event-id": "evt_1" });
  const res = await POST(new Request("https://shipsfg.test/api/tawk-webhook", { method: "POST", headers, body: raw }));
  assert.equal(res.status, 413);
  assert.equal(inserted.length, 0);
});

test("acknowledges a ticket that staff opened in tawk.to with 200 and stores nothing", async () => {
  const res = await send({ ...ticket, requester: { ...ticket.requester, type: "agent" } });
  assert.equal(res.status, 200);
  assert.equal(inserted.length, 0);
});
