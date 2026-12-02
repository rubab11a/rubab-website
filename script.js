const PASSWORD = "rubab119";
const $ = (id) => document.getElementById(id);
const screens = ["lockScreen", "universeScreen", "noteScreen"];

function showScreen(id) {
  screens.forEach((screenId) => {
    const screen = $(screenId);
    const active = screenId === id;
    screen.hidden = !active;
    screen.classList.toggle("active", active);
  });
  if (id === "universeScreen") {
    resizeCanvas();
    startAnimation();
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

$("unlockForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if ($("password").value !== PASSWORD) {
    $("error").textContent = "That password doesn't match. Try again.";
    $("password").focus();
    return;
  }
  $("error").textContent = "";
  $("password").value = "";
  showScreen("universeScreen");
});

$("togglePassword").addEventListener("click", () => {
  const password = $("password");
  const showing = password.type === "password";
  password.type = showing ? "text" : "password";
  $("togglePassword").textContent = showing ? "Hide" : "Show";
  $("togglePassword").setAttribute("aria-label", showing ? "Hide password" : "Show password");
});

$("noteBtn").addEventListener("click", () => showScreen("noteScreen"));
$("backBtn").addEventListener("click", () => showScreen("universeScreen"));
$("replayBtn").addEventListener("click", () => showScreen("universeScreen"));

const image = $("portrait");
const stage = $("portraitStage");
const canvas = $("particleCanvas");
const context = canvas.getContext("2d");
const sampleCanvas = document.createElement("canvas");
const sampleContext = sampleCanvas.getContext("2d", { willReadFrequently: true });
const particles = [];
const pointer = { x: -1000, y: -1000 };
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
let width = 0;
let height = 0;
let scale = 1;
let offsetX = 0;
let offsetY = 0;
let animationStart = performance.now();

function resizeCanvas() {
  const bounds = stage.getBoundingClientRect();
  if (!bounds.width || !bounds.height || !image.naturalWidth) return;

  width = bounds.width;
  height = bounds.height;
  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  scale = Math.min(width / sampleCanvas.width, height / sampleCanvas.height);
  offsetX = (width - sampleCanvas.width * scale) / 2;
  offsetY = (height - sampleCanvas.height * scale) / 2;
}

function createParticles() {
  const sampleWidth = 360;
  const sampleHeight = Math.round(sampleWidth * image.naturalHeight / image.naturalWidth);
  sampleCanvas.width = sampleWidth;
  sampleCanvas.height = sampleHeight;
  const maskScale = sampleWidth / image.naturalWidth;
  const silhouette = [
    [385, 42], [440, 54], [478, 100], [493, 185], [500, 270], [505, 340],
    [520, 430], [530, 590], [557, 760], [550, 850], [114, 875], [102, 825],
    [138, 720], [153, 640], [174, 580], [197, 520], [220, 459], [237, 390],
    [256, 326], [274, 264], [287, 227], [276, 197], [284, 150], [304, 104],
    [340, 66]
  ];
  sampleContext.beginPath();
  silhouette.forEach(([x, y], index) => {
    const px = x * maskScale;
    const py = y * maskScale;
    if (index === 0) sampleContext.moveTo(px, py);
    else sampleContext.lineTo(px, py);
  });
  sampleContext.closePath();
  sampleContext.save();
  sampleContext.clip();
  sampleContext.drawImage(image, 0, 0, sampleWidth, sampleHeight);
  sampleContext.restore();
  const pixels = sampleContext.getImageData(0, 0, sampleWidth, sampleHeight).data;

  for (let y = 0; y < sampleHeight; y += 2) {
    for (let x = 0; x < sampleWidth; x += 2) {
      const pixel = y * sampleWidth + x;
      const index = pixel * 4;
      if (pixels[index + 3] < 128) continue;
      const red = pixels[index];
      const green = pixels[index + 1];
      const blue = pixels[index + 2];
      const brightness = (red + green + blue) / 3;
      const saturation = Math.max(red, green, blue) - Math.min(red, green, blue);

      if (brightness > 170 && saturation < 55) continue;

      const warmRed = Math.min(255, Math.round(red * 1.15 + 50));
      const warmGreen = Math.min(255, Math.round(green * 1.15 + 35));
      const warmBlue = Math.min(255, Math.round(blue * 1.15 + 28));
      particles.push({
        x,
        y,
        color: `rgb(${warmRed}, ${warmGreen}, ${warmBlue})`,
        startX: Math.random() * Math.max(width, 1),
        startY: Math.random() * Math.max(height, 1)
      });
    }
  }
  resizeCanvas();
  startAnimation();
}

function startAnimation() {
  for (const particle of particles) {
    particle.startX = Math.random() * Math.max(width, 1);
    particle.startY = Math.random() * Math.max(height, 1);
  }
  animationStart = performance.now();
}

function drawFrame(time) {
  requestAnimationFrame(drawFrame);
  if ($("universeScreen").hidden || !particles.length) return;

  context.clearRect(0, 0, width, height);
  const elapsed = (time - animationStart) / 1900;
  const progress = reducedMotion ? 1 : 1 - Math.pow(1 - Math.min(1, elapsed), 3);

  for (const particle of particles) {
    const targetX = offsetX + particle.x * scale;
    const targetY = offsetY + particle.y * scale;
    let x = particle.startX + (targetX - particle.startX) * progress;
    let y = particle.startY + (targetY - particle.startY) * progress;
    const dx = x - pointer.x;
    const dy = y - pointer.y;
    const distance = Math.hypot(dx, dy);

    if (distance < 42) {
      const force = (1 - distance / 42) * 18;
      x += dx / (distance || 1) * force;
      y += dy / (distance || 1) * force;
    }

    context.fillStyle = particle.color;
    context.fillRect(x, y, Math.max(1, 2.8 * scale), Math.max(1, 2.8 * scale));
  }
}

function movePointer(event) {
  const bounds = canvas.getBoundingClientRect();
  pointer.x = event.clientX - bounds.left;
  pointer.y = event.clientY - bounds.top;
}

function clearPointer() {
  pointer.x = -1000;
  pointer.y = -1000;
}

canvas.addEventListener("pointermove", movePointer);
canvas.addEventListener("pointerleave", clearPointer);
canvas.addEventListener("pointercancel", clearPointer);
window.addEventListener("resize", resizeCanvas);
image.addEventListener("load", createParticles);
if (image.complete && image.naturalWidth) createParticles();
requestAnimationFrame(drawFrame);
