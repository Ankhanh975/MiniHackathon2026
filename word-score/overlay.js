const SCORED_DISPLAY_MS = 1200;

const elements = Object.fromEntries(
  [
    "score",
    "mini-score",
    "chips",
    "multiplier",
    "message",
    "pause-bar",
    "chest-list",
    "reveal",
    "items",
    "popups",
    "minimize",
    "close",
  ].map((id) => [id, document.getElementById(id)]),
);
const PANEL_WIDTH = 300;
const MINIMIZED_WIDTH = 190;
const SELL_CONFIRM_MS = 3000;
let minimized = false;
let newRoundTimer;
let pauseAnimation;
const chestRows = new Map();
let shownItems;

function show(id, value) {
  const text = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  elements[id].textContent = text;
  if (id === "score") {
    elements["mini-score"].textContent = text;
  } else {
    elements[id].classList.toggle("long", text.length > 4);
  }
}

function bump(id) {
  elements[id].animate(
    [{ transform: "scale(1.18) rotate(-2deg)" }, { transform: "none" }],
    { duration: 220, easing: "ease-out" },
  );
}

function showRound({ chips, multiplier, fireLevel }) {
  clearTimeout(newRoundTimer);
  newRoundTimer = undefined;
  setFire(fireLevel);
  show("chips", chips);
  show("multiplier", multiplier);
}

function restartPauseBar(pauseMs) {
  pauseAnimation?.cancel();
  pauseAnimation = elements["pause-bar"].animate(
    [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }],
    { duration: pauseMs },
  );
}

function create(tag, className, text = "") {
  const element = document.createElement(tag);
  element.className = className;
  element.textContent = text;
  if (tag === "button") {
    element.type = "button";
  }
  return element;
}

const formatted = (points) => points.toLocaleString("en-US");
const tierName = (tier) => tier[0].toUpperCase() + tier.slice(1);

function createChestRow({ id, name }) {
  const row = create("div", `row ${id}`);
  const icon = create("div", "chest");
  const odds = create("div", "description");
  const button = create("button", "buy");
  button.addEventListener("click", () => window.wordScore.openChest(id));
  row.append(icon, create("div", "name", name), button, odds);
  elements["chest-list"].append(row);
  return { icon, odds, button };
}

function showChests(chests) {
  for (const chest of chests) {
    if (!chestRows.has(chest.id)) {
      chestRows.set(chest.id, createChestRow(chest));
    }
    const { odds, button } = chestRows.get(chest.id);
    odds.textContent = chest.odds
      ? Object.entries(chest.odds)
          .map(([tier, chance]) => `${tierName(tier)} ${chance}%`)
          .join(" · ")
      : `You own every ${chest.id} item`;
    button.textContent = chest.odds ? formatted(chest.price) : "Sold out";
    button.disabled = !chest.canBuy;
    button.setAttribute(
      "aria-label",
      chest.odds ? `Open ${chest.name} for ${formatted(chest.price)} points` : `${chest.name}, sold out`,
    );
  }
}

function revealItem({ chest, item }) {
  elements.reveal.className = item.tier;
  elements.reveal.textContent = `${tierName(item.tier)}: ${item.name}!`;
  elements.reveal.animate(
    [{ transform: "scale(0.4)", opacity: 0 }, { transform: "scale(1.15)" }, { transform: "none" }],
    { duration: 450, easing: "ease-out" },
  );
  chestRows.get(chest).icon.animate(
    [0, -14, 12, -8, 6, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })),
    { duration: 400 },
  );
}

// The first click asks, so an item is never sold by accident.
function createSellButton({ id, name, sellPrice }) {
  const label = `Sell ${formatted(sellPrice)}`;
  const button = create("button", "sell", label);
  button.setAttribute("aria-label", `Sell ${name} for ${formatted(sellPrice)} points`);
  let asking = false;
  button.addEventListener("click", () => {
    if (asking) {
      window.wordScore.sell(id);
      return;
    }
    asking = true;
    button.textContent = "Sure?";
    button.classList.add("asking");
    setTimeout(() => {
      asking = false;
      button.textContent = label;
      button.classList.remove("asking");
    }, SELL_CONFIRM_MS);
  });
  return button;
}

