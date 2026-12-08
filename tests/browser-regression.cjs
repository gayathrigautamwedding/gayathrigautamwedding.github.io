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

async function assertCountdownVineGap(page) {
  const geometry = await page.evaluate(() => {
    const vine = document.querySelector(".vine");
    const zone = document.querySelector(".ivory-zone").getBoundingClientRect();
    const section = document.querySelector("#counting-down");
    const rects = [...section.querySelectorAll(":scope > .eyebrow, :scope > h2, :scope > .countdown")].map(el => el.getBoundingClientRect());
    const clip = vine.querySelector("#vine-countdown-clip");
    const group = vine.querySelector("g[clip-path]");
    const [upper, lower] = [...clip.querySelectorAll("rect")];
    return {
      gapTop: +upper.getAttribute("height"),
      gapBottom: +lower.getAttribute("y"),
      textTop: Math.min(...rects.map(r => r.top)) - zone.top,
      textBottom: Math.max(...rects.map(r => r.bottom)) - zone.top,
      width: zone.width, clipWidth: +upper.getAttribute("width"),
      attached: group.getAttribute("clip-path") === "url(#vine-countdown-clip)" &&
        [...vine.querySelectorAll(".vine-stem, .vine-leaf, .vine-tendril")].every(el => group.contains(el))
    };
  });
  assert.equal(geometry.attached, true, "all vine decorations must use the clip");
  assert.ok(geometry.gapTop <= geometry.textTop - 8, "vine stops before eyebrow");
  assert.ok(geometry.gapBottom >= geometry.textBottom + 8, "vine resumes after the timer");
  assert.ok(Math.abs(geometry.width - geometry.clipWidth) < 1, "clip spans the full invitation width");
}

