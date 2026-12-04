const coupleId =
  new URLSearchParams(window.location.search).get("couple") ||
  Object.keys(window.WEDDINGS)[0];

const wedding = window.WEDDINGS[coupleId];

if (!wedding) {
  throw new Error(`No wedding details found for "${coupleId}".`);
}

document.title = `${wedding.names} | Wedding Invitation`;
document.querySelector("#cover-names").textContent = wedding.names;
document.querySelector("#cover-date").textContent = wedding.date;
document.querySelector("#groom-name").textContent = wedding.groomShortName || wedding.groomName.split(" ")[0];
document.querySelector("#couple-names").textContent = wedding.names;
document.querySelector("#bride-name").textContent = wedding.brideName;
document.querySelector("#wedding-date").textContent = wedding.date;
document.querySelector("#venue-name").textContent = wedding.venue.name;
document.querySelector("#venue-address").textContent = wedding.venue.address;
document.querySelector("#map-link").href = wedding.venue.mapUrl;
document.querySelector("#reception-venue-name").textContent = wedding.receptionVenue.name;
document.querySelector("#reception-venue-address").textContent = wedding.receptionVenue.address;
document.querySelector("#reception-map-link").href = wedding.receptionVenue.mapUrl;
document.querySelector("#footer-names").textContent =
  `${wedding.groomName.split(" ")[0]} & ${wedding.brideName.split(" ")[0]}`;
document.querySelector("#footer-hashtag").textContent =
  `#${wedding.groomName.split(" ")[0]}Weds${wedding.brideName.split(" ")[0]}`;

const countdownElement = document.querySelector("#countdown");
const countdownTarget = new Date("2027-01-20T10:15:00+05:30");

function updateCountdown() {
  const remainingMilliseconds = countdownTarget.getTime() - Date.now();

  if (remainingMilliseconds <= 0) {
    countdownElement.querySelector("#countdown-days").textContent = "0";
    countdownElement.querySelector("#countdown-hours").textContent = "0";
    countdownElement.querySelector("#countdown-minutes").textContent = "0";
    countdownElement.querySelector("#countdown-seconds").textContent = "0";
    return;
  }

  const remainingSeconds = Math.floor(remainingMilliseconds / 1000);
  const days = Math.floor(remainingSeconds / 86400);
  const hours = Math.floor((remainingSeconds % 86400) / 3600);
  const minutes = Math.floor((remainingSeconds % 3600) / 60);
  const seconds = remainingSeconds % 60;

  countdownElement.querySelector("#countdown-days").textContent = days;
  countdownElement.querySelector("#countdown-hours").textContent = hours;
  countdownElement.querySelector("#countdown-minutes").textContent = minutes;
  countdownElement.querySelector("#countdown-seconds").textContent = seconds;
}

updateCountdown();
window.setInterval(updateCountdown, 1000);

document.querySelector("#families-list").innerHTML =
  wedding.families.map(family => `
    <article class="family-card">
      <h3>${family.title}</h3>
      <p>${family.details}</p>
    </article>
  `).join("");

document.querySelector("#events-list").innerHTML =
  wedding.events.map(event => {
    const venue = wedding[event.venue];
    return `
      <article ${event.fireworks ? 'class="reception-event"' : ""}>
        <h3>${event.name}</h3>
        <p>${event.date} · ${event.time}</p>
        <p class="event-venue">${venue.name}</p>
        <p class="event-address">${venue.address}</p>
        <a class="event-map-link" href="${venue.mapUrl}" target="_blank" rel="noopener noreferrer">View venue on map <span aria-hidden="true">↗</span></a>
        ${event.fireworks ? '<button type="button" class="fireworks-button" aria-label="Light the fireworks"><span class="fireworks-icon" aria-hidden="true">✦</span><span>Light the fireworks</span></button>' : ""}
      </article>
    `;
  }).join("");

