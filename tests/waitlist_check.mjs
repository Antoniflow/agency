// The waitlist accepts a real-looking e-mail, trims the optional text, drops a bot's sign-up and refuses the rest.
// Run: node tests/waitlist_check.mjs
import { check } from "../site/api/_waitlist-check.js";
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
if (fail) process.exit(1);
