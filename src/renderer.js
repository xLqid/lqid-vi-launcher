// LQID VI Launcher – Oberfläche
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const OPTIONS = {
  preloadMode: [['auto', '@opt.autoLong'], ['always', '@opt.always'], ['off', '@opt.off']],
  pkgAuto: [['on', '@opt.on'], ['off', '@opt.off']],
  pkgPre: [['off', '@opt.off'], ['on', '@opt.on']],
};
const DARNER_URL = 'https://codefloe.com/TrustNo1/Darner.git';
// Read-only-Kopie von codefloe.com/TrustNo1/Darner auf GTA HUB (das Codefloe-Repo ist seit 03.12.2026 weg).
const DARNER_MIRROR = 'https://git.gtahub.st/github/codefloe.com--TrustNo1--Darner.git';
// Darners eigenes Repo auf GTA HUB (seit 03.12.2026, vom Entwickler selbst).
const DARNER_HOME = 'https://git.gtahub.st/TrustNo1/Darner.git';
// Paket-Projekte (fertige Pakete aus Releases): CNF von GTA HUB, LarpCity (larpcity/larp) von GitHub, GIMZZY.
const PKGUI = {
  cnf: { name: 'CNF', dirKey: 'cnfDir', def: 'C:\\Dev\\CNF', P: 'CNF', repo: 'recklessfish/CNF-Larp', web: 'https://git.gtahub.st/recklessfish/CNF-Larp', kicker: 'CNF · recklessfish' },
  larp: { name: 'LarpCity', dirKey: 'larpDir', def: 'C:\\Dev\\larp', P: 'LARP', repo: 'larpcity/larp', web: 'https://github.com/larpcity/larp', kicker: 'LarpCity · larpcity' },
  gimzzy: { name: 'GIMZZY', dirKey: 'gimzzyDir', def: 'C:\\Dev\\GIMZZY', P: 'GIMZZY', repo: 'GIMZZY larp (via XSEmu)', web: 'https://github.com/zortos293/XSEmu/blob/main/runners/catalog.json', kicker: 'GIMZZY · larp' },
};
const PNAME = { victory: 'Darner', cnf: 'CNF', larp: 'LarpCity', gimzzy: 'GIMZZY' };
// Ordner des gewählten Projekts
const pdir = () => (PKGUI[PROJECT] ? (cfg[PKGUI[PROJECT].dirKey] || PKGUI[PROJECT].def) : cfg.victoryDir);
const tr = (l) => (l.startsWith('@') ? t(l.slice(1)) : l);
const label = (key, v) => tr((OPTIONS[key].find(([k]) => String(k) === String(v)) || [, String(v)])[1]);
const LOC = () => (LANG === 'en' ? 'en-GB' : 'de-DE');

let cfg = {};
let running = false;
let upd = null;            // letztes Prüfergebnis
let askedFor = null;       // für welche Version schon gefragt wurde (diese Sitzung)
let updating = false;
let pendingFp = null;      // Fingerabdruck des laufenden Preloads

