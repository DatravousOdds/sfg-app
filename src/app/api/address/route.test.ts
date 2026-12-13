import assert from "node:assert/strict";
import { beforeEach, mock, test } from "node:test";
import { GET } from "./route.ts";

let asked: URL[] = [];
let answer: () => Response;

beforeEach(() => {
  asked = [];
  answer = () => Response.json({ results: [{ result_type: "postcode", city: "Dallas", state_code: "TX", postcode: "75201" }] });
  process.env.GEOAPIFY_API_KEY = "geo_test_key";
  mock.restoreAll();
  mock.method(console, "error", () => {});
  mock.method(globalThis, "fetch", async (url: string) => {
    asked.push(new URL(url));
    return answer();
  });
});

const lookup = (query: string) => GET(new Request(`https://shipsfg.com/api/address?${query}`));

test("asks Geoapify for US places, a bare ZIP as a ZIP, and never sends the key back", async () => {
  const response = await lookup("text=75201");
  assert.equal(response.status, 200);
  assert.equal(asked[0].searchParams.get("type"), "postcode");
  assert.equal(asked[0].searchParams.get("filter"), "countrycode:us");
  // Leans toward Dallas, not wherever the server runs.
  assert.equal(asked[0].searchParams.get("bias"), "proximity:-96.797,32.7767");
  assert.equal(asked[0].searchParams.get("apiKey"), "geo_test_key");
  const body = await response.text();
  assert.ok(!body.includes("geo_test_key"));
  // A shared (public) cache on Netlify ignores the search text and serves one answer to everyone.
  assert.equal(response.headers.get("cache-control"), "private, max-age=86400");
  assert.deepEqual(JSON.parse(body).suggestions, [{ main: "Dallas, TX 75201", sub: "ZIP code", value: "Dallas, TX 75201" }]);
});

test("the job form's city-only lookups ask for cities", async () => {
  await lookup("text=fort%20wor&type=city");
  assert.equal(asked[0].searchParams.get("type"), "city");
});

test("too-short text and a missing key skip Geoapify", async () => {
  assert.deepEqual(await (await lookup("text=da")).json(), { suggestions: [] });
  delete process.env.GEOAPIFY_API_KEY;
  assert.equal((await lookup("text=dallas")).status, 503);
  assert.equal(asked.length, 0);
});

test("a Geoapify failure answers with no suggestions and isn't cached", async () => {
  answer = () => new Response("quota exceeded", { status: 429 });
  const response = await lookup("text=dallas");
  assert.equal(response.status, 502);
  assert.equal(response.headers.get("cache-control"), null);
  assert.deepEqual(await response.json(), { suggestions: [] });
});
