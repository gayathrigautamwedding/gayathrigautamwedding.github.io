const MUSIC_START_SECONDS = 5.5;
const MUSIC_VOLUME = 0.36;
const FADE_IN_SECONDS = 3;
const FADE_OUT_SECONDS = 4;
const MUSIC_TEST_MODE = new URLSearchParams(window.location.search).get("musictest") === "1";

const coupleId =
  new URLSearchParams(window.location.search).get("couple") ||
  Object.keys(window.WEDDINGS)[0];

const wedding = window.WEDDINGS[coupleId];

if (!wedding) {
  throw new Error(`No wedding details found for "${coupleId}".`);
}

function ampersand() {
  const span = document.createElement("span");
  span.className = "name-ampersand";
  span.textContent = "&";
  return span;
}

const coverNames = document.querySelector("#cover-names");
const coverGroom = document.createElement("span");
coverGroom.className = "cover-name-line";
coverGroom.textContent = wedding.groomName;
const coverAmpersand = document.createElement("span");
coverAmpersand.className = "cover-name-ampersand";
coverAmpersand.textContent = "&";
const coverBride = document.createElement("span");
coverBride.className = "cover-name-line";
coverBride.textContent = wedding.brideName;
coverNames.replaceChildren(coverGroom, coverAmpersand, coverBride);
coverNames.setAttribute("aria-label", `${wedding.groomName} and ${wedding.brideName}`);
document.querySelector("#cover-date").textContent = wedding.date;
document.querySelector("#groom-name").textContent = wedding.groomShortName || wedding.groomName.split(" ")[0];
document.querySelector("#hero-groom").textContent = wedding.groomName.split(" ")[0];
document.querySelector("#hero-bride").textContent = wedding.brideName.split(" ")[0];
document.querySelector("#couple-names").setAttribute("aria-label", `${wedding.groomName} and ${wedding.brideName}`);
const heroFamilyLine = document.querySelector("#hero-family-line");
const heroFamilyIntro = document.createElement("span");
heroFamilyIntro.className = "hero-family-intro";
heroFamilyIntro.textContent = wedding.invitationWording || "Together with their families";
heroFamilyLine.replaceChildren(heroFamilyIntro);
wedding.parents.filter(Boolean).forEach(parentLine => {
  const parent = document.createElement("span");
  parent.className = "hero-parent";
  parent.textContent = parentLine;
  heroFamilyLine.append(parent);
});
document.querySelector("#bride-name").textContent = wedding.brideName;
document.querySelector("#wedding-date").textContent = wedding.date;
document.querySelector("#footer-names").replaceChildren(
  `${wedding.groomName.split(" ")[0]} `, ampersand(), ` ${wedding.brideName.split(" ")[0]}`
);
document.querySelector("#footer-date").textContent = wedding.date;
document.querySelector("#footer-hashtag").textContent =
  `#${wedding.groomName.split(" ")[0]}Weds${wedding.brideName.split(" ")[0]}`;

const countdownElement = document.querySelector("#countdown");
const countdownTarget = new Date("2027-01-20T10:15:00+05:30");

function createCountdownController(element, target, clock, timers, isHidden) {
  const fields = ["days", "hours", "minutes", "seconds"].map(key =>
    element.querySelector("#countdown-" + key));
  let interval = null;
  let visible = false;
  let expired = false;

  function stop() {
    if (interval !== null) timers.clearInterval(interval);
    interval = null;
  }

  function update() {
    if (expired) return;
    const remaining = target - clock();
    if (remaining <= 0) {
      expired = true;
      element.textContent = "The moment is here!";
      stop();
      return;
    }
    const seconds = Math.floor(remaining / 1000);
    const values = [Math.floor(seconds / 86400), Math.floor(seconds % 86400 / 3600),
      Math.floor(seconds % 3600 / 60), seconds % 60];
    fields.forEach((field, index) => {
      const value = String(values[index]);
      if (field && field.textContent !== value) field.textContent = value;
    });
  }

  function sync() {
    if (!visible || isHidden() || expired) { stop(); return; }
    update();
    if (!expired && interval === null) interval = timers.setInterval(update, 1000);
  }

  return {
    update,
    setVisible(value) { visible = value; sync(); },
    sync
  };
}

if (countdownElement) {
  const countdown = createCountdownController(countdownElement, countdownTarget.getTime(),
    () => Date.now(), window, () => document.hidden);
  // Populate once for layout measurements; start ticking only near the section.
  countdown.update();
  if ("IntersectionObserver" in window) {
    const countdownObserver = new IntersectionObserver(entries => {
      countdown.setVisible(entries[0].isIntersecting);
    }, { rootMargin: "250px 0px" });
    countdownObserver.observe(countdownElement);
  } else {
    countdown.setVisible(true);
  }
  document.addEventListener("visibilitychange", countdown.sync);
}

