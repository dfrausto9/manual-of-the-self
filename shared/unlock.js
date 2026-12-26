/*
 * Unlock tokens: what a buyer's browser keeps after paying. Server only.
 *
 * Two kinds:
 *   - dated unlock     "<plan>.<last day, YYYY-MM-DD>.<signature>"   the forecast opens through that day
 *                      plans: m9 = 9 months, y2 = 2 years, both from the day of purchase
 *   - rolling unlock   "<signature>"                                 no end date
 *
 * Everyone who bought before the 9-month plan was promised a forecast that keeps moving forward, so their
 * tokens stay rolling. New purchases carry their plan in Stripe (or on the PayPal order); a purchase without it is rolling.
 * Either kind opens the Destiny Matrix reading for good, because it has no dates in it.
 */
const PLANS = { m9: 9, y2: 24 }, DAY = 86400000;   // months each plan covers
const isPlan = p => Object.hasOwn(PLANS, String(p));
const safeEqual = require("crypto").timingSafeEqual;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && safeEqual(x, y); };

// Last day of a plan bought at `ms`
function lastDay(ms, plan) {
  const d = new Date(ms); d.setUTCMonth(d.getUTCMonth() + PLANS[plan]);
  return d.toISOString().slice(0, 10);
}

function makeUnlocks(hmac) {
  const rollingToken = key => hmac("unlock:" + key);
  const datedToken = (key, plan, day) => `${plan}.${day}.${hmac(`unlock:${plan}:${day}:${key}`)}`;
  // purchase: { plan, at } where at is the time of payment in ms
  const tokenFor = (key, purchase) => (purchase && isPlan(purchase.plan) ? datedToken(key, purchase.plan, lastDay(purchase.at, purchase.plan)) : rollingToken(key));

  // What a token opens: null (nothing), or { until, open }. until is null for a rolling unlock.
  function check(token, key, now = Date.now()) {
    const t = String(token || "");
    if (same(t, rollingToken(key))) return { until: null, open: true };
    const m = /^(m9|y2)\.(\d{4}-\d{2}-\d{2})\./.exec(t);
    if (!m || !same(t, datedToken(key, m[1], m[2]))) return null;
    return { until: m[2], open: now < Date.parse(m[2] + "T00:00:00Z") + 1.5 * DAY };   // to the end of that day in every US time zone
  }

  // Of several purchases for one chart, the one that opens the most
  function best(purchases) {
    return purchases.find(p => !isPlan(p.plan)) ||
      purchases.slice().sort((a, b) => lastDay(b.at, b.plan).localeCompare(lastDay(a.at, a.plan)))[0] || null;
  }
  return { tokenFor, check, best };
}
module.exports = { makeUnlocks, lastDay, isPlan, PLANS };
