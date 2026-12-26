const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("wordScore", {
  onInputSound: (callback) =>
    ipcRenderer.on("input-sound", (_event, name) => callback(name)),
  onGameEvent: (callback) =>
    ipcRenderer.on("game-event", (_event, gameEvent) => callback(gameEvent)),
  openChest: () => ipcRenderer.send("open-chest"),
  sell: (id) => ipcRenderer.send("sell", id),
  resize: (size) => ipcRenderer.send("resize", size),
  close: () => ipcRenderer.send("close"),
  getPopups: () => ipcRenderer.invoke("get-popups"),
  getAutoChest: () => ipcRenderer.invoke("get-auto-chest"),
  setAutoChest: (on) => ipcRenderer.send("set-auto-chest", on),
  resetEverything: () => ipcRenderer.invoke("reset-everything"),
  setPopup: (id, on) => ipcRenderer.send("set-popup", id, on),
});
