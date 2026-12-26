const SCORED_DISPLAY_MS = 1200;

const elements = Object.fromEntries(
  ["score", "chips", "multiplier", "message", "pause-bar", "shop-button", "shop", "items"].map((id) => [
    id,
    document.getElementById(id),
  ]),
);
let newRoundTimer;
let pauseAnimation;
const itemRows = new Map();

function show(id, value) {
  const text = value.toLocaleString("en-US", { maximumFractionDigits: 2 });
  elements[id].textContent = text;
  elements[id].classList.toggle("long", id !== "score" && text.length > 4);
}

function bump(id) {
  elements[id].animate(
    [{ transform: "scale(1.18) rotate(-2deg)" }, { transform: "none" }],
    { duration: 220, easing: "ease-out" },
  );
}

function showRound({ chips, multiplier }) {
  clearTimeout(newRoundTimer);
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
  const open = elements.shop.hidden;
  elements.shop.hidden = !open;
  elements["shop-button"].textContent = open ? "Close shop" : "Shop";
  elements["shop-button"].setAttribute("aria-expanded", open);
  window.wordScore.showShop(open);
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
    elements.message.textContent = `+${event.points} chips`;
    bump("chips");
    if (elements.multiplier.textContent !== multiplierBefore) {
      bump("multiplier");
    }
    restartPauseBar(event.pauseMs);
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
