// Local-only regression and performance harness. No guest telemetry.
const { chromium, webkit } = require("playwright");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const assert = require("node:assert/strict");

const urls = process.argv.slice(2);
if (!urls.length) throw new Error("Provide one or more HTTP invitation URLs.");
const engine = process.env.BROWSER === "webkit" ? webkit : chromium;
const browserName = process.env.BROWSER === "webkit" ? "webkit" : "chromium";

async function run(context, url, label, output) {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  try {
    await page.addInitScript(() => {
      window.__lab = { lcp: null, longTasks: [] };
      for (const type of ["largest-contentful-paint", "longtask"]) {
        if (!PerformanceObserver.supportedEntryTypes?.includes(type)) continue;
        new PerformanceObserver(list => {
          for (const entry of list.getEntries()) {
            if (type === "longtask") window.__lab.longTasks.push(entry.duration);
            else window.__lab.lcp = entry.startTime;
          }
        }).observe({ type, buffered: true });
      }
    });
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.locator("#open-button").waitFor({ state: "visible" });
    await page.waitForFunction(() => document.querySelector(".wax-seal").naturalWidth > 0);
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: path.join(output, label + "-cover.png") });
    const before = await page.evaluate(() => {
      const nav = performance.getEntriesByType("navigation")[0];
      return {
        domContentLoadedMs: nav.domContentLoadedEventEnd,
        paint: performance.getEntriesByType("paint").map(e => ({ name: e.name, ms: e.startTime })),
        lcpBeforeTapMs: window.__lab.lcp,
        resourcesBeforeTap: performance.getEntriesByType("resource").map(e => ({
          name: e.name, transferBytes: e.transferSize, durationMs: e.duration
        }))
      };
    });
    const start = Date.now();
    await page.locator("#open-button").click();
    await page.locator("#cover").waitFor({ state: "hidden", timeout: 15000 });
    const openingMs = Date.now() - start;
    await page.locator("#music-toggle").waitFor({ state: "visible" });
    await page.screenshot({ path: path.join(output, label + "-hero.png") });
    const photos = page.locator(".couple-photo img, .couple-portrait img, .family-photo");
    assert.equal(await photos.count(), 5);
    for (let i = 0; i < 5; i++) {
      const photo = photos.nth(i);
      await photo.scrollIntoViewIfNeeded();
      await page.waitForFunction(index => {
        const image = document.querySelectorAll(".couple-photo img, .couple-portrait img, .family-photo")[index];
        return image.complete && image.naturalWidth > 0 && !image.currentSrc.endsWith("photo-placeholder.svg");
      }, i);
    }
    await page.locator("#events").scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
    await page.screenshot({ path: path.join(output, label + "-events.png") });
    // Controlled lab scroll: identical duration, viewport and travel fraction for each version.
    const scrollFrames = await page.evaluate(async () => {
      window.scrollTo({ top: 0, behavior: "instant" });
      const limit = document.documentElement.scrollHeight - innerHeight;
      const duration = 4000;
      const intervals = [];
      await new Promise(resolve => {
        let start, previous;
        function frame(t) {
          if (start === undefined) start = t;
          if (previous !== undefined) intervals.push(t - previous);
          previous = t;
          const fraction = Math.min(1, (t - start) / duration);
          window.scrollTo({ top: limit * fraction, behavior: "instant" });
          if (fraction < 1) requestAnimationFrame(frame); else resolve();
        }
        requestAnimationFrame(frame);
      });
      const sorted = intervals.slice().sort((a, b) => a - b);
      const total = intervals.reduce((a, b) => a + b, 0);
      return { samples: intervals.length, averageCallbackFps: total ? intervals.length * 1000 / total : null, p95IntervalMs: sorted[Math.max(0, Math.ceil(sorted.length * .95) - 1)] ?? null, over33ms: intervals.filter(n => n > 33.4).length };
    });
    const after = await page.evaluate(() => ({
      horizontalOverflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      longTasksMs: window.__lab.longTasks,
      resources: performance.getEntriesByType("resource").map(e => ({
        name: e.name, transferBytes: e.transferSize, durationMs: e.duration
      })),
      photos: [...document.querySelectorAll(".couple-photo img, .couple-portrait img, .family-photo")].map(e => e.currentSrc)
    }));
    assert.equal(after.horizontalOverflow, false);
    assert.deepEqual(errors, []);
    return { label, url, browserName, openingMs, scrollFrames, ...before, ...after, errors };
  } finally { await page.close(); }
}

(async () => {
  const output = process.env.OUTPUT_DIR ? path.resolve(process.env.OUTPUT_DIR) : await fs.mkdtemp(path.join(os.tmpdir(), "invitation-perf-"));
  await fs.mkdir(output, { recursive: true });
  const browser = await engine.launch();
  const results = [];
  try {
    for (let index = 0; index < urls.length; index++) {
      const context = await browser.newContext({
        viewport: { width: 390, height: 844 }, deviceScaleFactor: 3,
        isMobile: true, hasTouch: true
      });
      try {
        results.push(await run(context, urls[index], index + "-cold", output));
        results.push(await run(context, urls[index], index + "-warm", output));
      } finally { await context.close(); }
    }
    await fs.writeFile(path.join(output, "results.json"), JSON.stringify(results, null, 2));
    console.log(JSON.stringify({ output, results }, null, 2));
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
