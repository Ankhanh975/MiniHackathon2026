// Draws flames that rise from the chips and multiplier boxes.
const FLAME_COLORS = {
  chips: ["#1c4fd8", "#35a7ff", "#c9f2ff"],
  multiplier: ["#c4201d", "#ff7a1f", "#ffe27a"],
};
const FLAMES_PER_FRAME = 2;

const fireCanvas = document.getElementById("fire");
const fireContext = fireCanvas.getContext("2d");
let flames = [];
let burning = false;
let fireFrame;

function addFlames() {
  const area = fireCanvas.getBoundingClientRect();
  for (const [id, colors] of Object.entries(FLAME_COLORS)) {
    const box = document.getElementById(id).getBoundingClientRect();
    for (let i = 0; i < FLAMES_PER_FRAME; i += 1) {
      flames.push({
        x: box.left - area.left + 6 + Math.random() * (box.width - 12),
        y: box.top - area.top + 8,
        size: 7 + Math.random() * 6,
        speed: 0.8 + Math.random() * 1.1,
        sway: Math.random() * Math.PI * 2,
        life: 1,
        colors,
      });
    }
  }
}

function drawFlame({ x, y, size, life, colors }) {
  const width = size * life;
  const height = width * 2;
  const color = colors[life > 0.75 ? 2 : life > 0.4 ? 1 : 0];
  fireContext.globalAlpha = Math.min(1, life * 1.4);
  fireContext.fillStyle = color;
  // A teardrop with its point up.
  fireContext.beginPath();
  fireContext.moveTo(x, y - height);
  fireContext.quadraticCurveTo(x + width, y - height * 0.2, x, y + width * 0.5);
  fireContext.quadraticCurveTo(x - width, y - height * 0.2, x, y - height);
  fireContext.fill();
}

function animateFire() {
  // The canvas has no size while the panel is minimized.
  if (fireCanvas.width !== fireCanvas.offsetWidth) {
    fireCanvas.width = fireCanvas.offsetWidth;
    fireCanvas.height = fireCanvas.offsetHeight;
  }
  if (burning && fireCanvas.width) {
    addFlames();
  }
  fireContext.clearRect(0, 0, fireCanvas.width, fireCanvas.height);
  for (const flame of flames) {
    flame.life -= 0.028;
    flame.y -= flame.speed;
    flame.sway += 0.18;
    flame.x += Math.sin(flame.sway) * 0.5;
  }
  flames = flames.filter(({ life }) => life > 0);
  flames.forEach(drawFlame);
  // Stops by itself once the last flames have burned out.
  fireFrame = burning || flames.length ? requestAnimationFrame(animateFire) : undefined;
}

function setFire(on) {
  if (on === burning) {
    return;
  }
  burning = on;
  document.body.classList.toggle("on-fire", on);
  if (on && !fireFrame) {
    fireFrame = requestAnimationFrame(animateFire);
  }
}
