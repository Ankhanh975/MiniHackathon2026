const celebrationLayer = document.getElementById("celebrations");
const scrollFlowOffsets = {
  up: [[0, 6], [0, -25], [0, -15], [0, -20], [0, -38]],
  down: [[0, -6], [0, 25], [0, 15], [0, 20], [0, 38]],
  left: [[6, 0], [-25, 0], [-15, 0], [-20, 0], [-38, 0]],
  right: [[-6, 0], [25, 0], [15, 0], [20, 0], [38, 0]],
};
const celebrationContent = {
  double: { label: "DOUBLE!", sparkles: "✦ ✦", className: "double" },
  triple: { label: "TRIPLE!", sparkles: "✦ ✦ ✦", className: "triple" },
  combo: { sparkles: "✦ ✧ ✦ ✧ ✦", className: "combo" },
  click: { label: "CLICK!", sparkles: "✦", className: "click" },
  typing: { label: "TYPING", sparkles: "✦ ✧ ✦", className: "typing" },
  scroll: { label: "SCROLL", sparkles: "✦ ✧ ✦", className: "scroll" },
  milestone: { label: "LEVEL UP!", sparkles: "✦ ✦ ✦ ✦", className: "milestone" },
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
  const x =
    celebration.type === "typing"
      ? getRandomNearbyCoordinate(celebration.x, window.innerWidth, 100)
      : celebration.x;
  const y =
    celebration.type === "typing"
      ? getRandomNearbyCoordinate(celebration.y, window.innerHeight, 84)
      : celebration.y;
  toast.style.left = `${Math.max(100, Math.min(window.innerWidth - 100, x))}px`;
  toast.style.top = `${Math.max(84, y)}px`;

  if (celebration.type === "scroll") {
    const offsets = scrollFlowOffsets[celebration.direction];
    if (offsets) {
      offsets.forEach(([offsetX, offsetY], index) => {
        toast.style.setProperty(
          `--flow-transform-${index}`,
          `translate(calc(-50% + ${offsetX}px), calc(-100% + ${offsetY}px))`,
        );
      });
    }
  }

  const particles = document.createElement("span");
  particles.className = "particles";
  if (celebration.type === "milestone") {
    for (const [index, position] of [
      ["20%", "35%"],
      ["50%", "0%"],
      ["80%", "35%"],
    ].entries()) {
      const firework = document.createElement("span");
      firework.className = "firework";
      firework.style.left = position[0];
      firework.style.top = position[1];
      firework.style.setProperty("--firework-delay", `${index * 120}ms`);

      for (let particleIndex = 0; particleIndex < 18; particleIndex += 1) {
        const particle = document.createElement("span");
        particle.className = "particle";
        particle.style.setProperty(
          "--particle-angle",
          `${particleIndex * 20}deg`,
        );
        particle.style.setProperty(
          "--particle-distance",
          `${55 + (particleIndex % 4) * 12}px`,
        );
        firework.append(particle);
      }
      particles.append(firework);
    }
  } else {
    for (let index = 0; index < 8; index += 1) {
      const particle = document.createElement("span");
      particle.className = "particle";
      particle.style.setProperty("--particle-angle", `${index * 45}deg`);
      particle.style.setProperty("--particle-distance", `${24 + (index % 3) * 9}px`);
      particles.append(particle);
    }
  }

  const sparkles = document.createElement("span");
  sparkles.className = "sparkles";
  sparkles.textContent = content.sparkles;

  const label = document.createElement("span");
  label.className = "label";
  label.textContent = celebration.label || content.label || `${celebration.clicks}X COMBO!`;

  const toastChildren = [particles, sparkles, label];
  if (celebration.type === "milestone" || celebration.xp > 0) {
    const points = document.createElement("span");
    points.className = "points";
    points.textContent =
      celebration.type === "milestone"
        ? `LEVEL ${celebration.level} - ${celebration.xp} XP`
        : `+${celebration.xp} XP`;
    toastChildren.push(points);
  }

  toast.append(...toastChildren);
  toast.addEventListener("animationend", () => toast.remove(), { once: true });
  celebrationLayer.append(toast);
}

function getRandomNearbyCoordinate(position, size, margin) {
  const minimum = Math.min(margin, size / 2);
  const maximum = Math.max(minimum, size - margin);
  const boundedPosition = Math.max(minimum, Math.min(maximum, position));
  const offset = (Math.random() * 2 - 1) * 50;
  return Math.round(Math.max(minimum, Math.min(maximum, boundedPosition + offset)));
}

window.overlay.onMouseClickCelebration(showCelebration);
window.overlay.onActivityReward(showCelebration);
