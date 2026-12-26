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
        style: {
          properties: {},
          setProperty(name, value) {
            this.properties[name] = value;
          },
        },
        append(...children) {
          this.children.push(...children);
        },
        addEventListener() {},
        remove() {},
      };
    },
  };
  const randomValues = [0.25, 0.5, 0.75, 0.25];
  const window = {
    innerWidth: 800,
    innerHeight: 600,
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
  const math = Object.create(Math);
  math.random = () => randomValues.shift() ?? 0.5;
  vm.runInNewContext(source, { document, window, Math: math });

  for (const reward of [
    { type: "typing", label: "TYPING", xp: 1, x: 200, y: 200 },
    { type: "typing", label: "TYPING", xp: 1, x: 200, y: 200 },
    {
      type: "scroll",
      label: "SCROLL",
      xp: 2,
      x: 200,
      y: 200,
      direction: "down",
    },
    { type: "window_switch", label: "WINDOW SWITCH", xp: 5, x: 200, y: 200 },
    {
      type: "milestone",
      label: "LEVEL UP!",
      level: 1,
      xp: 100,
      x: 400,
      y: 300,
    },
  ]) {
    activityRewardHandler(reward);
  }

  assert.equal(rendered.length, 5);
  assert.deepEqual(
    rendered.map((toast) => toast.children[2].textContent),
    ["TYPING", "TYPING", "SCROLL", "WINDOW SWITCH", "LEVEL UP!"],
  );
  assert.deepEqual(
    rendered.map((toast) => toast.children[3].textContent),
    ["+1 XP", "+1 XP", "+2 XP", "+5 XP", "LEVEL 1 - 100 XP"],
  );
  assert.deepEqual(
    rendered.map((toast) => [toast.style.left, toast.style.top]),
    [
      ["175px", "200px"],
      ["225px", "175px"],
      ["200px", "200px"],
      ["200px", "200px"],
      ["400px", "300px"],
    ],
  );
  assert.equal(
    rendered[2].style.properties["--flow-transform-4"],
    "translate(calc(-50% + 0px), calc(-100% + 38px))",
  );
  assert.equal(rendered[4].children[0].children.length, 3);
  assert.equal(rendered[4].children[0].children[0].children.length, 18);
});