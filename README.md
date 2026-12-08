# Wedding Invitation

A responsive wedding invitation website for Gautam Mylapur and Gayathri Murali, 15 – 23 January 2027.

## Live website

https://gayathrigautamwedding.github.io/

## Preview locally

Open `index.html` directly in a browser, or start a local server:

```powershell
python -m http.server 8000
```

Then visit `http://localhost:8000`.

## Customize

Update invitation information in `data.js`:

- Couple names
- Wedding date
- Bride and groom names
- Family names
- Celebration events
- Ceremony and reception venues

The printed card's invitation wording has not been supplied. Keep `invitationWording` empty until it is; the page currently shows “Together with their families” with the four parents' names as a stand-in.

The Haldi card shows 4F, Mhada Complex, Virar West, with its restored Google Maps link. Groom's Entry is at 4:00 PM; Sangeet is After Groom's Entry. Muhurtam uses the printed card's 10:15 – 11:15 am time.

`assets/og.jpg` is a 1200×630 link preview card with the current date range.

The couple photos use WebP copies with PNG fallbacks and lazy loading. The family cards use the supplied photos through 798×532 and 1599×1066 WebP copies. The original JPGs are kept in `assets/`. `assets/photo-placeholder.svg` remains the image-error fallback.

The names use Great Vibes with Cormorant Garamond Italic ampersands. Font files could not be saved locally in this environment, so the page loads them remotely.

The page styles are in `style.css`, and interaction logic is in `script.js`. On phone-sized screens, one intersection observer starts the section and card reveals. The vine reveals its stem without clipping the whole SVG on each scroll frame. Petals clear only their previous pixels, and the celebration canvas caps its resolution on high-density screens.
The card opens with an optional bi-fold animation; the keyboard-only skip control opens it immediately. The quieter `assets/wedding-music-quiet-v2.mp3` starts on the first opening gesture and can be controlled with the speaker button. Desktop playback uses the audio element's volume; Web Audio is used only when volume is not settable and the page is on HTTP(S). Section vines animate on scroll unless reduced motion is enabled.

Open `index.html?musictest=1` to start the music 12 seconds before its end and hear the fade-out quickly. Normal visits start at the 6.0-second position of the track, with a source MP3 gain of about 0.0884 relative to the original (-21.07 dB), and a runtime target volume/gain of 1 to avoid applying attenuation twice. This is about 30% lower in amplitude than the previous intended 0.126 output and also reduces browsers that ignore runtime volume. The original track is retained for reproducibility. The opening gesture and 3-second fade-in / 4-second fade-out remain unchanged.

## Verification

On 7 December 2026, syntax and source searches passed. Headless Chrome checks at 390×844 and 1440×800 confirmed that the cover opens, all three couple photos load from WebP, the Haldi card has no map link, and there is no horizontal overflow or console error in the candidate page. Screenshots of the event cards and countdown were compared with the previous live version. A physical iPhone Safari performance trace remains to be run.

## Resource-loading baseline (PR 1)

GSAP and ScrollTrigger are served from `assets/vendor/` at the existing pinned version 3.12.5, with their upstream license headers intact. The cover seal is high priority and the first couple photograph is requested early at low priority; remaining photographs retain lazy loading. Family photos request asynchronous decoding. The Google Fonts stylesheet, audio track, image files, animation logic and CSS are unchanged. The updated application script has a new cache-busting URL; the versioned vendor filenames can be reused across releases. GitHub Pages controls response cache headers.

For a repeatable cold/warm comparison, serve the baseline and candidate from separate local HTTP ports and run the Playwright harness (Node 20+):

```sh
# From the repository root; installs testing tools locally, not on the guest website.
npm install --no-save --no-package-lock playwright
npx playwright install chromium webkit
node tests/performance-baseline.cjs http://localhost:8000/ http://localhost:8001/
BROWSER=webkit node tests/performance-baseline.cjs http://localhost:8000/ http://localhost:8001/
```

