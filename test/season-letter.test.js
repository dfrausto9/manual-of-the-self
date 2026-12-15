// Checks the Season Letter: theme picking, dates, the wording rules and what happens when the AI misbehaves.
const test = require("node:test");
const assert = require("node:assert/strict");
global.Astronomy = require("astronomy-engine");
const E = require("../shared/engine.js");
const F = require("../shared/forecast.js")(E, global.Astronomy);
const S = require("../shared/season-letter.js");

const START = new Date("2026-12-15T00:00:00Z");
const chart = (known = true) => E.chart(E.zonedToUtc(1979, 7, 27, 13, 5, "America/Los_Angeles"), 47.61, -122.33, known);
const themesOf = c => S.pickThemes(F.transitCalendar(c, START, 6).events);
const GOOD = {
  title: "Clearing Space at Home, Trying New Ways to Work",
  bigPicture: "Something at home may have run its course, and a change there is possible. At the same time, small experiments in your career tend to go well.",
  aware: "Support from people you trust can help. Disagreements about control may come up, so it helps to know what you will and will not compromise on.".replace("will and will not", "can and cannot"),
  ways: ["Sorting one drawer at home as a small first step", "Telling a trusted friend what is on your mind", "Testing one small change to how you work",
    "Writing down what you want to keep and what you want to change", "Adding one enjoyable routine to your week", "Trying a more creative approach to a regular task"],
  question: "What would you like home to feel like this season?",
};
const reply = j => async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: typeof j === "string" ? j : JSON.stringify(j) } }] }) });
const quiet = { log() {} };

test("picks three different themes in time order, with the calculated dates", () => {
  const t = themesOf(chart()), tl = S.timeline(t, START);
  assert.deepEqual(tl.map(x => x.theme), ["Letting go", "New approaches", "Creativity and intuition"]);
  assert.deepEqual(tl.map(x => x.area), ["home and family", "shared money and trust", "daily work and routines"]);
  assert.equal(tl[0].now, true);
  assert.equal(tl[0].strongest[0].toISOString().slice(0, 10), "2026-12-26");
  assert.equal(tl[2].start.toISOString().slice(0, 10), "2027-02-14");
});

test("without a birth time it doesn't claim an area of life from the houses", () => {
  const t = themesOf(chart(false));
  assert.ok(t.length && t.every(e => !e.house));
  assert.ok(!S.brief(t).includes("Area of life"));
  assert.ok(S.timeline(t, START).every(x => x.area));
});

test("every chart gets a usable brief, and nothing private or astrological is sent", () => {
  for (let y = 1940; y <= 2020; y += 8) for (const m of [1, 5, 9]) {
    const c = E.chart(E.zonedToUtc(y, m, 14, 4, 20, "America/New_York"), 40.7, -74, true), t = themesOf(c);
    assert.ok(t.length >= 1 && t.length <= 3);
    const b = S.brief(t);
    assert.ok(!/undefined|null|NaN/.test(b), b);
    assert.ok(!/pluto|neptune|uranus|saturn|jupiter|\bhouse\b|19\d\d|20\d\d|New York/i.test(b), b);
  }
});

test("the brief says plainly when two themes don't overlap", () => {
  const ev = (transit, startI, endI) => ({ transit, key: "trine", natal: "sun", startI, endI, startedBefore: startI === 0, house: 1 });
  const b = S.brief([ev("neptune", 0, 53), ev("uranus", 12, 98), ev("jupiter", 80, 163)]);
  assert.match(b, /3\. Theme: Room to grow\. Timing: Starts later\. Starts after theme 1 has ended, so they do not overlap\. Overlaps with theme 2\. Ends last\./);
});

test("a good letter passes, and stray dashes are cleaned up", () => {
  assert.deepEqual(S.check(JSON.stringify(GOOD)).problems, undefined);
  assert.equal(S.check({ ...GOOD, title: "Home — and work" }).letter.title, "Home, and work");
  assert.ok(S.check("```json\n" + JSON.stringify(GOOD) + "\n```").letter);
});

test("letters that break Dani's rules are rejected", () => {
  const bad = {
    "planet name": { bigPicture: GOOD.bigPicture + " Uranus helps." },
    "a date": { aware: GOOD.aware + " It peaks on February 9." },
    "an order": { aware: GOOD.aware + " You should call them." },
    "too certain": { bigPicture: GOOD.bigPicture + " Later, growth arrives in money." },
    "horoscope talk": { bigPicture: GOOD.bigPicture + " The universe is on your side." },
    "assuming question": { question: "What one thing at home are you ready to finish with?" },
    "five ways": { ways: GOOD.ways.slice(0, 5) },
    "a command in the list": { ways: [...GOOD.ways.slice(0, 5), "Call your friend"] },
    "who owes what": { ways: [...GOOD.ways.slice(0, 5), "Writing down who owes what"] },
    "missing part": { question: "" },
  };
  for (const [name, part] of Object.entries(bad)) assert.ok(S.check({ ...GOOD, ...part }).problems, name);
  assert.ok(S.check("Sorry, I can't").problems);
});

test("a rejected letter gets one rewrite with the problems listed", async () => {
  const sent = []; let n = 0;
  const fetch = async (u, o) => { sent.push(JSON.parse(o.body)); return reply(n++ ? GOOD : { ...GOOD, ways: [] })(); };
  const l = await S.write(themesOf(chart()), "k", { ...quiet, fetch });
  assert.equal(l.title, GOOD.title);
  assert.deepEqual(sent.map(b => b.reasoning.effort), ["low", "low"]);
  assert.match(sent[1].messages.at(-1).content, /exactly 6 ways/);
  assert.deepEqual(sent[0].provider, { zdr: true, data_collection: "deny" });
});

test("if the AI is down, slow or keeps breaking rules, there is simply no letter", async () => {
  const t = themesOf(chart());
  assert.equal(await S.write(t, "k", { ...quiet, fetch: async () => { throw new Error("down"); } }), null);
  assert.equal(await S.write(t, "k", { ...quiet, fetch: async () => ({ ok: false, status: 402 }) }), null);
  assert.equal(await S.write(t, "k", { ...quiet, fetch: reply("nope") }), null);
  const hang = (u, o) => new Promise((_, no) => o.signal.addEventListener("abort", () => no(Object.assign(new Error("x"), { name: "AbortError" }))));
  assert.equal(await S.write(t, "k", { ...quiet, fetch: hang, timeoutMs: 20 }), null);
});
