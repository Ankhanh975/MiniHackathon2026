const celebrationLayer = document.getElementById("celebrations");
const comboValue = document.getElementById("session-combo");
const goldValue = document.getElementById("session-gold");
const levelValue = document.getElementById("session-level");
const sessionTimeValue = document.getElementById("session-time");
const sessionStartedAt = Date.now();
let typingPaletteIndex = 0;
let sessionGold = 0;
let currentLevel = 1;
let comboResetTimer;
const scrollDirections = {
  up: { arrow: "↑", x: 0, y: -120 },
  down: { arrow: "↓", x: 0, y: 120 },
  left: { arrow: "←", x: -120, y: 0 },
  right: { arrow: "→", x: 120, y: 0 },
};
const celebrationContent = {
  double: { label: "DOUBLE!", sparkles: "✦ ✦", className: "double" },
  triple: { label: "TRIPLE!", sparkles: "✦ ✦ ✦", className: "triple" },
  combo: { sparkles: "✦ ✧ ✦ ✧ ✦", className: "combo" },
  click: { label: "CLICK!", sparkles: "✦", className: "click" },
  typing: { label: "TYPING", sparkles: "✦ ✧ ✦", className: "typing" },
  hotkey: { label: "HOTKEY", sparkles: "✦ ✧ ✦", className: "hotkey" },
  scroll: { label: "SCROLL", sparkles: "", className: "scroll" },
  milestone: { label: "LEVEL UP!", sparkles: "✦ ✦ ✦ ✦", className: "milestone" },
  window_switch: {
    label: "WINDOW SWITCH",
    sparkles: "✦ ✧ ✦",
    className: "window-switch",
  },
};

function updateSessionTime() {
  const elapsedSeconds = Math.floor((Date.now() - sessionStartedAt) / 1000);
  const hours = Math.floor(elapsedSeconds / 3600);
  const minutes = Math.floor((elapsedSeconds % 3600) / 60);
  const seconds = elapsedSeconds % 60;
  const formattedTime = [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"));

  sessionTimeValue.textContent =
    hours > 0 ? formattedTime.join(":") : formattedTime.slice(1).join(":");
}

function updateSessionProgress() {
  goldValue.textContent = String(sessionGold);
  levelValue.textContent = String(currentLevel);
}

function updateCombo(clicks) {
  if (comboResetTimer) {
    clearTimeout(comboResetTimer);
    comboResetTimer = undefined;
  }

  comboValue.textContent = clicks > 1 ? `x${clicks}` : "—";
  if (clicks > 1) {
    comboResetTimer = setTimeout(() => {
      comboValue.textContent = "—";
      comboResetTimer = undefined;
    }, 1500);
  }
}

function showMouseClickCelebration(celebration) {
  updateCombo(celebration.clicks);
  if (celebration.xp > 0) {
    sessionGold += celebration.xp;
    updateSessionProgress();
  }
  showCelebration(celebration);
}

function showActivityReward(celebration) {
  if (celebration.type === "milestone") {
    currentLevel = celebration.level;
  } else if (celebration.xp > 0) {
    sessionGold += celebration.xp;
  }
  updateSessionProgress();
  showCelebration(celebration);
}

function showCelebration(celebration) {
  const content = celebrationContent[celebration.type];
  if (!content) {
    return;
  }

  const toast = document.createElement("div");
  const isScrollCombo =
    celebration.type === "scroll" && celebration.count > 1;
  toast.className = `celebration ${content.className}${isScrollCombo ? " combo" : ""}`;
  if (celebration.type === "milestone") {
    toast.style.left = "0";
    toast.style.top = "0";
  } else {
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
  }
  if (celebration.type === "typing") {
    toast.className += ` typing-palette-${typingPaletteIndex % 4}`;
    typingPaletteIndex += 1;
  }

  const particles = document.createElement("span");
  particles.className = "particles";
  if (celebration.type === "scroll") {
    const direction = scrollDirections[celebration.direction];
    if (direction) {
      toast.style.setProperty("--scroll-shift-x", `${direction.x}px`);
      toast.style.setProperty("--scroll-shift-y", `${direction.y}px`);
      particles.className = "scroll-trail";
      for (let index = 0; index < 3; index += 1) {
        const arrow = document.createElement("span");
        arrow.className = "scroll-arrow";
        arrow.textContent = direction.arrow;
        arrow.style.setProperty("--arrow-delay", `${index * 90}ms`);
        particles.append(arrow);
      }
    }
  } else if (celebration.type === "milestone") {
    for (const [index, position] of [
      ["12%", "18%"],
      ["50%", "14%"],
      ["88%", "24%"],
      ["24%", "58%"],
      ["74%", "55%"],
      ["45%", "84%"],
    ].entries()) {
      const firework = document.createElement("span");
      firework.className = "firework";
      firework.style.left = position[0];
      firework.style.top = position[1];
      firework.style.setProperty("--firework-delay", `${index * 650}ms`);

      for (let particleIndex = 0; particleIndex < 32; particleIndex += 1) {
        const particle = document.createElement("span");
        particle.className = "particle";
        particle.style.setProperty(
          "--particle-angle",
          `${particleIndex * 11.25}deg`,
        );
        particle.style.setProperty(
          "--particle-distance",
          `${110 + (particleIndex % 5) * 24}px`,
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

  const toastChildren = [particles];
  const celebrationContentElement =
    celebration.type === "milestone"
      ? document.createElement("span")
      : undefined;
  if (celebrationContentElement) {
    celebrationContentElement.className = "milestone-banner";
    celebrationContentElement.append(sparkles, label);
  } else {
    toastChildren.push(sparkles, label);
  }
  if (celebration.type === "milestone" || celebration.xp > 0) {
    const points = document.createElement("span");
    points.className = "points";
    points.textContent =
      celebration.type === "milestone"
        ? `LEVEL ${celebration.level} - ${celebration.xp} GOLD`
        : `+${celebration.xp} GOLD`;
    if (celebrationContentElement) {
      celebrationContentElement.append(points);
    } else {
      toastChildren.push(points);
    }
  }

  if (celebrationContentElement) {
    toastChildren.push(celebrationContentElement);
  }
  toast.append(...toastChildren);
  toast.addEventListener("animationend", (event) => {
    if (event.target === toast) {
      toast.remove();
    }
  });
  celebrationLayer.append(toast);
}

function getRandomNearbyCoordinate(position, size, margin) {
  const minimum = Math.min(margin, size / 2);
  const maximum = Math.max(minimum, size - margin);
  const boundedPosition = Math.max(minimum, Math.min(maximum, position));
  const offset = (Math.random() * 2 - 1) * 50;
  return Math.round(Math.max(minimum, Math.min(maximum, boundedPosition + offset)));
}

updateSessionTime();
updateSessionProgress();
setInterval(updateSessionTime, 1000);

window.overlay.onMouseClickCelebration(showMouseClickCelebration);
window.overlay.onActivityReward(showActivityReward);
