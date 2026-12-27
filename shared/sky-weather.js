/*
 * "Sky weather ahead": the note at the top of the home page.
 * List each note with `from` and `until`. The page shows the one whose dates include today,
 * so a note added ahead of time switches in by itself. Add its video and poster to static/
 * (use a new file name each time). Notes whose `until` has passed at build time are left out.
 */
module.exports = [
  {
    from: "2026-12-25T10:22:00-08:00",
    until: "2027-01-07T12:25:00-08:00",   // the new moon in Capricorn takes over
    eyebrow: "Sky weather now · Dec 25 to Jan 12",
    title: "Mercury in Capricorn",
    intro: "Thinking turns practical. Plans, talks and paperwork favor clear steps and honest timelines. Two squares ask for patience first, then a trine to Mars helps you finish strong before the new year.",
    dates: [
      ["Dec 25, 10:22 AM PT", "Mercury enters Capricorn"],
      ["Dec 30 and 31", "Square Saturn, then trine Mars: revise, then decide"],
      ["Jan 7, 12:25 PM PT", "Next: new moon in Capricorn"],
    ],
    video: "/sky-2026-12-mercury-capricorn.mp4",
    poster: "/sky-2026-12-mercury-capricorn.jpg",
    videoLabel: "Video: Mercury in Capricorn and all 12 signs (1 min 17 s)",
  },
{
    from: "2027-01-07T12:25:00-08:00",
    until: "2027-01-22T04:17:00-08:00",   // full moon in Leo
    eyebrow: "Sky weather now · New moon Jan 7",
    title: "New moon in Capricorn",
    intro: "A fresh start for real plans. Set one clear, practical intention in the two days after the new moon. Mars turns retrograde three days later, so start small and build steadily.",
    dates: [
      ["Jan 7, 12:25 PM PT", "New moon at 17° Capricorn"],
      ["Jan 10, 5:01 AM PT", "Mars turns retrograde in Virgo: pace yourself"],
      ["Jan 22, 4:17 AM PT", "Next: full moon in Leo"],
    ],
    video: "/sky-2027-01-new-moon-capricorn.mp4",
    poster: "/sky-2027-01-new-moon-capricorn.jpg",
    videoLabel: "Video: the new moon in Capricorn and all 12 signs (1 min 17 s)",
  },
];
