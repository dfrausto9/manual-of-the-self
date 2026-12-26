// The Season Letter follows the same unlock as the forecast: it stops when a 9-month plan ends
process.env.OPENROUTER_API_KEY = "test-key-not-real";
process.env.UNLOCK_SECRET = "test-secret";
const test = require("node:test"), assert = require("node:assert");
const realFetch = global.fetch;
global.fetch = async (url, opts) => {   // stand-in for OpenRouter: always returns a letter that passes the checks
  if (!String(url).includes("openrouter")) return realFetch(url, opts);
  const letter = { title: "Room to grow", bigPicture: "This stretch asks you to build steadily. Keep what is working and let the rest go.", aware: "Some plans may take longer than you would like. That delay is useful information, not a verdict.", ways: ["Writing down one goal for the week", "Clearing a shelf you no longer use", "Calling someone who steadies you", "Taking a slow walk without your phone", "Saying no to one extra task", "Reviewing what you spend each month"], question: "What would you keep building if nobody was watching?" };
  return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(letter) } }] }), { status: 200, headers: { "content-type": "application/json" } });
};
const { app, UNLOCKS } = require("../server.js");
const ENGINE = require("../shared/engine.js");
const birth = { date: "1991-08-20", time: "18:32", noTime: false, lat: 32.7157, lon: -117.1611, tz: "America/Los_Angeles" };
let base, server;
test.before(async () => { server = app.listen(0); await new Promise(r => server.once("listening", r)); base = `http://127.0.0.1:${server.address().port}`; });
test.after(() => server.close());
const post = (p, body) => fetch(base + p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }).then(async r => ({ status: r.status, data: await r.json() }));
const day = 864e5;

test("a fresh 9-month buyer gets a 6-month season and a letter", async () => {
  const token = UNLOCKS.tokenFor(ENGINE.chartKey(birth), { plan: "m9", at: Date.now() - day });
  const f = await post("/api/forecast", { birth, token, months: 6 });
  assert.equal(f.status, 200, JSON.stringify(f.data));
  if (!f.data.season) return;   // some charts have no slow-planet themes in the window
  assert.equal(f.data.season.ends, null);
  const l = await post("/api/letter", { birth, token });
  assert.equal(l.status, 200, JSON.stringify(l.data));
  assert.equal(l.data.letter.ways.length, 6);
});

test("near the end of a 9-month plan, the season stops on the plan's last day", async () => {
  const at = Date.now() - 200 * day;   // about 2 months left
  const token = UNLOCKS.tokenFor(ENGINE.chartKey(birth), { plan: "m9", at });
  const f = await post("/api/forecast", { birth, token, months: 6 });
  assert.equal(f.status, 200, JSON.stringify(f.data));
  if (!f.data.season) return;
  assert.ok(f.data.season.ends, "expected an end date");
  assert.equal(f.data.season.ends, f.data.until);
  for (const t of f.data.season.timeline) assert.ok(t.end.slice(0, 10) <= f.data.until, `${t.end} is after ${f.data.until}`);
});

test("after a 9-month plan ends, no letter is written", async () => {
  const token = UNLOCKS.tokenFor(ENGINE.chartKey(birth), { plan: "m9", at: Date.now() - 400 * day });
  const l = await post("/api/letter", { birth, token });
  assert.equal(l.status, 403);
  assert.equal(l.data.error, "ended");
});

test("no token, no letter", async () => {
  const l = await post("/api/letter", { birth, token: "nope" });
  assert.equal(l.status, 403);
});
