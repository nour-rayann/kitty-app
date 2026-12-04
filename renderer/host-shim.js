/* Connects Kitty's page to the desktop app (preload.js exposes window.kittyHost).
   It provides the small API the page expects, backed by Electron. */
(function () {
  const H = window.kittyHost;
  if (!H) return;
  let seq = 0;
  const trayMap = new Map(), popMap = new Map();
  const conv = (items, map) => (items || []).map(it => {
    const o = {};
    for (const k of ['label', 'type', 'checked', 'enabled']) if (it[k] !== undefined) o[k] = it[k];
    if (it.submenu) o.submenu = conv(it.submenu, map);
    if (typeof it.click === 'function') { const id = 'm' + (++seq); map.set(id, it.click); o.id = id; }
    return o;
  });
  H.onMenu(id => { const f = trayMap.get(id) || popMap.get(id); if (f) try { f({}); } catch (e) { console.error(e); } });

  let L = { data: [], exit: [], error: [] };
  H.onActivity(s => L.data.forEach(f => f(s)));
  H.onActivityExit(c => L.exit.forEach(f => f(c, null)));

  const granted = n => Object.fromEntries((n || ['overlay', 'menu-bar', 'full-access', 'notifications', 'shortcuts']).map(k => [k, 'granted']));
  const D = {
    permissions: { state: async () => 'granted', request: async n => granted(n), manage: async () => {} },
    window: {
      getOptions: async () => ({ options: {}, applied: { transparent: true, frame: false, alwaysOnTop: true } }),
      setOptions: async () => ({ applied: 'now', reloading: false, options: {} }),
      place: async () => H.fill(),
      setBounds: async () => H.fill(),
      getBounds: () => H.bounds(),
      setVisibleOnAllWorkspaces: async () => {},
      setIgnoreMouseEvents: async v => H.ignore(!!v),
      show: async () => H.show(),
      hide: async () => H.hide(),
    },
    screen: { getCursorScreenPoint: () => H.cursor() },
    app: { dock: { setIcon: async url => { H.setIcon(url); return { written: true }; }, setBadge: async () => false } },
    tray: {
      set: async o => { trayMap.clear(); return H.tray({ toolTip: o.toolTip || 'Kitty', menu: conv(o.menu, trayMap) }); },
      remove: async () => H.trayRemove(),
    },
    Menu: { popup: async t => { popMap.clear(); return H.popup(conv(t, popMap)); }, setApplicationMenu: async () => {} },
    notification: { show: async ({ body }) => H.notify(body) },
    os: { platform: async () => H.platform, arch: async () => '' },
    childProcess: {
      spawn: () => {
        L = { data: [], exit: [], error: [] };
        H.activityStart();
        return {
          pid: Promise.resolve(null),
          stdout: { on: (e, f) => { if (e === 'data') L.data.push(f); } },
          stderr: { on() {} },
          stdin: { write: async () => {}, end: async () => {} },
          on: (e, f) => { (L[e] || (L[e] = [])).push(f); },
          kill: async () => H.activityStop(),
        };
      },
    },
  };

  const ref = {
    id: 'kitty', path: 'local/kitty',
    set: async d => H.save(d),
    update: async d => H.save(d),
    get: async () => { const d = await H.load(); return { id: 'kitty', exists: !!d, data: () => d || undefined, metadata: { fromCache: false, hasPendingWrites: false } }; },
    onSnapshot: (next, err) => {
      H.load().then(d => next({ id: 'kitty', exists: !!d, data: () => d || undefined, metadata: { fromCache: false, hasPendingWrites: false } }))
        .catch(() => err && err({ code: 'unavailable', message: 'Could not read saved data' }));
      return () => {};
    },
  };
  const db = { doc: () => ref, collection: () => ({ doc: () => ref }) };
  const user = { id: async () => 'local' };

  window.claude = { use: async n => (n === 'desktop' ? D : n === 'db' ? db : n === 'user' ? user : null) };
})();
