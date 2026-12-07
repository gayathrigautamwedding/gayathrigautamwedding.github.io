// Real-browser smoke test. Run against a locally served checkout.
const { chromium, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const path = require("node:path");
const url = process.argv[2] || "http://127.0.0.1:8000/";
const engineName = process.env.BROWSER || "chromium";
const engine = { chromium, webkit }[engineName];
if (!engine) throw Error("Unsupported BROWSER");
const output = path.resolve(process.env.OUTPUT_DIR || "test-results/" + engineName);
const profiles = [
  { name: "mobile", viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true },
  { name: "desktop", viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, isMobile: false, hasTouch: false }
];

async function open(page, reducedMotion = "no-preference") {
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => !!window.gsap && !!window.ScrollTrigger);
  await page.waitForFunction(() => document.querySelector(".wax-seal").naturalWidth > 0);
  await page.evaluate(() => document.fonts.ready);
  assert.equal(await page.locator("#invitation").evaluate(el => el.hidden && el.inert), true);
  await page.locator("#open-button").click();
  await page.waitForFunction(() => document.querySelector("#cover").hidden && !document.querySelector("#invitation").inert);
  assert.equal(await page.locator("#music-toggle").isVisible(), true);
  assert.equal(await page.evaluate(() => document.documentElement.style.overflowY), "");
  if (reducedMotion === "reduce") assert.equal(await page.locator(".fireworks-canvas").count(), 0);
}

async function jump(page, selector) {
  await page.locator(selector).evaluate(el => {
    const y = window.scrollY + el.getBoundingClientRect().top - window.innerHeight * .2;
    window.scrollTo({ top: Math.max(0, y), behavior: "instant" });
  });
  await page.waitForTimeout(800);
}

async function visibleOpacity(page, selector) {
  await page.waitForFunction(sel => {
    const el = document.querySelector(sel);
    if (!el) return false;
    return Number(getComputedStyle(el).opacity) > .95;
  }, selector);
}

async function runProfile(browser, profile) {
  const { name, ...options } = profile;
  const context = await browser.newContext(options);
  const page = await context.newPage();
  const errors = [];
  const failures = [];
  page.on("pageerror", e => errors.push(e.message));
  page.on("response", res => {
    if (new URL(res.url()).origin === new URL(url).origin && res.status() >= 400) failures.push(res.status() + " " + res.url());
  });
  try {
    await open(page);
    await page.screenshot({ path: path.join(output, name + "-hero.png") });
    if (name === "mobile") {
      // Assert a below-fold card stays hidden and runs the actual full tween
      // when scrolled into view, rather than instantly snapping to opacity 1.
      const selector = "#events-list > article:first-of-type";
      assert.equal(await page.locator(selector).evaluate(el => Number(getComputedStyle(el).opacity)), 0,
        "offscreen event remains concealed");
      await page.evaluate(sel => {
        const target = document.querySelector(sel);
        const originalTo = window.gsap.to;
        window.__revealProbe = [];
        window.gsap.to = function(element, vars) {
          if (element === target) window.__revealProbe.push({
            opacity: vars.opacity, duration: vars.duration, y: vars.y, x: vars.x
          });
          return originalTo.apply(this, arguments);
        };
        window.__restoreRevealProbe = () => { window.gsap.to = originalTo; };
      }, selector);
      await jump(page, selector);
      await visibleOpacity(page, selector);
      const reveals = await page.evaluate(() => {
        window.__restoreRevealProbe();
        return window.__revealProbe;
      });
      assert.deepEqual(reveals, [{ opacity: 1, duration: .6, y: 0, x: 0 }],
        "one full-duration fade-and-slide reveal");
    }
    assert.equal(await page.locator("#events-list > article").count(), 7);
    assert.equal(await page.locator("#events-list > .timeline-dot").count(), 7);
    assert.equal(await page.locator("#events-list > article").first().locator("a").count(), 0);
    assert.equal(await page.locator("#events-list > article").last().locator("a").count(), 1);
    const photos = page.locator(".couple-photo img, .couple-portrait img, .family-photo");
    assert.equal(await photos.count(), 5);
    for (let index = 0; index < 5; index++) {
      await photos.nth(index).scrollIntoViewIfNeeded();
      await page.waitForFunction(i => {
        const el = document.querySelectorAll(".couple-photo img, .couple-portrait img, .family-photo")[i];
        return el.complete && el.naturalWidth > 0 && /\.webp(?:$|\?)/.test(el.currentSrc);
      }, index);
    }
    const selectors = ["#families-list > article:first-child", "#events-list > article:last-of-type", "#couple > h2", "#counting-down > h2"];
    for (const selector of selectors) {
      await jump(page, selector);
      if (name === "mobile") await visibleOpacity(page, selector);
    }
    const details = page.locator(".event-venue-details").first();
    await details.locator("summary").click();
    assert.equal(await details.evaluate(el => el.open), true);
    await page.waitForTimeout(300);
    const dotAlignment = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#events-list > article")];
      const dots = [...document.querySelectorAll("#events-list > .timeline-dot")];
      const offset = innerWidth <= 700 ? 24 : 28;
      return cards.every((card, i) => Math.abs(dots[i].offsetTop + dots[i].offsetHeight / 2 - (card.offsetTop + offset)) <= 2);
    });
    assert.equal(dotAlignment, true, "timeline dots must remain aligned");
    await details.locator("summary").click();
    await jump(page, "#events > h2");
    await page.screenshot({ path: path.join(output, name + "-events.png") });
    await page.locator(".fireworks-button").scrollIntoViewIfNeeded();
    await page.locator(".fireworks-button").click();
    await page.waitForFunction(() => !!document.querySelector(".fireworks-canvas"));
    await page.waitForFunction(() => !document.querySelector(".fireworks-canvas"), null, { timeout: 6000 });
    await jump(page, "#counting-down > h2");
    await page.screenshot({ path: path.join(output, name + "-countdown.png") });
    const countdownState = await page.locator("#countdown").evaluate(el => el.querySelectorAll("strong").length === 4 || el.textContent.trim() === "The moment is here!");
    assert.equal(countdownState, true);
    assert.equal(await page.locator(".vine-stem").count(), 1);
    assert.equal(await page.locator(".vine-leaf").count() > 0, true);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    // Verify the control's toggle state rather than audio output (headless has no speaker).
    const toggle = page.locator("#music-toggle");
    const before = await toggle.getAttribute("aria-label");
    await toggle.click();
    await page.waitForFunction(previous => document.querySelector("#music-toggle").getAttribute("aria-label") !== previous, before);
    await toggle.click();
    assert.deepEqual(errors, [], "uncaught page errors");
    assert.deepEqual(failures, [], "same-origin asset failures");
    console.log("PASS " + engineName + " " + name);
  } finally {
    await context.close();
  }
}

async function reduced(browser) {
  const {name, ...options} = profiles[0];
  const context = await browser.newContext({ ...options, reducedMotion: "reduce" });
  const page = await context.newPage();
  try {
    await open(page, "reduce");
    await jump(page, "#events > h2");
    await visibleOpacity(page, "#events > h2");
    await page.locator(".fireworks-button").click();
    assert.equal(await page.locator(".fireworks-canvas").count(), 0);
    assert.equal(await page.locator(".vine-stem").evaluate(el => el.style.strokeDasharray), "none");
    console.log("PASS " + engineName + " reduced motion");
  } finally { await context.close(); }
}

(async () => {
  await fs.mkdir(output, { recursive: true });
  const browser = await engine.launch();
  try {
    for (const profile of profiles) await runProfile(browser, profile);
    await reduced(browser);
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
