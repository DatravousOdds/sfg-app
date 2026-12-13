/** One row in the address suggestions: `main` and `sub` are its two lines, `value` goes in the field. */
export type Suggestion = { main: string; sub: string; value: string };

/** The parts of a Geoapify autocomplete result we use. */
export type GeoapifyResult = {
  result_type?: string;
  name?: string;
  housenumber?: string;
  street?: string;
  city?: string;
  state_code?: string;
  postcode?: string;
};

/**
 * Builds rows from components, not Geoapify's address lines, which change shape by result type.
 * Drops results with no city and state (counties, whole states) and rows that repeat one already listed.
 */
export function toSuggestions(results: GeoapifyResult[], max = 5): Suggestion[] {
  const rows = new Map<string, Suggestion>();
  for (const r of results) {
    if (!r.city || !r.state_code) continue;
    const town = `${r.city}, ${r.state_code}`;
    const withZip = r.postcode ? `${town} ${r.postcode}` : town;
    const street = r.street ? [r.housenumber, r.street].filter(Boolean).join(" ") : "";
    // A place's own name (a port, a warehouse, a neighborhood), not one that only repeats its street or city.
    const name = r.name && ![r.city, town, r.street].includes(r.name) ? r.name : "";
    let row: Suggestion;
    if (name) {
      const address = street ? `${street}, ${withZip}` : town;
      row = { main: name, sub: address, value: `${name}, ${address}` };
    } else if (r.housenumber && street) {
      row = { main: street, sub: withZip, value: `${street}, ${withZip}` };
    } else if (street) {
      // A street runs through several ZIP codes, so it gets none and is listed once.
      row = { main: street, sub: town, value: `${street}, ${town}` };
    } else if (r.postcode && r.result_type === "postcode") {
      row = { main: withZip, sub: "ZIP code", value: withZip };
    } else {
      row = { main: town, sub: "City", value: town };
    }
    if (!rows.has(row.value)) rows.set(row.value, row);
  }
  return [...rows.values()].slice(0, max);
}