// ------------------------------------------------------------ Hilfen
// Meldungen aus dem Hauptprozess nennen „Victory“ – hier mit dem Namen des gewählten Projekts.
function brand(s) {
  s = String(s);
  if (PKGUI[PROJECT]) { const n = PKGUI[PROJECT].name; return s.replace(/Victorys/g, `${n}s`).replace(/Victory(?!-NVIDIA)/g, n); }
  return s.replace(/Victorys/g, 'Darners').replace(/Victory(?!-NVIDIA)/g, 'Darner');
}
function toast(msg, kind = '') {
  msg = brand(msg);
  const t = $('#toast'); t.textContent = msg; t.className = `toast show ${kind}`;
  clearTimeout(toast.h); toast.h = setTimeout(() => (t.className = 'toast'), 3200);
}
function esc(s) { return String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
function fmtDate(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toLocaleDateString(LOC(), { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' ' + d.toLocaleTimeString(LOC(), { hour: '2-digit', minute: '2-digit' });
}
function ago(iso) {
  const m = Math.round((Date.now() - new Date(iso)) / 60000);
  if (m < 60) return t('ago.m', { n: Math.max(1, m) });
  const h = Math.round(m / 60); if (h < 48) return t('ago.h', { n: h });
  return t('ago.d', { n: Math.round(h / 24) });
}
function appendLog(el, line, max = 400) {
  line = brand(line);
  if (el.dataset.fresh !== '0') { el.innerHTML = ''; el.dataset.fresh = '0'; }
  const cls = /error|fehl|failed|panic/i.test(line) ? 'err' : /^▸/.test(line) ? 'hl' : /finished|fertig|aktuell/i.test(line) ? 'ok' : '';
  const div = document.createElement('div'); if (cls) div.className = cls; div.textContent = line;
  el.appendChild(div);
  while (el.childNodes.length > max) el.removeChild(el.firstChild);
  el.scrollTop = el.scrollHeight;
}
const save = () => window.vi.cfg.save(cfg);
const nChanges = (n) => t(n === 1 ? 'upd.n' : 'upd.nn', { n });

// ------------------------------------------------------------ Sprache
function setLang(lang, persist = true) {
  LANG = lang === 'en' ? 'en' : 'de';
  if (persist) { cfg.lang = LANG; save(); }
  window.vi.lang(LANG);
  if (typeof selfInfo !== 'undefined' && selfInfo) { const el = $('#ssSelf'); if (el) el.textContent = selfInfo.available ? t('self.new', { v: selfInfo.current, n: selfInfo.version }) : t('self.ver', { v: selfInfo.current }); }
  applyI18n();
  $$('#langSeg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === LANG));
  buildControls(); renderSettings(); syncControls();
  $('#playLabel').textContent = running ? t('play.stop') : t('play.play');
  if (upd) renderUpdates(); else renderTitleStatus();
  if (pre.active) renderPre();
  if (typeof renderInst === 'function' && $('#isteps')) renderInst();
  if ($('#srcs')) renderSources();
  if (typeof renderProjSrc === 'function' && cfg.victoryDir) renderProjSrc();
}
$$('#langSeg button').forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));

// ------------------------------------------------------------ Fenster & Navigation
$('#wMin').onclick = () => window.vi.win.min();
$('#wMax').onclick = () => window.vi.win.max();
$('#wClose').onclick = () => window.vi.win.close();
function go(page) {
  $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.page === page));
  $$('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
}
$$('.nav-item').forEach((n) => (n.onclick = () => go(n.dataset.page)));

// ------------------------------------------------------------ Einstellungen-Steuerelemente
function buildControls() {
  $$('.seg[data-key]').forEach((seg) => {
    const key = seg.dataset.key;
    seg.innerHTML = '';
    for (const [v, l] of OPTIONS[key]) {
      const b = document.createElement('button');
      b.textContent = tr(l); b.dataset.v = v;
      b.onclick = () => { cfg[key] = typeof v === 'number' ? v : String(v); save(); syncControls(); if (key === 'pkgPre') setTimeout(() => { checkUpdates(true); checkOthers(); }, 500); };
      seg.appendChild(b);
    }
  });
}
function syncControls() {
  $$('.seg[data-key]').forEach((seg) => [...seg.children].forEach((b) => b.classList.toggle('on', String(b.dataset.v) === String(cfg[seg.dataset.key]))));
  syncSettings();
}

// ------------------------------------------------------------ Spiel-Einstellungen (= F1-Menü, victory-settings.txt)
let menu = {};
const mv = (v) => itemValue(findItem(v), menu);
function renderSettings() {
  const root = $('#settingsRoot'); root.innerHTML = '';
  for (const sec of schema()) {
    const card = document.createElement('div');
    card.className = `card set-card${sec.advanced ? ' adv' : ''}`;
    const head = document.createElement('div'); head.className = 'card-head';
    head.innerHTML = `<span class="ch-title">${esc(L(sec.title))}</span>` + (sec.advanced ? '<svg class="chev" viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>' : '');
    if (sec.advanced) head.onclick = () => card.classList.toggle('open');
    card.appendChild(head);
    const body = document.createElement('div'); body.className = sec.advanced ? 'adv-body' : '';
    if (sec.note) { const n = document.createElement('div'); n.className = 'adv-note'; n.textContent = L(sec.note); body.appendChild(n); }
    for (const it of sec.items) {
      const row = document.createElement('div'); row.className = 'row'; row.dataset.v = it.v;
      row.innerHTML = `<div class="rl"><b>${esc(L(it.l))}</b><small>${esc(L(it.h))}</small></div>`;
      if (it.type === 'sw') {
        const sw = document.createElement('div'); sw.className = 'switch';
        sw.onclick = () => setMenu(it.v, mv(it.v) === it.on ? it.off : it.on);
        row.appendChild(sw);
      } else {
        const seg = document.createElement('div'); seg.className = 'seg';
        const idx = it.order || it.o.map((_, i) => i);
        for (const i of idx) {
          const [val, lab] = it.o[i];
          const b = document.createElement('button'); b.textContent = L(lab); b.dataset.val = val;
          b.onclick = () => setMenu(it.v, val);
          seg.appendChild(b);
        }
        row.appendChild(seg);
      }
      body.appendChild(row);
    }
    card.appendChild(body);
    root.appendChild(card);
  }
}
function syncSettings() {
  $$('#settingsRoot .row').forEach((row) => {
    const it = findItem(row.dataset.v); const cur = mv(it.v);
    const sw = row.querySelector('.switch'); if (sw) sw.classList.toggle('on', cur === it.on);
    row.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.val === cur));
    row.classList.toggle('dis', !!(it.dependsOn && !it.dependsOn[1](mv(it.dependsOn[0]))));
  });
  // Startseite
  if (PKGUI[PROJECT]) {
    const P = PKGUI[PROJECT].P;
    const seriesS = mv(`${P}_CONSOLE`) === 'series-s';
    $('#tProfile').textContent = seriesS ? 'Series S' : 'Series X';
    $('#tRes').textContent = PROJECT === 'gimzzy' ? (mv('GIMZZY_RES') || '1920x1080') : 'options.ini';
    $('#tDlss').textContent = t('tile.inGame');
    $('#tFg').textContent = t('tile.inGame');
    $('#tFgType').textContent = 'DLSS / FSR';
    $('#tFps').textContent = PKGUI[PROJECT].P !== 'CNF' ? `${mv(`${PKGUI[PROJECT].P}_FPS`) || '60'} FPS` : 'options.ini';
    $('#heroSub').textContent = [$('#tProfile').textContent, t('tile.cnfHint')].join('  ·  ');
    return;
  }
  const fgX = mv('VICTORY_MENU_FRAMEGEN'), fg = fgX !== '0', dlss = mv('VICTORY_MENU_DLSS'), fps = mv('VICTORY_MENU_FPS');
  const seriesS = mv('VICTORY_MENU_CONSOLE') === 'series-s';
  $('#tProfile').textContent = optLabel('VICTORY_MENU_CONSOLE', mv('VICTORY_MENU_CONSOLE'));
  $('#tRes').textContent = seriesS ? '720p' : optLabel('VICTORY_MENU_RES', mv('VICTORY_MENU_RES'));
  $('#tDlss').textContent = optLabel('VICTORY_MENU_DLSS', dlss);
  $('#tFg').textContent = fg ? optLabel('VICTORY_MENU_FRAMEGEN', fgX) : t('tile.off');
  $('#tFgType').textContent = fg ? optLabel('VICTORY_MENU_FG_TYPE', mv('VICTORY_MENU_FG_TYPE')) : t('tile.disabled');
  $('#tFps').textContent = fps === '1000' ? t('tile.none') : fps;
  $('#heroSub').textContent = [$('#tProfile').textContent, $('#tRes').textContent, dlss === 'off' ? t('hero.noDlss') : `DLSS ${optLabel('VICTORY_MENU_DLSS', dlss)}`, fg ? t('hero.fg', { x: optLabel('VICTORY_MENU_FRAMEGEN', fgX) }) : null].filter(Boolean).join('  ·  ');
}
// Schalter, die sich gegenseitig ausschließen: einer an → der andere aus.
const EXCLUSIVE = { VICTORY_HW_RT: 'VICTORY_BVH_BUILDER', VICTORY_BVH_BUILDER: 'VICTORY_HW_RT' };
async function setMenu(v, value) {
  const write = { [v]: value };
  const other = EXCLUSIVE[v];
  if (other && value === '1' && menu[other] === '1') { write[other] = ''; toast(t('set.exclusive'), 'ok'); }
  Object.assign(menu, write);
  syncSettings();
  await window.vi.menu.write(pdir(), write);
  toast(t('set.saved'), 'ok');
}
async function loadMenu() {
  menu = await window.vi.menu.read(pdir());
  if (PROJECT !== 'victory') { syncSettings(); return; }
  // Einmalig, sobald Victory die offizielle Maus+Tastatur hat: einschalten, die alte Maus-Lösung aus.
  if (!cfg.mnkMig && (await window.vi.sys.mnk(cfg.victoryDir))) {
    await window.vi.menu.write(cfg.victoryDir, { VICTORY_MNK: '1', VICTORY_MOUSE_CAPTURE: '', VICTORY_MOUSE_WARP: '' });
    cfg.mnkMig = 1; save();
    menu = await window.vi.menu.read(cfg.victoryDir);
  }
  syncSettings();
}
$('#btnReset').onclick = async () => {
  if (!confirm(t('set.resetQ'))) return;
  await window.vi.menu.reset(pdir()); await loadMenu(); toast(t('set.resetDone'), 'ok');
};

// Pfade
function bindPaths() {
  $('#inVictory').value = pdir(); $('#inGame').value = cfg.gameExe;
  $('#inVictory').onchange = (e) => { const v = e.target.value.trim(); if (PROJECT === 'victory') cfg.victoryDir = v; else if (PKGUI[PROJECT]) cfg[PKGUI[PROJECT].dirKey] = v; save(); refreshSystem(); loadMenu(); checkUpdates(true); };
  $('#inGame').onchange = (e) => { cfg.gameExe = e.target.value.trim(); save(); refreshSystem(); };
  $('#inBanner').value = cfg.banner || '';
  $('#inBanner').onchange = async (e) => {
    const src = e.target.value.trim();
    // Eigene Kopie im Launcher-Ordner – das Original darf danach weg.
    const kept = src ? await window.vi.sys.importImage(src) : '';
    cfg.banner = kept || src; e.target.value = cfg.banner; save(); applyBanner();
  };
  $('#btnBannerReset').onclick = () => { $('#inBanner').value = ''; cfg.banner = ''; save(); applyBanner(); };
  $$('[data-pick]').forEach((b) => (b.onclick = async () => {
    const inp = $('#' + b.dataset.target);
    const p = await window.vi.sys.pick(b.dataset.pick, inp.value);
    if (p) { inp.value = p; inp.dispatchEvent(new Event('change')); }
  }));
  $$('[data-open]').forEach((b) => (b.onclick = () => window.vi.sys.folder($('#' + b.dataset.open).value)));
}