const fireworksCanvas = document.createElement("canvas");
fireworksCanvas.className = "fireworks-canvas";
fireworksCanvas.setAttribute("aria-hidden", "true");
document.body.appendChild(fireworksCanvas);

const fireworksContext = fireworksCanvas.getContext("2d");
let fireworksParticles = [];
let fireworksAnimationId = null;

function resizeFireworksCanvas() {
  fireworksCanvas.width = window.innerWidth;
  fireworksCanvas.height = window.innerHeight;
}

function createFirework() {
  const colors = ["#d9a928", "#fff1a8", "#8a2630", "#f7f0e3", "#b76e79"];
  const originX = 40 + Math.random() * (window.innerWidth - 80);
  const originY = 70 + Math.random() * (window.innerHeight * 0.45);

  for (let index = 0; index < 44; index += 1) {
    const angle = (Math.PI * 2 * index) / 44 + (Math.random() - 0.5) * 0.12;
    const speed = 3.5 + Math.random() * 6;
    fireworksParticles.push({
      x: originX,
      y: originY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      alpha: 1,
      gravity: 0.055,
      decay: 0.018 + Math.random() * 0.01,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: 1.5 + Math.random() * 2.2
    });
  }
}

function animateFireworks() {
  fireworksContext.clearRect(0, 0, fireworksCanvas.width, fireworksCanvas.height);
  fireworksParticles = fireworksParticles.filter(particle => particle.alpha > 0);

  fireworksParticles.forEach(particle => {
    particle.vx *= 0.992;
    particle.vy = particle.vy * 0.992 + particle.gravity;
    particle.x += particle.vx;
    particle.y += particle.vy;
    particle.alpha -= particle.decay;

    fireworksContext.globalAlpha = Math.max(particle.alpha, 0);
    fireworksContext.fillStyle = particle.color;
    fireworksContext.beginPath();
    fireworksContext.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
    fireworksContext.fill();
  });

  fireworksContext.globalAlpha = 1;
  if (fireworksParticles.length > 0) {
    fireworksAnimationId = window.requestAnimationFrame(animateFireworks);
  } else {
    fireworksAnimationId = null;
  }
}

function lightTheFireworks() {
  createFirework();
  for (let burst = 1; burst < 7; burst += 1) {
    window.setTimeout(createFirework, burst * 110);
  }
  if (fireworksAnimationId === null) {
    fireworksAnimationId = window.requestAnimationFrame(animateFireworks);
  }
}

resizeFireworksCanvas();
window.addEventListener("resize", resizeFireworksCanvas);

document.querySelectorAll(".fireworks-button").forEach(button => {
  button.addEventListener("click", lightTheFireworks);
});

const petalsCanvas = document.createElement("canvas");
petalsCanvas.className = "petals-canvas";
petalsCanvas.setAttribute("aria-hidden", "true");
document.body.appendChild(petalsCanvas);

const petalsContext = petalsCanvas.getContext("2d");
const reducedMotionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
let petalParticles = [];
let petalsAnimationId = null;
let petalsStarted = false;
let previousPetalsFrame = null;

if ("IntersectionObserver" in window && !reducedMotionPreference.matches) {
  const eventCards = document.querySelectorAll("#events-list > article");

  eventCards.forEach((card, index) => {
    card.classList.add("event-reveal");
    card.style.setProperty("--event-reveal-delay", `${index * 60}ms`);
  });

  const eventObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        eventObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  eventCards.forEach(card => eventObserver.observe(card));
}

