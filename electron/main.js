const { app, BrowserWindow, ipcMain, dialog, shell, nativeTheme } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (require("electron-squirrel-startup")) {
  app.quit();
}

// Force dark mode for the app
nativeTheme.themeSource = "dark";

const isDev = process.env.NODE_ENV === "development";
let mainWindow;
let serverProcess;

// Get the correct icon path based on platform
function getIconPath() {
  if (process.platform === "win32") {
    return path.join(__dirname, "../build/icons/icon.ico");
  } else if (process.platform === "darwin") {
    return path.join(__dirname, "../build/icons/icon.icns");
  }
  return path.join(__dirname, "../build/icons/256x256.png");
}

function createWindow() {
  const windowOptions = {
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    title: "Apex Editor",
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      nodeIntegration: false,
      contextIsolation: true,
      webSecurity: true,
    },
    show: false,
    backgroundColor: "#0a0a0a",
    autoHideMenuBar: true,
    frame: false, // Frameless window for custom title bar
  };

  mainWindow = new BrowserWindow(windowOptions);

  // Remove menu bar for cleaner look (optional - comment out if you want menu)
  mainWindow.setMenuBarVisibility(false);

  // Show window when ready to prevent visual flash
  mainWindow.once("ready-to-show", () => {
    mainWindow.show();
  });

  // Handle external links - open in default browser
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  if (isDev) {
    // In development, load from Next.js dev server
    mainWindow.loadURL("http://localhost:3000");
    mainWindow.webContents.openDevTools();
  } else {
    // In production, load from built Next.js app
    startProductionServer();
  }

  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function startProductionServer() {
  const serverPath = path.join(__dirname, "../.next/standalone/server.js");

  serverProcess = spawn("node", [serverPath], {
    cwd: path.join(__dirname, "../.next/standalone"),
    env: {
      ...process.env,
      PORT: "3000",
      HOSTNAME: "localhost",
    },
  });

  serverProcess.stdout.on("data", (data) => {
    console.log(`Server: ${data}`);
  });

  serverProcess.stderr.on("data", (data) => {
    console.error(`Server Error: ${data}`);
  });

  // Wait for server to start then load the app
  setTimeout(() => {
    mainWindow.loadURL("http://localhost:3000");
  }, 2000);
}

// IPC handlers for native features
ipcMain.handle("open-file-dialog", async (event, options) => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile", "multiSelections"],
    filters: options?.filters || [
      { name: "Media Files", extensions: ["mp4", "webm", "mov", "avi", "mp3", "wav", "png", "jpg", "jpeg", "gif", "webp"] },
      { name: "Video", extensions: ["mp4", "webm", "mov", "avi", "mkv"] },
      { name: "Audio", extensions: ["mp3", "wav", "ogg", "aac", "flac"] },
      { name: "Images", extensions: ["png", "jpg", "jpeg", "gif", "webp", "bmp"] },
      { name: "All Files", extensions: ["*"] },
    ],
  });
  return result;
});

ipcMain.handle("save-file-dialog", async (event, options) => {
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: options?.defaultPath || "video.mp4",
    filters: options?.filters || [
      { name: "Video", extensions: ["mp4", "webm", "mov"] },
    ],
  });
  return result;
});

ipcMain.handle("get-app-path", () => {
  return app.getPath("userData");
});

// Window control handlers
ipcMain.handle("window-minimize", () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle("window-maximize", () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle("window-close", () => {
  if (mainWindow) mainWindow.close();
});

// App lifecycle
app.whenReady().then(() => {
  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on("window-all-closed", () => {
  // Kill the Next.js server process when closing
  if (serverProcess) {
    serverProcess.kill();
  }

  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("before-quit", () => {
  if (serverProcess) {
    serverProcess.kill();
  }
});
