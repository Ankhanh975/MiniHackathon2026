const { app, BrowserWindow, screen } = require("electron");
const { spawn } = require("node:child_process");
const path = require("node:path");
const { getClickCelebration } = require("./click-celebration");
const { getVirtualDesktopBounds } = require("./desktop-bounds");
const {
  getActivityReward,
  getReachedLevel,
  getScrollReward,
} = require("./progression");
const { getPythonPath } = require("./python-path");
const { useSaveFolder } = require("./save-folder");
const { startWordPanel, playInputSound } = require("../word-score/panel");

// Before anything reads or saves data.
useSaveFolder(app);

let overlayWindow;
let overlayBounds;
let activeWindowId;
let inputRecorder;
let inputRecorderOutput = "";
const lastActivityRewardAt = new Map();
let pendingScrollCount = 0;
let pendingScrollPosition;
let pendingScrollDirection;
let scrollRewardTimer;
let shuttingDown = false;
let scoreGame;
let popupSettings;

function createOverlayWindow() {
  overlayBounds = getVirtualDesktopBounds(screen.getAllDisplays());
  overlayWindow = new BrowserWindow({
    ...overlayBounds,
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

function updateOverlayBounds() {
  overlayBounds = getVirtualDesktopBounds(screen.getAllDisplays());
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.setBounds(overlayBounds);
  }
}

async function startTrackingWindowSwitches() {
  const { activeWindow } = await import("get-windows");

  async function checkActiveWindow() {
    try {
      const target = await activeWindow();
      if (
        !target ||
        !target.owner ||
        !Number.isFinite(target.id) ||
        !Number.isFinite(target.owner.processId) ||
        target.owner.processId === process.pid
      ) {
        flushScrollReward();
        activeWindowId = undefined;
        return;
      }

      const switchedWindows =
        activeWindowId !== undefined && activeWindowId !== target.id;
      if (switchedWindows) {
        flushScrollReward();
      }
      activeWindowId = target.id;
      if (switchedWindows) {
        scoreGame.activity("windowSwitch");
        handleActivityReward("window_switch");
      }
    } catch (error) {
      console.error("Unable to detect the active window:", error);
    } finally {
      setTimeout(checkActiveWindow, 250);
    }
  }

  checkActiveWindow();
}

// The switches in the shop hide pop-ups. Their points still count.
function showPopup(channel, celebration) {
  if (popupSettings.shows(celebration.type)) {
    overlayWindow.webContents.send(channel, celebration);
  }
}

function handleMouseClick(event) {
  const celebration = getClickCelebration(event);
  if (!celebration || !overlayBounds || !overlayWindow.isVisible()) {
    return;
  }

  const position = getOverlayPosition({
    x: celebration.x,
    y: celebration.y,
  });
  if (!position) {
    return;
  }

  showPopup("mouse-click-celebration", {
    type: celebration.type,
    clicks: celebration.clicks,
    points: celebration.points,
    x: position.x,
    y: position.y,
  });
  playInputSound(celebration.type);
  if (celebration.points > 0) {
    scoreGame.addPoints(celebration.points);
  }
}

function handleActivityReward(activityType, event) {
  const reward = getActivityReward(activityType);
  if (!reward || !overlayBounds || !overlayWindow.isVisible()) {
    return;
  }

  const position =
    activityType === "window_switch"
      ? { x: overlayBounds.width / 2, y: overlayBounds.height / 2 }
      : getOverlayPosition(event);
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
  playInputSound(activityType);
  showPopup("activity-reward", {
    type: reward.type,
    label: reward.label,
    points: reward.points,
    x: position.x,
    y: position.y,
  });
  scoreGame.addPoints(reward.points);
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
  if (!reward || !overlayBounds || !overlayWindow.isVisible()) {
    return;
  }

  showPopup("activity-reward", reward);
  scoreGame.addPoints(reward.points);
}

function celebrateLevel(previousScore, nextScore) {
  const reached = getReachedLevel(previousScore, nextScore);
  if (!reached) {
    return;
  }

  showPopup("activity-reward", {
    type: "milestone",
    label: "LEVEL UP!",
    level: reached.level,
    points: reached.points,
    x: overlayBounds.width / 2,
    y: overlayBounds.height / 2,
  });
}

function getOverlayPosition(event) {
  if (
    !event ||
    !Number.isFinite(event.x) ||
    !Number.isFinite(event.y) ||
    !overlayBounds
  ) {
    return undefined;
  }

  const point = screen.screenToDipPoint({ x: event.x, y: event.y });
  if (
    point.x < overlayBounds.x ||
    point.y < overlayBounds.y ||
    point.x >= overlayBounds.x + overlayBounds.width ||
    point.y >= overlayBounds.y + overlayBounds.height
  ) {
    return undefined;
  }

  return {
    x: point.x - overlayBounds.x,
    y: point.y - overlayBounds.y,
  };
}

function handleInputRecorderEvent(event) {
  if (!event || typeof event !== "object" || Array.isArray(event)) {
    console.error("Python input recorder emitted an invalid event.");
    return;
  }

  if (event.type === "other_click") {
    playInputSound("click");
    return;
  }

  if (event.type === "click") {
    handleMouseClick(event);
    return;
  }

  if (event.type === "hotkey") {
    scoreGame.activity("hotkey");
    handleActivityReward("hotkey", event);
    return;
  }

  if (event.type === "scroll") {
    playInputSound("scroll");
    scoreGame.activity("scroll");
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
  inputRecorder = spawn(getPythonPath(), [scriptPath], {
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

async function start() {
  await app.whenReady();
  createOverlayWindow();
  await overlayWindow.loadFile(path.join(__dirname, "index.html"));
  overlayWindow.showInactive();
  screen.on("display-added", updateOverlayBounds);
  screen.on("display-removed", updateOverlayBounds);
  screen.on("display-metrics-changed", updateOverlayBounds);
  ({ game: scoreGame, popups: popupSettings } = await startWordPanel({
    onScoreRaised: celebrateLevel,
  }));
  startInputRecorder();
  await startTrackingWindowSwitches();
}

// A second copy would count everything twice.
if (app.requestSingleInstanceLock()) {
  start().catch((error) => {
    console.error("Unable to start the app overlay:", error);
    app.quit();
  });
} else {
  app.quit();
}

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
