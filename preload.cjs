require("@smartspectra/node-sdk/preload");
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("cameraKey", () =>
  ipcRenderer.invoke("camera-key"),
);
