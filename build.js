// Builds public/index.html: one self-contained page with the free chart code inlined.
// The forecast module (shared/forecast.js) and the paid depth files (shared/depth.js, shared/matrix-depth.js) are deliberately NOT included; they run on the server only.
const fs = require("fs");
const path = require("path");
const read = f => fs.readFileSync(path.join(__dirname, f), "utf8");
const libs = ["shared/cities.js", "shared/engine.js", "shared/interp.js", "shared/maya.js", "shared/matrix.js"].map(read).join("\n");
let page = read("src/template.html").replace("/*__LIBS__*/", () => libs).replace("/*__APP__*/", () => read("src/app.js"));
// "Sky weather ahead" note; the inline script removes it once it is out of date
const sky = require("./shared/sky-weather.js");
const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const skyNotes = (Array.isArray(sky) ? sky : [sky]).filter(n => Date.now() < Date.parse(n.until));
page = page.replace("<!--__SKY__-->", () => skyNotes.map((n, i) => `<section class="skynews" ${i ? "" : 'id="skynews" '}data-from="${Date.parse(n.from || 0)}" data-until="${Date.parse(n.until)}" aria-labelledby="skyTitle${i}" hidden>
    <video controls playsinline preload="none" poster="${esc(n.poster)}" src="${esc(n.video)}" aria-label="${esc(n.videoLabel)}"></video>
    <div class="sk-text">
      <div class="eyebrow">${esc(n.eyebrow)}</div>
      <h2 id="skyTitle${i}">${esc(n.title)}</h2>
      <p>${esc(n.intro)}</p>
      <ul>${n.dates.map(([d, t]) => `<li><b>${esc(d)}</b><span>${esc(t)}</span></li>`).join("")}</ul>
    </div>
  </section>`).join("\n  ") + (skyNotes.length ? `
  <script>(() => { const now = Date.now(); let shown = false;
    document.querySelectorAll("section.skynews").forEach(s => { if (!shown && now >= +s.dataset.from && now < +s.dataset.until) { s.hidden = false; s.id = "skynews"; shown = true; } else s.remove(); }); })();</script>` : ""));
// serve the astronomy library from our own site instead of a CDN
page = page.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/astronomy-engine@[^"]+"><\/script>/, '<script src="/vendor/astronomy.browser.min.js"></script>');
// everything before the toolbar (title, meta, fonts, styles) belongs in <head>
const cut = page.indexOf('<nav class="topbar"');
const headExtra = page.slice(0, cut), body = page.slice(cut);
const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="Your birth chart read as a manual of the self, with a dated forecast of the sky weather moving through it.">
<meta name="p:domain_verify" content="84784cfed3690eeaa09172dbbc656329"/>
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Manual">
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
<meta name="theme-color" content="#131c3a">
<meta property="og:type" content="website">
<meta property="og:title" content="Manual of the Self">
<meta property="og:description" content="Your birth chart as a manual of the self. Free chart reading, plus a personal forecast of the sky weather ahead.">
<link rel="canonical" href="https://manualoftheself.com/">
<meta property="og:url" content="https://manualoftheself.com/">
<meta property="og:image" content="https://manualoftheself.com/og.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<style>:root{padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)}body{margin:0}img{max-width:100%}</style>
${headExtra}
</head>
<body>
${body}
</body>
</html>
`;
fs.mkdirSync(path.join(__dirname, "public"), { recursive: true });
fs.writeFileSync(path.join(__dirname, "public/index.html"), html);
fs.mkdirSync(path.join(__dirname, "public/vendor"), { recursive: true });
fs.copyFileSync(path.join(__dirname, "node_modules/astronomy-engine/astronomy.browser.min.js"), path.join(__dirname, "public/vendor/astronomy.browser.min.js"));
for (const f of fs.readdirSync(path.join(__dirname, "static"))) fs.copyFileSync(path.join(__dirname, "static", f), path.join(__dirname, "public", f));
// service worker for the installable app: versioned by the page and app files, so each deploy refreshes the offline cache
const version = require("crypto").createHash("sha256")
  .update(html).update(read("src/sw.js"))
  .update(fs.readdirSync(path.join(__dirname, "static")).sort().join(","))
  .digest("hex").slice(0, 12);
fs.writeFileSync(path.join(__dirname, "public/sw.js"), read("src/sw.js").replace(`"__VERSION__"`, JSON.stringify(version)));
if (!html.includes("/vendor/astronomy.browser.min.js")) throw new Error("astronomy script tag not replaced");
if (/transitCalendar|skyEvents/.test(html)) throw new Error("forecast code leaked into the public page");
if (/matrixReading|Money comes through/.test(html)) throw new Error("paid Destiny Matrix text leaked into the public page");
if (/OPENROUTER|Season Letter" for|Support from trusted people/.test(html)) throw new Error("Season Letter notes leaked into the public page");
if (!html.includes('rel="manifest"')) throw new Error("app manifest link missing");
if (fs.readFileSync(path.join(__dirname, "public/sw.js"), "utf8").includes(`"__VERSION__"`)) throw new Error("service worker version not set");
console.log(`built public/index.html (${(html.length / 1024).toFixed(0)} KB)`);
