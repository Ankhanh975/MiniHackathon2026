// Play only in the panel so multiple displays never double the sound.
const playGameSound = (() => {
  const toggle = document.getElementById("sound-enabled");
  const volume = document.getElementById("volume");
  const clips = new Map();
  for (const name of ["word", "bonus", "score", "purchase", "level"]) {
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
    if (!clip.volume) return;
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

  let lastWord = -Infinity;
  return (event) => {
    if (event.levelUp) return play("level");
    if (event.type === "bought") return play("purchase");
    if (event.type === "scored" && event.points > 0) return play("score");
    if (event.type === "balanced" || event.type === "doom-scrolled" || event.doubled) {
      return play("bonus");
    }
    if (event.type === "word" && event.valid && performance.now() - lastWord >= 120) {
      lastWord = performance.now();
      play("word");
    }
  };
})();
