/*
 * Unlock tokens: what a buyer's browser keeps after paying. Server only.
 *
 * Two kinds:
 *   - 9-month unlock   "m9.<last day, YYYY-MM-DD>.<signature>"   the forecast opens through that day
 *   - rolling unlock   "<signature>"                             no end date
 *
 * Everyone who bought before the 9-month plan was promised a forecast that keeps moving forward, so their
 * tokens stay rolling. New purchases carry plan: PLAN in Stripe (or on the PayPal order); a purchase without it is rolling.
 * Either kind opens the Destiny Matrix reading for good, because it has no dates in it.
 */
const PLAN = "m9", MONTHS = 9, DAY = 86400000;
const safeEqual = require("crypto").timingSafeEqual;
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && safeEqual(x, y); };

// Last day of a 9-month unlock bought at `ms`
function lastDay(ms) {
  const d = new Date(ms); d.setUTCMonth(d.getUTCMonth() + MONTHS);
  return d.toISOString().slice(0, 10);
}

function makeUnlocks(hmac) {
  const rollingToken = key => hmac("unlock:" + key);
  const datedToken = (key, day) => `${PLAN}.${day}.${hmac(`unlock:${PLAN}:${day}:${key}`)}`;
  // purchase: { plan, at } where at is the time of payment in ms
  const tokenFor = (key, purchase) => (purchase && purchase.plan === PLAN ? datedToken(key, lastDay(purchase.at)) : rollingToken(key));

  // What a token opens: null (nothing), or { until, open }. until is null for a rolling unlock.
  function check(token, key, now = Date.now()) {
    const t = String(token || "");
    if (same(t, rollingToken(key))) return { until: null, open: true };
    const m = /^m9\.(\d{4}-\d{2}-\d{2})\./.exec(t);
    if (!m || !same(t, datedToken(key, m[1]))) return null;
    return { until: m[1], open: now < Date.parse(m[1] + "T00:00:00Z") + 1.5 * DAY };   // to the end of that day in every US time zone
  }

  // Of several purchases for one chart, the one that opens the most
  function best(purchases) {
    return purchases.find(p => p.plan !== PLAN) || purchases.slice().sort((a, b) => b.at - a.at)[0] || null;
  }
  return { tokenFor, check, best };
}
module.exports = { makeUnlocks, lastDay, PLAN, MONTHS };
