// What the waitlist accepts. Kept apart from the store so tests/test.sh can check it without a network call.
const EMAIL = /^[^\s@<>()\[\],;:"]{1,64}@[^\s@<>()\[\],;:"]+\.[^\s@<>()\[\],;:"]{2,}$/;

export function check(body) {
  if (!body || typeof body !== "object") return { error: "Send an e-mail address." };
  if (typeof body.company === "string" && body.company.trim()) return { spam: true };
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email || email.length > 254 || !EMAIL.test(email)) return { error: "That e-mail does not look right." };
  let building = typeof body.building === "string" ? body.building : "";
  building = building.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 200);
  return { email, building };
}

// Who may sign up: the page's own form only. A JSON body (a cross-site form cannot send one without the browser asking
// first), from the site's own origin, and a few sign-ups per address in a short while.
export const ORIGIN = "https://agency-framework.vercel.app";
export const LIMIT = 5;
export const WINDOW_MS = 10 * 60 * 1000;

export function gate(req) {
  const type = String(req.contentType || "").split(";")[0].trim().toLowerCase();
  if (type !== "application/json") return { status: 415, error: "Use the form on the page." };
  if (req.origin !== ORIGIN) return { status: 403, error: "Use the form on the page." };
  return null;
}

// A per-address count kept in this function's memory for ten minutes, never written anywhere. Each running copy of the
// function keeps its own: a firm limit across copies is a rule of the host's firewall.
export function limiter(now = () => Date.now()) {
  const seen = new Map();
  return function tooMany(key) {
    const t = now();
    for (const [k, v] of seen) if (t - v[v.length - 1] > WINDOW_MS) seen.delete(k);
    const hits = (seen.get(key) || []).filter(x => t - x <= WINDOW_MS);
    hits.push(t);
    seen.set(key, hits);
    return hits.length > LIMIT;
  };
}