const eventsList = document.querySelector("#events-list");
const timelineLine = eventsList.querySelector(".timeline-line");
const addressToggleShownFor = new Set();
eventsList.innerHTML =
  wedding.events.map(event => {
    const venue = wedding[event.venue];
    const showAddressToggle = Boolean(venue.shortAddress) && !addressToggleShownFor.has(event.venue);
    if (showAddressToggle) addressToggleShownFor.add(event.venue);
    const venueLine = venue.name === "Location" ? "" : showAddressToggle
      ? `<details class="event-venue-details">
          <summary aria-label="Full address for ${venue.name}"><span class="event-venue">${venue.name}</span><svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg></summary>
          <p class="event-address">${venue.address}</p>
        </details>`
      : `<p class="event-venue">${venue.name}</p>`;
    return `
      <article${event.fireworks ? ' class="reception-event"' : ""}>
        <div class="event-head">
          <h3>${event.name}</h3>
          ${venue.mapUrl ? `<a class="event-map-link" href="${venue.mapUrl}" target="_blank" rel="noopener" aria-label="Directions to ${venue.name}" title="Directions"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5B1A2D" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg></a>` : ""}
        </div>
        <p class="event-date">${event.date} · ${event.time}</p>
        ${venueLine}
        <p class="event-address${showAddressToggle ? " event-address-short" : ""}">${venue.shortAddress || venue.address}</p>
      </article>
    `;
  }).join("");
eventsList.prepend(timelineLine);
const eventCards = Array.from(eventsList.querySelectorAll(":scope > article"));
eventsList.querySelectorAll(".event-venue-details").forEach(details => {
  details.addEventListener("toggle", () => {
    // The native details layout is already updated when toggle is dispatched.
    // Align the dots immediately, even if WebKit delays animation frames.
    positionTimeline();
    requestScrollLayout(true);
  });
});
const timelineDots = eventCards.map(() => {
  const dot = document.createElement("span");
  dot.className = "timeline-dot";
  dot.setAttribute("aria-hidden", "true");
  eventsList.append(dot);
  return dot;
});

let timelineSignature = "";
let scrollLayoutFrame = null;
let scrollLayoutNeedsTimeline = false;
let lastTimelineWidth = window.innerWidth;

function positionTimeline() {
  if (eventCards.length < 2 || eventsList.closest("[hidden]")) return;
  const phone = window.innerWidth <= 700;
  const dotOffset = phone ? 24 : 28;
  const dotRadius = phone ? 6 : 8;
  // Collect all layout reads before touching SVG or dot styles.
  const offsets = eventCards.map(card => card.offsetTop);
  const signature = [phone, ...offsets].join(":");
  if (signature === timelineSignature) return;
  timelineSignature = signature;
  const firstCenter = offsets[0] + dotOffset;
  const lastCenter = offsets[offsets.length - 1] + dotOffset;
  const length = Math.max(1, lastCenter - firstCenter);
  timelineLine.style.top = `${firstCenter}px`;
  timelineLine.style.height = `${length}px`;
  timelineLine.setAttribute("viewBox", `0 0 2 ${length}`);
  timelineLine.querySelector("path").setAttribute("d", `M1 0V${length}`);
  timelineDots.forEach((dot, index) => {
    dot.style.top = `${offsets[index] + dotOffset - dotRadius}px`;
  });
}

function requestScrollLayout(needsTimeline = false) {
  if (eventsList.closest("[hidden]")) return;
  scrollLayoutNeedsTimeline ||= needsTimeline;
  if (scrollLayoutFrame !== null) return;
  scrollLayoutFrame = window.requestAnimationFrame(() => {
    scrollLayoutFrame = null;
    const updateTimeline = scrollLayoutNeedsTimeline;
    scrollLayoutNeedsTimeline = false;
    if (eventsList.closest("[hidden]")) return;
    if (updateTimeline) positionTimeline();
    window.ScrollTrigger?.refresh();
    // Refresh can restore/reapply reveal transforms and layout. Recheck the
    // final geometry; the signature avoids writes if nothing changed.
    if (updateTimeline) positionTimeline();
  });
}

window.addEventListener("resize", () => {
  const width = window.innerWidth;
  if (width === lastTimelineWidth) return;
  lastTimelineWidth = width;
  requestScrollLayout(true);
});
if (document.fonts) document.fonts.ready.then(() => requestScrollLayout(true));
if ("ResizeObserver" in window) {
  // Detect actual event-card layout changes, not mobile toolbar height changes.
  const timelineObserver = new ResizeObserver(() => requestScrollLayout(true));
  timelineObserver.observe(eventsList);
  eventCards.forEach(card => timelineObserver.observe(card));
}

document.querySelector("#families-list").innerHTML = wedding.families.map(family => `
  <article class="family-card">
    <img class="family-photo" src="assets/photo-placeholder.svg" data-photo="${family.photo}" data-srcset="${family.photo} ${family.photoWidth}w, ${family.photoLarge} 1599w" sizes="(max-width: 600px) calc(100vw - 76px), 470px" alt="${family.alt}" width="${family.photoWidth}" height="${family.photoHeight}" loading="lazy" decoding="async">
    <h3>${family.title}</h3>
    <p>${family.details}</p>
  </article>
`).join("");
document.querySelectorAll(".family-photo").forEach(image => {
  image.onerror = () => {
    image.onerror = null;
    image.removeAttribute("srcset");
    image.src = "assets/photo-placeholder.svg";
  };
  image.srcset = image.dataset.srcset;
  image.src = image.dataset.photo;
});

// Both canvas effects share a single pending browser animation callback.
function createEffectFrameScheduler(host) {
  const pending = new Map();
  let nextId = 0;
  let frame = null;
  let dispatching = false;
  function schedule() {
    if (frame === null && !dispatching && pending.size) frame = host.requestAnimationFrame(dispatch);
  }
  function dispatch(timestamp) {
    frame = null;
    dispatching = true;
    try {
      for (const id of Array.from(pending.keys())) {
        const callback = pending.get(id);
        if (!callback) continue;
        pending.delete(id);
        callback(timestamp);
      }
    } finally {
      dispatching = false;
      schedule();
    }
  }
  return {
    request(callback) {
      const id = ++nextId;
      pending.set(id, callback);
      schedule();
      return id;
    },
    cancel(id) {
      pending.delete(id);
      if (!pending.size && frame !== null) {
        host.cancelAnimationFrame(frame);
        frame = null;
      }
    }
  };
}

const effectFrames = createEffectFrameScheduler(window);

// Cache exact-size vector shapes, with the same drawing commands as before.
function traceParticleShape(path, size, shape) {
  if (shape === "falling-petal") {
    path.moveTo(0, -size);
    path.bezierCurveTo(size * .85, -size * .55, size * .75, size * .45, 0, size);
    path.bezierCurveTo(-size * .75, size * .45, -size * .85, -size * .55, 0, -size);
  } else {
    path.moveTo(0, -size / 2);
    path.quadraticCurveTo(size / 2, 0, 0, size / 2);
    path.quadraticCurveTo(-size / 2, 0, 0, -size / 2);
  }
}

function fillParticleShape(context, particle, shape) {
  if (typeof window.Path2D === "function") {
    if (!particle.path) {
      particle.path = new window.Path2D();
      traceParticleShape(particle.path, particle.size, shape);
    }
    context.fill(particle.path);
  } else {
    context.beginPath();
    traceParticleShape(context, particle.size, shape);
    context.fill();
  }
}

function particleOnScreen(particle, width, height) {
  const radius = particle.size * 1.5 + 3;
  return particle.x + radius >= 0 && particle.y + radius >= 0 &&
    particle.x - radius <= width && particle.y - radius <= height;
}

let fireworksCanvas = null;
let fireworksContext = null;
let fireworksParticles = [];
let fireworksAnimationId = null;
let fireworksStartTime = null;
let fireworksPreviousFrame = null;
let fireworksWidth = 0;
let fireworksHeight = 0;
let fireworksPixelRatio = 0;
const fireworksButton = document.querySelector(".fireworks-button");
const FIREWORKS_DURATION = 2000;

function resizeFireworksCanvas() {
  if (!fireworksCanvas || !fireworksContext) return;
  const width = window.innerWidth;
  const height = window.innerHeight;
  const ratio = Math.min(window.devicePixelRatio || 1, width <= 600 ? 1.5 : 2);
  if (width === fireworksWidth && height === fireworksHeight && ratio === fireworksPixelRatio) return;
  fireworksWidth = width;
  fireworksHeight = height;
  fireworksPixelRatio = ratio;
  fireworksCanvas.width = Math.round(width * ratio);
  fireworksCanvas.height = Math.round(height * ratio);
  fireworksContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function createFirework() {
  const colors = ["#C9A24E", "#D8BD83", "#5B1A2D"];
  const bounds = fireworksButton.getBoundingClientRect();
  const centerX = bounds.left + bounds.width / 2;
  const spread = Math.min(150, window.innerWidth * .22);
  const origins = [
    { x: centerX, y: bounds.top + bounds.height / 2 },
    { x: centerX - spread, y: Math.max(36, bounds.top - 80) },
    { x: centerX + spread, y: Math.max(36, bounds.top - 115) }
  ];

  for (let index = 0; index < 38; index += 1) {
    const origin = origins[index % origins.length];
    const angle = (Math.PI * 2 * Math.floor(index / origins.length)) / 13 + (Math.random() - .5) * .2;
    const speed = 160 + Math.random() * 120;
    fireworksParticles.push({
      x: origin.x,
      y: origin.y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 65,
      gravity: 230 + Math.random() * 90,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 8 + Math.random() * 6,
      shape: index % 3 ? "confetti" : "petal",
      rotation: Math.random() * Math.PI * 2,
      spin: (Math.random() - .5) * 8
    });
  }
}

function stopFireworks() {
  if (fireworksAnimationId !== null) effectFrames.cancel(fireworksAnimationId);
  fireworksAnimationId = null;
  fireworksCanvas?.remove();
  fireworksCanvas = null;
  fireworksContext = null;
  fireworksParticles = [];
  fireworksPreviousFrame = null;
  fireworksWidth = fireworksHeight = fireworksPixelRatio = 0;
}

function animateFireworks(timestamp) {
  fireworksAnimationId = null;
  if (!fireworksContext || document.hidden || reducedMotionPreference.matches) {
    stopFireworks();
    return;
  }
  const elapsed = timestamp - fireworksStartTime;
  if (elapsed >= FIREWORKS_DURATION) {
    stopFireworks();
    return;
  }
  const delta = fireworksPreviousFrame === null ? 0 : Math.min((timestamp - fireworksPreviousFrame) / 1000, .05);
  fireworksPreviousFrame = timestamp;
  fireworksContext.clearRect(0, 0, fireworksWidth, fireworksHeight);
  fireworksContext.globalAlpha = elapsed < FIREWORKS_DURATION * .7
    ? 1 : (FIREWORKS_DURATION - elapsed) / (FIREWORKS_DURATION * .3);

  fireworksParticles.forEach(particle => {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.vy += particle.gravity * delta;
    particle.rotation += particle.spin * delta;
    if (!particleOnScreen(particle, fireworksWidth, fireworksHeight)) return;
    fireworksContext.save();
    fireworksContext.translate(particle.x, particle.y);
    fireworksContext.rotate(particle.rotation);
    fireworksContext.fillStyle = particle.color;
    if (particle.shape === "confetti") {
      fireworksContext.fillRect(-particle.size / 2, -particle.size / 3, particle.size, particle.size * .66);
    } else {
      fillParticleShape(fireworksContext, particle, "firework-petal");
    }
    fireworksContext.restore();
  });

  fireworksContext.globalAlpha = 1;
  fireworksAnimationId = effectFrames.request(animateFireworks);
}

function lightTheFireworks() {
  if (document.hidden || reducedMotionPreference.matches) return;
  stopFireworks();
  fireworksCanvas = document.createElement("canvas");
  fireworksCanvas.className = "fireworks-canvas";
  fireworksCanvas.setAttribute("aria-hidden", "true");
  document.body.appendChild(fireworksCanvas);
  fireworksContext = fireworksCanvas.getContext("2d");
  if (!fireworksContext) { stopFireworks(); return; }
  resizeFireworksCanvas();
  fireworksStartTime = window.performance.now();
  fireworksPreviousFrame = null;
  createFirework();
  fireworksAnimationId = effectFrames.request(animateFireworks);
}

window.addEventListener("resize", resizeFireworksCanvas);

fireworksButton.addEventListener("click", lightTheFireworks);
const lastEventCard = eventCards[eventCards.length - 1];
if (lastEventCard && "IntersectionObserver" in window) {
  const buttonObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting) {
      buttonObserver.disconnect();
      lightTheFireworks();
    }
  });
  const celebrationObserver = new IntersectionObserver(entries => {
    if (entries[0].isIntersecting && window.scrollY > 0) {
      celebrationObserver.disconnect();
      buttonObserver.observe(fireworksButton);
    }
  }, { rootMargin: "0px 0px -40% 0px" });
  celebrationObserver.observe(lastEventCard);
}

const petalsCanvas = document.createElement("canvas");
petalsCanvas.className = "petals-canvas";
petalsCanvas.setAttribute("aria-hidden", "true");
document.body.appendChild(petalsCanvas);

const petalsContext = petalsCanvas.getContext("2d");
const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let petalParticles = [];
let petalsAnimationId = null;
let petalsStarted = false;
let petalsVisible = false;
let previousPetalsFrame = null;
let petalsWidth = 0;
let petalsHeight = 0;

function resizePetalsCanvas() {
  if (!petalsContext || !petalsCanvas.isConnected) return;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, window.innerWidth <= 600 ? 1.5 : 2);
  const cssWidth = petalsCanvas.clientWidth;
  const cssHeight = petalsCanvas.clientHeight;
  if (!cssWidth || !cssHeight) return;
  petalsWidth = cssWidth;
  petalsHeight = cssHeight;
  const width = Math.round(cssWidth * pixelRatio);
  const height = Math.round(cssHeight * pixelRatio);
  if (petalsCanvas.width === width && petalsCanvas.height === height) return;
  petalsCanvas.width = width;
  petalsCanvas.height = height;
  petalsContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function createPetalParticles() {
  const colors = ["#F4C6D3", "#EBA9BC", "#D98FA6", "#C97A93"];
  const count = petalsWidth >= 1024 ? 8 : 5;

  petalParticles = Array.from({ length: count }, () => ({
    baseX: Math.random() * petalsWidth,
    x: 0,
    y: Math.random() * petalsHeight,
    size: 8 + Math.random() * 8,
    speed: petalsHeight / (16 + Math.random() * 10),
    drift: 10 + Math.random() * 20,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: .2 + Math.random() * .3,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - .5) * .5,
    opacity: .55 + Math.random() * .35,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
}

function drawPetal(petal) {
  petalsContext.save();
  petalsContext.translate(petal.x, petal.y);
  petalsContext.rotate(petal.rotation);
  petalsContext.globalAlpha = petal.opacity;
  petalsContext.fillStyle = petal.color;
  fillParticleShape(petalsContext, petal, "falling-petal");
  petalsContext.restore();
}

function animatePetals(timestamp) {
  if (document.hidden || reducedMotionPreference.matches || !petalsStarted || !petalsVisible || !petalsContext) {
    petalsAnimationId = null;
    previousPetalsFrame = null;
    return;
  }

  if (previousPetalsFrame !== null && timestamp - previousPetalsFrame < 30) {
    petalsAnimationId = effectFrames.request(animatePetals);
    return;
  }

  const elapsedSeconds = previousPetalsFrame === null
    ? 0
    : Math.min((timestamp - previousPetalsFrame) / 1000, 0.05);
  previousPetalsFrame = timestamp;
  // Clear only the pixels occupied by last frame's petals.
  petalParticles.forEach(petal => {
    const radius = petal.size * 1.5 + 3;
    petalsContext.clearRect(petal.x - radius, petal.y - radius, radius * 2, radius * 2);
  });

  petalParticles.forEach(petal => {
    petal.y += petal.speed * elapsedSeconds;
    petal.sway += petal.swaySpeed * elapsedSeconds;
    petal.x = petal.baseX + Math.sin(petal.sway) * petal.drift;
    petal.rotation += petal.rotationSpeed * elapsedSeconds;

    if (petal.y > petalsHeight + petal.size) {
      petal.y = -petal.size;
      petal.baseX = Math.random() * petalsWidth;
    }

    if (particleOnScreen(petal, petalsWidth, petalsHeight)) drawPetal(petal);
  });

  petalsAnimationId = effectFrames.request(animatePetals);
}

function startPetals() {
  if (!petalsContext || petalsAnimationId !== null || document.hidden || reducedMotionPreference.matches || !petalsStarted || !petalsVisible) {
    return;
  }

  if (petalParticles.length === 0) {
    createPetalParticles();
  }
  petalsAnimationId = effectFrames.request(animatePetals);
}

function stopPetals() {
  if (petalsAnimationId !== null) {
    effectFrames.cancel(petalsAnimationId);
    petalsAnimationId = null;
  }
  previousPetalsFrame = null;
  petalsContext?.clearRect(0, 0, petalsWidth, petalsHeight);
}

let previousPetalsWidth = petalsWidth;
let particleResizeFrame = null;
window.addEventListener("resize", () => {
  if (!petalsStarted || particleResizeFrame !== null) return;
  particleResizeFrame = window.requestAnimationFrame(() => {
    particleResizeFrame = null;
    if (document.hidden) return;
    resizePetalsCanvas();
    if (petalsWidth !== previousPetalsWidth) createPetalParticles();
    previousPetalsWidth = petalsWidth;
  });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopPetals();
    stopFireworks();
  } else {
    if (petalsStarted) {
      resizePetalsCanvas();
      if (petalsWidth !== previousPetalsWidth) createPetalParticles();
      previousPetalsWidth = petalsWidth;
    }
    startPetals();
  }
});
reducedMotionPreference.addEventListener("change", () => {
  if (reducedMotionPreference.matches) {
    stopPetals();
    stopFireworks();
  } else {
    startPetals();
  }
});

const music = document.querySelector("#background-music");
const musicToggle = document.querySelector("#music-toggle");
let musicContext = null;
let musicGain = null;
let musicMode = null;
let musicMuted = false;
let musicStarted = false;
let musicSeeked = false;
let musicFadingOut = false;
let musicWasPlaying = false;
let musicPauseTimer = null;
let musicFadeFrame = null;

function rampMusic(target, seconds) {
  if (musicFadeFrame !== null) {
    window.cancelAnimationFrame(musicFadeFrame);
    musicFadeFrame = null;
  }
  if (musicMode === "web-audio") {
    const gain = musicGain.gain;
    const now = musicContext.currentTime;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value, now);
    gain.linearRampToValueAtTime(target, now + seconds);
  } else if (musicMode === "volume") {
    const initial = music.volume;
    if (seconds === 0) { music.volume = target; return; }
    const startedAt = window.performance.now();
    const step = now => {
      const progress = Math.max(0, Math.min(1, (now - startedAt) / (seconds * 1000)));
      music.volume = initial + (target - initial) * progress;
      if (progress < 1) musicFadeFrame = window.requestAnimationFrame(step);
      else musicFadeFrame = null;
    };
    musicFadeFrame = window.requestAnimationFrame(step);
  } else {
    music.muted = target === 0;
  }
}

function setMusicBlocked() {
  musicMuted = true;
  musicToggle.classList.add("is-muted");
  musicToggle.setAttribute("aria-label", "Play music");
}

function playMusic() {
  try {
    const attempt = music.play();
    if (attempt && typeof attempt.catch === "function") attempt.catch(setMusicBlocked);
  } catch {
    setMusicBlocked();
  }
}

function setupMusicOutput() {
  let volumeWorks = false;
  try {
    const original = music.volume;
    music.volume = .5;
    volumeWorks = Math.abs(music.volume - .5) < .01;
    music.volume = volumeWorks ? 0 : original;
  } catch { /* iOS may not allow changing media volume. */ }
  if (volumeWorks) { musicMode = "volume"; return; }

  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if ((window.location.protocol === "http:" || window.location.protocol === "https:") && AudioContextConstructor) {
    try {
      musicContext = new AudioContextConstructor();
      musicGain = musicContext.createGain();
      musicGain.gain.setValueAtTime(0, musicContext.currentTime);
      musicContext.createMediaElementSource(music).connect(musicGain).connect(musicContext.destination);
      musicContext.resume();
      musicMode = "web-audio";
      return;
    } catch { /* Keep native playback if Web Audio setup fails. */ }
  }
  musicMode = "native";
}

function seekAndFadeMusic() {
  if (!musicStarted || musicSeeked || !Number.isFinite(music.duration) || music.duration <= 0) return;
  const startAt = MUSIC_TEST_MODE ? Math.max(0, music.duration - 12) : MUSIC_START_SECONDS;
  try {
    music.currentTime = Math.min(startAt, Math.max(0, music.duration - 1));
    musicSeeked = true;
  } catch { return; }
  if (!musicMuted) rampMusic(MUSIC_VOLUME, FADE_IN_SECONDS);
}

music.addEventListener("loadedmetadata", seekAndFadeMusic);
music.addEventListener("canplay", seekAndFadeMusic);
music.addEventListener("playing", () => {
  if (music.currentTime < .5 && musicSeeked && music.duration > MUSIC_START_SECONDS + 1) {
    musicSeeked = false;
    seekAndFadeMusic();
  }
});
music.addEventListener("error", setMusicBlocked);
music.addEventListener("timeupdate", () => {
  if (!musicStarted || !Number.isFinite(music.duration)) return;
  const remaining = music.duration - music.currentTime;
  if (remaining <= FADE_OUT_SECONDS && !musicFadingOut) {
    musicFadingOut = true;
    rampMusic(0, Math.max(.1, remaining));
  }
  if (remaining <= .15) {
    music.currentTime = MUSIC_START_SECONDS;
    musicFadingOut = false;
    if (!musicMuted) {
      rampMusic(0, 0);
      rampMusic(MUSIC_VOLUME, FADE_IN_SECONDS);
    }
  }
});
music.addEventListener("ended", () => {
  music.currentTime = MUSIC_START_SECONDS;
  musicFadingOut = false;
  if (!musicMuted) {
    rampMusic(0, 0);
    rampMusic(MUSIC_VOLUME, FADE_IN_SECONDS);
    playMusic();
  }
});

function startMusicOnGesture() {
  if (musicStarted) return;
  musicStarted = true;
  setupMusicOutput();
  playMusic();
  seekAndFadeMusic();
}

musicToggle.addEventListener("click", () => {
  window.clearTimeout(musicPauseTimer);
  musicMuted = !musicMuted;
  musicToggle.classList.toggle("is-muted", musicMuted);
  musicToggle.setAttribute("aria-label", musicMuted ? "Play music" : "Mute music");
  if (musicMuted) {
    rampMusic(0, .4);
    musicPauseTimer = window.setTimeout(() => { if (musicMuted) music.pause(); }, 400);
  } else {
    musicContext?.resume();
    playMusic();
    seekAndFadeMusic();
    if (musicFadingOut && Number.isFinite(music.duration)) {
      rampMusic(0, Math.max(.1, music.duration - music.currentTime));
    } else {
      rampMusic(MUSIC_VOLUME, musicSeeked ? .4 : FADE_IN_SECONDS);
    }
  }
});

document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    musicWasPlaying = !music.paused && !musicMuted;
    if (musicFadeFrame !== null) {
      window.cancelAnimationFrame(musicFadeFrame);
      musicFadeFrame = null;
    }
    music.pause();
  } else if (musicWasPlaying && !musicMuted) {
    musicContext?.resume();
    playMusic();
    if (musicFadingOut && Number.isFinite(music.duration)) {
      rampMusic(0, Math.max(.1, music.duration - music.currentTime));
    } else rampMusic(MUSIC_VOLUME, .4);
    musicWasPlaying = false;
  }
});

const openButton = document.querySelector("#open-button");
const skipButton = document.querySelector("#skip-button");
const cover = document.querySelector("#cover");
const invitation = document.querySelector("#invitation");
const coverFlapEdge = cover.querySelector(".cover-flap-edge");
const coverFrame = cover.querySelector(".cover-frame");
const flapPolygon = "polygon(0 0, 100% 0, 100% 80%, 50% 100%, 0 80%)";
const flapSupported = Boolean(window.CSS?.supports?.("clip-path", flapPolygon) || window.CSS?.supports?.("-webkit-clip-path", flapPolygon));
if (!flapSupported) cover.classList.add("no-flap");

function positionCoverFlapEdge() {
  if (cover.hidden) return;
  const { width, height } = cover.getBoundingClientRect();
  const computed = window.getComputedStyle(cover);
  const tip = height * parseFloat(computed.getPropertyValue("--T")) / 100;
  const drop = width * parseFloat(computed.getPropertyValue("--drop")) / 100;
  coverFlapEdge.setAttribute("viewBox", `0 0 ${width} ${tip}`);
  coverFlapEdge.querySelector("polyline").setAttribute("points", `0,${tip - drop} ${width / 2},${tip} ${width},${tip - drop}`);
  coverFrame.setAttribute("viewBox", `0 0 ${width} ${height}`);
  [[".cover-frame-outer", "--frame-outer"], [".cover-frame-inner", "--frame-inner"]].forEach(([selector, variable]) => {
    const inset = parseFloat(computed.getPropertyValue(variable));
    const edgeY = tip - drop + 2 * drop * inset / width;
    const path = flapSupported
      ? `M${inset} ${edgeY - 6}V${inset}H${width - inset}V${edgeY - 6}M${width - inset} ${edgeY + 6}V${height - inset}H${inset}V${edgeY + 6}`
      : `M${inset} ${height - inset}V${inset}H${width - inset}V${height - inset}Z`;
    coverFrame.querySelector(selector).setAttribute("d", path);
  });
}

positionCoverFlapEdge();
window.addEventListener("resize", positionCoverFlapEdge);
window.addEventListener("orientationchange", positionCoverFlapEdge);

document.querySelectorAll(".language-option").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".language-option").forEach(option => option.classList.remove("active"));
    button.classList.add("active");
  });
});

let opening = false;
let openingFinished = false;
let openingTimers = [];
let openingFrame = null;
let openingPreparationStage = 0;
let openingMode = null;
let coverFadeStarted = false;
let coverTransitionDone = false;
let heroTransitionDone = false;
let initializeScrollEffects = () => {};
const coverFlap = cover.querySelector(".cover-flap");
const heroContent = invitation.querySelector(".hero-content");

function prepareOpeningStage() {
  if (openingPreparationStage === 0) {
    positionTimeline();
    resizePetalsCanvas();
    previousPetalsWidth = petalsWidth;
  } else if (openingPreparationStage === 1) {
    ensureVine();
  } else if (openingPreparationStage === 2) {
    initializeScrollEffects();
  }
  openingPreparationStage += 1;
}

function cancelOpeningFrame() {
  if (openingFrame !== null) window.cancelAnimationFrame(openingFrame);
  openingFrame = null;
}

function prepareOpeningNow() {
  cancelOpeningFrame();
  while (openingPreparationStage < 3) prepareOpeningStage();
}

function scheduleOpeningPreparation() {
  // Let the first animation frame paint before doing layout and decorative setup.
  openingFrame = window.requestAnimationFrame(() => {
    openingFrame = window.requestAnimationFrame(function prepareNextFrame() {
      openingFrame = null;
      if (openingFinished || openingPreparationStage >= 3) return;
      prepareOpeningStage();
      if (openingPreparationStage < 3) {
        openingFrame = window.requestAnimationFrame(prepareNextFrame);
      }
    });
  });
}

function finishOpening() {
  if (openingFinished) return;
  openingFinished = true;
  openingTimers.forEach(timer => window.clearTimeout(timer));
  openingTimers = [];
  prepareOpeningNow();
  cover.removeEventListener("transitionend", onCoverTransitionEnd);
  coverFlap.removeEventListener("transitionend", onFlapTransitionEnd);
  heroContent.removeEventListener("transitionend", onHeroTransitionEnd);
  cover.hidden = true;
  cover.setAttribute("aria-hidden", "true");
  invitation.classList.remove("is-revealing", "hero-visible", "is-simple-reveal");
  if (musicStarted) musicToggle.hidden = false;
  invitation.inert = false;
  document.documentElement.style.overflowY = "";
  petalsStarted = true;
  startPetals();
  document.querySelector("#couple-names").focus({ preventScroll: true });
}

function maybeFinishOpening() {
  if (coverFadeStarted && coverTransitionDone && heroTransitionDone) finishOpening();
}

function onFlapTransitionEnd(event) {
  if (event.target === coverFlap && event.propertyName === "transform") {
    cover.classList.add("flap-settled");
  }
}

function onCoverTransitionEnd(event) {
  if (event.target !== cover || !coverFadeStarted) return;
  if (openingMode === "simple" && event.propertyName === "opacity") {
    finishOpening();
  } else if (openingMode === "normal" && event.propertyName === "transform") {
    coverTransitionDone = true;
    maybeFinishOpening();
  }
}

function onHeroTransitionEnd(event) {
  if (openingMode !== "normal" || event.target !== heroContent || event.propertyName !== "transform") return;
  heroTransitionDone = true;
  maybeFinishOpening();
}

function startCoverFade() {
  if (openingFinished) return;
  coverFadeStarted = true;
  cover.classList.add("is-away");
  // Preserve the original 2.8s safety deadline in the normal animation sequence.
  openingTimers.push(window.setTimeout(finishOpening, 1650));
}

function openInvitation(skipAnimation = false) {
  if (opening) {
    if (skipAnimation) finishOpening();
    return;
  }
  opening = true;
  openingMode = skipAnimation ? "skip" :
    reducedMotionPreference.matches || !flapSupported ? "simple" : "normal";
  window.scrollTo(0, 0);
  if (openingMode !== "skip") invitation.classList.add("is-revealing");
  if (openingMode === "simple") invitation.classList.add("is-simple-reveal");
  document.documentElement.style.overflowY = "clip";
  // The invitation can be laid out behind the cover, but remains noninteractive
  // until the transition completes. Establish reveal state before exposing it.
  invitation.hidden = false;
  invitation.inert = true;

  if (openingMode === "normal") {
    cover.addEventListener("transitionend", onCoverTransitionEnd);
    coverFlap.addEventListener("transitionend", onFlapTransitionEnd);
    heroContent.addEventListener("transitionend", onHeroTransitionEnd);
    cover.classList.add("is-opening");
  }
  // Must remain in the trusted click handler for iOS audio activation.
  startMusicOnGesture();

  if (openingMode === "skip") {
    finishOpening();
  } else if (openingMode === "simple") {
    cover.addEventListener("transitionend", onCoverTransitionEnd);
    prepareOpeningNow();
    // Establish the starting opacity before the reduced-motion crossfade.
    void invitation.offsetWidth;
    invitation.classList.add("hero-visible");
    coverFadeStarted = true;
    cover.classList.add("is-simple-opening");
    openingTimers.push(window.setTimeout(finishOpening, 420));
  } else {
    scheduleOpeningPreparation();
    openingTimers.push(window.setTimeout(() => {
      // A throttled tab or slow device may have missed the preparation frames.
      prepareOpeningNow();
      invitation.classList.add("hero-visible");
      // Keep the original 200ms overlap between hero reveal and cover fade.
      openingTimers.push(window.setTimeout(startCoverFade, 200));
    }, 950));
    // Release the flap's compositing hint even when transitionend is suppressed.
    openingTimers.push(window.setTimeout(() => cover.classList.add("flap-settled"), 1850));
  }
}

openButton.addEventListener("click", () => openInvitation());
skipButton.addEventListener("click", () => openInvitation(true));

const ivoryZone = document.querySelector(".ivory-zone");
const vineSvg = ivoryZone.querySelector(".vine");
const countdownSection = ivoryZone.querySelector("#counting-down");
ivoryZone.insertBefore(petalsCanvas, vineSvg);
if ("IntersectionObserver" in window) {
  new IntersectionObserver(entries => {
    petalsVisible = entries[0].isIntersecting;
    if (petalsVisible) startPetals();
    else stopPetals();
  }).observe(ivoryZone);
} else {
  petalsVisible = true;
}
const svgNamespace = "http://www.w3.org/2000/svg";
let vineReady = false;
let vineGeometry = null;
let vineResizeObserver = null;
let vineRebuildTimer = null;
let vineRebuildForced = false;
let vineFrame = null;
let vinePendingProgress = 1;

function seededRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value += 0x6D2B79F5;
    let result = value;
    result = Math.imul(result ^ result >>> 15, result | 1);
    result ^= result + Math.imul(result ^ result >>> 7, result | 61);
    return ((result ^ result >>> 14) >>> 0) / 4294967296;
  };
}

function overlaps(a, b) {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
}

function getVineKeepouts(zoneRect) {
  // Cache cumulative ancestor translations for this layout read only.
  const shifts = new Map([[ivoryZone, { x: 0, y: 0 }]]);
  function translation(element) {
    if (!element || !window.DOMMatrixReadOnly || !window.getComputedStyle) return { x: 0, y: 0 };
    if (shifts.has(element)) return shifts.get(element);
    const parent = translation(element.parentElement);
    const transform = window.getComputedStyle(element).transform;
    const matrix = transform === "none" ? null : new window.DOMMatrixReadOnly(transform);
    const result = { x: parent.x + (matrix?.m41 || 0), y: parent.y + (matrix?.m42 || 0) };
    shifts.set(element, result);
    return result;
  }
  return Array.from(ivoryZone.querySelectorAll("h1, h2, h3, h4, p, label, button, a, strong, span, figcaption, small, time"))
    .filter(element => element.textContent.trim() && !element.closest("article, .couple-photo, .couple-portrait"))
    .map(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const rect = element.matches("button, a") ? element.getBoundingClientRect() : range.getBoundingClientRect();
      const { x: shiftX, y: shiftY } = translation(element);
      return {
        left: rect.left - zoneRect.left - shiftX - 14,
        right: rect.right - zoneRect.left - shiftX + 14,
        top: rect.top - zoneRect.top - shiftY - 14,
        bottom: rect.bottom - zoneRect.top - shiftY + 14
      };
    })
    .filter(rect => rect.right > rect.left && rect.bottom > rect.top);
}

function vinePointAtLength(lookup, length) {
  let low = 0;
  let high = lookup.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (lookup[middle].length < length) low = middle + 1;
    else high = middle;
  }
  const after = lookup[low];
  const before = lookup[Math.max(0, low - 1)];
  const span = Math.max(.001, after.length - before.length);
  const fraction = Math.max(0, Math.min(1, (length - before.length) / span));
  return { x: before.x + (after.x - before.x) * fraction, y: before.y + (after.y - before.y) * fraction };
}

function vineLengthAtY(y, geometry = vineGeometry) {
  const lookup = geometry.lookup;
  if (y <= lookup[0].y) return 0;
  if (y >= lookup[lookup.length - 1].y) return geometry.length;
  let low = 0;
  let high = lookup.length - 1;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (lookup[middle].y < y) low = middle + 1;
    else high = middle;
  }
  const after = lookup[low];
  const before = lookup[Math.max(0, low - 1)];
  const fraction = (y - before.y) / Math.max(.001, after.y - before.y);
  return before.length + (after.length - before.length) * Math.max(0, Math.min(1, fraction));
}

function setVineLeaf(node, growth) {
  if (node.growth === growth) return;
  node.growth = growth;
  const scale = .3 + .7 * growth;
  node.leaf.setAttribute("transform", `translate(${node.x} ${node.y}) rotate(${node.angle}) scale(${node.scale * scale})`);
  node.leaf.style.opacity = String(.3 * growth);
  if (node.tendril) {
    node.tendril.setAttribute("transform", `translate(${node.x} ${node.y}) rotate(${node.tendrilAngle}) scale(${node.scale * .9 * scale})`);
    node.tendril.style.opacity = String(.42 * growth);
  }
}

// First leaf whose normalized position is at or beyond the boundary.
function vineLowerBound(nodes, boundary) {
  let low = 0;
  let high = nodes.length;
  while (low < high) {
    const middle = (low + high) >>> 1;
    if (nodes[middle].at < boundary) low = middle + 1;
    else high = middle;
  }
  return low;
}

function applyVineProgress(progress) {
  if (!vineGeometry) return;
  const amount = Math.max(0, Math.min(1, progress));
  const previous = vineGeometry.progress;
  if (amount === previous ||
      (amount > 0 && amount < 1 && Math.abs(amount - previous) < .0001)) return;
  vineGeometry.progress = amount;
  vineGeometry.stem.style.strokeDasharray = amount === 1
    ? "none" : `${amount * vineGeometry.stemLength} ${vineGeometry.stemLength}`;
  const nodes = vineGeometry.nodes;
  const ramp = Math.min(.012, 24 / vineGeometry.length);
  // Only leaves whose growth can have changed are visited. Large jumps and
  // backwards scrolling still visit every crossed leaf, including the tip.
  const first = vineLowerBound(nodes, Math.min(previous, amount) - ramp);
  const last = vineLowerBound(nodes, Math.max(previous, amount));
  for (let index = first; index < last; index += 1) {
    const growth = Math.max(0, Math.min(1, (amount - nodes[index].at) / ramp));
    setVineLeaf(nodes[index], growth);
  }
}

function queueVineProgress(progress) {
  vinePendingProgress = progress;
  if (vineFrame !== null) return;
  vineFrame = window.requestAnimationFrame(() => {
    vineFrame = null;
    applyVineProgress(vinePendingProgress);
  });
}

function updateVineFromScroll() {
  if (!vineGeometry || reducedMotionPreference.matches || !window.gsap || !window.ScrollTrigger) return;
  const viewportHeight = window.innerHeight;
  const scrollY = window.scrollY;
  const normalTip = viewportHeight * .35;
  const endOnScreen = vineGeometry.top + vineGeometry.endY - scrollY;
  const catchUp = Math.max(0, Math.min(1, (viewportHeight * 1.5 - endOnScreen) / (viewportHeight * .85)));
  const easedCatchUp = catchUp * catchUp * (3 - 2 * catchUp);
  const tipY = scrollY + normalTip + (endOnScreen - normalTip) * easedCatchUp - vineGeometry.top;
  queueVineProgress(vineLengthAtY(tipY) / vineGeometry.length);
}

// Use untransformed layout offsets: the countdown children may be moving
// through their slide-in animations when the vine is built.
function getCountdownGapBounds(section, zone, height) {
  const elements = [section.querySelector(".eyebrow"), section.querySelector("h2"),
    section.querySelector(".countdown")].filter(Boolean);
  function localTop(element) {
    let top = 0;
    for (let current = element; current && current !== zone; current = current.offsetParent) {
      top += current.offsetTop;
    }
    return top;
  }
  const top = Math.min(...elements.map(localTop));
  const bottom = Math.max(...elements.map(element => localTop(element) + element.offsetHeight));
  return {
    top: Math.max(0, Math.min(height, top - 12)),
    bottom: Math.max(0, Math.min(height, bottom + 12))
  };
}

function createVineCountdownClip(width, height, gapTop, gapBottom) {
  const clip = document.createElementNS(svgNamespace, "clipPath");
  clip.setAttribute("id", "vine-countdown-clip");
  clip.setAttribute("clipPathUnits", "userSpaceOnUse");
  // A union of two rectangles, not a mask or gradient. The entire decorative
  // group is clipped, so no stem, leaf or tendril can enter the text band.
  [[0, gapTop], [gapBottom, height - gapBottom]].forEach(([y, h]) => {
    const rect = document.createElementNS(svgNamespace, "rect");
    rect.setAttribute("x", "0");
    rect.setAttribute("y", String(y));
    rect.setAttribute("width", String(width));
    rect.setAttribute("height", String(Math.max(0, h)));
    clip.append(rect);
  });
  return clip;
}

function rebuildVine(force = false, refreshScroll = true) {
  const zoneRect = ivoryZone.getBoundingClientRect();
  const width = zoneRect.width;
  const height = zoneRect.height;
  if (!width || !height) return;
  const top = zoneRect.top + window.scrollY;
  const { top: gapTop, bottom: gapBottom } = getCountdownGapBounds(countdownSection, ivoryZone, height);
  if (!force && vineGeometry && Math.abs(vineGeometry.width - width) < .5 &&
      Math.abs(vineGeometry.height - height) < .5 &&
      Math.abs(vineGeometry.gapTop - gapTop) < .5 &&
      Math.abs(vineGeometry.gapBottom - gapBottom) < .5) {
    // A toolbar or hero-height change can move the whole zone without changing
    // its local geometry. Reuse the path, leaf positions and keepouts.
    vineGeometry.top = top;
    updateVineFromScroll();
    return;
  }
  if (vineFrame !== null) window.cancelAnimationFrame(vineFrame);
  vineFrame = null;
  // Keep leaves clear of text; the countdown gets one deliberate stem gap below.
  const keepouts = getVineKeepouts(zoneRect);
  const mobile = width <= 600;
  const stepY = mobile ? 330 : 380;
  // An even number of full sweeps lets the vine finish naturally on the left.
  const endY = Math.max(1, height - 20);
  const fewerSweeps = Math.max(2, 2 * Math.floor(endY / (2 * stepY)));
  const moreSweeps = fewerSweeps + 2;
  const sweepCount = Math.abs(endY / fewerSweeps - stepY) <= Math.abs(endY / moreSweeps - stepY)
    ? fewerSweeps : moreSweeps;
  const sweepHeight = endY / sweepCount;
  const waypoints = Array.from({ length: sweepCount + 1 }, (_, index) => ({
    x: width * (index % 2 ? .93 : .07), y: index * sweepHeight
  }));
  let path = `M${waypoints[0].x.toFixed(2)} 0`;
  let totalLength = 0;
  const lookup = [{ x: waypoints[0].x, y: 0, length: 0 }];
  let previous = waypoints[0];
  for (let index = 0; index < waypoints.length - 1; index += 1) {
    const p0 = waypoints[Math.max(0, index - 1)];
    const p1 = waypoints[index];
    const p2 = waypoints[index + 1];
    const p3 = waypoints[Math.min(waypoints.length - 1, index + 2)];
    const rise = p2.y - p1.y;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + rise * .28 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - rise * .28 };
    path += `C${c1.x.toFixed(2)} ${c1.y.toFixed(2)} ${c2.x.toFixed(2)} ${c2.y.toFixed(2)} ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
    const steps = Math.max(1, Math.ceil(Math.hypot(p2.x - p1.x, rise) / 10));
    for (let sample = 1; sample <= steps; sample += 1) {
      const t = sample / steps;
      const inverse = 1 - t;
      const point = {
        x: inverse ** 3 * p1.x + 3 * inverse ** 2 * t * c1.x + 3 * inverse * t ** 2 * c2.x + t ** 3 * p2.x,
        y: inverse ** 3 * p1.y + 3 * inverse ** 2 * t * c1.y + 3 * inverse * t ** 2 * c2.y + t ** 3 * p2.y
      };
      totalLength += Math.hypot(point.x - previous.x, point.y - previous.y);
      lookup.push({ ...point, length: totalLength });
      previous = point;
    }
  }
  vineSvg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  vineSvg.setAttribute("preserveAspectRatio", "none");
  const defs = document.createElementNS(svgNamespace, "defs");
  defs.append(createVineCountdownClip(width, height, gapTop, gapBottom));
  const vineGroup = document.createElementNS(svgNamespace, "g");
  vineGroup.setAttribute("clip-path", "url(#vine-countdown-clip)");
  const stem = document.createElementNS(svgNamespace, "path");
  stem.setAttribute("class", "vine-stem");
  stem.setAttribute("d", path);
  const animated = Boolean(window.gsap && window.ScrollTrigger && !reducedMotionPreference.matches);
  const parts = [stem];
  const nodes = [];
  const random = seededRandom(1187);
  const leafSpacing = Math.max(41, totalLength / 185);
  for (let length = 24, index = 0; length < totalLength - 24; length += leafSpacing, index += 1) {
    const point = vinePointAtLength(lookup, length);
    if (point.y > endY - 120 || (point.y > gapTop - 24 && point.y < gapBottom + 24)) continue;
    const previousPoint = vinePointAtLength(lookup, Math.max(0, length - 5));
    const nextPoint = vinePointAtLength(lookup, Math.min(totalLength, length + 5));
    const tangent = Math.atan2(nextPoint.y - previousPoint.y, nextPoint.x - previousPoint.x) * 180 / Math.PI;
    const scale = mobile ? 1 + random() * .55 : 1.3 + random() * .7;
    const radius = 25 * scale + 8;
    const bounds = { left: point.x - radius, right: point.x + radius, top: point.y - radius, bottom: point.y + radius };
    if (keepouts.some(rect => overlaps(bounds, rect))) continue;
    const hasTendril = index % 3 === 0;
    if (parts.length + 1 + (hasTendril ? 1 : 0) > 246) break;
    const angle = tangent + (index % 2 ? 1 : -1) * (50 + random() * 16);
    const leaf = document.createElementNS(svgNamespace, "path");
    leaf.setAttribute("class", "vine-leaf");
    leaf.setAttribute("d", "M0 0C5-8 16-9 24 0C16 9 5 8 0 0Z");
    parts.push(leaf);
    let tendril = null;
    if (hasTendril) {
      tendril = document.createElementNS(svgNamespace, "path");
      tendril.setAttribute("class", "vine-tendril");
      tendril.setAttribute("d", "M0 0q10-16 20-5q5 10-5 11");
      parts.push(tendril);
    }
    const node = { x: point.x, y: point.y, angle, tendrilAngle: tangent - (index % 2 ? 1 : -1) * 70, scale, at: length / totalLength, leaf, tendril };
    setVineLeaf(node, 0);
    nodes.push(node);
  }
  // Two small leaves finish the visible lower-left tip.
  [48, 24].forEach((offset, index) => {
    const length = vineLengthAtY(endY - offset, { lookup, length: totalLength });
    const point = vinePointAtLength(lookup, length);
    const before = vinePointAtLength(lookup, Math.max(0, length - 5));
    const after = vinePointAtLength(lookup, Math.min(totalLength, length + 5));
    const tangent = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI;
    const leaf = document.createElementNS(svgNamespace, "path");
    leaf.setAttribute("class", "vine-leaf");
    leaf.setAttribute("d", "M0 0C5-8 16-9 24 0C16 9 5 8 0 0Z");
    const node = { x: point.x, y: point.y, angle: tangent + (index ? -56 : 56), scale: mobile ? 1.1 : 1.4, at: length / totalLength, leaf, tendril: null };
    setVineLeaf(node, 0);
    parts.push(leaf);
    nodes.push(node);
  });
  nodes.sort((a, b) => a.at - b.at);
  vineGroup.append(...parts);
  vineSvg.replaceChildren(defs, vineGroup);
  vineGeometry = { top, width, height, gapTop, gapBottom, endY, length: totalLength, lookup, nodes, stem, stemLength: stem.getTotalLength(), progress: -1, keepouts };
  if (animated) updateVineFromScroll();
  else applyVineProgress(1);
  if (refreshScroll) requestScrollLayout();
}

