const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, value) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("overlay", {
  onTargetAppChanged: (callback) => subscribe("target-app-changed", callback),
  onDrawingModeChanged: (callback) => subscribe("drawing-mode-changed", callback),
});
