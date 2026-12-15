/* ===================== SEASON LETTER (server only) =====================
 * Part of the paid forecast: one short, plain letter that ties the reader's three biggest transits together.
 *
 * What comes from where:
 *   - The timeline (themes, areas, dates) is calculated here. The AI never writes or sees a date.
 *   - The letter is written by an AI model through OpenRouter, from the plain notes below.
 *   - Every letter is checked against the rules in check(). If it fails twice, or the AI is down,
 *     the page shows the timeline on its own and the rest of the forecast as usual.
 *
 * Privacy: only theme notes are sent. No name, email, birth date, time or place, and no planet positions.
 *
 * Voice: practical first. Information and options, not orders, so the reader decides for themselves.
 */
const VERSION = "1";   // raise this when the notes or prompt change, so saved letters are rewritten
const MODEL = "z-ai/glm-5.3-flash";
const WEIGHT = { pluto: 5, neptune: 4, uranus: 4, saturn: 3, jupiter: 2 };
const TONE = { conjunction: "blend", sextile: "flow", trine: "flow", square: "friction", opposition: "friction" };

// Plain notes: planet + tone -> a theme the reader sees, and facts for the letter
const NOTES = {
  pluto: {
    friction: ["Letting go", "Something may have run its course. Choosing to let it go can feel easier than waiting. Disagreements about control are possible, so it helps to know what is open to compromise and what is not. Support from trusted people helps."],
    flow: ["Deep change that helps", "A good time for lasting change made in small steps. Old habits may be easier to drop. It can be a chance to take back a decision or some time that was given away."],
    blend: ["Starting over from the ground up", "A long, slow period of change is beginning. Some things may no longer fit. Small, private first steps tend to work better than a big announcement."],
  },
  neptune: {
    friction: ["Sorting out what is unclear", "Details may be unclear or easy to misread. Double-checking facts and getting agreements in writing helps. Waiting for more information before deciding is a fair choice."],
    flow: ["Creativity and intuition", "Imagination and intuition are strong. It is a good time for creative work, quiet time or helping others. It may be easy to put other people's needs first."],
    blend: ["A softer, less certain time", "They may feel more sensitive or less sure than usual. Old rules may loosen. Clear boundaries and simple routines help. Other people may make assumptions, so saying things plainly helps."],
  },
  uranus: {
    friction: ["Unexpected change", "Plans may change at short notice and they may feel restless. Leaving some room in the schedule helps. It is useful to tell apart wanting to quit and wanting something to improve."],
    flow: ["New approaches", "Trying new things tends to go well without upsetting what already works. Small experiments are useful. People who think differently may have good ideas."],
    blend: ["A fresh start", "They may want more freedom or a different way of doing things. Change may come quickly. Trying a change on a small scale first can show whether it fits."],
  },
  saturn: {
    friction: ["Extra responsibility", "There may be more work, delays or limits than usual. Doing fewer things well helps. Saying no to some requests is an option. What gets finished now tends to last."],
    flow: ["Steady progress", "Patient, regular effort tends to pay off. It is a good time for planning, learning a skill and asking experienced people for advice."],
    blend: ["Building something solid", "A long period of building is beginning. It is a time for deciding what is worth a real commitment. It may feel slow at first."],
  },
  jupiter: {
    friction: ["Growth, with a risk of too much", "There may be many openings at once. The risk is agreeing to too many plans or spending more than intended. A budget and a timeline help with big plans."],
    flow: ["Room to grow", "Opportunities may be easier to find. It is a good time for applying, pitching, learning and accepting invitations. Generosity tends to come back."],
    blend: ["A new chapter of growth", "A period of growth is beginning. New interests or offers may appear. Choosing one or two to develop tends to work better than taking them all."],
  },
};
// Area of life by house; used when the birth time is known
const AREA = [null,
  "how you come across and how you see yourself", "income and what you value", "everyday conversations, learning and siblings",
  "home and family", "creativity, romance and fun", "daily work and routines", "close relationships and partnerships",
  "shared money and trust", "study, travel and beliefs", "career and public life", "friends, groups and long-term goals",
  "rest, privacy and time alone"];
// What part of the reader it touches; also the fallback area without a birth time
const POINT = {
  sun: "sense of self", moon: "feelings and need for comfort", mercury: "thinking and conversations", venus: "relationships and enjoyment",
  mars: "drive and how you handle conflict", jupiter: "beliefs and big plans", saturn: "duties and structure",
  uranus: "need for freedom", neptune: "imagination and ideals", pluto: "relationship with power and control",
  asc: "how you come across to others", mc: "career and direction", node: "long-term direction",
};

// The three biggest themes: one per slow planet, weighted by significance and how long each lasts
function pickThemes(events) {
  const len = e => WEIGHT[e.transit] * (e.endI - e.startI + 1), seen = new Set();
  return events.filter(e => WEIGHT[e.transit] && NOTES[e.transit])
    .sort((a, b) => len(b) - len(a))
    .filter(e => !seen.has(e.transit) && seen.add(e.transit)).slice(0, 3)
    .sort((a, b) => a.startI - b.startI || a.endI - b.endI);
}

