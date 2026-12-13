// Looks up address suggestions for the quote and job forms, so the Geoapify key stays on the server.
// Relative, not "@/lib/address": the test runner resolves only relative imports.
import { toSuggestions } from "../../../lib/address";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const text = (params.get("text") ?? "").trim();
  // Fewer than 3 letters matches too much to help; the forms' location fields take at most 160.
  if (text.length < 3 || text.length > 160) return Response.json({ suggestions: [] });

  const apiKey = process.env.GEOAPIFY_API_KEY;
  if (!apiKey) {
    console.error("Address suggestions are off: GEOAPIFY_API_KEY is not set.");
    return Response.json({ suggestions: [] }, { status: 503 });
  }

  // Without a bias Geoapify leans toward the caller, which on Netlify is an Ohio data center: "saddlehorn d" led with Columbus, OH.
  // shortcut: every visitor leans toward Dallas, our base; lean toward the visitor instead if out-of-state shippers need it.
  const query = new URLSearchParams({ text, filter: "countrycode:us", bias: "proximity:-96.797,32.7767", limit: "8", format: "json", apiKey });
  // A bare ZIP otherwise matches neighborhoods inside it instead of the ZIP itself.
  const type = params.get("type") === "city" ? "city" : /^\d{5}$/.test(text) ? "postcode" : null;
  if (type) query.set("type", type);

  try {
    const response = await fetch(`https://api.geoapify.com/v1/geocode/autocomplete?${query}`, { signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error(`Geoapify answered ${response.status}`);
    const { results } = await response.json();
    // Browser only: Netlify's shared cache ignores ?text=, so it handed the first answer to every search.
    return Response.json(
      { suggestions: toSuggestions(Array.isArray(results) ? results : []) },
      { headers: { "Cache-Control": "private, max-age=86400" } },
    );
  } catch (error) {
    console.error("Address suggestions failed:", error);
    return Response.json({ suggestions: [] }, { status: 502 });
  }
}
