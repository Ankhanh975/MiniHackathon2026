const { contextBridge, ipcRenderer } = require("electron");

function subscribe(channel, callback) {
  const listener = (_event, value) => callback(value);
  ipcRenderer.on(channel, listener);
  return () => ipcRenderer.removeListener(channel, listener);
}

contextBridge.exposeInMainWorld("overlay", {
  onMouseClickCelebration: (callback) => subscribe("mouse-click-celebration", callback),
  onKeyboardActivity: (callback) => subscribe("keyboard-activity", callback),
});