const DAY = 86400000;
// What the page prints above the letter: themes with exact dates from the forecast calculation
function timeline(themes, start) {
  return themes.map(e => {
    const peaks = e.exacts && e.exacts.length ? e.exacts : [e.peak];
    return {
      theme: NOTES[e.transit][TONE[e.key]][0],
      area: e.house ? AREA[e.house] : POINT[e.natal],
      now: !!e.startedBefore, start: e.start, end: e.end, ongoing: !!e.ongoing,
      // a peak on the first day means it is strongest right now (or was before today)
      strongest: peaks.map(d => (d - start < DAY ? "now" : d)),
    };
  });
}

// Order and overlap in words, so the AI can describe timing without dates.
// Every pair is spelled out: "overlaps" alone led it to say all three run together when they don't.
function timingWords(e, i, all) {
  const out = [e.startedBefore ? "Already under way." : e.startI <= 31 ? "Starts soon." : "Starts later."];
  all.forEach((x, k) => {
    if (k >= i) return;
    const gap = e.startI - x.endI;
    out.push(gap <= -14 ? `Overlaps with theme ${k + 1}.` : gap <= 14 ? `Starts about when theme ${k + 1} ends.` : `Starts after theme ${k + 1} has ended, so they do not overlap.`);
  });
  const ends = all.map(x => x.endI), only = ends.filter(x => x === e.endI).length === 1;
  if (all.length > 1 && only && e.endI === Math.min(...ends)) out.push("Ends first.");
  if (all.length > 1 && only && e.endI === Math.max(...ends)) out.push("Ends last.");
  return out.join(" ");
}

function brief(themes) {
  return themes.map((e, i) => {
    const [theme, notes] = NOTES[e.transit][TONE[e.key]];
    return `${i + 1}. Theme: ${theme}. Timing: ${timingWords(e, i, themes)} Affects: ${POINT[e.natal]}.${e.house ? ` Area of life: ${AREA[e.house]}.` : ""}\n   Notes: ${notes}`;
  }).join("\n\n");
}

const SYSTEM = `You write the "Season Letter" for Manual of the Self, a site that treats astrology like a weather forecast. The goal: the reader finishes feeling clear and confident about making their OWN decisions. You give information and options, not orders.

VOICE
- Practical and plain, like a sensible friend explaining a forecast. Short, everyday sentences that make sense on first read.
- At most one light image in the whole letter. No mystical or horoscope-style language.
- Be specific about everyday life: work, money, home, friends, routines.
- Be honest about what may be harder, and say what could help. No doom, no flattery.
- Nothing is certain. Use "may", "might", "can" or "could". Write "there may be room to grow", not "growth arrives".
- Never give commands. Never write "you should", "you must", "you need to" or "you have to".
- If a phrase could be read two ways, spell it out.
- No dashes between parts of a sentence.

RULES
- Use only the notes you are given. Do not invent events, and do not say how long something has been going on.
- Do not name planets, signs, houses, transits or any other astrology term. The reader already has those in their full forecast.
- Do not write any dates, months or seasons of the year. The page prints an exact timeline above your letter. Words like "first", "at the same time" and "later" are fine if they match the timing in the notes. Never say themes happen together if the notes say they do not overlap.
- Show how the themes work together instead of explaining them one at a time.
- No medical, legal or investment advice. No predictions about other people.

Reply with JSON only, no other text, in exactly this shape:
{"title": "...", "bigPicture": "...", "aware": "...", "ways": ["...", "...", "...", "...", "...", "..."], "question": "..."}

- title: plain, 4 to 10 words, says which parts of everyday life this is about. Not poetic.
- bigPicture: 2 or 3 sentences.
- aware: 2 or 3 sentences. Include one thing that may help and one that may be harder.
- ways: exactly 6 options. Each is a concrete activity someone could do this week or this month, 5 to 16 words, starting with a verb ending in -ing ("Trying", "Writing down", "Asking"). Mix small and bigger ones, and cover every theme.
- question: one open question that helps the reader decide what they want. Do not assume they are ready to change or end anything.`;

