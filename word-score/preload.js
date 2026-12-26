const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("wordScore", {
  onInputSound: (callback) =>
    ipcRenderer.on("input-sound", (_event, name) => callback(name)),
  onGameEvent: (callback) =>
    ipcRenderer.on("game-event", (_event, gameEvent) => callback(gameEvent)),
  openChest: (id) => ipcRenderer.send("open-chest", id),
  sell: (id) => ipcRenderer.send("sell", id),
  resize: (size) => ipcRenderer.send("resize", size),
  close: () => ipcRenderer.send("close"),
  getPopups: () => ipcRenderer.invoke("get-popups"),
  setPopup: (id, on) => ipcRenderer.send("set-popup", id, on),
});
