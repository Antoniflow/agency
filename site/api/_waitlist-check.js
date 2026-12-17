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
