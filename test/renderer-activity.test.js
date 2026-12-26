const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");

test("renders activity rewards with their labels and gold amounts", () => {
  const rendered = [];
  let activityRewardHandler;
  let mouseClickCelebrationHandler;
  let currentTime = 10_000;
  let nextTimerId = 0;
  let sessionTimeInterval;
  const timeouts = new Map();
  const celebrationLayer = {
    append(toast) {
      rendered.push(toast);
    },
  };
  const hudElements = new Map(
    ["session-combo", "session-gold", "session-level", "session-time"].map(
      (id) => [id, { textContent: "" }],
    ),
  );
  const document = {
    getElementById(id) {
      return id === "celebrations" ? celebrationLayer : hudElements.get(id);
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
  const math = Object.create(Math);
  math.random = () => randomValues.shift() ?? 0.5;
  vm.runInNewContext(source, {
    document,
    window,
    Math: math,
    Date: { now: () => currentTime },
    setInterval(callback) {
      sessionTimeInterval = callback;
      return 1;
    },
    setTimeout(callback, delay) {
      const timerId = ++nextTimerId;
      timeouts.set(timerId, { callback, delay });
      return timerId;
    },
    clearTimeout(timerId) {
      timeouts.delete(timerId);
    },
  });

  for (const reward of [
    { type: "typing", label: "TYPING", xp: 1, x: 200, y: 200 },
    { type: "typing", label: "TYPING", xp: 1, x: 200, y: 200 },
    {
      type: "scroll",
      label: "SCROLL COMBO x3",
      xp: 6,
      x: 200,
      y: 200,
      direction: "down",
      count: 3,
    },
    { type: "window_switch", label: "WINDOW SWITCH", xp: 5, x: 200, y: 200 },
    {
      type: "milestone",
      label: "LEVEL UP!",
      level: 2,
      xp: 100,
      x: 400,
      y: 300,
    },
    { type: "hotkey", label: "HOTKEY", xp: 5, x: 200, y: 200 },
  ]) {
    activityRewardHandler(reward);
  }
  mouseClickCelebrationHandler({
    type: "click",
    clicks: 1,
    xp: 0,
    x: 200,
    y: 200,
  });

  assert.equal(rendered.length, 7);
  assert.deepEqual(
    rendered.map((toast) =>
      toast.className.includes("milestone")
        ? toast.children[1].children[1].textContent
        : toast.children[2].textContent,
    ),
    [
      "TYPING",
      "TYPING",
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
      "+1 GOLD",
      "+1 GOLD",
      "+6 GOLD",
      "+5 GOLD",
      "LEVEL 2 - 100 GOLD",
      "+5 GOLD",
      undefined,
    ],
  );
  assert.deepEqual(
    rendered.map((toast) => [toast.style.left, toast.style.top]),
    [
      ["175px", "200px"],
      ["225px", "175px"],
      ["200px", "200px"],
      ["200px", "200px"],
      ["0", "0"],
      ["200px", "200px"],
      ["200px", "200px"],
    ],
  );
  assert.equal(rendered[0].className, "celebration typing typing-palette-0");
  assert.equal(rendered[1].className, "celebration typing typing-palette-1");
  assert.equal(rendered[2].className, "celebration scroll combo");
  assert.equal(rendered[2].style.properties["--scroll-shift-x"], "0px");
  assert.equal(rendered[2].style.properties["--scroll-shift-y"], "120px");
  assert.deepEqual(
    rendered[2].children[0].children.map((arrow) => arrow.textContent),
    ["↓", "↓", "↓"],
  );
  assert.equal(rendered[4].className, "celebration milestone");
  assert.equal(rendered[4].children[0].children.length, 6);
  assert.equal(rendered[4].children[0].children[0].children.length, 32);
  assert.equal(
    rendered[4].children[0].children[5].style.properties["--firework-delay"],
    "3250ms",
  );
  assert.equal(rendered[4].children[1].className, "milestone-banner");
  assert.equal(rendered[5].className, "celebration hotkey");
  assert.equal(rendered[5].children.length, 4);
  assert.equal(rendered[6].className, "celebration click");
  assert.equal(rendered[6].children.length, 3);
  assert.equal(hudElements.get("session-gold").textContent, "18");
  assert.equal(hudElements.get("session-level").textContent, "2");
  assert.equal(hudElements.get("session-combo").textContent, "—");
  assert.equal(hudElements.get("session-time").textContent, "00:00");

  mouseClickCelebrationHandler({
    type: "triple",
    clicks: 3,
    xp: 25,
    x: 200,
    y: 200,
  });
  assert.equal(hudElements.get("session-gold").textContent, "43");
  assert.equal(hudElements.get("session-combo").textContent, "x3");
  assert.deepEqual([...timeouts.values()].map(({ delay }) => delay), [1500]);

  currentTime += 65_000;
  sessionTimeInterval();
  assert.equal(hudElements.get("session-time").textContent, "01:05");

  [...timeouts.values()][0].callback();
  assert.equal(hudElements.get("session-combo").textContent, "—");
});