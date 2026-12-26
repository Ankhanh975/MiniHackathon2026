const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("wordScore", {
  onInputSound: (callback) =>
    ipcRenderer.on("input-sound", (_event, name) => callback(name)),
  onGameEvent: (callback) =>
    ipcRenderer.on("game-event", (_event, gameEvent) => callback(gameEvent)),
  buy: (id) => ipcRenderer.send("buy", id),
  resize: (view) => ipcRenderer.send("resize", view),
  close: () => ipcRenderer.send("close"),
  getPopups: () => ipcRenderer.invoke("get-popups"),
  setPopup: (id, on) => ipcRenderer.send("set-popup", id, on),
});
