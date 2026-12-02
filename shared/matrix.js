/* ===================== DESTINY MATRIX =====================
   The Destiny Matrix (Natalia Ladini's method) reads a birth date through the 22 Major Arcana.
   Pure date arithmetic: no birth time or place. Every number is reduced to 1-22 by adding its digits
   while it is above 22; 22 is the Fool. The Major Arcana follow the Marseille order used by the method:
   8 is Justice and 11 is Strength.

   This file is the FREE part and runs in the browser: the calculation, the chart's points, the arcana's
   short meanings and the three core readings (personality, center, karmic point).
   The full reading (talents, karmic tail, money, love, ancestral lines, life purposes by age) is written
   on the server from shared/matrix-depth.js and only returned with an unlock token. */
const MATRIX = (() => {
  // add digits while above 22
  const r = n => { n = Math.abs(Math.trunc(n)); while (n > 22) n = String(n).split("").reduce((s, d) => s + +d, 0); return n || 22; };

  // Points of the octagram. Straight square: A left (day), B top (month), C right (year), D bottom (karmic point), E center.
  // Diagonal square: F top-left and H bottom-right (father's line), G top-right and I bottom-left (mother's line).
  // Inner points on each arm: X2 = X + E (near the center), X1 = X + X2 (between).
  function calc(y, m, d) {
    const A = r(d), B = r(m), C = r(String(y).split("").reduce((s, x) => s + +x, 0));
    const D = r(A + B + C), E = r(A + B + C + D);
    const F = r(A + B), G = r(B + C), H = r(C + D), I = r(D + A);
    const A2 = r(A + E), B2 = r(B + E), C2 = r(C + E), D2 = r(D + E);
    const A1 = r(A + A2), B1 = r(B + B2), C1 = r(C + C2), D1 = r(D + D2);
    const sky = r(B + D), earth = r(A + C), personal = r(sky + earth);
    const male = r(F + H), female = r(G + I), social = r(male + female);
    const spiritual = r(personal + social);
    const X = r(C2 + D2);   // where the money and love lines meet
    return { A, B, C, D, E, F, G, H, I, A1, A2, B1, B2, C1, C2, D1, D2, X,
             sky, earth, personal, male, female, social, spiritual,
             karmicTail: [D, D1, D2], talents: [B, B1, B2], money: C2, love: D2 };
  }
  const fromDate = iso => { const [y, m, d] = iso.split("-").map(Number); return calc(y, m, d); };

  // Life purposes and the ages they lead (the method's usual ranges)
  const PURPOSES = [
    { key: "personal", name: "Personal purpose", ages: "Until about 40", from: 0, to: 40 },
    { key: "social", name: "Social purpose", ages: "About 40 to 60", from: 40, to: 60 },
    { key: "spiritual", name: "Spiritual purpose", ages: "60 and beyond", from: 60, to: 200 },
  ];

  // name · essence (a few words) · gift and shadow (the free one-line readings). The deeper text is server-side.
  const ARCANA = [null,
    { name: "The Magician", essence: "Will, skill, beginnings", gift: "You can turn an idea into something real, and you learn fast by doing.", shadow: "Scattered energy, or talk that never turns into action." },
    { name: "The High Priestess", essence: "Intuition, inner knowing", gift: "You sense what isn't said, and your quiet knowing is usually right.", shadow: "Doubting your intuition, or keeping too much hidden." },
    { name: "The Empress", essence: "Abundance, creation, care", gift: "You make things grow: homes, people, beauty and plans.", shadow: "Giving until you're empty, or holding on too tight." },
    { name: "The Emperor", essence: "Structure, leadership", gift: "You build order and protect the people in your care.", shadow: "Control and rigidity when you feel unsafe." },
    { name: "The Hierophant", essence: "Teaching, values, tradition", gift: "You carry wisdom worth passing on, and people trust your guidance.", shadow: "Preaching, or rules held so tightly they stop serving anyone." },
    { name: "The Lovers", essence: "Love, harmony, choice", gift: "You create closeness and beauty, and your heart is your compass.", shadow: "Choosing to please others over choosing for yourself." },
    { name: "The Chariot", essence: "Drive, movement, victory", gift: "You move forward with purpose and get things over the line.", shadow: "Restlessness, or pushing so hard you run people over." },
    { name: "Justice", essence: "Fairness, truth, balance", gift: "You see clearly and stand up for what is fair.", shadow: "Harsh judgment of yourself or others." },
    { name: "The Hermit", essence: "Wisdom, depth, solitude", gift: "You find answers in quiet and become a lantern for others.", shadow: "Pulling away until it becomes loneliness." },
    { name: "The Wheel of Fortune", essence: "Cycles, timing, luck", gift: "You flow with change and tend to be in the right place at the right time.", shadow: "Drifting, or waiting for luck instead of acting." },
    { name: "Strength", essence: "Courage, endurance, power", gift: "You have deep reserves and can meet hard things with a steady heart.", shadow: "Overworking, or forcing what needs patience." },
    { name: "The Hanged Man", essence: "Surrender, new perspective", gift: "You see life from angles others miss, and you give generously.", shadow: "Martyrdom, or staying stuck where you're not served." },
    { name: "Death", essence: "Transformation, renewal", gift: "You can let go and begin again, stronger each time.", shadow: "Clinging to what has already ended." },
    { name: "Temperance", essence: "Balance, healing, patience", gift: "You bring calm and blend opposites into something whole.", shadow: "Swinging between extremes, or forgetting your own healing." },
    { name: "The Devil", essence: "Desire, charisma, material mastery", gift: "You have magnetism and a talent for money and the material world.", shadow: "Being ruled by cravings, habits or other people's control." },
    { name: "The Tower", essence: "Breakthrough, rebuilding", gift: "You can tear down what's false and build something truer.", shadow: "Sudden upheaval when change is resisted too long." },
    { name: "The Star", essence: "Hope, inspiration, creativity", gift: "You inspire people and carry a creative light worth sharing.", shadow: "Dreaming without doing, or hiding your light." },
    { name: "The Moon", essence: "Imagination, intuition, depth", gift: "You have a rich inner world and powerful intuition.", shadow: "Fears and illusions that cloud what's real." },
    { name: "The Sun", essence: "Joy, vitality, success", gift: "You bring warmth and confidence, and success follows your light.", shadow: "Burning out, or needing to be at the center." },
    { name: "Judgement", essence: "Family, awakening, calling", gift: "You heal and unite families and hear your true calling.", shadow: "Old family wounds and judgments left unresolved." },
    { name: "The World", essence: "Wholeness, completion, horizons", gift: "You see the big picture and feel at home in a wide world.", shadow: "Feeling boxed in, or never finishing a chapter." },
    { name: "The Fool", essence: "Freedom, play, new beginnings", gift: "You bring lightness and courage to begin without a map.", shadow: "Recklessness, or avoiding responsibility." },
  ];

  // The three free core readings
  const CORE = [
    { key: "A", label: "Your personality", sub: "Day of birth · the left point",
      intro: "How you come across and the energy you lead with." },
    { key: "E", label: "Your center", sub: "Comfort zone · the middle of the chart",
      intro: "Where you feel most like yourself. Come back here when life pulls you off balance." },
    { key: "D", label: "Your karmic point", sub: "The bottom point",
      intro: "The lesson you came to work on. Meet it, and it turns into a strength." },
  ];

  // What each point on the chart means (shown when a point is tapped)
  const POINTS = {
    A: "Personality · day of birth", B: "Talents · month of birth", C: "Year energy · how you meet the world", D: "Karmic point · main lesson",
    E: "Center · comfort zone", F: "Father's line", G: "Mother's line", H: "Father's line", I: "Mother's line",
    A1: "Personality · inner", A2: "Personality · heart", B1: "Talents · inner", B2: "Talents · heart",
    C1: "Year energy · inner", C2: "Money channel", D1: "Karmic tail · middle", D2: "Love line",
  };

  return { reduce: r, calc, fromDate, ARCANA, CORE, POINTS, PURPOSES };
})();
if (typeof module !== "undefined") module.exports = MATRIX;
