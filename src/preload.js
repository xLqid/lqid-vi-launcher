const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vi', {
  lang: (l) => ipcRenderer.send('lang', l),
  win: { min: () => ipcRenderer.send('win:min'), max: () => ipcRenderer.send('win:max'), close: () => ipcRenderer.send('win:close'), progress: (v) => ipcRenderer.send('win:progress', v) },
  cfg: { load: () => ipcRenderer.invoke('cfg:load'), save: (c) => ipcRenderer.invoke('cfg:save', c) },
  sys: {
    hags: () => ipcRenderer.invoke('sys:hags'),
    check: (c) => ipcRenderer.invoke('sys:check', c),
    graphics: () => ipcRenderer.send('sys:graphics'),
    logs: (p, dir) => ipcRenderer.send('sys:logs', p, dir),
    folder: (p) => ipcRenderer.send('sys:folder', p),
    pick: (kind, current) => ipcRenderer.invoke('dlg:pick', { kind, current }),
    image: (p) => ipcRenderer.invoke('img:load', p),
    importImage: (p) => ipcRenderer.invoke('img:import', p),
  },
  menu: { read: (p, d) => ipcRenderer.invoke('menu:read', p, d), write: (p, dir, values) => ipcRenderer.invoke('menu:write', { p, dir, values }), reset: (p, d) => ipcRenderer.invoke('menu:reset', p, d) },
  inst: { check: (p, d, c) => ipcRenderer.invoke('inst:check', p, d, c), run: (p, d, c) => ipcRenderer.invoke('inst:run', p, d, c), zip: (p, d) => ipcRenderer.invoke('inst:zip', p, d) },
  game: { play: (c) => ipcRenderer.invoke('game:play', c), stop: () => ipcRenderer.invoke('game:stop') },
  self: { check: () => ipcRenderer.invoke('self:check'), install: () => ipcRenderer.invoke('self:install'), page: () => ipcRenderer.invoke('self:page') },
  nr: { status: (d) => ipcRenderer.invoke('nr:status', d), install: (d) => ipcRenderer.invoke('nr:install', d) },
  vodka: { leftovers: (d) => ipcRenderer.invoke('vodka:leftovers', d), remove: (d) => ipcRenderer.invoke('vodka:remove', d) },
  saves: { sync: (d) => ipcRenderer.invoke('saves:sync', d), backups: () => ipcRenderer.invoke('saves:backups'), restore: (d, n) => ipcRenderer.invoke('saves:restore', d, n), openBak: () => ipcRenderer.send('saves:openBak') },
  mods: { list: (d) => ipcRenderer.invoke('mods:list', d), check: (d) => ipcRenderer.invoke('mods:check', d), install: (d, id) => ipcRenderer.invoke('mods:install', d, id), toggle: (d, id, on) => ipcRenderer.invoke('mods:toggle', d, id, on), remove: (d, id) => ipcRenderer.invoke('mods:remove', d, id), open: (d) => ipcRenderer.send('mods:open', d) },
  upd: { check: (p, dir) => ipcRenderer.invoke('upd:check', p, dir), run: (p, dir) => ipcRenderer.invoke('upd:run', p, dir), open: (u) => ipcRenderer.send('sys:open', u), history: (p, dir) => ipcRenderer.invoke('upd:history', p, dir), rollback: (p, dir) => ipcRenderer.invoke('upd:rollback', p, dir), testSource: (u) => ipcRenderer.invoke('src:test', u) },
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
