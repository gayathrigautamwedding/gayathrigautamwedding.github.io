# Wedding Invitation

A responsive wedding invitation website for Gautam Mylapur and Gayathri Murali, 15 – 23 January 2027.

## Live website

https://vaishnavipadmawar.github.io/Wedding-Invitation/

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

The seven event entries, addresses and map URLs come from the original site baseline. Groom's Entry is at 4:00 PM; Sangeet is After Groom's Entry. Muhurtam uses the printed card's 10:15 – 11:15 am time.

`assets/og.jpg` is a 1200×630 link preview card with the current date range.

The family cards use the supplied photos through 798×532 and 1599×1066 WebP copies. The original JPGs are kept in `assets/`. `assets/photo-placeholder.svg` remains the image-error fallback.

The names use Great Vibes with Cormorant Garamond Italic ampersands. Font files could not be saved locally in this environment, so the page loads them remotely.

The page styles are in `style.css`, and interaction logic is in `script.js`.
The card opens with an optional bi-fold animation; the keyboard-only skip control opens it immediately. The original `assets/wedding-music.mp3` starts on the first opening gesture and can be controlled with the speaker button. Desktop playback uses the audio element's volume; Web Audio is used only when volume is not settable and the page is on HTTP(S). Section vines animate on scroll unless reduced motion is enabled.

Open `index.html?musictest=1` to start the music 12 seconds before its end and hear the fade-out quickly. Normal visits still start at 5.5 seconds.

## Verification

On 6 December 2026, JavaScript syntax, HTML structure, asset dimensions and sizes, and source searches passed. Code-level simulations checked the opening with GSAP blocked and reduced motion enabled, and the music output paths and start offsets. The seven events and all three venue map URLs retain the original baseline structure, with the specified 19 January and Muhurtam time changes. The old music path always used `createMediaElementSource`; the local-file silence is consistent with the Web Audio cross-origin media rule, but could not be confirmed by live playback. Viewport screenshots, visual overlap and horizontal-scroll checks, and live file/HTTP audio checks remain unverified because browser access to this local page was rejected by the browser security policy.
