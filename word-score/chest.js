// The treasure chest opening: it shakes, the lid flies open, items flash past
// and slow down, and the item appears. Rarer items get a bigger show.
// A click skips to the item, and another click closes it.
const openChestScene = (() => {
  const SHAKE_MS = 900;
  // The time each item is shown while they flash past.
  const FLASHES_MS = [
    ...Array(12).fill(60), ...Array(6).fill(85), 110, 135, 165, 200, 240, 290,
  ];
  const ROLL_MS = FLASHES_MS.reduce((sum, ms) => sum + ms, 0);
  const SHOW_MS = { common: 2200, rare: 3000, legendary: 4500 };
  const CONFETTI = { common: 16, rare: 45, legendary: 110 };
  const CONFETTI_COLORS = ["#ffc845", "#2d82eb", "#e6464b", "#5a50d6", "#35d08a", "#ffffff"];

  const scene = document.getElementById("chest-scene");
  const [chest, prize, name, tier, description, hint] = [
    "big-chest", "prize", "prize-name", "prize-tier", "prize-description", "chest-hint",
  ].map((id) => document.getElementById(id));
  let timers = [];
  let step = "closed"; // closed, rolling or revealed
  let item;
  let whenRevealed;

  function later(ms, action) {
    timers.push(setTimeout(action, ms));
  }

  function clearTimers() {
    timers.forEach(clearTimeout);
    timers = [];
  }

  function shakeChest() {
    const shakes = Array.from({ length: 19 }, (_, i) => {
      const force = (i / 18) * 9;
      const side = i % 2 ? 1 : -1;
      return { transform: `translate(${side * force * 0.5}px, ${-force}px) rotate(${side * force}deg)` };
    });
    chest.animate([...shakes, { transform: "none" }], { duration: SHAKE_MS });
  }

  function flash(ids, index) {
    if (index === FLASHES_MS.length) {
      reveal();
      return;
    }
    prize.replaceChildren(createSprite(ids[Math.floor(Math.random() * ids.length)]));
    prize.animate(
      [{ transform: "translateY(30px) scale(0.5)", opacity: 0.3 }, { transform: "none", opacity: 1 }],
      { duration: Math.min(FLASHES_MS[index], 120), easing: "ease-out" },
    );
    chestSound.tick(index / FLASHES_MS.length);
    later(FLASHES_MS[index], () => flash(ids, index + 1));
  }

  function throwConfetti(count) {
    const { left, top, width } = scene.getBoundingClientRect();
    const from = prize.getBoundingClientRect();
    const x = from.left + from.width / 2 - left;
    const y = from.top + from.height / 2 - top;
    for (let i = 0; i < count; i += 1) {
      const piece = document.createElement("span");
      piece.className = "confetti";
      piece.style.left = `${x}px`;
      piece.style.top = `${y}px`;
      piece.style.background = CONFETTI_COLORS[i % CONFETTI_COLORS.length];
      scene.append(piece);
      const angle = Math.random() * Math.PI * 2;
      const distance = width * (0.2 + Math.random() * 0.45);
      const sideways = Math.cos(angle) * distance;
      const up = Math.sin(angle) * distance - 40;
      const turn = Math.random() * 900;
      piece.animate(
        [
          { transform: "none", opacity: 1, easing: "ease-out" },
          { transform: `translate(${sideways}px, ${up}px) rotate(${turn}deg)`, opacity: 1, offset: 0.35, easing: "ease-in" },
          { transform: `translate(${sideways * 1.2}px, ${up + 260}px) rotate(${turn * 2}deg)`, opacity: 0 },
        ],
        { duration: 1300 + Math.random() * 900 },
      ).onfinish = () => piece.remove();
    }
  }

  function reveal() {
    clearTimers();
    step = "revealed";
    chestSound.stopTune();
    chestSound.reveal(item.tier);
    scene.className = `open revealed ${item.tier}`;
    prize.replaceChildren(createSprite(item.id));
    name.textContent = item.name;
    tier.textContent = item.count > 1 ? `${item.tier} · copy ${item.count}` : `New ${item.tier}`;
    description.textContent = item.description;
    hint.textContent = "Click to close";
    const size = { common: 1.3, rare: 1.7, legendary: 2.3 }[item.tier];
    prize.animate(
      [{ transform: "scale(0.2) rotate(-25deg)" }, { transform: `scale(${size}) rotate(8deg)`, offset: 0.5 }, { transform: "none" }],
      { duration: 550, easing: "ease-out" },
    );
    if (item.tier === "legendary") {
      const jolts = [0, 7, -6, 5, -4, 3, -2, 0].map((x, i) => ({
        transform: `translate(${x}px, ${i % 2 ? 3 : -3}px)`,
      }));
      scene.animate([...jolts, { transform: "none" }], { duration: 500 });
    }
    throwConfetti(CONFETTI[item.tier]);
    whenRevealed();
    later(SHOW_MS[item.tier], close);
  }

  function close() {
    clearTimers();
    step = "closed";
    scene.hidden = true;
    scene.querySelectorAll(".confetti").forEach((piece) => piece.remove());
  }

  scene.addEventListener("click", () => {
    if (step === "rolling") {
      reveal();
    } else {
      close();
    }
  });

  return (newItem, ids, onReveal) => {
    if (step === "rolling") {
      reveal();
    }
    close();
    item = newItem;
    whenRevealed = onReveal;
    step = "rolling";
    scene.className = "";
    scene.hidden = false;
    prize.textContent = "";
    name.textContent = "";
    tier.textContent = "";
    description.textContent = "";
    hint.textContent = "Click to skip";
    chestSound.startTune((SHAKE_MS + ROLL_MS) / 1000);
    shakeChest();
    later(SHAKE_MS, () => {
      scene.classList.add("open");
      chestSound.pop();
      flash(ids, 0);
    });
  };
})();
