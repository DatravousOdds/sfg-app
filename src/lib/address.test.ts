import assert from "node:assert/strict";
import { test } from "node:test";
import { toSuggestions } from "./address.ts";

// Shapes copied from real Geoapify autocomplete answers.
const cityHall = { result_type: "amenity", housenumber: "1500", street: "Marilla Street", city: "Dallas", state_code: "TX", postcode: "75242" };
const building = { ...cityHall, result_type: "building" };

test("street addresses show the street, then city, state and ZIP", () => {
  assert.deepEqual(toSuggestions([building]), [
    { main: "1500 Marilla Street", sub: "Dallas, TX 75242", value: "1500 Marilla Street, Dallas, TX 75242" },
  ]);
});

test("cities drop the ZIP Geoapify sometimes adds; ZIP codes keep it", () => {
  const rows = toSuggestions([
    { result_type: "city", city: "Dallas", state_code: "OR", postcode: "97338" },
    { result_type: "postcode", city: "Dallas", state_code: "TX", postcode: "75201" },
  ]);
  assert.deepEqual(rows, [
    { main: "Dallas, OR", sub: "City", value: "Dallas, OR" },
    { main: "Dallas, TX 75201", sub: "ZIP code", value: "Dallas, TX 75201" },
  ]);
});

test("skips counties and repeats, and stops at the limit", () => {
  const county = { result_type: "county", state_code: "TX" };
  const cities = ["Austin", "Waco", "Tyler", "Plano", "Frisco", "Allen"].map((city) => ({ result_type: "city", city, state_code: "TX" }));
  assert.equal(toSuggestions([cityHall, building, county]).length, 1);
  assert.equal(toSuggestions(cities).length, 5);
});
