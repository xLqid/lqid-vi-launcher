const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vi', {
  lang: (l) => ipcRenderer.send('lang', l),
  win: { min: () => ipcRenderer.send('win:min'), max: () => ipcRenderer.send('win:max'), close: () => ipcRenderer.send('win:close'), progress: (v) => ipcRenderer.send('win:progress', v) },
  cfg: { load: () => ipcRenderer.invoke('cfg:load'), save: (c) => ipcRenderer.invoke('cfg:save', c) },
  sys: {
    hags: () => ipcRenderer.invoke('sys:hags'),
    mnk: (dir) => ipcRenderer.invoke('sys:mnk', dir),
    fingerprint: (repo) => ipcRenderer.invoke('sys:fingerprint', repo),
    check: (c) => ipcRenderer.invoke('sys:check', c),
    graphics: () => ipcRenderer.send('sys:graphics'),
    logs: () => ipcRenderer.send('sys:logs'),
    folder: (p) => ipcRenderer.send('sys:folder', p),
    pick: (kind, current) => ipcRenderer.invoke('dlg:pick', { kind, current }),
    image: (p) => ipcRenderer.invoke('img:load', p),
    importImage: (p) => ipcRenderer.invoke('img:import', p),
  },
  menu: { read: (d) => ipcRenderer.invoke('menu:read', d), write: (dir, values) => ipcRenderer.invoke('menu:write', { dir, values }), reset: (d) => ipcRenderer.invoke('menu:reset', d) },
  inst: { check: (d) => ipcRenderer.invoke('inst:check', d), run: (d, src, pin) => ipcRenderer.invoke('inst:run', d, src, pin) },
  game: { play: (c) => ipcRenderer.invoke('game:play', c), stop: () => ipcRenderer.invoke('game:stop'), fullscreen: (d) => ipcRenderer.invoke('game:fullscreen', d) },
  self: { check: () => ipcRenderer.invoke('self:check'), install: () => ipcRenderer.invoke('self:install'), page: () => ipcRenderer.invoke('self:page') },
  mandy: { state: (dir) => ipcRenderer.invoke('mandy:state', dir), get: (dir) => ipcRenderer.invoke('mandy:get', dir), build: (dir, gameExe) => ipcRenderer.invoke('mandy:build', dir, gameExe), play: (dir) => ipcRenderer.invoke('mandy:play', dir) },
  upd: { check: (repo, sources) => ipcRenderer.invoke('upd:check', { repo, sources }), run: (repo, branch, source, ff) => ipcRenderer.invoke('upd:run', { repo, branch, source, ff }), scan: (known, repo) => ipcRenderer.invoke('src:scan', known, repo), open: (u) => ipcRenderer.send('sys:open', u), build: (repo) => ipcRenderer.invoke('victory:build', repo), history: (repo) => ipcRenderer.invoke('upd:history', repo), rollback: (repo, full) => ipcRenderer.invoke('upd:rollback', { repo, full }) },
  on: (ch, fn) => ipcRenderer.on(ch, (_e, d) => fn(d)),
});
