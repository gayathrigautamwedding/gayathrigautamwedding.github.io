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

The Haldi card shows only Virar, Mumbai, with no map link or street address. Groom's Entry is at 4:00 PM; Sangeet is After Groom's Entry. Muhurtam uses the printed card's 10:15 – 11:15 am time.

`assets/og.jpg` is a 1200×630 link preview card with the current date range.

The couple photos use WebP copies with PNG fallbacks and lazy loading. The family cards use the supplied photos through 798×532 and 1599×1066 WebP copies. The original JPGs are kept in `assets/`. `assets/photo-placeholder.svg` remains the image-error fallback.

The names use Great Vibes with Cormorant Garamond Italic ampersands. Font files could not be saved locally in this environment, so the page loads them remotely.

The page styles are in `style.css`, and interaction logic is in `script.js`. On phone-sized screens, one intersection observer starts the section and card reveals. The vine reveals its stem without clipping the whole SVG on each scroll frame. Petals clear only their previous pixels, and the celebration canvas caps its resolution on high-density screens.
The card opens with an optional bi-fold animation; the keyboard-only skip control opens it immediately. The original `assets/wedding-music.mp3` starts on the first opening gesture and can be controlled with the speaker button. Desktop playback uses the audio element's volume; Web Audio is used only when volume is not settable and the page is on HTTP(S). Section vines animate on scroll unless reduced motion is enabled.

Open `index.html?musictest=1` to start the music 12 seconds before its end and hear the fade-out quickly. Normal visits still start at 5.5 seconds.

## Verification

On 7 December 2026, syntax and source searches passed. Headless Chrome checks at 390×844 and 1440×800 confirmed that the cover opens, all three couple photos load from WebP, the Haldi card has no map link, and there is no horizontal overflow or console error in the candidate page. Screenshots of the event cards and countdown were compared with the previous live version. A physical iPhone Safari performance trace remains to be run.