async function assertRenderedVineGap(page) {
  // Serialize the actual SVG with resolved paint styles, then rasterize it in
  // the browser engine. In reduced motion the full vine is present. Inspect
  // actual alpha pixels, not just the existence of a clipPath attribute.
  const result = await page.evaluate(async () => {
    const vine = document.querySelector(".vine");
    const clip = vine.querySelector("#vine-countdown-clip");
    const [upper, lower] = [...clip.querySelectorAll("rect")];
    const top = +upper.getAttribute("height");
    const bottom = +lower.getAttribute("y");
    const width = +upper.getAttribute("width");
    const margin = 24;
    const height = Math.ceil(bottom - top + 2 * margin);
    const clone = vine.cloneNode(true);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.setAttribute("viewBox", "0 " + (top - margin) + " " + width + " " + height);
    clone.setAttribute("width", String(Math.ceil(width)));
    clone.setAttribute("height", String(height));
    clone.removeAttribute("class");
    clone.removeAttribute("style");
    const originals = [...vine.querySelectorAll("g path")];
    const copies = [...clone.querySelectorAll("g path")];
    copies.forEach((el, i) => {
      const cs = getComputedStyle(originals[i]);
      for (const key of ["stroke", "fill", "stroke-width", "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "opacity", "vector-effect"]) {
        el.style.setProperty(key, cs.getPropertyValue(key));
      }
    });
    const svg = new XMLSerializer().serializeToString(clone);
    const image = new Image();
    const ready = new Promise((resolve, reject) => { image.onload = resolve; image.onerror = reject; });
    image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    await ready;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(width);
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, canvas.width, height).data;
    let above = 0, inside = 0, below = 0;
    for (let y = 0; y < height; y++) for (let x = 0; x < canvas.width; x++) {
      if (pixels[(y * canvas.width + x) * 4 + 3] === 0) continue;
      if (y < margin - 1) above++;
      else if (y >= margin + 1 && y < margin + bottom - top - 1) inside++;
      else if (y > margin + bottom - top + 1) below++;
    }
    return { above, inside, below };
  });
  assert.equal(result.inside, 0, "rendered vine must be fully transparent throughout countdown");
  assert.ok(result.above > 0 && result.below > 0, "rendered stem resumes on both sides of gap");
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
        const originalAnimate = Element.prototype.animate;
        const originalTo = window.gsap.to;
        window.__revealProbe = { native: [], gsap: 0 };
        Element.prototype.animate = function(frames, options) {
          if (this === target) window.__revealProbe.native.push({ frames, options });
          return originalAnimate.apply(this, arguments);
        };
        window.gsap.to = function(element, vars) {
          if (element === target) window.__revealProbe.gsap++;
          return originalTo.apply(this, arguments);
        };
        window.__restoreRevealProbe = () => {
          Element.prototype.animate = originalAnimate;
          window.gsap.to = originalTo;
        };
      }, selector);
      await jump(page, selector);
      await visibleOpacity(page, selector);
      await page.waitForFunction(sel => document.querySelector(sel).getAnimations().length === 0, selector);
      const reveals = await page.evaluate(() => {
        window.__restoreRevealProbe();
        return window.__revealProbe;
      });
      assert.equal(reveals.gsap, 0, "no GSAP reveal ticker on mobile");
      assert.deepEqual(reveals.native, [{
        frames: [{ opacity: 0, transform: "translate(-20px, 20px)" },
          { opacity: 1, transform: "translate(0px, 0px)" }],
        options: { duration: 600, easing: "linear", fill: "both" }
      }], "one full-duration native fade-and-slide reveal");
    }
    assert.equal(await page.locator("#events-list > article").count(), 7);
    assert.equal(await page.locator("#events-list > .timeline-dot").count(), 7);
    const haldi = page.locator("#events-list > article").first();
    assert.equal(await haldi.locator("h3").textContent(), "Haldi");
    assert.equal(await haldi.locator(".event-address").textContent(), "4F, Mhada Complex, Virar West");
    assert.equal(await haldi.locator("a.event-map-link").count(), 1);
    assert.equal(await haldi.locator("a.event-map-link").getAttribute("href"),
      "https://maps.google.com/?q=4F,+Mhada+Complex,+Virar+West");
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
    async function assertTimelineAligned(label) {
      // Wait for the layout condition rather than a fixed 300 ms; headless
      // WebKit may deliver ResizeObserver/RAF later under rendering load.
      // Keep the same strict two-pixel tolerance.
      const measure = () => {
        const cards = [...document.querySelectorAll("#events-list > article")];
        const dots = [...document.querySelectorAll("#events-list > .timeline-dot")];
        const offset = innerWidth <= 700 ? 24 : 28;
        return cards.map((card, i) => ({
          cardTop: card.offsetTop,
          expected: card.offsetTop + offset,
          actual: dots[i].offsetTop + dots[i].offsetHeight / 2
        }));
      };
      try {
        await page.waitForFunction(() => {
          const cards = [...document.querySelectorAll("#events-list > article")];
          const dots = [...document.querySelectorAll("#events-list > .timeline-dot")];
          const offset = innerWidth <= 700 ? 24 : 28;
          return cards.length === dots.length && cards.every((card, i) =>
            Math.abs(dots[i].offsetTop + dots[i].offsetHeight / 2 - (card.offsetTop + offset)) <= 2);
        }, null, { timeout: 10000, polling: 100 });
      } catch (error) {
        console.error(label + " timeline positions:", JSON.stringify(await page.evaluate(measure)));
        throw error;
      }
      const positions = await page.evaluate(measure);
      assert.ok(positions.every(p => Math.abs(p.actual - p.expected) <= 2), label + " timeline dots must remain aligned");
    }
    await assertTimelineAligned("expanded address");
    await details.locator("summary").click();
    assert.equal(await details.evaluate(el => el.open), false);
    await assertTimelineAligned("collapsed address");
    await jump(page, "#events > h2");
    await page.screenshot({ path: path.join(output, name + "-events.png") });
    await page.locator(".fireworks-button").scrollIntoViewIfNeeded();
    await page.locator(".fireworks-button").click();
    await page.waitForFunction(() => !!document.querySelector(".fireworks-canvas"));
    await page.waitForFunction(() => !document.querySelector(".fireworks-canvas"), null, { timeout: 6000 });
    await jump(page, "#counting-down > h2");
    await page.screenshot({ path: path.join(output, name + "-countdown.png") });
    await assertCountdownVineGap(page);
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
    await jump(page, "#counting-down > h2");
    await assertCountdownVineGap(page);
    await assertRenderedVineGap(page);
    await page.screenshot({ path: path.join(output, "reduced-motion-countdown.png") });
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
