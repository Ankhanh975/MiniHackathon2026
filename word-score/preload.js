const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("wordScore", {
  onGameEvent: (callback) =>
    ipcRenderer.on("game-event", (_event, gameEvent) => callback(gameEvent)),
  buy: (id) => ipcRenderer.send("buy", id),
  showShop: (open) => ipcRenderer.send("show-shop", open),
});
