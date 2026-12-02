// Checks the Destiny Matrix arithmetic against worked examples.
const test = require("node:test");
const assert = require("node:assert/strict");
const MX = require("../shared/matrix.js");
const { matrixReading, ageOn } = require("../shared/matrix-depth.js");

test("numbers reduce to 1-22 by adding digits; 22 stays the Fool", () => {
  assert.equal(MX.reduce(22), 22);
  assert.equal(MX.reduce(23), 5);
  assert.equal(MX.reduce(39), 12);
  assert.equal(MX.reduce(51), 6);
  assert.equal(MX.reduce(1966), 22);
});

test("Nov 6, 1966: day 6, month 11, year 22, karmic point 12, center 6", () => {
  const M = MX.fromDate("1966-11-06");
  assert.deepEqual([M.A, M.B, M.C, M.D, M.E], [6, 11, 22, 12, 6]);
  assert.deepEqual([M.F, M.G, M.H, M.I], [17, 6, 7, 18]);
  assert.deepEqual(M.talents, [11, 10, 17]);
  assert.deepEqual(M.karmicTail, [12, 3, 18]);
  assert.equal(M.money, 10);
  assert.equal(M.love, 18);
  assert.deepEqual([M.personal, M.social, M.spiritual], [15, 12, 9]);
});

test("every point is a Major Arcana number with a name", () => {
  for (let y = 1900; y <= 2030; y += 7) for (let m = 1; m <= 12; m++) for (const d of [1, 9, 19, 28, 31]) {
    const M = MX.calc(y, m, d);
    for (const [k, v] of Object.entries(M)) for (const n of [].concat(v)) {
      assert.ok(n >= 1 && n <= 22, `${y}-${m}-${d} ${k}=${n}`);
      assert.ok(MX.ARCANA[n].name);
    }
  }
});

test("the full reading names the purpose that leads at the reader's age", () => {
  const at = new Date(Date.UTC(2026, 11, 2));
  assert.equal(ageOn("1966-11-06", at), 60);
  assert.equal(ageOn("1966-12-06", at), 59);
  const r = matrixReading("1966-11-06", at);
  const p = r.sections.find(s => s.id === "purposes").purposes;
  assert.deepEqual(p.map(x => x.now), [false, false, true]);
  assert.equal(p[2].arcana, "The Hermit");
  for (const s of r.sections) assert.ok((s.lines && s.lines.every(Boolean)) || s.purposes, s.id);
});
