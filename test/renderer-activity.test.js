const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("renders activity rewards with their labels and points", () => {
  const rendered = [];
  let activityRewardHandler;
  let mouseClickCelebrationHandler;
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
  const window = {
    innerWidth: 800,
    innerHeight: 600,
    overlay: {
      onMouseClickCelebration(callback) {
        mouseClickCelebrationHandler = callback;
      },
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
    {
      type: "scroll",
      label: "SCROLL COMBO x3",
      points: 6,
      x: 200,
      y: 200,
      direction: "down",
      count: 3,
    },
    { type: "window_switch", label: "WINDOW SWITCH", points: 5, x: 200, y: 200 },
    {
      type: "milestone",
      label: "LEVEL UP!",
      level: 2,
      points: 100,
      x: 400,
      y: 300,
    },
    { type: "hotkey", label: "HOTKEY", points: 5, x: 200, y: 200 },
  ]) {
    activityRewardHandler(reward);
  }
  mouseClickCelebrationHandler({
    type: "click",
    clicks: 1,
    points: 0,
    x: 200,
    y: 200,
  });

  assert.equal(rendered.length, 5);
  assert.deepEqual(
    rendered.map((toast) =>
      toast.className.includes("milestone")
        ? toast.children[1].children[1].textContent
        : toast.children[2].textContent,
    ),
    [
      "SCROLL COMBO x3",
      "WINDOW SWITCH",
      "LEVEL UP!",
      "HOTKEY",
      "CLICK!",
    ],
  );
  assert.deepEqual(
    rendered.map((toast) =>
      toast.className.includes("milestone")
        ? toast.children[1].children[2].textContent
        : toast.children[3]
          ? toast.children[3].textContent
          : undefined,
    ),
    [
      "+6 POINTS",
      "+5 POINTS",
      "LEVEL 2 - 100 POINTS",
      "+5 POINTS",
      undefined,
    ],
  );
  assert.deepEqual(
    rendered.map((toast) => [toast.style.left, toast.style.top]),
    [
      ["200px", "200px"],
      ["200px", "200px"],
      ["0", "0"],
      ["200px", "200px"],
      ["200px", "200px"],
    ],
  );
  assert.equal(rendered[0].className, "celebration scroll combo");
  assert.equal(rendered[0].style.properties["--scroll-shift-x"], "0px");
  assert.equal(rendered[0].style.properties["--scroll-shift-y"], "120px");
  assert.deepEqual(
    rendered[0].children[0].children.map((arrow) => arrow.textContent),
    ["↓", "↓", "↓"],
  );
  assert.equal(rendered[2].className, "celebration milestone");
  assert.equal(rendered[2].children[0].children.length, 6);
  assert.equal(rendered[2].children[0].children[0].children.length, 32);
  assert.equal(
    rendered[2].children[0].children[5].style.properties["--firework-delay"],
    "3250ms",
  );
  assert.equal(rendered[2].children[1].className, "milestone-banner");
  assert.equal(rendered[3].className, "celebration hotkey");
  assert.equal(rendered[3].children.length, 4);
  assert.equal(rendered[4].className, "celebration click");
  assert.equal(rendered[4].children.length, 3);
});