function scheduleVineRebuild(force = false) {
  vineRebuildForced ||= force;
  window.clearTimeout(vineRebuildTimer);
  vineRebuildTimer = window.setTimeout(() => {
    const shouldForce = vineRebuildForced;
    vineRebuildForced = false;
    rebuildVine(shouldForce);
  }, 200);
}

function ensureVine() {
  if (vineReady) return;
  vineReady = true;
  // Initial scroll-effect setup performs the refresh once after preparation.
  rebuildVine(false, false);
  if (document.fonts && document.fonts.status !== "loaded") {
    document.fonts.ready.then(() => scheduleVineRebuild(true));
  }
  window.addEventListener("resize", () => scheduleVineRebuild());
  if (window.ResizeObserver) {
    vineResizeObserver = new ResizeObserver(() => scheduleVineRebuild());
    vineResizeObserver.observe(ivoryZone);
  }
  reducedMotionPreference.addEventListener("change", () => {
    if (reducedMotionPreference.matches || !window.gsap || !window.ScrollTrigger) {
      if (vineFrame !== null) window.cancelAnimationFrame(vineFrame);
      vineFrame = null;
      applyVineProgress(1);
    } else updateVineFromScroll();
  });
}

// Preserve the original surprise reveal: only animate after an item enters
// the viewport. A single shared observer avoids per-scroll layout polling.
function createMobileRevealController(gsap, Observer) {
  const states = new Map();
  let disposed = false;

  function start(element, state) {
    state.started = true;
    observer.unobserve(element);
    // Native opacity/transform animation can run on the compositor instead
    // of driving CSS properties from the GSAP ticker on every frame.
    if (typeof element.animate === "function") {
      let animation;
      try {
        animation = element.animate([
          { opacity: 0, transform: `translate(${state.from.x || 0}px, ${state.from.y || 0}px)` },
          { opacity: 1, transform: "translate(0px, 0px)" }
        ], { duration: 600, easing: "linear", fill: "both" });
      } catch {
        // Older browser engines can retain the existing GSAP animation.
      }
      if (animation) {
        state.animation = animation;
        animation.onfinish = () => {
          if (disposed || states.get(element) !== state) return;
          // Set the resting state before removing the native animation.
          // Release its effect/layer rather than keeping fill:both forever.
          gsap.set(element, { opacity: 1, x: 0, y: 0 });
          states.delete(element);
          animation.onfinish = null;
          animation.cancel();
        };
        return;
      }
    }
    state.tween = gsap.to(element, {
      opacity: 1, x: 0, y: 0, duration: .6, ease: "none",
      onComplete: () => {
        if (!disposed && states.get(element) === state) states.delete(element);
      }
    });
  }

  const observer = new Observer(entries => {
    entries.forEach(entry => {
      const element = entry.target;
      const state = states.get(element);
      if (!entry.isIntersecting || !state || state.started || disposed) return;
      start(element, state);
    });
  }, { rootMargin: "0px 0px -10% 0px" });

  return {
    add(element, from) {
      if (disposed || states.has(element)) return;
      gsap.set(element, from);
      states.set(element, { from, started: false, tween: null, animation: null });
      observer.observe(element);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      observer.disconnect();
      states.forEach(state => {
        if (state.animation) {
          state.animation.onfinish = null;
          state.animation.cancel();
        }
        state.tween?.kill();
      });
      states.clear();
    }
  };
}