The harness records resource transfer sizes, navigation/paint timing, cover opening time, supported long-task observations and screenshots. It checks that all five invitation photographs load, the envelope opens, music controls appear, and there is no horizontal overflow. It is a lab comparison, not a real-iPhone or field INP benchmark. Results and screenshots are saved outside the site under a temporary directory. Font self-hosting and audio transcoding require source/version and quality checks and are intentionally deferred. Do not claim a measured improvement before running the comparison.

## Envelope opening (PR 2)

The opening still uses the original flap, hero, and cover-fade CSS and timings (950 ms hero reveal, 200 ms overlap, 2.8 s normal fallback). The controller prepares timeline geometry, canvas dimensions, the vine, and scroll effects over separate frames while the cover is present. It keeps the invitation inert until completion and uses filtered transition events to unlock once both normal transitions have ended, with timer fallbacks for throttled tabs and reduced-motion/unsupported-flap paths. Audio activation remains synchronous with the guest gesture. Initial hidden timeline measurement and redundant initial vine refresh are avoided.

Run `node tests/envelope-opening.cjs` for deterministic controller tests covering normal opening, missing transition events/RAF, skip, repeated taps, reduced motion and unsupported clip-path. The existing `tests/performance-baseline.cjs` is the full browser benchmark; physical iPhone and visual regression testing are still required to confirm smoothness. CSS, assets and wedding data are unchanged.

## Scroll and section reveals (PR 3)

Mobile reveal animations retain the original GSAP 600 ms slide/fade and offsets. A shared lead observer starts reveals just outside the viewport, and an inner-viewport safety observer settles incomplete reveals when a fast swipe puts content well inside the screen. Both are one-shot per element; cleanup disconnects observers and kills unfinished tweens when the motion preference changes. Desktop scroll triggers are unchanged. ScrollTrigger ignores small mobile toolbar resizes; timeline geometry reads are batched, unchanged geometry avoids writes, and explicit layout refreshes are coalesced into one frame. Event-list resize observation keeps dots aligned after real layout changes. CSS and assets are unchanged.

Run `node tests/scroll-reveals.cjs` and `node tests/envelope-opening.cjs` for deterministic regression checks; the existing browser benchmark and physical-phone testing remain necessary for measured smoothness and visual verification.

## Floral vine rendering (PR 4)

The continuous Bézier stem, seeded leaf placement, colors, offsets, scrolling progress formula and countdown gap boundaries are retained. A direct gold stroke-alpha gradient replaces the full-height luminance mask; the 18 px fades remain. The path stays continuous to avoid visible seams. Leaf growth uses binary search to visit only the changed range and skips identical SVG writes. Text keepout measurements reuse ancestor translations per rebuild; pure vertical zone shifts reuse local geometry. Switching to reduced motion cancels pending vine frames before revealing the complete vine.

Run `node tests/vine-rendering.cjs`, `node tests/scroll-reveals.cjs` and `node tests/envelope-opening.cjs`. The deterministic tests check mathematical leaf growth, forward/reverse jumps, gradient stops, translation caching and earlier controllers. Browser rendering equivalence and frame-rate gains still require actual screenshots/traces; the continuous path is not segmented pending visual validation. CSS, media and wedding data remain unchanged.

## Background effects and countdown (PR 5)

Petals and fireworks share a browser animation-frame scheduler, cache their original vector shapes using Path2D (with a command-identical fallback), and skip drawing fully offscreen particles. Particle counts, sizes, colors, movement formulas, canvas pixel-ratio caps, and two-second celebration duration are retained. Canvas resize work is guarded/coalesced; the automatic celebration observes button visibility instead of polling scroll geometry. Active effects stop when the tab is hidden or reduced motion is enabled. The countdown initializes once, ticks near its viewport, updates only changed digits, catches up from the original absolute target time, and stops at expiration. Audio retains the same track, start offset, volume and fade constants; hidden-tab volume-frame work is canceled and an in-progress fade-out is resumed when returning. The original canvas full-frame fireworks clearing is retained for visual safety.

