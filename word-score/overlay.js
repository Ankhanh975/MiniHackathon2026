const SCORED_DISPLAY_MS = 1200;

const elements = Object.fromEntries(
  [
    "score",
    "mini-score",
    "chips",
    "multiplier",
    "message",
    "pause-bar",
    "odds",
    "open-chest",
    "item-count",
    "items",
    "item-details",
    "auto-chest",
    "popups",
    "reset",
    "minimize",
    "close",
  ].map((id) => [id, document.getElementById(id)]),
);
const PANEL_WIDTH = 300;
const MINIMIZED_WIDTH = 190;
const CONFIRM_MS = 3000;
let minimized = false;
let newRoundTimer;
let pauseAnimation;
const TIERS = ["legendary", "rare", "common"];
let shownItems;
let selectedItem;
// The shop as it was before the chest, until the chest shows what was inside.
let chestOpening = false;
let latestShop;

// Big numbers become 1.23M, so that they fit.
function shortNumber(value, limit) {
  return value.toLocaleString("en-US", {
    notation: value >= limit ? "compact" : "standard",
    maximumFractionDigits: 2,
  });
}

function show(id, value) {
  const text = shortNumber(value, id === "score" ? 1e9 : 1e5);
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

// Rounded, but never 0% for something that can happen.
const percent = (chance) => `${Math.max(1, Math.round(chance * 100))}%`;

function showShop({ price, odds, canOpen, items, itemCount }) {
  elements.odds.replaceChildren(
    ...Object.entries(odds).map(([tier, chance]) =>
      create("span", `odds ${tier}`, `${tierName(tier)} ${percent(chance)}`),
    ),
  );
  const button = elements["open-chest"];
  button.textContent = shortNumber(price, 1e6);
  button.disabled = !canOpen;
  button.setAttribute("aria-label", `Open a chest for ${formatted(price)} points`);
  elements["item-count"].textContent = `${items.length} / ${itemCount}`;
  showItems(items);
}
elements["open-chest"].addEventListener("click", () => window.wordScore.openChest());

// Announces what worked and lights up its sprite.
function showWorked(worked = []) {
  for (const { id } of worked) {
    document.getElementById(`item-${id}`)?.animate(
      [{ transform: "scale(1.35)", filter: "brightness(1.8)" }, { transform: "none", filter: "none" }],
      { duration: 350, easing: "ease-out" },
    );
  }
}

// The rarest item that worked, without those that work on almost every word.
function announcement(worked) {
  const loud = worked.filter(({ quiet }) => !quiet);
  loud.sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  return loud.length ? `${loud[0].name}!` : undefined;
}

// The first click asks, so nothing is sold or reset by accident.
function createConfirmButton(className, label, question, onConfirm) {
  const button = create("button", className, label);
  let timer;
  const stopAsking = () => {
    clearTimeout(timer);
    timer = undefined;
    button.textContent = label;
    button.classList.remove("asking");
  };
  button.addEventListener("click", () => {
    if (timer) {
      stopAsking();
      onConfirm();
      return;
    }
    button.textContent = question;
    button.classList.add("asking");
    timer = setTimeout(stopAsking, CONFIRM_MS);
  });
  return button;
}

function createSellButton({ id, name, sellPrice }) {
  const button = createConfirmButton("sell", `Sell ${formatted(sellPrice)}`, "Sure?", () =>
    window.wordScore.sell(id),
  );
  button.setAttribute("aria-label", `Sell ${name} for ${formatted(sellPrice)} points`);
  return button;
}

// A grid of sprites, rarest first. The details of the selected one are below it.
function showItems(items) {
  if (!items.some(({ id }) => id === selectedItem)) {
    selectedItem = undefined;
  }
  const state = [selectedItem, ...items.map(({ id, count }) => `${id} ${count}`)].join();
  if (state === shownItems) {
    return;
  }
  shownItems = state;
  const sorted = [...items].sort((a, b) => TIERS.indexOf(a.tier) - TIERS.indexOf(b.tier));
  selectedItem ??= sorted[0]?.id;
  elements.items.replaceChildren(
    ...sorted.map((item) => {
      const button = create("button", `item ${item.tier}`);
      button.append(createSprite(item.id));
      if (item.count > 1) {
        button.append(create("span", "count", `×${shortNumber(item.count, 1000)}`));
      }
      button.id = `item-${item.id}`;
      button.title = item.name;
      button.setAttribute("aria-label", item.count > 1 ? `${item.name}, ${item.count} copies` : item.name);
      button.setAttribute("aria-pressed", item.id === selectedItem);
      button.addEventListener("click", () => {
        selectedItem = item.id;
        showItems(items);
      });
      return button;
    }),
  );
  const item = items.find(({ id }) => id === selectedItem);
  if (!item) {
    elements["item-details"].replaceChildren(
      create("div", "empty", "No items yet. Open a chest in the shop."),
    );
    return;
  }
  const row = create("div", `row ${item.tier}`);
  const name = create("div", "name", item.name);
  const copies = item.count > 1 ? ` ×${formatted(item.count)}` : "";
  name.append(create("span", "tier", tierName(item.tier) + copies));
  row.append(
    createSprite(item.id),
    name,
    createSellButton(item),
    create("div", "description", item.description),
  );
  elements["item-details"].replaceChildren(row);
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

function showPopupSwitches(popups) {
  elements.popups.replaceChildren();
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
}
window.wordScore.getPopups().then(showPopupSwitches);

window.wordScore.getAutoChest().then((on) => {
  elements["auto-chest"].checked = on;
});
elements["auto-chest"].addEventListener("change", ({ target }) =>
  window.wordScore.setAutoChest(target.checked),
);

function resetSound() {
  const toggle = document.getElementById("sound-enabled");
  const volume = document.getElementById("volume");
  toggle.checked = toggle.defaultChecked;
  volume.value = volume.defaultValue;
  toggle.dispatchEvent(new Event("change")); // Applies and saves both.
}

elements.reset.append(
  createConfirmButton("", "Reset everything", "Sure? Click to reset", async () => {
    resetSound();
    showPopupSwitches(await window.wordScore.resetEverything());
    elements["auto-chest"].checked = false;
  }),
);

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

  latestShop = event.shop;
  if (event.type === "bought") {
    chestOpening = true;
    openChestScene(event.item, event.flashing, () => {
      chestOpening = false;
      selectedItem = event.item.id;
      showShop(latestShop);
    });
  }
  if (!chestOpening) {
    showShop(latestShop);
  }
  showWorked(event.worked);

  // Buying and selling leave the round on screen alone.
  if (["points", "bought", "sold"].includes(event.type)) {
    show("score", event.score);
    bump("score");
    return;
  }

  if (event.type === "scored") {
    // Leave the finished round on screen for a moment before clearing it.
    elements.message.textContent = `+${shortNumber(event.points, 1e9)}`;
    // Items such as Stuntman work at this moment.
    for (const [id, value] of [
      ["chips", event.finalChips],
      ["multiplier", event.finalMultiplier],
    ]) {
      const before = elements[id].textContent;
      show(id, value);
      if (elements[id].textContent !== before) {
        bump(id);
      }
    }
    show("score", event.score);
    bump("score");
    newRoundTimer = setTimeout(() => {
      showRound(event);
      elements.message.textContent = "";
    }, SCORED_DISPLAY_MS);
    return;
  }

  const chipsBefore = elements.chips.textContent;
  const multiplierBefore = elements.multiplier.textContent;
  showRound(event);
  show("score", event.score);
  if (event.type === "word") {
    elements.message.textContent =
      announcement(event.worked) ?? `+${shortNumber(event.points, 1e5)} chips`;
    bump("chips");
    if (elements.multiplier.textContent !== multiplierBefore) {
      bump("multiplier");
    }
    restartPauseBar(event.pauseMs);
  } else if (event.type === "bonus") {
    const text = announcement(event.worked);
    if (text) {
      elements.message.textContent = text;
    }
    if (elements.chips.textContent !== chipsBefore) {
      bump("chips");
    }
    if (elements.multiplier.textContent !== multiplierBefore) {
      bump("multiplier");
    }
    if (event.pauseRestarted) {
      restartPauseBar(event.pauseMs);
    }
  } else {
    elements.message.textContent = "";
    pauseAnimation?.cancel();
  }
});
