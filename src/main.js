const { app, BrowserWindow, screen } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { getClickCelebration } = require("./click-celebration");
const {
  getActivityReward,
  getReachedXpMilestones,
  getScrollReward,
  getTypingReward,
} = require("./progression");

const TYPING_REWARD_BATCH_MS = 150;

let overlayWindow;
let activeWindowBounds;
let activeWindowId;
let inputRecorder;
let inputRecorderOutput = "";
const lastActivityRewardAt = new Map();
let pendingTypingKeyPresses = 0;
let pendingTypingPosition;
let typingRewardTimer;
let pendingScrollCount = 0;
let pendingScrollPosition;
let pendingScrollDirection;
let scrollRewardTimer;
let shuttingDown = false;
let totalXp = 0;

function createOverlayWindow() {
  overlayWindow = new BrowserWindow({
    x: 0,
    y: 0,
    width: 1,
    height: 1,
    frame: false,
    transparent: true,
    backgroundColor: "#00000000",
    hasShadow: false,
    resizable: false,
    movable: false,
    focusable: false,
    skipTaskbar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  overlayWindow.setAlwaysOnTop(true);
  overlayWindow.setIgnoreMouseEvents(true);
}

function hasValidBounds(bounds) {
  return (
    Number.isFinite(bounds.x) &&
    Number.isFinite(bounds.y) &&
    Number.isFinite(bounds.width) &&
    Number.isFinite(bounds.height) &&
    bounds.width > 0 &&
    bounds.height > 0
  );
}

async function startTrackingActiveWindow() {
  const { activeWindow } = await import("get-windows");

  async function updateOverlay() {
    try {
      const target = await activeWindow();
      const targetBounds = target && (target.bounds || target.contentBounds);

      if (
        !target ||
        !target.owner ||
        !Number.isFinite(target.id) ||
        !Number.isFinite(target.owner.processId) ||
        target.owner.processId === process.pid ||
        !hasValidBounds(targetBounds)
      ) {
        flushTypingReward();
        flushScrollReward();
        activeWindowBounds = undefined;
        overlayWindow.hide();
        return;
      }

      const dipBounds = screen.screenToDipRect(null, targetBounds);
      const bounds = {
        x: Math.round(dipBounds.x),
        y: Math.round(dipBounds.y),
        width: Math.round(dipBounds.width),
        height: Math.round(dipBounds.height),
      };

      if (!hasValidBounds(bounds)) {
        flushTypingReward();
        flushScrollReward();
        activeWindowBounds = undefined;
        overlayWindow.hide();
        return;
      }

      const switchedWindows =
        activeWindowId !== undefined && activeWindowId !== target.id;
      if (switchedWindows) {
        flushTypingReward();
        flushScrollReward();
      }
      overlayWindow.setBounds(bounds);
      activeWindowBounds = bounds;
      activeWindowId = target.id;
      if (!overlayWindow.isVisible()) {
        overlayWindow.showInactive();
      }
      if (switchedWindows) {
        handleActivityReward("window_switch");
      }
    } catch (error) {
      console.error("Unable to update the active window overlay:", error);
    } finally {
      setTimeout(updateOverlay, 250);
    }
  }

  updateOverlay();
}

function handleMouseClick(event) {
  const celebration = getClickCelebration(event);
  if (!celebration || !activeWindowBounds || !overlayWindow.isVisible()) {
    return;
  }

  const point = screen.screenToDipPoint({
    x: celebration.x,
    y: celebration.y,
  });
  if (
    point.x < activeWindowBounds.x ||
    point.y < activeWindowBounds.y ||
    point.x >= activeWindowBounds.x + activeWindowBounds.width ||
    point.y >= activeWindowBounds.y + activeWindowBounds.height
  ) {
    return;
  }

  overlayWindow.webContents.send("mouse-click-celebration", {
    type: celebration.type,
    clicks: celebration.clicks,
    xp: celebration.xp,
    x: point.x - activeWindowBounds.x,
    y: point.y - activeWindowBounds.y,
  });
  if (celebration.xp > 0) {
    recordXpReward(celebration.xp);
  }
}

function handleActivityReward(activityType, event) {
  const reward = getActivityReward(activityType);
  if (!reward || !activeWindowBounds || !overlayWindow.isVisible()) {
    return;
  }

  const position =
    activityType === "window_switch"
      ? { x: activeWindowBounds.width / 2, y: activeWindowBounds.height / 2 }
      : getActivityPosition(event);
  if (!position) {
    return;
  }

  if (activityType === "scroll") {
    pendingScrollCount += 1;
    pendingScrollPosition = position;
    pendingScrollDirection = event.direction;
    if (!scrollRewardTimer) {
      scrollRewardTimer = setTimeout(
        flushScrollReward,
        reward.cooldownMs,
      );
    }
    return;
  }

  const now = Date.now();
  const lastRewardAt = lastActivityRewardAt.get(activityType);
  if (lastRewardAt !== undefined && now - lastRewardAt < reward.cooldownMs) {
    return;
  }

  lastActivityRewardAt.set(activityType, now);
  overlayWindow.webContents.send("activity-reward", {
    type: reward.type,
    label: reward.label,
    xp: reward.xp,
    x: position.x,
    y: position.y,
    ...(activityType === "scroll" ? { direction: event.direction } : {}),
  });
  recordXpReward(reward.xp);
}

function flushScrollReward() {
  if (scrollRewardTimer) {
    clearTimeout(scrollRewardTimer);
    scrollRewardTimer = undefined;
  }
  if (pendingScrollCount === 0) {
    return;
  }

  const scrollCount = pendingScrollCount;
  const position = pendingScrollPosition;
  const direction = pendingScrollDirection;
  pendingScrollCount = 0;
  pendingScrollPosition = undefined;
  pendingScrollDirection = undefined;

  const reward = getScrollReward(scrollCount, position, direction);
  if (!reward || !activeWindowBounds || !overlayWindow.isVisible()) {
    return;
  }

  overlayWindow.webContents.send("activity-reward", reward);
  recordXpReward(reward.xp);
}

function recordXpReward(xp) {
  const previousXp = totalXp;
  totalXp += xp;

  for (const milestone of getReachedXpMilestones(previousXp, totalXp)) {
    overlayWindow.webContents.send("activity-reward", {
      type: "milestone",
      label: "LEVEL UP!",
      level: milestone.level,
      xp: milestone.xp,
      x: activeWindowBounds.width / 2,
      y: activeWindowBounds.height / 2,
    });
  }
}

function getActivityPosition(event) {
  if (
    !event ||
    !Number.isFinite(event.x) ||
    !Number.isFinite(event.y) ||
    !activeWindowBounds
  ) {
    return undefined;
  }

  const point = screen.screenToDipPoint({ x: event.x, y: event.y });
  if (
    point.x < activeWindowBounds.x ||
    point.y < activeWindowBounds.y ||
    point.x >= activeWindowBounds.x + activeWindowBounds.width ||
    point.y >= activeWindowBounds.y + activeWindowBounds.height
  ) {
    return undefined;
  }

  return {
    x: point.x - activeWindowBounds.x,
    y: point.y - activeWindowBounds.y,
  };
}

function handleTypingActivity(event) {
  const reward = getActivityReward("key_press");
  const position = getActivityPosition(event);
  if (!reward || !position || !overlayWindow.isVisible()) {
    return;
  }

  pendingTypingKeyPresses += 1;
  pendingTypingPosition = position;
  if (!typingRewardTimer) {
    typingRewardTimer = setTimeout(flushTypingReward, TYPING_REWARD_BATCH_MS);
  }
}

function flushTypingReward() {
  if (typingRewardTimer) {
    clearTimeout(typingRewardTimer);
    typingRewardTimer = undefined;
  }
  if (pendingTypingKeyPresses === 0) {
    return;
  }

  const keyPresses = pendingTypingKeyPresses;
  const position = pendingTypingPosition;
  pendingTypingKeyPresses = 0;
  pendingTypingPosition = undefined;

  const reward = getTypingReward(keyPresses, position);
  if (!reward || !activeWindowBounds || !overlayWindow.isVisible()) {
    return;
  }

  overlayWindow.webContents.send("activity-reward", reward);
  recordXpReward(reward.xp);
}

function handleInputRecorderEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    console.error("Python input recorder emitted an invalid event.");
    return;
  }

  if (event.type === "click") {
    handleMouseClick(event);
    return;
  }

  if (event.type === "key_press") {
    handleTypingActivity(event);
    return;
  }

  if (event.type === "hotkey") {
    handleActivityReward("hotkey", event);
    return;
  }

  if (event.type === "scroll") {
    handleActivityReward("scroll", event);
    return;
  }

  console.error("Python input recorder emitted an unknown event:", event.type);
}

