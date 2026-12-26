const celebrationLayer = document.getElementById("celebrations");
const celebrationContent = {
  double: { label: "DOUBLE!", sparkles: "✦ ✦", className: "double" },
  triple: { label: "TRIPLE!", sparkles: "✦ ✦ ✦", className: "triple" },
  combo: { sparkles: "✦ ✧ ✦ ✧ ✦", className: "combo" },
  typing: { label: "TYPING", sparkles: "✦ ✧ ✦", className: "typing" },
  scroll: { label: "SCROLL", sparkles: "✦ ✧ ✦", className: "scroll" },
  window_switch: {
    label: "WINDOW SWITCH",
    sparkles: "✦ ✧ ✦",
    className: "window-switch",
  },
};

function showCelebration(celebration) {
  const content = celebrationContent[celebration.type];
  if (!content) {
    return;
  }

  const toast = document.createElement("div");
  toast.className = `celebration ${content.className}`;
  toast.style.left = `${Math.max(100, Math.min(window.innerWidth - 100, celebration.x))}px`;
  toast.style.top = `${Math.max(84, celebration.y)}px`;

  const particles = document.createElement("span");
  particles.className = "particles";
  for (let index = 0; index < 8; index += 1) {
    const particle = document.createElement("span");
    particle.className = "particle";
    particle.style.setProperty("--particle-angle", `${index * 45}deg`);
    particle.style.setProperty("--particle-distance", `${24 + (index % 3) * 9}px`);
    particles.append(particle);
  }

  const sparkles = document.createElement("span");
  sparkles.className = "sparkles";
  sparkles.textContent = content.sparkles;

  const label = document.createElement("span");
  label.className = "label";
  label.textContent = celebration.label || content.label || `${celebration.clicks}X COMBO!`;

  const points = document.createElement("span");
  points.className = "points";
  points.textContent = `+${celebration.xp} XP`;

  toast.append(particles, sparkles, label, points);
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
  celebrationLayer.append(toast);
}

window.overlay.onMouseClickCelebration(showCelebration);
window.overlay.onActivityReward(showCelebration);