// Banner-Bild
async function applyBanner() {
  const url = cfg.banner ? await window.vi.sys.image(cfg.banner) : null;
  $('#hero').classList.toggle('custom', !!url);
  $('#heroPhoto').style.backgroundImage = url ? `url("${url}")` : '';
  if (cfg.banner && !url) toast(t('msg.bannerMissing'), 'err');
}

// ------------------------------------------------------------ Systemstatus
async function refreshSystem() {
  const [hags, chk] = await Promise.all([window.vi.sys.hags(), window.vi.sys.check({ ...cfg, project: PROJECT })]);
  const set = (id, ok) => { const r = $(id); r.classList.toggle('ok', ok); r.classList.toggle('bad', !ok); };
  set('#stHags', hags); set('#stDlss', chk.dlssFiles); set('#stBuilt', chk.built); set('#stGame', chk.game);
  return { hags, ...chk };
}

// Titelleiste: Status-Pillen
const latestKey = () => (upd?.ok ? (upd.behind > 0 ? upd.log[0]?.hash : upd.hash) : null);
const isSkipped = () => !!(upd?.ok && upd.behind > 0 && cfg.skippedUpd && cfg.skippedUpd === latestKey());
function renderTitleStatus() {
  const box = $('#tbStatus'); box.innerHTML = '';
  const pill = (cls, text, onclick) => { const p = document.createElement('div'); p.className = `pill ${cls}`; p.innerHTML = `<i></i>${esc(text)}`; if (onclick) p.onclick = onclick; box.appendChild(p); };
  if (running && pre.active && !pre.finished) pill('run', t('pre.pill', { p: pre.total ? Math.floor(((WEIGHT[pre.step] || [0, 0])[0] + (WEIGHT[pre.step] || [0, 0])[1] * Math.min(1, pre.done / pre.total)) * 100) + ' %' : '…' }));
  else if (running) pill('run', t('tb.running'));
  if (updating) pill('warn', t('tb.installing'));
  else if (!upd) pill('', t('tb.searching'));
  else if (!upd.ok) pill('', upd.msg || t('tb.checkFail'));
  else if (upd.behind > 0 && isSkipped()) pill('', t('tb.skipped'), () => go('upd'));
  else if (upd.behind > 0) pill('warn', t('tb.avail', { n: upd.behind }), () => go('upd'));
  else pill('ok', t('tb.current'));
}

