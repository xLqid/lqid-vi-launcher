const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vi', {
  lang: (l) => ipcRenderer.send('lang', l),
  win: { min: () => ipcRenderer.send('win:min'), max: () => ipcRenderer.send('win:max'), close: () => ipcRenderer.send('win:close'), progress: (v) => ipcRenderer.send('win:progress', v) },
  cfg: { load: () => ipcRenderer.invoke('cfg:load'), save: (c) => ipcRenderer.invoke('cfg:save', c) },
  sys: {
    hags: () => ipcRenderer.invoke('sys:hags'),
    check: (c) => ipcRenderer.invoke('sys:check', c),
    graphics: () => ipcRenderer.send('sys:graphics'),
    logs: (dir) => ipcRenderer.send('sys:logs', dir),
    folder: (p) => ipcRenderer.send('sys:folder', p),
    pick: (kind, current) => ipcRenderer.invoke('dlg:pick', { kind, current }),
    image: (p) => ipcRenderer.invoke('img:load', p),
    importImage: (p) => ipcRenderer.invoke('img:import', p),
  },
  menu: { read: (d) => ipcRenderer.invoke('menu:read', d), write: (dir, values) => ipcRenderer.invoke('menu:write', { dir, values }), reset: (d) => ipcRenderer.invoke('menu:reset', d) },
  inst: { check: (d) => ipcRenderer.invoke('inst:check', d), run: (d, gameExe) => ipcRenderer.invoke('inst:run', d, gameExe), zip: (d) => ipcRenderer.invoke('inst:zip', d) },
  game: { play: (c) => ipcRenderer.invoke('game:play', c), stop: () => ipcRenderer.invoke('game:stop') },
  self: { check: () => ipcRenderer.invoke('self:check'), install: () => ipcRenderer.invoke('self:install'), page: () => ipcRenderer.invoke('self:page') },
  upd: { check: (dir) => ipcRenderer.invoke('upd:check', dir), run: (dir) => ipcRenderer.invoke('upd:run', dir), open: (u) => ipcRenderer.send('sys:open', u), history: (dir) => ipcRenderer.invoke('upd:history', dir), rollback: (dir) => ipcRenderer.invoke('upd:rollback', dir) },
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
