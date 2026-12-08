// Browser-Rauchtest: im Repo-Ordner `python3 -m http.server 8765` starten, dann `node tests/ui-smoke.cjs`
// Ersetzt supabase-js durch tests/fake-sb.js, klickt alle Tabs und einen Plan durch und meldet Seitenfehler.
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path");
(async () => {
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: "block" });
  const p = await ctx.newPage();
  const errs = [];
  p.on("pageerror", e => errs.push(e.message));
  await ctx.route("https://cdn.jsdelivr.net/**", r => r.fulfill({ contentType: "application/javascript", body: fs.readFileSync(path.join(__dirname, "fake-sb.js"), "utf8") }));
  await ctx.route(/fonts\./, r => r.abort());
  await p.goto("http://localhost:8765/"); await p.waitForTimeout(600);
  for (const v of ["stats", "profile", "plan"]) { await p.click(`nav button[data-v=${v}]`); await p.waitForTimeout(200); }
  await p.click("#newPlan");
  for (let i = 0; i < 4; i++) await p.click("#wzNext");
  await p.click("#wzApply"); await p.waitForTimeout(200);
  await p.click("nav button[data-v=cal]"); await p.click("#addBlock").catch(() => {});
  await p.click("#addBtn"); await p.waitForTimeout(100); await p.click("#closeSheet");
  const width = await p.evaluate(() => document.documentElement.scrollWidth);
  await b.close();
  if (errs.length || width > 390) { console.error("FEHLER:", errs.join("\n") || "horizontaler Überlauf " + width); process.exit(1); }
  console.log("ok – keine Seitenfehler");
})();
