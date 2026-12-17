// The waitlist accepts a real-looking e-mail, trims the optional text, drops a bot's sign-up and refuses the rest.
// Run: node tests/waitlist_check.mjs
import { check, gate, limiter, ORIGIN, LIMIT, WINDOW_MS } from "../site/api/_waitlist-check.js";
let fail = 0;
const t = (what, got, want) => { if (JSON.stringify(got) !== JSON.stringify(want)) { fail++; console.log(`FAIL: ${what}: ${JSON.stringify(got)}`); } };
t("a plain e-mail", check({ email: " Mara@Example.com " }), { email: "mara@example.com", building: "" });
t("the optional text is trimmed and capped", check({ email: "a@b.io", building: " x".repeat(150) }).building.length, 200);
t("control characters leave the text", check({ email: "a@b.io", building: "a\nb" }).building, "a b");
t("a filled hidden field is a bot", check({ email: "a@b.io", company: "Acme" }), { spam: true });
t("no e-mail", !!check({}).error, true);
t("no body", !!check(null).error, true);
t("not an e-mail", !!check({ email: "mara" }).error, true);
t("no domain dot", !!check({ email: "mara@example" }).error, true);
t("too long", !!check({ email: "a".repeat(250) + "@b.io" }).error, true);
t("markup", !!check({ email: "<x>@b.io" }).error, true);
// Only the page's own form: JSON, from the site's origin, a few times per address.
t("the page's own form passes", gate({ contentType: "application/json", origin: ORIGIN }), null);
t("JSON with a charset passes", gate({ contentType: "application/json; charset=utf-8", origin: ORIGIN }), null);
t("a cross-site form post is refused", gate({ contentType: "application/x-www-form-urlencoded", origin: ORIGIN }).status, 415);
t("plain text is refused", gate({ contentType: "text/plain", origin: ORIGIN }).status, 415);
t("no type is refused", gate({ origin: ORIGIN }).status, 415);
t("another site is refused", gate({ contentType: "application/json", origin: "https://evil.example" }).status, 403);
t("no origin is refused", gate({ contentType: "application/json" }).status, 403);
let clock = 0;
const tooMany = limiter(() => clock);
for (let i = 0; i < LIMIT; i++) t(`sign-up ${i + 1} from one address passes`, tooMany("a"), false);
t("one more from the same address is refused", tooMany("a"), true);
t("another address still passes", tooMany("b"), false);
clock += WINDOW_MS + 1;
t("after the window the address passes again", tooMany("a"), false);
if (fail) process.exit(1);