function resizePetalsCanvas() {
  const pixelRatio = window.devicePixelRatio || 1;
  petalsCanvas.width = Math.round(window.innerWidth * pixelRatio);
  petalsCanvas.height = Math.round(window.innerHeight * pixelRatio);
  petalsContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function createPetalParticles() {
  const colors = ["#d77b91", "#e7a3ad", "#f0c4c6", "#d9a928"];
  const count = Math.min(30, Math.max(12, Math.round(window.innerWidth / 42)));

  petalParticles = Array.from({ length: count }, () => ({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    size: 5 + Math.random() * 7,
    speed: 28 + Math.random() * 48,
    drift: 12 + Math.random() * 28,
    sway: Math.random() * Math.PI * 2,
    swaySpeed: 0.7 + Math.random() * 1.1,
    rotation: Math.random() * Math.PI * 2,
    rotationSpeed: (Math.random() - 0.5) * 2.4,
    color: colors[Math.floor(Math.random() * colors.length)]
  }));
}

function drawPetal(petal) {
  petalsContext.save();
  petalsContext.translate(petal.x, petal.y);
  petalsContext.rotate(petal.rotation);
  petalsContext.globalAlpha = 0.7;
  petalsContext.fillStyle = petal.color;
  petalsContext.beginPath();
  petalsContext.moveTo(0, -petal.size);
  petalsContext.bezierCurveTo(
    petal.size * 0.85, -petal.size * 0.55,
    petal.size * 0.75, petal.size * 0.45,
    0, petal.size
  );
  petalsContext.bezierCurveTo(
    -petal.size * 0.75, petal.size * 0.45,
    -petal.size * 0.85, -petal.size * 0.55,
    0, -petal.size
  );
  petalsContext.fill();
  petalsContext.restore();
}

function animatePetals(timestamp) {
  if (document.hidden || reducedMotionPreference.matches || !petalsStarted) {
    petalsAnimationId = null;
    previousPetalsFrame = null;
    return;
  }

  const elapsedSeconds = previousPetalsFrame === null
    ? 0
    : Math.min((timestamp - previousPetalsFrame) / 1000, 0.05);
  previousPetalsFrame = timestamp;
  petalsContext.clearRect(0, 0, window.innerWidth, window.innerHeight);

  petalParticles.forEach(petal => {
    petal.y += petal.speed * elapsedSeconds;
    petal.sway += petal.swaySpeed * elapsedSeconds;
    petal.x += Math.sin(petal.sway) * petal.drift * elapsedSeconds;
    petal.rotation += petal.rotationSpeed * elapsedSeconds;

    if (petal.y > window.innerHeight + petal.size) {
      petal.y = -petal.size;
      petal.x = Math.random() * window.innerWidth;
    }

    drawPetal(petal);
  });

  petalsAnimationId = window.requestAnimationFrame(animatePetals);
}

function startPetals() {
  if (petalsAnimationId !== null || document.hidden || reducedMotionPreference.matches || !petalsStarted) {
    return;
  }

  if (petalParticles.length === 0) {
    createPetalParticles();
  }
  petalsAnimationId = window.requestAnimationFrame(animatePetals);
}

function stopPetals() {
  if (petalsAnimationId !== null) {
    window.cancelAnimationFrame(petalsAnimationId);
    petalsAnimationId = null;
  }
  previousPetalsFrame = null;
  petalsContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
}

resizePetalsCanvas();
window.addEventListener("resize", resizePetalsCanvas);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    stopPetals();
  } else {
    startPetals();
  }
});
reducedMotionPreference.addEventListener("change", () => {
  if (reducedMotionPreference.matches) {
    stopPetals();
  } else {
    startPetals();
  }
});

const openButton = document.querySelector("#open-button");
const cover = document.querySelector("#cover");
const invitation = document.querySelector("#invitation");

document.querySelectorAll(".language-option").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".language-option").forEach(option => option.classList.remove("active"));
    button.classList.add("active");
  });
});

openButton.addEventListener("click", () => {
  const backgroundMusic = document.querySelector("#background-music");
  backgroundMusic.play().catch(error => {
    console.error("Background music could not be played.", error);
  });
  cover.hidden = true;
  invitation.hidden = false;
  petalsStarted = true;
  startPetals();
  invitation.scrollIntoView({ behavior: "smooth" });
});