// ---------------- checks: a letter that breaks the rules is never shown ----------------
const ASTRO = /\b(sun sign|moon sign|mercury|venus|mars|jupiter|saturn|uranus|neptune|pluto|ascendant|midheaven|aries|taurus|gemini|leo|virgo|libra|scorpio|sagittarius|capricorn|aquarius|pisces|transits?|retrograde|natal|horoscope|zodiac|eclipses?)\b/i;
const DATES = /\b(january|february|march (?=\d)|april|june|july|august|september|october|november|december|20\d\d|\d{1,2}(st|nd|rd|th))\b|\b(jan|feb|mar|apr|jun|jul|aug|sept?|oct|nov|dec)\.? \d/i;
const ORDERS = /\byou (should|must|need to|have to|ought to|'?ll need)\b|\bmake sure\b/i;
const CERTAIN = /\b(will|arrives?|arriving|guaranteed?|destined|fated|is coming|meant to be)\b/i;
const MYSTIC = /\b(universe|cosmic|cosmos|celestial|sacred|divine|manifest(ing)?|vibrations?)\b/i;
const ADVICE = /\b(diagnos\w*|medications?|lawsuits?|invest(ing|ments?)? in|stocks?|crypto)\b/i;
const tidy = s => String(s).replace(/\s*[—–]\s*/g, ", ").replace(/\s+/g, " ").replace(/,\s*,/g, ",").trim();
const words = s => s.split(/\s+/).filter(Boolean).length;

// Returns { letter } when it passes, or { problems: [...] }
function check(raw) {
  let j = raw;
  if (typeof raw === "string") {
    const a = raw.indexOf("{"), b = raw.lastIndexOf("}");
    try { j = JSON.parse(raw.slice(a, b + 1)); } catch { return { problems: ["The reply was not valid JSON."] }; }
  }
  const problems = [];
  if (!j || ["title", "bigPicture", "aware", "question"].some(k => typeof j[k] !== "string" || !j[k].trim()) || !Array.isArray(j.ways) || j.ways.some(w => typeof w !== "string"))
    return { problems: ["A part of the letter was missing."] };
  const L = { title: tidy(j.title), bigPicture: tidy(j.bigPicture), aware: tidy(j.aware), ways: j.ways.map(tidy), question: tidy(j.question) };
  const all = [L.title, L.bigPicture, L.aware, ...L.ways, L.question].join(" \n ");
  const hit = (re, msg, text = all) => { const m = text.match(re); if (m) problems.push(`${msg} ("${m[0].trim()}")`); };
  if (L.ways.length !== 6) problems.push(`There must be exactly 6 ways, not ${L.ways.length}.`);
  if (L.ways.some(w => !/^[A-Z][a-z]+ing\b/.test(w))) problems.push("Every way must start with a capitalized verb ending in -ing.");
  if (L.ways.some(w => words(w) > 24)) problems.push("A way was too long.");
  if (words(L.title) > 14) problems.push("The title was too long.");
  for (const k of ["bigPicture", "aware"]) if (words(L[k]) < 15 || words(L[k]) > 95) problems.push(`"${k}" must be 2 or 3 sentences.`);
  if (!L.question.endsWith("?")) problems.push("The question must end with a question mark.");
  hit(/\bare you ready\b|\bready to (finish|end|let go|leave|quit|release)\b/i, "The question assumes the reader is ready to end something.", L.question);
  hit(ASTRO, "Do not use astrology terms."); hit(DATES, "Do not write dates or months."); hit(ORDERS, "Do not give orders.");
  hit(CERTAIN, "Do not sound certain; use may, might or could.", L.title + " \n " + L.bigPicture + " \n " + L.aware);
  hit(MYSTIC, "Use plain, practical words."); hit(ADVICE, "No medical, legal or investment advice.");
  hit(/\bwho owes\b/i, "Spell out what is owed, or say who is doing which task.");
  return problems.length ? { problems } : { letter: L };
}

// ---------------- the AI call ----------------
async function ask(key, messages, effort, opts) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), opts.timeoutMs);
  try {
    const r = await opts.fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST", signal: ctl.signal,
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "HTTP-Referer": "https://manualoftheself.com", "X-Title": "Manual of the Self" },
      body: JSON.stringify({
        model: opts.model, messages, max_tokens: 3000, temperature: 0.6,
        reasoning: { effort, exclude: true },                       // limit how long it thinks: faster and cheaper
        provider: { zdr: true, data_collection: "deny" },           // only companies that keep nothing
      }),
    });
    if (!r.ok) throw new Error(`OpenRouter answered ${r.status}`);
    const d = await r.json();
    return d?.choices?.[0]?.message?.content || "";
  } finally { clearTimeout(timer); }
}

// Two tries: the second one hears what was wrong with the first. Returns a letter or null.
async function write(themes, key, o = {}) {
  const opts = { fetch: globalThis.fetch, model: MODEL, timeoutMs: 40000, log: console.warn, ...o };
  const base = [{ role: "system", content: SYSTEM }, { role: "user", content: `THIS READER'S THEMES, IN ORDER\n\n${brief(themes)}\n\nWrite the Season Letter now.` }];
  let messages = base;
  for (const effort of ["low", "low"]) {   // this model always thinks a little; "none" is refused
    try {
      const raw = await ask(key, messages, effort, opts), res = check(raw);
      if (res.letter) return res.letter;
      opts.log("season letter rejected:", res.problems.join(" "));
      if (raw) messages = [...base, { role: "assistant", content: raw }, { role: "user", content: `Please rewrite it and fix these problems:\n- ${res.problems.join("\n- ")}\nReply with the full JSON only.` }];
    } catch (e) { opts.log("season letter failed:", e.name === "AbortError" ? "timed out" : e.message); }
  }
  return null;
}

// Identifies a letter: same themes in the same month = same letter, so it is written once and reused
const signature = (themes, start) => [VERSION, start.toISOString().slice(0, 7), ...themes.map(e => `${e.transit}.${e.key}.${e.natal}.${e.house || 0}`)].join("|");

module.exports = { pickThemes, timeline, brief, check, write, signature, SYSTEM, NOTES, AREA, POINT, MODEL };
