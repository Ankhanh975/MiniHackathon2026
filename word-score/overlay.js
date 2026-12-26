const SCORED_DISPLAY_MS = 1200;

const elements = Object.fromEntries(
  [
    "score",
    "mini-score",
    "chips",
    "multiplier",
    "message",
    "pause-bar",
    "shop-button",
    "shop",
    "items",
    "popups",
    "minimize",
    "close",
  ].map((id) => [id, document.getElementById(id)]),
);
const view = { shopOpen: false, minimized: false };
let newRoundTimer;
let pauseAnimation;
const itemRows = new Map();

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

function showRound({ chips, multiplier, onFire }) {
  clearTimeout(newRoundTimer);
  newRoundTimer = undefined;
  setFire(onFire);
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

function createItemRow({ id, name, description }) {
  const row = document.createElement("div");
  row.className = "item";
  const title = document.createElement("div");
  title.className = "item-name";
  const text = document.createElement("div");
  text.className = "item-description";
  text.textContent = description;
  const button = document.createElement("button");
  button.type = "button";
  button.addEventListener("click", () => window.wordScore.buy(id));
  row.append(title, button, text);
  elements.items.append(row);
  return { title, button, name };
}

function showShopItems(items) {
  for (const item of items) {
    if (!itemRows.has(item.id)) {
      itemRows.set(item.id, createItemRow(item));
    }
    const { title, button, name } = itemRows.get(item.id);
    const price = item.price.toLocaleString("en-US");
    title.textContent = item.level > 1 ? `${name} ×${item.level}` : name;
    button.textContent = item.soldOut ? "Owned" : price;
    button.disabled = !item.canBuy;
    button.setAttribute(
      "aria-label",
      item.soldOut ? `${name}, owned` : `Buy ${name} for ${price} points`,
    );
  }
}

elements["shop-button"].addEventListener("click", () => {
  const open = !view.shopOpen;
  view.shopOpen = open;
  elements.shop.hidden = !open;
  elements["shop-button"].textContent = open ? "Close shop" : "Shop";
  elements["shop-button"].setAttribute("aria-expanded", open);
  window.wordScore.resize(view);
});

elements.minimize.addEventListener("click", () => {
  view.minimized = !view.minimized;
  document.body.classList.toggle("minimized", view.minimized);
  const label = view.minimized ? "Open panel" : "Minimize";
  elements.minimize.textContent = view.minimized ? "+" : "\u2212";
  elements.minimize.title = label;
  elements.minimize.setAttribute("aria-label", label);
  window.wordScore.resize(view);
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

  showShopItems(event.shop);

  // Buying leaves the round on screen alone.
  if (event.type === "points" || event.type === "bought") {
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
