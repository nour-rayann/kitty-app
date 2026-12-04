const { app, BrowserWindow, screen, ipcMain, Tray, Menu, nativeImage, Notification, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { PS, SH } = require('./activity');

app.setAppUserModelId('com.studykitty.app');
if (!app.requestSingleInstanceLock()) { app.quit(); }

let win = null, tray = null, helper = null, appIcon = null, lastTray = null;
const ICON = path.join(__dirname, 'build', 'icon.png');
const dataFile = () => path.join(app.getPath('userData'), 'kitty-data.json');

function workArea() { return screen.getPrimaryDisplay().workArea; }
function fit() { if (win && !win.isDestroyed()) win.setBounds(workArea()); }

function createWindow() {
  const wa = workArea();
  win = new BrowserWindow({
    ...wa,
    transparent: true, frame: false, hasShadow: false, resizable: false, movable: false,
    maximizable: false, fullscreenable: false, skipTaskbar: true, alwaysOnTop: true,
    backgroundColor: '#00000000', show: false, title: 'Kitty', icon: ICON,
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false },
  });
  win.setAlwaysOnTop(true, 'floating');
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.setIgnoreMouseEvents(true, { forward: true });
  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  win.once('ready-to-show', () => { fit(); win.showInactive(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('file://')) { e.preventDefault(); if (/^https:\/\//.test(url)) shell.openExternal(url); } });
  win.on('closed', () => { win = null; });
}

/* ---------- tray ---------- */
function trayImage() {
  const img = appIcon || nativeImage.createFromPath(ICON);
  return img.isEmpty() ? img : img.resize({ width: process.platform === 'darwin' ? 18 : 32, height: process.platform === 'darwin' ? 18 : 32 });
}
function buildItems(items) {
  return (items || []).map(it => {
    const o = { label: it.label, type: it.type, checked: it.checked, enabled: it.enabled };
    if (it.submenu) o.submenu = buildItems(it.submenu);
    if (it.id) o.click = () => win && win.webContents.send('menu-click', it.id);
    Object.keys(o).forEach(k => o[k] === undefined && delete o[k]);
    return o;
  });
}
function appItems() {
  return [
    { type: 'separator' },
    { label: 'Show Kitty', click: () => { if (win) win.showInactive(); } },
    { label: 'Start Kitty when I log in', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: m => app.setLoginItemSettings({ openAtLogin: m.checked }) },
    { label: 'Quit Kitty', click: () => app.quit() },
  ];
}
function setTray(t) {
  if (t) lastTray = t;
  if (!tray) {
    tray = new Tray(trayImage());
    tray.on('click', () => tray.popUpContextMenu());
  }
  tray.setToolTip((lastTray && lastTray.toolTip) || 'Kitty');
  tray.setContextMenu(Menu.buildFromTemplate([...buildItems(lastTray && lastTray.menu), ...appItems()]));
}

/* ---------- activity helper ---------- */
function startActivity() {
  if (helper) return;
  let cp;
  if (process.platform === 'win32') {
    const enc = Buffer.from(PS, 'utf16le').toString('base64');
    cp = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-EncodedCommand', enc], { windowsHide: true });
  } else if (process.platform === 'darwin') {
    cp = spawn('/bin/sh', ['-c', SH]);
  } else return;
  helper = cp;
  cp.stdout.setEncoding('utf8');
  cp.stdout.on('data', s => { if (win) win.webContents.send('activity', s); });
  cp.on('error', () => { if (helper === cp) helper = null; });
  cp.on('exit', c => { if (helper === cp) helper = null; if (win) win.webContents.send('activity-exit', c); });
}
function stopActivity() { if (helper) { try { helper.kill(); } catch (_) {} helper = null; } }

/* ---------- IPC ---------- */
ipcMain.handle('fill', () => { fit(); return win ? win.getBounds() : workArea(); });
ipcMain.handle('bounds', () => (win ? win.getBounds() : workArea()));
ipcMain.handle('cursor', () => screen.getCursorScreenPoint());
ipcMain.on('ignore', (_e, v) => { if (win) win.setIgnoreMouseEvents(!!v, { forward: true }); });
ipcMain.on('show', () => { if (win) win.showInactive(); });
ipcMain.on('hide', () => { if (win) win.hide(); });
ipcMain.on('notify', (_e, body) => { if (Notification.isSupported()) new Notification({ title: 'Kitty', body: String(body), icon: appIcon || ICON, silent: true }).show(); });
ipcMain.on('set-icon', (_e, url) => {
  if (typeof url !== 'string' || !url.startsWith('data:image/png;base64,')) return;
  const img = nativeImage.createFromDataURL(url);
  if (img.isEmpty()) return;
  appIcon = img;
  if (win) win.setIcon(img);
  if (tray) tray.setImage(trayImage());
});
ipcMain.handle('tray', (_e, t) => { setTray(t); return true; });
ipcMain.on('tray-remove', () => { if (tray) { tray.destroy(); tray = null; } });
ipcMain.handle('popup', (_e, t) => new Promise(res => {
  if (!win) return res();
  Menu.buildFromTemplate([...buildItems(t), ...appItems()]).popup({ window: win, callback: () => res() });
}));
ipcMain.handle('load', () => { try { return JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch (_) { return null; } });
ipcMain.handle('save', (_e, d) => {
  try {
    const f = dataFile(), tmp = f + '.tmp';
    fs.mkdirSync(path.dirname(f), { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(d));
    fs.renameSync(tmp, f);
    return true;
  } catch (_) { return false; }
});
ipcMain.on('activity-start', startActivity);
ipcMain.on('activity-stop', stopActivity);

/* ---------- app lifecycle ---------- */
app.on('second-instance', () => { if (win) win.showInactive(); });
app.whenReady().then(() => {
  createWindow();
  setTray(null);
  screen.on('display-metrics-changed', fit);
  screen.on('display-added', fit);
  screen.on('display-removed', fit);
});
app.on('before-quit', stopActivity);
app.on('window-all-closed', () => app.quit());
