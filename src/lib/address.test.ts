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

test("named places lead with their name; a name that only repeats the city is ignored", () => {
  assert.deepEqual(toSuggestions([{ result_type: "amenity", name: "Port of Houston", city: "Houston", state_code: "TX" }]), [
    { main: "Port of Houston", sub: "Houston, TX", value: "Port of Houston, Houston, TX" },
  ]);
  assert.deepEqual(toSuggestions([{ result_type: "amenity", name: "Houston, TX", street: "Elder Street", city: "Houston", state_code: "TX", postcode: "77002" }]), [
    { main: "Elder Street", sub: "Houston, TX", value: "Elder Street, Houston, TX" },
  ]);
});

test("a neighborhood shows its name, not a ZIP code label; a place named after its street is just the street", () => {
  // What "saddlehorn" alone returns: a Reno neighborhood with a ZIP.
  assert.deepEqual(toSuggestions([{ result_type: "suburb", name: "Saddlehorn", city: "Reno", state_code: "NV", postcode: "89511" }]), [
    { main: "Saddlehorn", sub: "Reno, NV", value: "Saddlehorn, Reno, NV" },
  ]);
  const street = { street: "Saddlehorn Drive", city: "Irving", state_code: "TX", postcode: "75063" };
  assert.deepEqual(toSuggestions([{ result_type: "amenity", name: "Saddlehorn Drive", ...street }, { result_type: "street", name: "Saddlehorn Drive", ...street }]), [
    { main: "Saddlehorn Drive", sub: "Irving, TX", value: "Saddlehorn Drive, Irving, TX" },
  ]);
});

test("a street with no house number is listed once, without the ZIP codes it runs through", () => {
  const segments = ["75201", "75202", "75204"].map((postcode) => ({ result_type: "street", street: "Ross Avenue", city: "Dallas", state_code: "TX", postcode }));
  assert.deepEqual(toSuggestions(segments), [{ main: "Ross Avenue", sub: "Dallas, TX", value: "Ross Avenue, Dallas, TX" }]);
});

test("skips counties and repeats, and stops at the limit", () => {
  const county = { result_type: "county", state_code: "TX" };
  const cities = ["Austin", "Waco", "Tyler", "Plano", "Frisco", "Allen"].map((city) => ({ result_type: "city", city, state_code: "TX" }));
  assert.equal(toSuggestions([cityHall, building, county]).length, 1);
  assert.equal(toSuggestions(cities).length, 5);
});
