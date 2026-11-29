import assert from "node:assert/strict";
import { afterEach, beforeEach, mock, test } from "node:test";

type FakeScript = { src: string; async: boolean; charset: string; onerror: (() => void) | null; removed: boolean; setAttribute: () => void; remove: () => void };
const appended: FakeScript[] = [];

Object.assign(globalThis, {
  window: globalThis,
  document: {
    createElement: (): FakeScript => {
      const s: FakeScript = { src: "", async: false, charset: "", onerror: null, removed: false, setAttribute: () => {}, remove: () => { s.removed = true; } };
      return s;
    },
    head: { append: (s: FakeScript) => appended.push(s) },
  },
});

// A query string gives each test its own module instance, so status starts at "idle".
let n = 0;
const fresh = async () => (await import(`./tawk-widget.ts?case=${n++}`)) as typeof import("./tawk-widget.ts");
const SRC = "https://embed.tawk.to/p1/w1";
const maximize = mock.fn();
const tawkLoads = () => window.Tawk_API?.onLoad?.();

beforeEach(() => {
  appended.length = 0;
  maximize.mock.resetCalls();
  window.Tawk_API = { maximize };
  mock.timers.enable({ apis: ["setTimeout"] });
});
afterEach(() => mock.timers.reset());

test("a click injects one async tawk.to script; tawk.to loading opens the chat once", async () => {
  const chat = await fresh();
  assert.equal(chat.getStatus(), "idle");

  chat.openChat(SRC);
  assert.equal(chat.getStatus(), "loading");
  assert.equal(appended.length, 1);
  assert.equal(appended[0].src, SRC);
  assert.equal(appended[0].async, true);

  tawkLoads();
  assert.equal(chat.getStatus(), "ready");
  assert.equal(maximize.mock.callCount(), 1);

  chat.openChat(SRC);
  mock.timers.tick(8000);
  assert.equal(chat.getStatus(), "ready", "ready is terminal");
  assert.equal(appended.length, 1);
  assert.equal(maximize.mock.callCount(), 1);
});

test("clicks while loading are ignored and the first click's 8 s timer decides", async () => {
  const chat = await fresh();
  chat.openChat(SRC);
  mock.timers.tick(5000);
  chat.openChat(SRC);
  chat.openChat(SRC);
  assert.equal(appended.length, 1);

  mock.timers.tick(3000);
  assert.equal(chat.getStatus(), "failed");

  chat.openChat(SRC);
  mock.timers.tick(7999);
  assert.equal(chat.getStatus(), "loading", "the ignored clicks left no timer behind to cut the retry short");
});

test("no load within 8 s fails, and 7999 ms is still loading", async () => {
  const chat = await fresh();
  chat.openChat(SRC);
  mock.timers.tick(7999);
  assert.equal(chat.getStatus(), "loading");
  mock.timers.tick(1);
  assert.equal(chat.getStatus(), "failed");
});

test("a retry after a timeout waits on the in-flight script, and its late load opens the chat", async () => {
  const chat = await fresh();
  chat.openChat(SRC);
  mock.timers.tick(8000);
  assert.equal(chat.getStatus(), "failed");

  chat.openChat(SRC);
  assert.equal(chat.getStatus(), "loading");
  assert.equal(appended.length, 1, "no second script while the first is in flight");

  mock.timers.tick(7999);
  assert.equal(chat.getStatus(), "loading", "the retry restarts the 8 s timer");

  tawkLoads();
  assert.equal(chat.getStatus(), "ready");
  assert.equal(maximize.mock.callCount(), 1);
});

test("a script error fails at once and removes the script; a retry injects a fresh one", async () => {
  const chat = await fresh();
  chat.openChat(SRC);
  mock.timers.tick(1000);
  appended[0].onerror?.();
  assert.equal(chat.getStatus(), "failed");
  assert.equal(appended[0].removed, true);

  chat.openChat(SRC);
  assert.equal(chat.getStatus(), "loading");
  assert.equal(appended.length, 2);
  assert.equal(appended[1].src, SRC);

  mock.timers.tick(7999);
  assert.equal(chat.getStatus(), "loading", "the first attempt's timer is gone");

  tawkLoads();
  assert.equal(chat.getStatus(), "ready");
  assert.equal(maximize.mock.callCount(), 1);
});

test("a late load after failing, with no retry, is ready but leaves the chat closed", async () => {
  const chat = await fresh();
  chat.openChat(SRC);
  mock.timers.tick(8000);
  tawkLoads();
  assert.equal(chat.getStatus(), "ready");
  assert.equal(maximize.mock.callCount(), 0);
});

test("listeners hear each status change, not ignored clicks, and stop after unsubscribing", async () => {
  const chat = await fresh();
  const seen: string[] = [];
  const unsubscribe = chat.subscribe(() => seen.push(chat.getStatus()));

  chat.openChat(SRC);
  chat.openChat(SRC);
  mock.timers.tick(8000);
  assert.deepEqual(seen, ["loading", "failed"]);

  unsubscribe();
  chat.openChat(SRC);
  assert.deepEqual(seen, ["loading", "failed"]);
});