// ------------------------------------------------------------ Update-Quellen
const icoOpen = '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
function sourceOrder(P = PROJECT) {
  // Victory heißt jetzt Darner – die einzige Quelle. Zieht Darner um (Commit „… moved to https://…“), folgt der
  // Launcher dorthin (cfg.darnerUrl).
  if (P === 'victory') {
    const list = [];
    const own = cfg.darnerUrl && !/codefloe\.com|codeberg\.org|gtahub\.st/.test(cfg.darnerUrl) ? cfg.darnerUrl : '';
    if (own) list.push({ id: own.replace(/^https:\/\/[^/]+\//, '').replace(/\.git$/, ''), url: own, web: own.replace(/\.git$/, ''), branch: 'main', original: true });
    // Zuerst Darners eigenes Repo auf GTA HUB, dann die alte Codefloe-Kopie dort, dann Codefloe selbst.
    list.push({ id: 'TrustNo1/Darner', home: true, url: DARNER_HOME, web: DARNER_HOME.replace(/\.git$/, ''), branch: 'main', original: true });
    list.push({ id: 'codefloe.com/TrustNo1/Darner', via: 'GTA HUB', mirror: true, url: DARNER_MIRROR, web: DARNER_MIRROR.replace(/\.git$/, ''), branch: 'main', original: true });
    list.push({ id: 'codefloe.com/TrustNo1/Darner', url: DARNER_URL, web: DARNER_URL.replace(/\.git$/, ''), branch: 'main', original: true });
    return list;
  }
  if (PKGUI[P]) { const k = PKGUI[P]; return [{ id: k.repo, pkg: P, url: k.web, web: k.web, branch: 'release', original: true }]; }
  const list = (cfg.sources || []).filter((s) => s.reachable !== false);
  if (!list.length) return [];
  if (!cfg.updSource || cfg.updSource === 'auto') return list;
  const pick = list.find((s) => s.id === cfg.updSource);
  return pick ? [pick, ...list.filter((s) => s !== pick)] : list;
}
function renderSources() {
  const ul = $('#srcs'); ul.innerHTML = '';
  const used = upd?.ok ? upd.source?.id : null;
  const sel = cfg.updSource || 'auto';
  const row = (id, title, metaHtml, tags, web, off) => {
    const li = document.createElement('li');
    li.className = `${sel === id ? 'sel' : ''} ${off ? 'off' : ''}`;
    li.innerHTML = `<span class="radio"></span><div class="main"><div class="name">${title}${tags}</div><div class="meta">${metaHtml}</div></div>` + (web ? `<button class="open" title="${esc(t('src.open'))}">${icoOpen}</button>` : '');
    li.onclick = (e) => {
      if (e.target.closest('.open')) { window.vi.upd.open(web); return; }
      cfg.updSource = id; save(); renderSources(); checkUpdates(true);
    };
    ul.appendChild(li);
  };
  row('auto', esc(t('src.auto')), esc(t('src.autoH')), '', null, false);
  for (const s of cfg.sources || []) {
    const tags = [s.original ? `<span class="tag orig">${t('src.orig')}</span>` : s.pinned ? `<span class="tag orig">${t('src.pin')}</span>` : s.successor ? `<span class="tag succ">${t(s.mirror ? 'src.mirror' : 'src.succ')}</span>` : `<span class="tag">${t('src.fork')}</span>`,
      s.best ? `<span class="tag best">${t('src.best')}</span>` : '', s.id === used ? `<span class="tag used">${t('src.used')}</span>` : '',
      s.lqid ? `<span class="tag">${t('src.lqid')}</span>` : '',
      s.reachable === false ? `<span class="tag down">${t(s.original && s.gone ? 'src.gone' : 'src.down')}</span>` : ''].join('');
    const diff = s.original ? '' : s.pinned ? t('src.pinMeta', { via: s.via, n: s.copies }) : s.successor ? [t('src.origNew', { n: s.origNew || 0 }), t('src.foreign', { n: s.foreign || 0 })].join(' · ') : s.ahead == null ? t('src.unknown')
      : (s.ahead === 0 && s.behind === 0) ? t('src.same')
      : [s.ahead ? t('src.ahead', { n: s.ahead }) : '', s.behind ? t('src.behind', { n: s.behind }) : ''].filter(Boolean).join(' · ');
    const meta = [s.pushed ? t('src.meta', { ago: ago(s.pushed), stars: s.stars ?? 0 }) : '', diff].filter(Boolean).join(' · ');
    row(s.id, esc(s.id), esc(meta), tags, s.web, s.reachable === false);
  }
  $('#srcInfo').textContent = cfg.sourcesAt ? (cfg.sourcesApi === false ? t('src.offlineApi') : cfg.sourcesGone ? t('src.goneInfo', { ago: ago(new Date(cfg.sourcesAt).toISOString()) }) : t('src.when', { ago: ago(new Date(cfg.sourcesAt).toISOString()) })) : '';
}
async function scanSources() {
  return;   // Darner hat nur eine Quelle (Codeberg)
  $('#btnScan').disabled = true; $('#srcInfo').textContent = t('src.scanning');
  try {
    const r = await window.vi.upd.scan(cfg.sources || [], cfg.victoryDir);
    cfg.sources = r.sources; cfg.sourcesAt = r.at; cfg.sourcesApi = r.api; cfg.sourcesGone = !!r.gone; save();
  } catch { /* egal */ }
  $('#btnScan').disabled = false; renderSources();
}
$('#btnScan').onclick = async () => { await scanSources(); checkUpdates(true); };
// Rückfrage im Launcher-Stil
function ask({ kicker, title, text, list, yes, no }) {
  return new Promise((resolve) => {
    $('#askKicker').textContent = kicker; $('#askTitle').textContent = title; $('#askText').textContent = text;
    const ul = $('#askList'); ul.classList.toggle('hidden', !list?.length);
    ul.innerHTML = (list || []).slice(0, 12).map((c) => `<li><span class="h">${esc(c.hash)}</span><span>${esc(c.subject)}</span></li>`).join('');
    $('#askYes').textContent = yes; $('#askNo').textContent = no;
    const m = $('#askModal'); m.classList.remove('hidden');
    $('#askYes').onclick = () => { m.classList.add('hidden'); resolve(true); };
    $('#askNo').onclick = () => { m.classList.add('hidden'); resolve(false); };
  });
}

// ------------------------------------------------------------ Updates
async function checkUpdates(manual = false) {
  if (updating) return;
  $('#btnCheck').disabled = true;
  $('#verState').innerHTML = `<span class="pill">${t('upd.checking')}</span>`;
  upd = null; renderTitleStatus();
  upd = await window.vi.upd.check(pdir(), sourceOrder());
  if (PROJECT === 'victory' && !upd.ok && !/nicht installiert|not installed|git/i.test(upd.msg || '')) upd.msg = t('src.noConnDarner');
  // Darner zieht um: steht in einem Commit „… moved to https://host/owner/repo“, gilt ab jetzt diese Adresse.
  if (PROJECT === 'victory' && upd.ok) {
    const subj = [upd.subject, ...(upd.log || []).map((c) => c.subject)].filter(Boolean);
    const mv = subj.map((x) => /moved to (https:\/\/[\w.-]+\/[\w.-]+\/[\w.-]+?)(?:\.git)?\/?\s*$/.exec(x)).find(Boolean);
    if (mv && `${mv[1]}.git` !== (cfg.darnerUrl || DARNER_URL)) {
      cfg.darnerUrl = `${mv[1]}.git`; save();
      toast(t('src.moved', { url: mv[1] }), 'ok');
      $('#btnCheck').disabled = false;
      return checkUpdates(manual);
    }
  }
  if (PROJECT === 'victory') renderSources();
  renderProjSrc();
  if (upd.ok && upd.fellBack && PROJECT !== 'victory') toast(t('src.fellBack', { id: upd.source.id }), 'err');
  $('#btnCheck').disabled = false;
  renderUpdates();
  renderHistory();
  // Paket-Projekte: neue Versionen von selbst holen (Einstellung „Updates automatisch“), bei GIMZZY auch eine neue Zip
  // aus dem Downloads-Ordner, die du selbst vom Fluxer-Server geladen hast.
  if (PKGUI[PROJECT] && cfg.pkgAuto !== 'off' && !running && !updating) {
    const z = await window.vi.pkg.scanZip(PROJECT, pdir());
    if (z) return autoZip(z);
    if (upd.ok && upd.behind > 0) { toast(t('upd.autoNow', { p: PNAME[PROJECT], v: upd.log[0]?.subject || upd.log[0]?.hash || '' }), 'ok'); return installUpdate(); }
  }
  if (upd.ok && upd.behind > 0) {
    const key = upd.log[0]?.hash;
    if (manual || (askedFor !== key && !isSkipped())) { askedFor = key; if (!running) openDialog(); }
  } else if (manual && upd.ok) toast(t('upd.latest'), 'ok');
  const pb = $(`#projSeg button[data-proj="${PROJECT}"]`); if (pb) pb.classList.toggle('has-upd', !!(upd.ok && upd.behind > 0));
}

function renderUpdates() {
  renderTitleStatus();
  const banner = $('#updBanner'), ver = $('#ssVer');
  if (!upd) return;
  $('#verHash').textContent = upd.hash || '–';
  $('#verInfo').textContent = (upd.date ? `${fmtDate(upd.date)} · ${upd.subject || ''}` : (upd.msg || '')) + (upd.source && !upd.source.original ? `  ·  ${t('src.via', { id: upd.source.id })}` : '');
  if (PROJECT === 'gimzzy') $('#verInfo').textContent += `  ·  ${t('upd.gimzzyNote')}`;
  const list = $('#changes');
  if (!upd.ok) {
    $('#verState').innerHTML = `<span class="pill">${esc(upd.msg)}</span>`;
    $('#btnUpdate').disabled = true; $('#navUpdDot').classList.remove('on');
    banner.className = 'upd-banner current'; $('#updBannerText').textContent = t('upd.failed', { m: upd.msg });
    ver.className = 'ss-ver'; ver.textContent = upd.hash ? t('upd.ver', { h: upd.hash }) : t('upd.verUnknown');
    return;
  }
  if (upd.ok && !upd.ff && upd.behind === 0) upd.behind = 1;
  if (upd.behind > 0) {
    $('#verState').innerHTML = `<span class="pill ${isSkipped() ? '' : 'warn'}"><i></i>${isSkipped() ? t('tb.skipped') : nChanges(upd.behind)}</span>`;
    $('#btnUpdate').disabled = false; $('#navUpdDot').classList.toggle('on', !isSkipped());
    banner.className = 'upd-banner'; $('#updBannerText').textContent = t('upd.avail', { x: nChanges(upd.behind) });
    ver.className = 'ss-ver new'; ver.textContent = t('upd.verNew', { h: upd.hash });
    $('#chgCount').textContent = `${upd.behind}`;
    list.innerHTML = upd.log.map((c) => `<li><span class="h">${esc(c.hash)}</span><span>${esc(c.subject)}</span><span class="d">${ago(c.date)}</span></li>`).join('');
  } else {
    $('#verState').innerHTML = `<span class="pill ok"><i></i>${t('upd.current')}</span>`;
    $('#btnUpdate').disabled = true; $('#navUpdDot').classList.remove('on');
    banner.className = 'upd-banner current'; $('#updBannerText').textContent = t('upd.isCurrent', { h: upd.hash, d: fmtDate(upd.date) });
    ver.className = 'ss-ver ok'; ver.textContent = t('upd.verOk', { h: upd.hash });
    $('#chgCount').textContent = '';
    list.innerHTML = `<li class="muted">${t('upd.none')}</li>`;
  }
}

function openDialog() {
  $('#dlgTitle').textContent = t('dlg.titleN', { x: nChanges(upd.behind) });
  $('#dlgChanges').innerHTML = upd.log.slice(0, 12).map((c) => `<li><span class="h">${esc(c.hash)}</span><span>${esc(c.subject)}</span></li>`).join('')
    + (upd.log.length > 12 ? `<li class="muted">${t('dlg.more', { n: upd.log.length - 12 })}</li>` : '');
  $('#dlgNote').textContent = running ? t('dlg.noteRun') : isSkipped() ? t('upd.skippedNote') : t('dlg.note');
  $('#dlgInstall').disabled = running;
  $('#modal').classList.remove('hidden');
}
$('#dlgLater').onclick = () => $('#modal').classList.add('hidden');
$('#dlgSkip').onclick = () => { cfg.skippedUpd = latestKey(); save(); $('#modal').classList.add('hidden'); renderUpdates(); };

// ------------------------------------------------------------ Frühere Versionen
let prevVersion = null;
async function renderHistory() {
  const list = await window.vi.upd.history(pdir());
  prevVersion = list[0] || null;
  const btn = $('#btnRollback');
  btn.disabled = !prevVersion || updating;
  btn.title = prevVersion ? t('hist.tip', { h: prevVersion.hash, d: fmtDate(prevVersion.date), s: prevVersion.subject }) : t('hist.none');
}
$('#btnRollback').onclick = () => { if (prevVersion) rollback(prevVersion); };
async function rollback(v) {
  if (updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  const ok = await ask({ kicker: t('hist.askKicker'), title: t('hist.askTitle', { h: v.hash }), text: t('hist.askText'), list: [], yes: t('hist.yes', { h: v.hash }), no: t('src.no') });
  if (!ok) return;
  const skip = latestKey();
  go('upd');
  updating = true; renderTitleStatus();
  $('#btnUpdate').disabled = true; $('#btnCheck').disabled = true; $('#btnPlay').disabled = true;
  $('#updPhase').textContent = t('upd.running');
  const log = $('#updLog'); log.dataset.fresh = '1';
  const r = await window.vi.upd.rollback(pdir(), v.full);
  updating = false;
  if (r.ok && skip) { cfg.skippedUpd = skip; save(); }
  $('#updPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  $('#btnPlay').disabled = false;
  await refreshSystem();
  await checkUpdates();
}
$('#dlgInstall').onclick = () => { $('#modal').classList.add('hidden'); installUpdate(); };
$('#updBannerBtn').onclick = () => go('upd');
$('#btnCheck').onclick = () => checkUpdates(true);
$('#btnUpdate').onclick = () => installUpdate();

async function installUpdate() {
  if (!upd?.ok || upd.behind === 0 || updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  // Spiegel ohne deinen installierten Stand: das wäre kein Update, sondern ein Austausch – vorher fragen.
  if (upd.source?.mirror && !upd.ff && cfg.trustedFork !== `${upd.source.url}@${upd.log[0]?.hash || ''}`) {
    const okM = await ask({ kicker: t('src.forkKicker'), title: t('src.mirrorTitle'), text: t('src.mirrorSwitch'), list: upd.log, yes: t('src.yes'), no: t('src.no') });
    if (!okM) return;
    cfg.trustedFork = `${upd.source.url}@${upd.log[0]?.hash || ''}`; save();
  }
  if (upd.source && !upd.source.original && cfg.trustedFork !== `${upd.source.id}@${upd.log[0]?.hash || ''}`) {
    const okFork = await ask({ kicker: t('src.forkKicker'), title: t('src.forkTitle'), text: (upd.source.pinned ? t('src.pinText', { hash: upd.source.pin.slice(0, 8), n: upd.source.copies, via: upd.source.via }) : upd.source.successor ? t('src.succText', { id: upd.source.id, orig: upd.source.origNew || 0, foreign: upd.source.foreign || 0 }) : t('src.forkText', { id: upd.source.id })) + (upd.ff ? '' : t('src.switchText')), list: upd.log, yes: t('src.yes'), no: t('src.no') });
    if (!okFork) return;
    cfg.trustedFork = `${upd.source.id}@${upd.log[0]?.hash || ''}`; save();
  }
  go('upd');
  updating = true; renderTitleStatus();
  $('#btnUpdate').disabled = true; $('#btnCheck').disabled = true; $('#btnPlay').disabled = true;
  $('#updPhase').textContent = t('upd.running');
  const log = $('#updLog'); log.dataset.fresh = '1';
  const r = await window.vi.upd.run(pdir(), upd.branch, upd.source, upd.ff);
  updating = false;
  $('#updPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  $('#btnPlay').disabled = false;
  await refreshSystem();
  checkUpdates();
  if (r.ok) setTimeout(hintAfterUpdate, 3500);
}
$('#btnRebuild').onclick = async () => {
  if (updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  go('upd'); updating = true; renderTitleStatus();
  $('#btnRebuild').disabled = true; $('#btnUpdate').disabled = true; $('#btnCheck').disabled = true; $('#btnPlay').disabled = true;
  $('#updPhase').textContent = t('upd.running');
  const log = $('#updLog'); log.dataset.fresh = '1';
  const r = await window.vi.upd.build(pdir());
  updating = false;
  $('#updPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  $('#btnRebuild').disabled = false; $('#btnCheck').disabled = false; $('#btnPlay').disabled = false;
  await refreshSystem(); renderUpdates();
};
window.vi.on('upd:log', (l) => appendLog($('#updLog'), l));

// ------------------------------------------------------------ Preload-Fortschritt
const pre = { active: false, step: 0, done: 0, total: 0, t0: 0, s0: 0, totals: {} };
const WEIGHT = { 1: [0, 0.4], 2: [0.4, 0.5], 3: [0.9, 0.1] };
const STEPNAME = { 1: 'pre.s1', 2: 'pre.s2', 3: 'pre.s3long' };
const fmtN = (n) => Number(n).toLocaleString(LOC());
function fmtDur(s) { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m ? t('dur.m', { m, s: String(s % 60).padStart(2, '0') }) : t('dur.s', { s }); }
function preStep(step, total) {
  pre.step = step; pre.done = 0; pre.total = total || 0; pre.s0 = Date.now();
  if (step === 1 && !pre.total && cfg.shaderTotal) pre.total = cfg.shaderTotal;
}
function renderPre() {
  const box = $('#prog');
  if (!pre.active) { box.classList.add('hidden'); window.vi.win.progress(-1); return; }
  box.classList.remove('hidden');
  const [base, w] = WEIGHT[pre.step] || [0, 0];
  const frac = pre.total ? Math.min(1, pre.done / pre.total) : 0;
  const overall = pre.finished ? 1 : base + w * frac;
  const indet = !pre.finished && pre.step === 1 && !pre.total;
  $('#progBar').classList.toggle('indet', indet);
  $('#progFill').style.width = `${(overall * 100).toFixed(1)}%`;
  $('#progPct').innerHTML = indet ? `…` : `${Math.floor(overall * 100)}<small>%</small>`;
  $('#progPhase').textContent = pre.finished ? t('pre.done') : t('pre.step', { n: pre.step, name: STEPNAME[pre.step] ? t(STEPNAME[pre.step]) : '' });
  $('#progCount').textContent = pre.finished ? t('pre.all') : pre.total ? `${fmtN(pre.done)} / ${fmtN(pre.total)}` : t('pre.count', { n: fmtN(pre.done) });
  const el = (Date.now() - pre.t0) / 1000, se = (Date.now() - pre.s0) / 1000;
  let rest = '';
  if (!pre.finished && pre.total && pre.done > 0 && se > 5) rest = t('pre.rest', { t: fmtDur((se / pre.done) * (pre.total - pre.done)) });
  $('#progTime').textContent = t('pre.elapsed', { t: fmtDur(el) }) + rest;
  $$('.step').forEach((s) => { const n = Number(s.dataset.step); s.classList.toggle('done', pre.finished || n < pre.step); s.classList.toggle('now', !pre.finished && n === pre.step); });
  box.classList.toggle('finished', !!pre.finished);
  window.vi.win.progress(indet ? 2 : overall);
  renderTitleStatus();
}
function parsePreload(line) {
  let m;
  if (/Preloading shaders|Translating the title's shaders/.test(line) || (/^Compiling the pipelines earlier runs/.test(line) && !pre.active)) {
    Object.assign(pre, { active: true, finished: false, t0: Date.now() }); preStep(1); return renderPre(); }
  if (!pre.active) return;
  if (/^Compiling the pipelines earlier runs/.test(line)) { preStep(2); return renderPre(); }
  if ((m = line.match(/(\d+) shaders in the cache, (\d+) do not translate/))) { cfg.shaderTotal = +m[1] + +m[2]; save(); pre.done = pre.total = +m[1]; }
  else if ((m = line.match(/(\d+) shaders in the cache, [\d.]+ s/))) { pre.done = +m[1]; if (pre.total && pre.done > pre.total) pre.total = 0; }
  else if ((m = line.match(/pipelines known, \d+ made before.*?(\d+) to make/))) preStep(2, +m[1]);
  else if ((m = line.match(/(\d+) of (\d+), [\d.]+ s\s*$/))) { if (pre.step !== 2) preStep(2, +m[2]); pre.done = +m[1]; pre.total = +m[2]; }
  else if (/\d+ made in [\d.]+ s/.test(line) && pre.step === 2) pre.done = pre.total;
  else if ((m = line.match(/into the pipeline library: (\d+) pipelines/))) preStep(3, +m[1]);
  else if ((m = line.match(/(\d+) of (\d+) in the library/))) { pre.done = +m[1]; pre.total = +m[2]; }
  // Andere Schreibweise des Bibliotheks-Schritts: „N pipelines through the pipeline library“, „n of N into …“,
  // am Ende „n of N in the pipeline library, written in …“ oder „… pipeline library … not written …“.
  else if ((m = line.match(/(\d+) pipelines through the pipeline library/))) preStep(3, +m[1]);
  else if ((m = line.match(/(\d+) of (\d+) into the pipeline library/))) { if (pre.step !== 3) preStep(3, +m[2]); pre.done = +m[1]; pre.total = +m[2]; }
  else if (/in the pipeline library, written in|pipeline library (?:is|was) not written/.test(line)) { pre.finished = true; renderPre(); setTimeout(() => { if (pre.finished) { pre.active = false; renderPre(); } }, 6000); return; }
  else if (/Shaders preloaded in|The preload stopped|preload did not start|^Preload (?:done|skipped|ended).* Starting the game/.test(line) ) {
    if (/Shaders preloaded in/.test(line) && pendingFp) { cfg.lastPreload = { ...pendingFp, v: 2 }; delete cfg.preloadDismissed; save(); pendingFp = null; }
    pre.finished = true; renderPre();
    setTimeout(() => { pre.active = false; renderPre(); }, 6000);
    return;
  } else return;
  renderPre();
}
setInterval(() => { if (pre.active && !pre.finished) renderPre(); }, 1000);

// ------------------------------------------------------------ Preload-Empfehlung
const fpKey = (fp) => `${fp.victory}|${fp.driver}`;
function preloadChange(fp, last) {
  if (!last) return null;
  if (fp.victory && last.victory && last.victory !== fp.victory) return { kind: 'upd', a: last.victory, b: fp.victory };
  if (fp.driver && last.driver && last.driver !== fp.driver) return { kind: 'drv', a: last.driver, b: fp.driver };
  return null;
}
function askPreload(change) {
  return new Promise((resolve) => {
    $('#recWhy').textContent = t(change.kind === 'upd' ? 'rec.upd' : 'rec.drv', change);
    const m = $('#preModal'); m.classList.remove('hidden');
    const close = (v) => { m.classList.add('hidden'); resolve(v); };
    $('#recWith').onclick = () => close('with');
    $('#recWithout').onclick = () => close('without');
    $('#recCancel').onclick = () => close('cancel');
  });
}
// Nach einem Update: kurzer Hinweis, wenn es wichtig war und der Preload aus ist
async function hintAfterUpdate() {
  if (PROJECT !== 'victory') return;
  if (cfg.preloadMode !== 'off' || !cfg.lastPreload) return;
  const fp = await window.vi.sys.fingerprint(cfg.victoryDir);
  if (preloadChange(fp, cfg.lastPreload)?.kind === 'upd') toast(t('rec.toast'), 'ok');
}

// ------------------------------------------------------------ Spielen
function setRunning(on) {
  running = on;
  document.body.classList.toggle('running', on);
  $('#playLabel').textContent = on ? t('play.stop') : t('play.play');
  $('#btnPlay svg').innerHTML = on ? '<rect x="7" y="7" width="10" height="10" rx="1.5"/>' : '<path d="M8 5.5v13l10.5-6.5z"/>';
  renderTitleStatus();
}
$('#btnPlay').onclick = async () => {
  if (running) { await window.vi.game.stop(); return; }
  const sys = await refreshSystem();
  const log = $('#gameLog'); log.dataset.fresh = '1';
  if (PKGUI[PROJECT]) {
    const r = await window.vi.game.play({ ...cfg, project: PROJECT, [PKGUI[PROJECT].dirKey]: pdir() });
    if (!r.ok) return toast(r.msg, 'err');
    appendLog(log, t('msg.starting'));
    setRunning(true);
    return;
  }
  if (mv('VICTORY_MENU_FRAMEGEN') !== '0' && mv('VICTORY_MENU_FG_TYPE') !== 'fsr' && !sys.hags) {
    toast(t('msg.hagsOff'), 'err');
  }
  // Preload nur, wenn nötig: Shader-Übersetzer geändert oder neuer Grafiktreiber seit dem letzten vollständigen Preload
  const fp = await window.vi.sys.fingerprint(cfg.victoryDir);
  const last = cfg.lastPreload || null;
  const change = preloadChange(fp, last);
  let doPreload = false, why = '';
  if (cfg.preloadMode === 'always') { doPreload = true; why = t('pre.rAlways'); }
  else if (cfg.preloadMode === 'auto') {
    if (!last) { doPreload = true; why = t('pre.rFirst'); }
    else if (change) { doPreload = true; why = t(change.kind === 'upd' ? 'pre.rUpd' : 'pre.rDrv', change); }
  } else if (change && last && cfg.preloadDismissed !== fpKey(fp)) {
    // Aus: nur bei wichtigen Änderungen nachfragen – und für denselben Stand nur einmal
    const answer = await askPreload(change);
    if (answer === 'cancel') return;
    if (answer === 'with') { doPreload = true; why = t(change.kind === 'upd' ? 'pre.rUpd' : 'pre.rDrv', change); }
    else { cfg.preloadDismissed = fpKey(fp); save(); why = t('rec.skip'); }
  }
  pendingFp = doPreload ? fp : null;
  const r = await window.vi.game.play({ ...cfg, project: 'victory', preload: doPreload });
  if (!r.ok) return toast(r.msg, 'err');
  appendLog(log, t('msg.starting'));
  if (doPreload || why) appendLog(log, why); else if (cfg.preloadMode === 'auto') appendLog(log, t('pre.skip'));
  setRunning(true);
};
window.vi.on('game:log', (l) => { appendLog($('#gameLog'), l); parsePreload(l); });
window.vi.on('game:exit', (code) => {
  pre.active = false; renderPre();
  setRunning(false);
  loadMenu();
  appendLog($('#gameLog'), code === 0 || code === null ? t('msg.ended') : t('msg.endedCode', { c: code }));
  if (upd?.ok && upd.behind > 0) openDialog();
});
$('#btnLogs').onclick = () => window.vi.sys.logs(PROJECT, pdir());
$('#btnFull').onclick = async () => { const ok = await window.vi.game.fullscreen(pdir()); toast(ok ? t('msg.fullOk') : t('msg.fullMissing'), ok ? '' : 'err'); };
$('#btnGraphics').onclick = () => window.vi.sys.graphics();

// ------------------------------------------------------------ Victory installieren
const ISTEPS_ALL = ['git', 'vc', 'rust', 'clone', 'patch', 'dlss', 'build'];
const isteps = () => (PKGUI[PROJECT] ? ['clone', 'dlss'] : ISTEPS_ALL);
const istate = {};
let installing = false;
function renderInst() {
  const ul = $('#isteps'); ul.innerHTML = '';
  let open = 0;
  isteps().forEach((id, n) => {
    const s = istate[id] || 'auto';
    if (s === 'missing' || s === 'err') open++;
    const li = document.createElement('li'); li.className = s;
    const icon = s === 'ok' ? '✓' : s === 'err' ? '!' : String(n + 1);
    const label = { ok: 'inst.sOk', missing: 'inst.sMissing', run: 'inst.sRun', err: 'inst.sErr', auto: 'inst.sAuto' }[s];
    li.innerHTML = `<span class="ic">${icon}</span><span class="nm">${esc(t('inst.' + (PKGUI[PROJECT] ? { clone: `${PROJECT}Clone`, dlss: `${PROJECT}Setup` }[id] : id)))}</span><span class="st">${esc(t(label))}</span>`;
    ul.appendChild(li);
  });
  $('#instSummary').textContent = open === 1 ? t('inst.todo1') : open ? t('inst.todo', { n: open }) : t('inst.all');
  $('#btnInstall').textContent = istate.built ? t('inst.btnRe') : t('inst.btn');
}
async function checkInst() {
  const dir = $('#inDir').value.trim() || pdir();
  const s = await window.vi.inst.check(dir, PROJECT);
  const f = (b) => (b ? 'ok' : 'missing');
  Object.assign(istate, { git: f(s.git), vc: f(s.vc), rust: f(s.rust), clone: f(s.repo), patch: s.lqid ? 'ok' : 'missing', dlss: f(s.dlss), build: f(s.built), built: s.built });
  renderInst();
}
$('#btnInstCheck').onclick = checkInst;
$('#inDir').onchange = checkInst;
$('#btnInstall').onclick = async () => {
  if (installing || updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  const dir = $('#inDir').value.trim();
  installing = true; updating = true; renderTitleStatus();
  $('#btnInstall').disabled = true; $('#btnInstCheck').disabled = true; $('#btnPlay').disabled = true;
  $('#instPhase').textContent = t('upd.running');
  const log = $('#instLog'); log.dataset.fresh = '1';
  appendLog(log, `▸ ${t('inst.uac')}`);
  const best = PROJECT === 'victory' ? sourceOrder()[0] : null;   // Darner: immer die aktuelle Quelle
  const r = await window.vi.inst.run(dir, best?.url, best?.pin, PROJECT, cfg.gameExe);
  installing = false; updating = false;
  $('#instPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  $('#btnInstall').disabled = false; $('#btnInstCheck').disabled = false; $('#btnPlay').disabled = false;
  if (r.ok) { if (PROJECT === 'victory') cfg.victoryDir = dir; else if (PKGUI[PROJECT]) cfg[PKGUI[PROJECT].dirKey] = dir; save(); $('#inVictory').value = dir; await loadMenu(); checkUpdates(); }
  await refreshSystem(); checkInst(); renderTitleStatus();
};
window.vi.on('inst:log', (l) => appendLog($('#instLog'), l));
window.vi.on('inst:step', ({ id, state }) => { istate[id] = state; renderInst(); });

// ------------------------------------------------------------ Start
(async () => {
  cfg = await window.vi.cfg.load();
  if (!cfg.preloadMode) {
    // Alte Ein/Aus-Einstellung: wer schon mit Preload gespielt hat, gilt für den aktuellen Stand als vorbereitet.
    cfg.preloadMode = 'auto';
    if (cfg.preload) cfg.lastPreload = { ...(await window.vi.sys.fingerprint(cfg.victoryDir)), v: 2 };
    delete cfg.preload; save();
  }
  if (cfg.lastPreload && !cfg.lastPreload.v) {
    // Ältere Launcher merkten sich die Victory-Version statt der Übersetzer-Version: auf den jetzigen Stand umstellen.
    const fp = await window.vi.sys.fingerprint(cfg.victoryDir);
    cfg.lastPreload = { victory: fp.victory, driver: cfg.lastPreload.driver || fp.driver, v: 2 }; save();
  }
  // Victory → Darner: einmalig auf C:\Dev\Darner umstellen (der alte Victory-Ordner bleibt liegen) und Maus+Tastatur
  // dort wieder einschalten.
  if (cfg.darnerMig !== 1) { cfg.victoryOld = cfg.victoryDir; cfg.victoryDir = 'C:\\Dev\\Darner'; cfg.mnkMig = 0; cfg.darnerMig = 1; save(); }
  if (!cfg.pkgAuto) { cfg.pkgAuto = 'on'; save(); }
  if (!cfg.pkgPre) { cfg.pkgPre = 'off'; save(); }
  PROJECT = PKGUI[cfg.project] ? cfg.project : 'victory';
  applyProject();
  setLang(cfg.lang || 'de', false);
  if (cfg.banner) { const kept = await window.vi.sys.importImage(cfg.banner); if (kept && kept !== cfg.banner) { cfg.banner = kept; save(); } }
  bindPaths(); applyBanner(); renderSaves();
  $('#inDir').value = pdir(); checkInst();
  await loadMenu();
  renderTitleStatus();
  await refreshSystem();
  if (PROJECT === 'victory') renderSources();
  setTimeout(async () => { if (PROJECT === 'victory' && (!cfg.sourcesAt || cfg.scanV !== 3 || Date.now() - cfg.sourcesAt > 12 * 3600e3)) { await scanSources(); cfg.scanV = 3; save(); } checkUpdates(); }, 800);
  setInterval(() => checkUpdates(), 30 * 60 * 1000);
  window.addEventListener('focus', () => { refreshSystem(); loadMenu(); });
})();

// ------------------------------------------------------------ Launcher-Update
var selfInfo = null, selfAsked = null;
async function checkSelf(manual = false) {
  selfInfo = await window.vi.self.check();
  const el = $('#ssSelf');
  if (!selfInfo) return;
  if (selfInfo.ok && selfInfo.available) {
    el.className = 'ss-self new'; el.textContent = t('self.new', { v: selfInfo.current, n: selfInfo.version });
    el.onclick = () => askSelf();
    if (manual || selfAsked !== selfInfo.version) { selfAsked = selfInfo.version; if (!running && !updating) askSelf(); }
  } else { el.className = 'ss-self'; el.textContent = t('self.ver', { v: selfInfo.current }); el.onclick = null; }
}
async function askSelf() {
  if (!selfInfo?.available) return;
  const notes = (selfInfo.notes || '').split(/\r?\n/).map((l) => l.replace(/^[-*#\s]+/, '').trim()).filter(Boolean).slice(0, 10)
    .map((l) => ({ hash: '•', subject: l }));
  const ok = await ask({ kicker: t('self.kicker'), title: t('self.title', { n: selfInfo.version }), text: t('self.text', { v: selfInfo.current }), list: notes, yes: t('self.yes'), no: t('self.no') });
  if (!ok) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  toast(t('self.dl', { p: 0 }), 'ok');
  const r = await window.vi.self.install();
  if (!r.ok) toast(r.msg, 'err');
}
window.vi.on('self:progress', (f) => { const el = $('#ssSelf'); el.textContent = t('self.dl', { p: Math.round(f * 100) }); });
setTimeout(() => checkSelf(), 2500);
setInterval(() => checkSelf(), 6 * 3600e3);


// ------------------------------------------------------------ Projekt-Umschalter (Darner / CNF / larp)
// Woher das gewählte Projekt stammt: Plattform + Repo, nach der Quelle, aus der das letzte Update kam.
const HOSTS = { 'github.com': 'GitHub', 'git.gtahub.st': 'GTA HUB', 'codefloe.com': 'Codefloe', 'codeberg.org': 'Codeberg', 'gitlab.com': 'GitLab' };
function renderProjSrc() {
  const s = (upd?.ok && upd.source?.url && upd.source) || sourceOrder()[0];
  if (!s) { $('#projSrcV').textContent = '–'; return; }
  const web = s.web || String(s.url || '').replace(/\.git$/, '');
  let host = '', repo = s.id;
  try { const u = new URL(web); host = HOSTS[u.hostname] || u.hostname; repo = u.pathname.replace(/^\/|\/$/g, ''); } catch { /* egal */ }
  if (s.mirror) repo = `${s.id} ${t('proj.copy')}`;
  const st = !upd ? '' : upd.ok ? `  <span class="ok">${esc(t('proj.conn'))}</span>` : `  <span class="bad">${esc(t('proj.noConn'))}</span>`;
  $('#projSrcV').innerHTML = `<b>${esc(host)}</b> · ${esc(repo)}${st}`;
  $('#projSrc').title = web;
  $('#projSrc').onclick = () => window.vi.upd.open(web);
}
function applyProject() {
  document.body.classList.toggle('p-victory', PROJECT === 'victory');
  document.body.classList.toggle('p-pkg', !!PKGUI[PROJECT]);
  document.body.classList.toggle('p-cnf', PROJECT === 'cnf');
  document.body.classList.toggle('p-larp', PROJECT === 'larp');
  document.body.classList.toggle('p-gimzzy', PROJECT === 'gimzzy');
  const ready = $('#gameLog .muted[data-i18n]'); if (ready) ready.dataset.i18n = PKGUI[PROJECT] ? 'console.readyPkg' : 'console.ready';
  $$('#projSeg button').forEach((b) => b.classList.toggle('on', b.dataset.proj === PROJECT));
  $('#heroKicker').textContent = PKGUI[PROJECT] ? PKGUI[PROJECT].kicker : 'Darner · TrustNo1-Coder';
  renderProjSrc();
}
async function setProject(p) {
  if (p === PROJECT) return;
  if (running || updating) return toast(t('msg.closeGame'), 'err');
  PROJECT = PKGUI[p] ? p : 'victory';
  cfg.project = PROJECT; save();
  applyProject();
  upd = null; askedFor = null;
  setLang(LANG, false);
  $('#inVictory').value = pdir(); $('#inDir').value = pdir();
  $('#gameLog').dataset.fresh = '1'; $('#updLog').dataset.fresh = '1';
  await loadMenu();
  await refreshSystem();
  checkInst();
  checkUpdates();
  renderSaves();
  toast(t('proj.switched', { p: PNAME[PROJECT] }), 'ok');
}
$$('#projSeg button').forEach((b) => (b.onclick = () => setProject(b.dataset.proj)));

// ------------------------------------------------------------ Spielstände zwischen den Projekten
async function renderSaves() {
  const box = $('#savesList'); if (!box) return;
  const list = await window.vi.saves.info(cfg);
  const here = list.find((x) => x.id === PROJECT);
  $('#savesTo').textContent = t('saves.to', { p: PNAME[PROJECT] });
  box.innerHTML = '';
  for (const x of list) {
    const row = document.createElement('div'); row.className = 'row';
    const when = x.time ? fmtDate(x.time) : t('saves.none');
    const mine = x.id === PROJECT;
    row.innerHTML = `<div class="rl"><b>${esc(x.name)}${mine ? ` · ${esc(t('saves.current'))}` : ''}</b><small>${esc(when)}</small></div>`;
    if (!mine) {
      const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = t('saves.take', { p: PNAME[PROJECT] });
      b.disabled = !x.time;
      b.onclick = async () => {
        const warn = here?.time ? t('saves.confirmOver', { from: x.name, to: PNAME[PROJECT], t: fmtDate(here.time) }) : t('saves.confirm', { from: x.name, to: PNAME[PROJECT] });
        if (!confirm(warn)) return;
        const r = await window.vi.saves.copy(cfg, x.id, PROJECT);
        toast(r.msg, r.ok ? 'ok' : 'err');
        renderSaves();
      };
      row.appendChild(b);
    }
    box.appendChild(row);
  }
}

// Paket aus einer selbst geladenen Zip (z. B. GIMZZYs neue Version von seinem Fluxer-Server)
$('#btnInstZip').onclick = async () => {
  if (installing || running || updating) return toast(t('msg.closeGame'), 'err');
  const dir = $('#inDir').value.trim() || pdir();
  const log = $('#instLog'); log.textContent = '';
  installing = true; $('#btnInstall').disabled = true; $('#btnInstZip').disabled = true;
  const r = await window.vi.pkg.fromZip(PROJECT, dir);
  installing = false; $('#btnInstall').disabled = false; $('#btnInstZip').disabled = false;
  if (r.cancel) return;
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  if (r.ok) { cfg[PKGUI[PROJECT].dirKey] = dir; save(); await loadMenu(); checkUpdates(); renderSaves(); }
  await refreshSystem(); checkInst(); renderTitleStatus();
};

async function autoZip(z) {
  const log = $('#updLog');
  toast(t('upd.autoZip', { p: PNAME[PROJECT], f: z.name }), 'ok');
  updating = true; renderTitleStatus();
  appendLog(log, `▸ ${t('upd.autoZip', { p: PNAME[PROJECT], f: z.name })}`);
  const r = await window.vi.pkg.installZip(PROJECT, pdir(), z.file);
  updating = false;
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  if (r.ok) { await loadMenu(); await refreshSystem(); return checkUpdates(); }
  renderTitleStatus();
}
// Eine neue Zip im Downloads-Ordner (GIMZZY) bald bemerken, nicht erst beim nächsten Update-Check.
setInterval(async () => {
  if (PROJECT !== 'gimzzy' || cfg.pkgAuto === 'off' || running || updating || installing) return;
  const z = await window.vi.pkg.scanZip(PROJECT, pdir());
  if (z) autoZip(z);
}, 2 * 60 * 1000);

// Die anderen Projekte im Hintergrund prüfen: ein Punkt am Projekt-Schalter zeigt, wo es etwas Neues gibt; bei
// Paket-Projekten mit „Updates automatisch“ steht beim Umschalten dann sofort das Update an.
const pdirOf = (p) => (PKGUI[p] ? (cfg[PKGUI[p].dirKey] || PKGUI[p].def) : cfg.victoryDir);
async function checkOthers() {
  if (updating || installing) return;
  for (const p of ['victory', ...Object.keys(PKGUI)]) {
    const b = $(`#projSeg button[data-proj="${p}"]`); if (!b) continue;
    if (p === PROJECT) { b.classList.toggle('has-upd', !!(upd?.ok && upd.behind > 0)); continue; }
    let r = null;
    try { r = await window.vi.upd.check(pdirOf(p), sourceOrder(p)); } catch { /* nicht installiert */ }
    b.classList.toggle('has-upd', !!(r?.ok && r.behind > 0));
    b.title = r?.ok && r.behind > 0 ? t('upd.otherNew', { p: PNAME[p], n: r.behind }) : '';
  }
}
setTimeout(checkOthers, 20 * 1000);
setInterval(checkOthers, 30 * 60 * 1000);
