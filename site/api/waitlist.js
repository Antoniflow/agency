// The waitlist: one private file per e-mail address in the project's Vercel Blob store. Writing the same address
// again replaces its file, so a second sign-up never makes a duplicate. No IP address or other data is stored: the
// sign-up count per address lives in this function's memory for ten minutes, as a hash.
import { createHash } from "node:crypto";
import { put } from "@vercel/blob";
import { check, gate, limiter } from "./_waitlist-check.js";

const tooMany = limiter();

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Use the form on the page." });
  }
  const refused = gate({ contentType: req.headers["content-type"], origin: req.headers.origin });
  if (refused) return res.status(refused.status).json({ error: refused.error });
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (tooMany(createHash("sha256").update(ip).digest("hex"))) {
    res.setHeader("Retry-After", "600");
    return res.status(429).json({ error: "Too many sign-ups from here. Try again in a few minutes." });
  }
  let body = req.body;
  if (typeof body === "string") { try { body = JSON.parse(body); } catch { body = null; } }
  const c = check(body);
  if (c.spam) return res.status(200).json({ ok: true });
  if (c.error) return res.status(400).json({ error: c.error });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: "The waitlist opens soon. Try again later." });
  const key = createHash("sha256").update(c.email).digest("hex").slice(0, 32);
  try {
    await put(`waitlist/${key}.json`, JSON.stringify({ email: c.email, building: c.building, joined_at: new Date().toISOString() }), {
      access: "private", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json",
    });
  } catch (e) {
    return res.status(502).json({ error: "Something went wrong. Try again in a moment." });
  }
  return res.status(200).json({ ok: true });
}
