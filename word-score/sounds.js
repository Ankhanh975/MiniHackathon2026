// Play only in the panel so multiple displays never double the sound.
const playGameSound = (() => {
  const toggle = document.getElementById("sound-enabled");
  const volume = document.getElementById("volume");
  const clips = new Map();
  for (const name of [
    "key", "click", "double", "triple", "combo", "scroll", "hotkey", "window_switch",
    "word", "miss", "bonus", "score", "purchase", "level", "reset", "start",
  ]) {
    clips.set(name, new Audio("sounds/" + name + ".wav"));
  }
  try {
    toggle.checked = localStorage.getItem("sound-enabled") !== "false";
    volume.value = localStorage.getItem("volume") ?? volume.value;
  } catch {
    // Controls still work without persistent storage.
  }

  function update() {
    volume.disabled = !toggle.checked;
    for (const clip of clips.values()) {
      clip.volume = toggle.checked ? Number(volume.value) / 100 : 0;
      if (!clip.volume) clip.pause();
    }
  }
  update();

  function play(name) {
    const clip = clips.get(name);
    if (!clip?.volume) return;
    clip.currentTime = 0;
    clip.play().catch(() => {}); // Device changes must not interrupt scoring.
  }

  function save() {
    update();
    play("word");
    try {
      localStorage.setItem("sound-enabled", toggle.checked);
      localStorage.setItem("volume", volume.value);
    } catch {
      // Keep the current session's settings.
    }
  }
  volume.addEventListener("input", update);
  volume.addEventListener("change", save);
  toggle.addEventListener("change", save);

  // High-resolution touchpads can emit dozens of events per gesture.
  let lastScroll = -Infinity;
  window.wordScore.onInputSound((name) => {
    if (name === "scroll") {
      const now = performance.now();
      if (now - lastScroll < 45) return;
      lastScroll = now;
    }
    play(name);
  });

  return (event) => {
    if (event.levelUp) return play("level");
    if (event.type === "start" || event.type === "reset") return play(event.type);
    if (event.type === "bought" || event.type === "sold") return play("purchase");
    if (event.type === "scored") return play(event.points > 0 ? "score" : "miss");
    if (event.type === "balanced" || event.type === "doom-scrolled" || event.doubled) {
      return play("bonus");
    }
    if (event.type === "word") play(event.valid ? "word" : "miss");
  };
})();
