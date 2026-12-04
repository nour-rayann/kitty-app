const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('kittyHost', {
  platform: process.platform,
  fill: () => ipcRenderer.invoke('fill'),
  bounds: () => ipcRenderer.invoke('bounds'),
  cursor: () => ipcRenderer.invoke('cursor'),
  ignore: v => ipcRenderer.send('ignore', !!v),
  show: () => ipcRenderer.send('show'),
  hide: () => ipcRenderer.send('hide'),
  notify: body => ipcRenderer.send('notify', String(body).slice(0, 300)),
  setIcon: url => ipcRenderer.send('set-icon', String(url)),
  tray: t => ipcRenderer.invoke('tray', t),
  trayRemove: () => ipcRenderer.send('tray-remove'),
  popup: t => ipcRenderer.invoke('popup', t),
  load: () => ipcRenderer.invoke('load'),
  save: d => ipcRenderer.invoke('save', d),
  activityStart: () => ipcRenderer.send('activity-start'),
  activityStop: () => ipcRenderer.send('activity-stop'),
  onActivity: f => ipcRenderer.on('activity', (_e, s) => f(s)),
  onActivityExit: f => ipcRenderer.on('activity-exit', (_e, c) => f(c)),
  onMenu: f => ipcRenderer.on('menu-click', (_e, id) => f(id)),
});
