// Checks the 9-month unlock, and that earlier buyers keep their rolling forecast.
const test = require("node:test");
const assert = require("node:assert/strict");
const crypto = require("crypto");
const { makeUnlocks, lastDay } = require("../shared/unlock.js");

const hmac = s => crypto.createHmac("sha256", "test").update(s).digest("base64url");
const U = makeUnlocks(hmac);
const KEY = "v1|1991-08-20|18:32|32.7157|-117.1611|America/Los_Angeles", OTHER = KEY.replace("1991", "1992");
const ms = Date.parse, bought = ms("2026-12-30T20:00:00Z"), sale = { plan: "m9", at: bought };

test("a purchase made before the 9-month plan keeps the exact token buyers already have, with no end", () => {
  const t = U.tokenFor(KEY, { at: ms("2026-11-01T00:00:00Z") });
  assert.equal(t, hmac("unlock:" + KEY));
  assert.deepEqual(U.check(t, KEY, ms("2040-01-01T00:00:00Z")), { until: null, open: true });
});

test("a new purchase opens the forecast for 9 months, then closes it", () => {
  const t = U.tokenFor(KEY, sale);
  assert.equal(lastDay(bought, "m9"), "2027-09-30");
  assert.deepEqual(U.check(t, KEY, bought), { until: "2027-09-30", open: true });
  assert.equal(U.check(t, KEY, ms("2027-09-30T23:59:00-07:00")).open, true);
  assert.deepEqual(U.check(t, KEY, ms("2027-10-02T00:00:00Z")), { until: "2027-09-30", open: false });
});

test("a token can't be moved to a later date or another chart", () => {
  const t = U.tokenFor(KEY, sale);
  assert.equal(U.check(t.replace("2027-09-30", "2037-09-30"), KEY, bought), null);
  assert.equal(U.check(t, OTHER, bought), null);
  for (const bad of ["", undefined, "sample", "m9.", "m9.2027-09-30.x"]) assert.equal(U.check(bad, KEY, bought), null);
});

test("a 2-year purchase opens the forecast for 2 years, and can't be made from a 9-month token", () => {
  const t = U.tokenFor(KEY, { plan: "y2", at: bought });
  assert.deepEqual(U.check(t, KEY, ms("2028-12-30T12:00:00Z")), { until: "2028-12-30", open: true });
  assert.equal(U.check(t, KEY, ms("2029-01-02T00:00:00Z")).open, false);
  assert.equal(U.check(U.tokenFor(KEY, sale).replace("m9", "y2"), KEY, bought), null);
});

test("9-month tokens sold before the 2-year plan still work", () => {
  assert.equal(U.tokenFor(KEY, sale), "m9.2027-09-30." + hmac("unlock:m9:2027-09-30:" + KEY));
});

test("restore picks the rolling purchase first, then the latest one", () => {
  const later = { plan: "m9", at: bought + 1e10 }, old = { at: 1 };
  assert.equal(U.best([sale, later]), later);
  assert.equal(U.best([later, old, sale]), old);
  const two = { plan: "y2", at: bought - 1e9 };
  assert.equal(U.best([later, two, sale]), two, "a 2-year purchase outlasts a later 9-month one");
  assert.equal(U.best([]), null);
});
