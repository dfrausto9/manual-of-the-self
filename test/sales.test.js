// Checks which sale is on at a given moment, including the New Year's dates in Pacific time.
const test = require("node:test");
const assert = require("node:assert/strict");
const { salesFrom, currentSale } = require("../shared/sales.js");

const CHRISTMAS = { SALE_PRICE_CENTS: "699", SALE_STARTS: "2026-12-17T08:00:00Z", SALE_ENDS: "2026-12-26T08:00:00Z", SALE_NAME: "Christmas special" };
const at = (iso, env = CHRISTMAS, regular = 900) => currentSale(salesFrom(env), regular, Date.parse(iso));

test("Christmas keeps its price until the end of Dec 25 Pacific", () => {
  assert.equal(at("2026-12-25T23:59:00-08:00").cents, 699);
  assert.equal(at("2026-12-25T23:59:00-08:00").name, "Christmas special");
  assert.equal(at("2026-12-26T00:00:00-08:00"), null);
});

test("between the two sales the price is regular", () => {
  assert.equal(at("2026-12-29T23:59:59-08:00"), null);
});

test("New Year's is $3.99 from Dec 30 through Jan 1 Pacific, then ends by itself", () => {
  for (const t of ["2026-12-30T00:00:00-08:00", "2026-12-31T12:00:00-08:00", "2027-01-01T23:59:59-08:00"]) {
    assert.equal(at(t).cents, 399);
    assert.equal(at(t).name, "New year, new beginnings");
  }
  assert.equal(at("2027-01-02T00:00:00-08:00"), null);
});

test("New Year's still runs when no sale is set on Render, or that one is turned off", () => {
  assert.equal(at("2026-12-31T12:00:00-08:00", {}).cents, 399);
  assert.equal(at("2026-12-31T12:00:00-08:00", { SALE_PRICE_CENTS: "0" }).cents, 399);
});

test("a sale set on Render wins if it overlaps", () => {
  assert.equal(at("2026-12-31T12:00:00-08:00", { ...CHRISTMAS, SALE_ENDS: "2027-01-05T08:00:00Z" }).cents, 699);
});

test("SCHEDULED_SALES=off turns the built-in sales off", () => {
  assert.equal(at("2026-12-31T12:00:00-08:00", { SCHEDULED_SALES: "off" }), null);
});

test("a sale never raises the price", () => {
  assert.equal(at("2026-12-31T12:00:00-08:00", {}, 299), null);
});
