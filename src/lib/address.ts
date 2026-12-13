/** One row in the address suggestions: `main` and `sub` are its two lines, `value` goes in the field. */
export type Suggestion = { main: string; sub: string; value: string };

/** The parts of a Geoapify autocomplete result we use. */
export type GeoapifyResult = {
  result_type?: string;
  housenumber?: string;
  street?: string;
  city?: string;
  state_code?: string;
  postcode?: string;
};

/**
 * Builds rows from components, not Geoapify's address lines, which change shape by result type.
 * Drops results with no city and state (counties, whole states) and repeats (a building and its business).
 */
export function toSuggestions(results: GeoapifyResult[], max = 5): Suggestion[] {
  const rows = new Map<string, Suggestion>();
  for (const r of results) {
    if (!r.city || !r.state_code) continue;
    const street = [r.housenumber, r.street].filter(Boolean).join(" ");
    const zip = r.result_type === "city" ? "" : (r.postcode ?? "");
    const area = `${r.city}, ${r.state_code}${zip && ` ${zip}`}`;
    const row = street
      ? { main: street, sub: area, value: `${street}, ${area}` }
      : { main: area, sub: zip ? "ZIP code" : "City", value: area };
    if (!rows.has(row.value)) rows.set(row.value, row);
  }
  return [...rows.values()].slice(0, max);
}
