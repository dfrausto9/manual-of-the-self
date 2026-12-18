/*
 * Time-boxed sales. The price drops while a sale is on and goes back by itself afterwards.
 * Two sources: the one sale set on Render (SALE_* settings), and the dated sales listed here.
 * If both are on at once, the one set on Render wins.
 */
const SCHEDULED = [
  {
    name: "New year, new beginnings",
    what: "Start the year with your full weather forecast, up to 9 months ahead, and your complete Destiny Matrix reading. One payment, per profile.",
    cents: 399,
    starts: Date.parse("2026-12-30T00:00:00-08:00"),   // midnight Pacific
    ends: Date.parse("2027-01-02T00:00:00-08:00"),     // through the end of Jan 1 Pacific
  },
];

function salesFrom(env) {
  const fromRender = {
    name: (env.SALE_NAME || "Black Friday special").trim(),
    cents: parseInt(env.SALE_PRICE_CENTS ?? "499", 10),
    starts: Date.parse(env.SALE_STARTS || "2026-11-01T00:00:00Z"),
    ends: Date.parse(env.SALE_ENDS || "2026-12-01T08:00:00Z"),   // midnight Pacific, after Cyber Monday (Nov 30)
  };
  const off = (env.SCHEDULED_SALES || "").trim().toLowerCase() === "off";
  return [fromRender, ...(off ? [] : SCHEDULED)];
}

const currentSale = (sales, regularCents, now = Date.now()) =>
  sales.find(s => s.cents > 0 && s.cents < regularCents && now >= s.starts && now < s.ends) || null;

module.exports = { salesFrom, currentSale };