function startInputRecorder() {
  if (process.platform !== "win32") {
    throw new Error("Global input recording requires Windows and pywin32.");
  }

  const scriptPath = path.join(__dirname, "input_recorder.py");
  inputRecorder = spawn(process.env.PYTHON || "python", [scriptPath], {
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });
  inputRecorder.stdout.setEncoding("utf8");
  inputRecorder.stdout.on("data", (chunk) => {
    inputRecorderOutput += chunk;
    let newlineIndex = inputRecorderOutput.indexOf("\n");
    while (newlineIndex !== -1) {
      const line = inputRecorderOutput.slice(0, newlineIndex).trim();
      inputRecorderOutput = inputRecorderOutput.slice(newlineIndex + 1);
      if (line) {
        let event;
        try {
          event = JSON.parse(line);
        } catch (error) {
          console.error("Unable to parse Python input recorder output:", error);
        }
        if (event !== undefined) {
          handleInputRecorderEvent(event);
        }
      }
      newlineIndex = inputRecorderOutput.indexOf("\n");
    }
  });
  inputRecorder.stderr.setEncoding("utf8");
  inputRecorder.stderr.on("data", (chunk) => {
    console.error("Python input recorder:", chunk.trim());
  });
  inputRecorder.on("error", (error) => {
    console.error("Unable to start the Python input recorder:", error);
    app.quit();
  });
  inputRecorder.on("close", (code, signal) => {
    inputRecorder = undefined;
    if (inputRecorderOutput.trim()) {
      console.error("Python input recorder exited with incomplete output.");
      inputRecorderOutput = "";
    }
    if (!shuttingDown) {
      console.error(
        `Python input recorder exited unexpectedly (code ${code}, signal ${signal}).`,
      );
      app.quit();
    }
  });
}

app.whenReady().then(() => {
  createOverlayWindow();
  return overlayWindow.loadFile(path.join(__dirname, "index.html"));
}).then(() => {
  startInputRecorder();
  return startTrackingActiveWindow();
}).catch((error) => {
  console.error("Unable to start the app overlay:", error);
  app.quit();
});

app.on("will-quit", () => {
  shuttingDown = true;
  if (inputRecorder) {
    inputRecorder.kill();
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
