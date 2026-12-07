# Release validation

PRs 1–5 optimize loading, envelope opening, scroll reveals, the SVG vine and background effects. PR 6 adds tests only; no production HTML, CSS, JS or media changes.

## Automated checks

Run the four deterministic controller tests with Node 22:

```sh
node --check script.js
node tests/envelope-opening.cjs
node tests/scroll-reveals.cjs
node tests/vine-rendering.cjs
node tests/background-effects.cjs
```

Install the pinned Playwright version and browsers:
```sh
npm install --no-save --no-package-lock playwright@1.51.1
npx playwright install chromium webkit
```

Start candidate and pre-optimization baseline HTTP servers in separate terminals:
```sh
git worktree add --detach ../invitation-baseline 3e9cbf5ae5db1e8d9f308927d8fc893daf70198b
python3 -m http.server 8000
# Separate terminal:
python3 -m http.server 8001 --directory ../invitation-baseline
```

Run for both Chromium and WebKit (set BROWSER=webkit for the second run):
```sh
node tests/browser-regression.cjs http://127.0.0.1:8000/
OUTPUT_DIR=test-results/benchmark node tests/performance-baseline.cjs http://127.0.0.1:8001/ http://127.0.0.1:8000/
```

Browser smoke tests cover mobile and desktop, fast navigation, images, event cards and address toggle, timeline dots, fireworks cleanup, countdown, music control, overflow, page errors, and reduced motion. Screenshot artifacts are available for manual visual comparison. Benchmark results label the original as 0 and candidate as 1, with separate cold/warm runs. Each benchmark records resource timing, supported LCP/long tasks, opening time and a controlled scroll's requestAnimationFrame callback intervals. Those intervals are a lab proxy, not actual compositor FPS or field INP; unsupported metrics and cross-origin resource transfer sizes may be null or unavailable. No numerical improvement is claimed until runs are completed and inspected. Repeat runs on equivalent conditions; CDN and font caches vary.

## Physical device acceptance (required before claiming release performance)

- [ ] iPhone Safari and link opened from WhatsApp: first open, fast/reverse scrolling, all photos, vine gap/leaf appearance, confetti, music mute/resume and returning from another app.
- [ ] Android Chrome and link opened from WhatsApp: same checks on a mid-range device.
- [ ] Cold and warm cache on a throttled mobile connection; no blank content or failed assets.
- [ ] Compare baseline/candidate screenshots of cover, hero, events, countdown and family cards; check colors, typography, spacing and image quality.
- [ ] Inspect performance traces on device; record opening duration, scroll stalls, LCP and interaction timings where supported.
- [ ] Confirm full invitation and map links before sharing publicly.
- [ ] Keep font and audio compression work deferred until exact visual and audible parity can be verified.

Targets from the performance plan: LCP <= 2.5 s, INP <= 200 ms (field), CLS <= 0.1, no unexpected blank content or visual regressions, and near 60 fps on capable 60 Hz devices. These are targets, not measured results. GitHub Pages controls response cache headers.