function showItems(items) {
  const ids = items.map(({ id }) => id).join();
  if (ids === shownItems) {
    return;
  }
  shownItems = ids;
  const rows = items.map((item) => {
    const row = create("div", `row ${item.tier}`);
    row.title = item.reason;
    const name = create("div", "name", item.name);
    name.append(create("span", "tier", tierName(item.tier)));
    row.append(name, createSellButton(item), create("div", "description", item.description));
    return row;
  });
  elements.items.replaceChildren(
    ...(rows.length ? rows : [create("div", "empty", "No items yet. Open a chest in the shop.")]),
  );
}

// Makes the window exactly as big as the panel.
function fitWindow() {
  const main = document.querySelector("main");
  window.wordScore.resize({
    width: minimized ? MINIMIZED_WIDTH : PANEL_WIDTH,
    // The margins and the shadow under the panel.
    height: main.offsetHeight + 12,
  });
}
new ResizeObserver(fitWindow).observe(document.querySelector("main"));

// Shop and Items open and close on their own and stay that way after a restart.
for (const button of document.querySelectorAll(".section-button")) {
  const id = button.getAttribute("aria-controls");
  const setOpen = (open) => {
    document.getElementById(id).hidden = !open;
    button.setAttribute("aria-expanded", open);
  };
  setOpen(localStorage.getItem(`${id}-open`) === "true");
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") !== "true";
    setOpen(open);
    localStorage.setItem(`${id}-open`, open);
  });
}

elements.minimize.addEventListener("click", () => {
  minimized = !minimized;
  document.body.classList.toggle("minimized", minimized);
  const label = minimized ? "Open panel" : "Minimize";
  elements.minimize.textContent = minimized ? "+" : "\u2212";
  elements.minimize.title = label;
  elements.minimize.setAttribute("aria-label", label);
  fitWindow();
});

elements.close.addEventListener("click", () => window.wordScore.close());

window.wordScore.getPopups().then((popups) => {
  for (const { id, label, on } of popups) {
    const row = document.createElement("label");
    row.className = "switch";
    const input = document.createElement("input");
    input.type = "checkbox";
    input.setAttribute("role", "switch");
    input.checked = on;
    input.addEventListener("change", () => window.wordScore.setPopup(id, input.checked));
    row.append(label, input);
    elements.popups.append(row);
  }
});

const tabs = [...document.querySelectorAll("[role=tab]")];
for (const tab of tabs) {
  tab.addEventListener("click", () => {
    for (const other of tabs) {
      const selected = other === tab;
      other.setAttribute("aria-selected", selected);
      document.getElementById(other.getAttribute("aria-controls")).hidden = !selected;
    }
  });
}

window.wordScore.onGameEvent((event) => {
  playGameSound(event);
  if (event.type === "typing") {
    restartPauseBar(event.pauseMs);
    return;
  }

  showChests(event.shop.chests);
  showItems(event.shop.items);
  if (event.type === "bought") {
    revealItem(event);
  }

  // Buying and selling leave the round on screen alone.
  if (["points", "bought", "sold"].includes(event.type)) {
    show("score", event.score);
    bump("score");
    return;
  }

  if (event.type === "scored") {
    // Leave the finished round on screen for a moment before clearing it.
    elements.message.textContent = `+${event.points.toLocaleString("en-US")}`;
    // Stuntman adds its chips at this moment.
    const chipsBefore = elements.chips.textContent;
    show("chips", event.finalChips);
    if (elements.chips.textContent !== chipsBefore) {
      bump("chips");
    }
    show("score", event.score);
    bump("score");
    newRoundTimer = setTimeout(() => {
      showRound(event);
      elements.message.textContent = "";
    }, SCORED_DISPLAY_MS);
    return;
  }

  const multiplierBefore = elements.multiplier.textContent;
  showRound(event);
  show("score", event.score);
  if (event.type === "word") {
    elements.message.textContent = `${event.doubled ? "Double! " : ""}+${event.points} chips`;
    bump("chips");
    if (elements.multiplier.textContent !== multiplierBefore) {
      bump("multiplier");
    }
    restartPauseBar(event.pauseMs);
  } else if (event.type === "doom-scrolled") {
    // The pause keeps running, so its bar does too.
    elements.message.textContent = `Doom scroll! +${event.points}`;
    bump("multiplier");
  } else if (event.type === "balanced") {
    elements.message.textContent = "Balanced!";
    bump("chips");
    bump("multiplier");
    restartPauseBar(event.pauseMs);
  } else {
    elements.message.textContent = "";
    pauseAnimation?.cancel();
  }
});
