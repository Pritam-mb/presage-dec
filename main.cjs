const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const page = pathToFileURL(path.join(__dirname, "index.html")).href;
const config = path.join(__dirname, ".env");
if (require("node:fs").existsSync(config)) process.loadEnvFile(config);
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 1360,
    height: 900,
    minWidth: 880,
    minHeight: 690,
    backgroundColor: "#fafaf7",
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      preload: path.join(__dirname, "dist/preload.cjs"),
    },
  });
  const wc = win.webContents;
  let available = false;
  try {
    require("@smartspectra/node-sdk/main").bindSmartSpectraIpc(win);
    available = true;
  } catch {
    console.warn("Native runtime unavailable. Keyboard enabled.");
  }
  ipcMain.handle("camera-key", (event) =>
    event.sender === wc && event.senderFrame.url === page && available
      ? (process.env.PRESAGE_API_KEY || "").trim()
      : null,
  );
  wc.setWindowOpenHandler(() => ({ action: "deny" }));
  wc.on("will-navigate", (e) => e.preventDefault());
  wc.session.setPermissionRequestHandler(
    (sender, permission, answer, details) => {
      answer(
        sender === wc &&
          sender.getURL() === page &&
          permission === "media" &&
          details.mediaTypes?.join() === "video",
      );
    },
  );
  win.loadURL(page);
});
app.on("window-all-closed", () => app.quit());