document.addEventListener("DOMContentLoaded", () => {
  if (!window.gsap || !window.ScrollTrigger) return;
  window.gsap.registerPlugin(window.ScrollTrigger);
  window.ScrollTrigger.config({ ignoreMobileResize: true });
  const media = window.gsap.matchMedia();
  let started = false;
  initializeScrollEffects = () => {
    if (started) return;
    started = true;
    media.add("(prefers-reduced-motion: no-preference)", () => {
      const lightScroll = window.matchMedia("(hover: none) and (pointer: coarse)").matches || window.innerWidth <= 700;
      const mobileReveals = lightScroll && "IntersectionObserver" in window
        ? createMobileRevealController(window.gsap, window.IntersectionObserver)
        : null;
      const revealSelector = [
        "#couple > .eyebrow", "#couple > h2", "#couple > .couple-photo", "#couple .couple-grid > article",
        "#events > .eyebrow", "#events > h2", "#events > .section-intro", "#events-list > article", "#events > .fireworks-button",
        "#families > .eyebrow", "#families > h2", "#families-list > article",
        "#counting-down > .eyebrow", "#counting-down > h2", "#counting-down > .countdown",
        ".footer > *"
      ].join(", ");
      document.querySelectorAll(revealSelector).forEach(element => {
        const eventIndex = eventCards.indexOf(element);
        const from = { opacity: 0, y: lightScroll ? 20 : 40 };
        if (eventIndex !== -1) from.x = eventIndex % 2 ? (lightScroll ? 20 : 40) : (lightScroll ? -20 : -40);
        if (mobileReveals) {
          mobileReveals.add(element, from);
          return;
        }
        window.gsap.fromTo(element, from, {
          opacity: 1, x: 0, y: 0, duration: lightScroll ? .6 : 1, ease: "none",
          scrollTrigger: eventIndex !== -1 || lightScroll
            ? { trigger: element, start: "top 90%", once: true }
            : { trigger: element, start: "clamp(top 100%)", end: "clamp(top 50%)", scrub: .5 }
        });
      });

      window.ScrollTrigger.create({
        trigger: ivoryZone,
        start: "top bottom",
        end: "bottom top",
        onUpdate: updateVineFromScroll
      });
      updateVineFromScroll();

      const timelinePath = timelineLine.querySelector("path");
      timelinePath.style.strokeDashoffset = "1";
      window.gsap.to(timelinePath, {
        strokeDashoffset: 0,
        ease: "none",
        scrollTrigger: { trigger: eventsList, start: "top 85%", end: "bottom 40%", scrub: true }
      });

      return () => mobileReveals?.dispose();
    });
    requestScrollLayout();
  };
  if (!invitation.hidden && openingPreparationStage >= 3) initializeScrollEffects();
});

