// Isolated UI test host. No native SDK, API key, permissions or IPC.
const { app, BrowserWindow } = require("electron");
app.whenReady().then(() => {
  const win = new BrowserWindow({ width: 1240, height: 820 });
  win.webContents.session.setPermissionRequestHandler((_, __, answer) =>
    answer(false),
  );
  win.loadURL("about:blank");
});
