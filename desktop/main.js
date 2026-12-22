/* AO Desk desktop shell (Electron) */
const path = require('path');
const { app, BrowserWindow, Menu, shell } = require('electron');

app.setAppUserModelId('ph.deped.aodesk');

const APP_ENTRY = path.join(__dirname, 'app', 'index.html');

function createWindow() {
  const win = new BrowserWindow({
    width: 1360,
    height: 880,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#f4f1e8',
    title: 'AO Desk',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: true
    }
  });

  win.once('ready-to-show', function () { win.show(); });
  win.loadFile(APP_ENTRY);

  /* Keep AO Desk inside the app; open external links in the default browser. */
  win.webContents.setWindowOpenHandler(function (details) {
    if (/^https?:/i.test(details.url)) shell.openExternal(details.url);
    return { action: 'deny' };
  });
  win.webContents.on('will-navigate', function (event, url) {
    if (url.indexOf('file://') === 0) return;
    event.preventDefault();
    if (/^https?:/i.test(url)) shell.openExternal(url);
  });
}

app.whenReady().then(function () {
  Menu.setApplicationMenu(null);
  createWindow();
  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
