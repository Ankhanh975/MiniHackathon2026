const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("renders activity rewards with their labels and XP", () => {
  const rendered = [];
  let activityRewardHandler;
  const celebrationLayer = {
    append(toast) {
      rendered.push(toast);
    },
  };
  const document = {
    getElementById() {
      return celebrationLayer;
    },
    createElement() {
      return {
        children: [],
        style: { setProperty() {} },
        append(...children) {
          this.children.push(...children);
        },
        addEventListener() {},
        remove() {},
      };
    },
  };
  const window = {
    innerWidth: 800,
    overlay: {
      onMouseClickCelebration() {},
      onActivityReward(callback) {
        activityRewardHandler = callback;
      },
    },
  };

  const source = fs.readFileSync(
    path.join(__dirname, "..", "src", "renderer.js"),
    "utf8",
  );
  vm.runInNewContext(source, { document, window });

  for (const reward of [
    { type: "typing", label: "TYPING", xp: 1, x: 200, y: 200 },
    { type: "scroll", label: "SCROLL", xp: 2, x: 200, y: 200 },
    { type: "window_switch", label: "WINDOW SWITCH", xp: 5, x: 200, y: 200 },
  ]) {
    activityRewardHandler(reward);
  }

  assert.equal(rendered.length, 3);
  assert.deepEqual(
    rendered.map((toast) => toast.children[2].textContent),
    ["TYPING", "SCROLL", "WINDOW SWITCH"],
  );
  assert.deepEqual(
    rendered.map((toast) => toast.children[3].textContent),
    ["+1 XP", "+2 XP", "+5 XP"],
  );
  assert.deepEqual(
    rendered.map((toast) => [toast.style.left, toast.style.top]),
    [["200px", "200px"], ["200px", "200px"], ["200px", "200px"]],
  );
});