Run `node tests/background-effects.cjs` and the three existing controller test files. Deterministic tests cover shared scheduling, cancellation, exact shape commands, edge culling, and countdown visibility/expiry. Real Safari canvas/audio behavior and visual/FPS checks remain unverified; no measured speedup is claimed. CSS, photographs and wedding data are unchanged.

## Final validation (PR 6)

See [release validation](tests/RELEASE-VALIDATION.md) for browser regression commands, before/after benchmarks, artifact interpretation and the physical-phone acceptance checklist. No guest-facing files are modified in this PR.

## Restore the surprise reveal (PR 7)

Guest feedback confirmed that PR 3's offscreen lead trigger and immediate visibility safeguard made the original fade-and-slide too easy to miss. Mobile now uses a single shared one-shot IntersectionObserver with the original `0px 0px -10% 0px` boundary and the full 600 ms tween, even after fast swipes. Already revealed items stay visible when scrolling back; newly encountered items still reveal. Desktop behavior, reduced-motion preference, all CSS, assets, and all other optimizations are unchanged. Very fast swipes may briefly encounter a fading item; this intentional tradeoff preserves the surprise effect. Updated controller tests and a real-browser probe check initial concealment and the actual animation duration.

## Countdown vine exclusion (PR 8)

A screenshot from iPhone showed the vine crossing the countdown despite its intended gradient gap. The gradient is replaced with a user-space SVG clip on the entire vine group: the two allowed rectangles stop 12 px before the countdown eyebrow and resume 12 px below the complete timer (including separators). Layout offsets ignore temporary reveal transforms. Gap bounds are included in the geometry reuse check. The continuous underlying path, growth animation, gold color, and leaf/tendril design remain; the cut is clean rather than feathered. All other performance and reveal changes are preserved. Deterministic tests check gap geometry; browser tests verify group clipping and rasterized SVG transparency across the band, with nonempty vine above/below. Physical iPhone verification remains necessary.

## Native mobile reveals (PR 9)

The restored 600 ms reveal is retained with the same viewport-entry threshold, offsets, opacity and linear easing, but mobile uses the Web Animations API for opacity/transform instead of per-frame GSAP writes. Native animations may be compositor-accelerated depending on the browser and page; actual speedup is not guaranteed. The initial and final states use GSAP sets, not per-frame tweens; the completed native effect is released. Unsupported native animation engines fall back to the previous GSAP tween. Desktop behavior, reduced-motion cleanup, the countdown clip, and all other performance changes remain. The browser probe checks native animation parameters and zero GSAP reveal tweens; physical iPhone scrolling verification remains necessary.

PR 9 follow-up: WebKit mobile native reveals passed; desktop failed the timeline-dot alignment check following address expansion. Align dots on the native toggle event, observe individual event-card size changes, and recheck after ScrollTrigger refresh. Browser assertions retain the two-pixel tolerance and wait for the actual condition instead of a fixed delay, checking expansion and collapse and logging positions on failure. The exact cause of the previous mismatch cannot be isolated from its boolean-only log; fresh CI results are required.

## Refined sharing cover and source audio (PR 13)

The lossless 1200 × 630 preview PNG has inset borders, a smaller name treatment, more vertical space and antique-gold shaded lettering, using the original wax seal. The original invitation URL and preview text are unchanged. The new versioned MP3 reduces the MPEG-1 Layer III global gain of each active granule by 14 steps (about -21.07 dB) without re-encoding or changing frame timing or spectral data. At supported output modes the existing fades still apply; the native fallback is now quiet even if it cannot control gain continuously. `node tests/audio-assets.cjs` verifies the actual committed assets and only-gain-bit changes. Device speaker volume and WhatsApp preview caching remain platform-controlled.
