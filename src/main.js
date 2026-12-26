const { app, BrowserWindow, globalShortcut } = require("electron");
const path = require("node:path");

let overlayWindow;
let drawingMode = false;
let activeAppId;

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

function getAppId(windowInfo) {
  const owner = windowInfo.owner;
  const id = owner.path || owner.bundleId || owner.name || String(owner.processId);
  return process.platform === "win32" ? id.toLowerCase() : id;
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

async function startTrackingActiveApp() {
  const { activeWindow } = await import("get-windows");

  async function updateOverlay() {
    try {
      const target = await activeWindow();
      const targetBounds = target && (target.contentBounds || target.bounds);

      if (
        !target ||
        !target.owner ||
        target.owner.processId === process.pid ||
        !hasValidBounds(targetBounds)
      ) {
        activeAppId = undefined;
        overlayWindow.hide();
        return;
      }

      const appId = getAppId(target);
      const bounds = {
        x: Math.round(targetBounds.x),
        y: Math.round(targetBounds.y),
        width: Math.round(targetBounds.width),
        height: Math.round(targetBounds.height),
      };

      overlayWindow.setBounds(bounds);
      if (!overlayWindow.isVisible()) {
        overlayWindow.showInactive();
      }

      if (appId !== activeAppId) {
        activeAppId = appId;
        overlayWindow.webContents.send("target-app-changed", {
          appId,
          appName: target.owner.name,
        });
      }
    } catch (error) {
      console.error("Unable to update the active app overlay:", error);
    } finally {
      setTimeout(updateOverlay, 250);
    }
  }

  updateOverlay();
}

function toggleDrawingMode() {
  drawingMode = !drawingMode;
  overlayWindow.setIgnoreMouseEvents(!drawingMode);
  overlayWindow.webContents.send("drawing-mode-changed", drawingMode);
}

app.whenReady().then(() => {
  createOverlayWindow();
  return overlayWindow.loadFile(path.join(__dirname, "index.html"));
}).then(() => {
  if (!globalShortcut.register("CommandOrControl+Shift+Space", toggleDrawingMode)) {
    console.error("Unable to register Ctrl+Shift+Space for drawing mode.");
  }

  return startTrackingActiveApp();
}).catch((error) => {
  console.error("Unable to start the app overlay:", error);
  app.quit();
});

app.on("will-quit", () => {
  globalShortcut.unregisterAll();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});
