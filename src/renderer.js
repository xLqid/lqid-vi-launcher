// LQID VI Launcher – Oberfläche (LarpCity und VODKA, umschaltbar)
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const OPTIONS = {
  pkgAuto: [['off', '@opt.off'], ['on', '@opt.on']],
  pkgPre: [['off', '@opt.off'], ['on', '@opt.on']],
};
// Die beiden Projekte. PROJECT (i18n.js) ist das gewählte; jedes hat seinen eigenen Ordner, eigene Einstellungen, Quelle,
// Updates und Installation. Das Spiel (game_scarlett_master.exe) ist dasselbe.
const PROJ = {
  larp: { name: 'LarpCity', dirKey: 'larpDir', def: 'C:\\Dev\\larp', kicker: 'LarpCity · NVIDIA', host: 'git.larpcity.xyz', repo: 'larpcity/larp', web: 'https://git.larpcity.xyz/larpcity/larp', steps: ['pkg', 'setup'] },
  vodka: { name: 'VODKA', dirKey: 'vodkaDir', def: 'C:\\Dev\\vodka', kicker: 'VODKA · NVIDIA RTX', host: 'GitHub', repo: 'skuza-oss/vodka', web: 'https://github.com/skuza-oss/vodka', steps: ['pkg', 'rt', 'setup'] },
};
const P = () => PROJ[PROJECT] || PROJ.larp;
const dirOf = (p) => cfg[PROJ[p].dirKey] || PROJ[p].def;
const pdir = () => dirOf(PROJECT);
const tr = (l) => (l.startsWith('@') ? t(l.slice(1)) : l);
const LOC = () => (LANG === 'en' ? 'en-GB' : 'de-DE');

let cfg = {};
let running = false;
let upd = null;            // letztes Prüfergebnis
let askedFor = null;       // für welche Version schon gefragt wurde (diese Sitzung)
let updating = false;
let installing = false;

// ------------------------------------------------------------ Hilfen
function toast(msg, kind = '') {
  const el = $('#toast'); el.textContent = msg; el.className = `toast show ${kind}`;
  clearTimeout(toast.h); toast.h = setTimeout(() => (el.className = 'toast'), 3200);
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
  if (el.dataset.fresh !== '0') { el.innerHTML = ''; el.dataset.fresh = '0'; }
  const cls = /error|fehl|failed|panic|✗/i.test(line) ? 'err' : /^▸/.test(line) ? 'hl' : /finished|fertig|aktuell|✓/i.test(line) ? 'ok' : '';
  const div = document.createElement('div'); if (cls) div.className = cls; div.textContent = line;
  el.appendChild(div);
  while (el.childNodes.length > max) el.removeChild(el.firstChild);
  el.scrollTop = el.scrollHeight;
}
const save = () => window.vi.cfg.save(cfg);
const nVer = (n) => t(n === 1 ? 'upd.n' : 'upd.nn', { n });

// ------------------------------------------------------------ Sprache
function setLang(lang, persist = true) {
  LANG = lang === 'en' ? 'en' : 'de';
  if (persist) { cfg.lang = LANG; save(); }
  window.vi.lang(LANG);
  if (selfInfo) { const el = $('#ssSelf'); if (el) el.textContent = selfInfo.available ? t('self.new', { v: selfInfo.current, n: selfInfo.version }) : t('self.ver', { v: selfInfo.current }); }
  applyI18n();
  $$('#langSeg button').forEach((b) => b.classList.toggle('on', b.dataset.lang === LANG));
  buildControls(); renderSettings(); syncControls();
  $('#playLabel').textContent = running ? t('play.stop') : t('play.play');
  if (upd) renderUpdates(); else renderTitleStatus();
  renderInst(); renderSrc();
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

// ------------------------------------------------------------ Launcher-Schalter
function buildControls() {
  $$('.seg[data-key]').forEach((seg) => {
    const key = seg.dataset.key;
    seg.innerHTML = '';
    for (const [v, l] of OPTIONS[key]) {
      const b = document.createElement('button');
      b.textContent = tr(l); b.dataset.v = v;
      b.onclick = () => { cfg[key] = String(v); save(); syncControls(); if (key === 'pkgPre') setTimeout(() => checkUpdates(true), 300); };
      seg.appendChild(b);
    }
  });
}
function syncControls() {
  $$('.seg[data-key]').forEach((seg) => [...seg.children].forEach((b) => b.classList.toggle('on', String(b.dataset.v) === String(cfg[seg.dataset.key]))));
  syncSettings();
}

// ------------------------------------------------------------ Start-Einstellungen (lqid-larp-settings.txt)
let menu = {};
const mv = (v) => itemValue(findItem(v), menu);
function renderSettings() {
  const root = $('#settingsRoot'); root.innerHTML = '';
  for (const sec of schema()) {
    const card = document.createElement('div'); card.className = 'card set-card';
    card.innerHTML = `<div class="card-head"><span class="ch-title">${esc(L(sec.title))}</span></div>`;
    const body = document.createElement('div');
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
        for (const [val, lab] of it.o) {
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
    const it = findItem(row.dataset.v); const v = mv(it.v);
    const sw = row.querySelector('.switch'); if (sw) sw.classList.toggle('on', v === it.on);
    row.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.val === v));
  });
  // Startseite
  if (PROJECT === 'vodka') {
    const std = (v, txt) => (v === 'default' ? t('tile.inGame') : txt);
    const res = mv('VODKA_RES'), up = mv('upscaler'), fg = mv('frame_generation'), fps = mv('frame_rate');
    $('#tProfile').textContent = optLabel('VODKA_CONSOLE', mv('VODKA_CONSOLE'));
    $('#tRes').textContent = mv('VODKA_UW') === '1' ? 'Ultrawide' : res === 'default' ? (mv('VODKA_CONSOLE') === 'series-x' ? '3840×2160' : '1920×1080') : res.replace('x', '×');
    $('#tDlss').textContent = std(up, up === 'off' ? t('opt.off') : `${optLabel('upscaler', up)} ${mv('upscaler_mode') === 'default' ? '' : optLabel('upscaler_mode', mv('upscaler_mode'))}`.trim());
    $('#tFg').textContent = std(fg, optLabel('frame_generation', fg));
    $('#tFgType').textContent = 'NVIDIA DLSS';
    $('#tFps').textContent = fps === 'default' ? t('tile.inGame') : `${fps} FPS`;
    $('#heroSub').textContent = [$('#tProfile').textContent, $('#tRes').textContent, fps === 'default' ? '' : `${fps} FPS`, t('tile.hintV')].filter(Boolean).join('  ·  ');
    return;
  }
  $('#tProfile').textContent = optLabel('LARP_CONSOLE', mv('LARP_CONSOLE'));
  $('#tRes').textContent = mv('LARP_KBDRIVE') === '1' ? t('tile.kbd') : t('tile.noKbd');
  $('#tDlss').textContent = t('tile.inGame');
  $('#tFg').textContent = t('tile.inGame');
  $('#tFgType').textContent = 'DLSS / FSR';
  $('#tFps').textContent = `${mv('LARP_FPS') || '60'} FPS`;
  $('#heroSub').textContent = [$('#tProfile').textContent, `${mv('LARP_FPS')} FPS`, t('tile.hint')].join('  ·  ');
}
async function setMenu(v, value) {
  menu[v] = value;
  syncSettings();
  await window.vi.menu.write(PROJECT, pdir(), { [v]: value });
  toast(t('set.saved'), 'ok');
}
async function loadMenu() { const p = PROJECT; const m = await window.vi.menu.read(p, pdir()); if (p === PROJECT) { menu = m; syncSettings(); } }
$('#btnReset').onclick = async () => {
  if (!confirm(t('set.resetQ'))) return;
  await window.vi.menu.reset(PROJECT, pdir()); await loadMenu(); toast(t('set.resetDone'), 'ok');
};

// ------------------------------------------------------------ Pfade & Banner
function bindPaths() {
  $('#inLarp').value = pdir(); $('#inGame').value = cfg.gameExe || '';
  $('#inLarp').onchange = (e) => { cfg[P().dirKey] = e.target.value.trim(); save(); $('#inDir').value = pdir(); refreshSystem(); loadMenu(); checkUpdates(true); checkInst(); };
  $('#inGame').onchange = (e) => { cfg.gameExe = e.target.value.trim(); save(); refreshSystem(); checkInst(); };
  $('#inBanner').value = cfg.banner || '';
  $('#inBanner').onchange = async (e) => {
    const src = e.target.value.trim();
    const kept = src ? await window.vi.sys.importImage(src) : '';   // eigene Kopie – das Original darf danach weg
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
  set('#stHags', hags); set('#stDlss', chk.dlssFiles); set('#stBuilt', chk.installed); set('#stGame', chk.game || chk.installed);
  return { hags, ...chk };
}
const latestKey = () => (upd?.ok && upd.behind > 0 ? upd.log[0]?.hash : null);
const skipKey = () => `skip_${PROJECT}`;
const isSkipped = () => !!(latestKey() && cfg[skipKey()] === latestKey());
function renderTitleStatus() {
  const box = $('#tbStatus'); box.innerHTML = '';
  const pill = (cls, text, onclick) => { const p = document.createElement('div'); p.className = `pill ${cls}`; p.innerHTML = `<i></i>${esc(text)}`; if (onclick) p.onclick = onclick; box.appendChild(p); };
  if (running) pill('run', t('tb.running'));
  if (updating) pill('warn', t('tb.installing'));
  else if (!upd) pill('', t('tb.searching'));
  else if (!upd.ok) pill('', upd.msg || t('tb.checkFail'));
  else if (upd.behind > 0 && isSkipped()) pill('', t('tb.skipped'), () => go('upd'));
  else if (upd.behind > 0) pill('warn', t('tb.avail', { n: upd.behind }), () => go('upd'));
  else pill('ok', t('tb.current'));
}

// ------------------------------------------------------------ Quelle (LarpCity: git.larpcity.xyz, VODKA: GitHub; sonst Kopien)
function renderSrc() {
  const s = upd?.source;
  const st = !upd ? '' : upd.ok ? `  <span class="ok">${esc(t('proj.conn'))}</span>` : `  <span class="bad">${esc(t('proj.noConn'))}</span>`;
  const web = s?.web || P().web;
  const host = s?.host || P().host;
  const repo = s ? (s.mirror ? `${s.id} ${t('proj.copy')}` : s.id) : P().repo;
  $('#projSrcV').innerHTML = `<b>${esc(host)}</b> · ${esc(repo)}${st}`;
  $('#projSrc').title = web;
  $('#projSrc').onclick = () => window.vi.upd.open(web);
}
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
// Release-Notiz (Markdown) als kurze Liste: Überschriften fett, Punkte als Punkte; Tabellen (Prüfsummen), Code-Blöcke
// und Links fallen weg bzw. werden zu Text.
function notesHtml(md, max = 40) {
  const out = []; let code = false;
  for (let l of String(md || '').split(/\r?\n/)) {
    if (/^\s*```/.test(l)) { code = !code; continue; }
    l = l.replace(/^\s*>\s?/, '');
    if (/^\s*\[!\w+\]\s*$/.test(l)) continue;
    if (code || /^\s*\|/.test(l) || /^\s*(-{3,}|\*{3,})\s*$/.test(l) || !l.trim()) continue;
    l = l.replace(/!\[[^\]]*\]\([^)]*\)/g, '').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[`*_]{1,3}/g, '').trim();
    if (!l || /^sha-?256|prüfsumme|checksum/i.test(l)) continue;
    const h = l.match(/^#{1,6}\s*(.+)/), b = l.match(/^(?:[-+•]|\d+\.)\s+(.+)/);
    out.push(h ? `<div class="nh">${esc(h[1])}</div>` : b ? `<div class="nb">${esc(b[1])}</div>` : `<div class="np">${esc(l)}</div>`);
    if (out.length >= max) break;
  }
  return out.join('');
}
// Die neuen Versionen mit ihren Änderungen (neueste zuerst, höchstens drei mit Notiz).
function versionsHtml(log) {
  return log.slice(0, 12).map((c, i) => {
    const n = i < 3 ? notesHtml(c.notes) : '';
    return `<div class="ver-item"><div class="ver-head"><span class="h">${esc(c.hash)}</span><span class="s">${esc(c.subject)}</span><span class="d">${c.date ? ago(c.date) : ''}</span></div>${n ? `<div class="notes">${n}</div>` : ''}</div>`;
  }).join('');
}
async function checkUpdates(manual = false) {
  if (updating) return;
  $('#btnCheck').disabled = true;
  $('#verState').innerHTML = `<span class="pill">${t('upd.checking')}</span>`;
  upd = null; renderTitleStatus();
  const p = PROJECT;
  const r = await window.vi.upd.check(p, pdir());
  if (p !== PROJECT) return;                     // inzwischen umgeschaltet: das neue Projekt prüft selbst
  upd = r;
  $('#btnCheck').disabled = false;
  markProj(p, upd);
  renderSrc(); renderUpdates(); renderHistory();
  if (upd.ok && upd.source?.mirror && manual) toast(t('src.mirrorUsed'), 'err');
  // „Updates automatisch“ (nur wenn eingeschaltet): neue Versionen ohne Nachfrage holen, solange das Spiel nicht läuft.
  if (cfg.pkgAuto === 'on' && upd.ok && upd.behind > 0 && !running && !updating && !isSkipped()) {
    toast(t('upd.autoNow', { v: upd.log[0]?.hash || '' }), 'ok');
    return installUpdate();
  }
  if (upd.ok && upd.behind > 0) {
    const key = upd.log[0]?.hash;
    if (manual || (askedFor !== key && !isSkipped())) { askedFor = key; if (!running) openDialog(); }
  } else if (manual && upd.ok) toast(t('upd.latest'), 'ok');
}
function renderUpdates() {
  renderTitleStatus();
  const banner = $('#updBanner'), ver = $('#ssVer');
  if (!upd) return;
  $('#verHash').textContent = upd.hash || '–';
  $('#verInfo').textContent = upd.date ? `${fmtDate(upd.date)} · ${upd.subject || ''}` : (upd.msg || '');
  const list = $('#changes');
  if (!upd.ok) {
    $('#verState').innerHTML = `<span class="pill">${esc(upd.msg)}</span>`;
    $('#btnUpdate').disabled = true; $('#navUpdDot').classList.remove('on');
    banner.className = 'upd-banner current'; $('#updBannerText').textContent = t('upd.failed', { m: upd.msg });
    ver.className = 'ss-ver'; ver.textContent = upd.hash && upd.hash !== '–' ? t('upd.ver', { h: upd.hash }) : t('upd.verUnknown');
    return;
  }
  if (upd.behind > 0) {
    $('#verState').innerHTML = `<span class="pill ${isSkipped() ? '' : 'warn'}"><i></i>${isSkipped() ? t('tb.skipped') : nVer(upd.behind)}</span>`;
    $('#btnUpdate').disabled = false; $('#navUpdDot').classList.toggle('on', !isSkipped());
    banner.className = 'upd-banner'; $('#updBannerText').textContent = t('upd.avail', { x: nVer(upd.behind) });
    ver.className = 'ss-ver new'; ver.textContent = t('upd.verNew', { h: upd.hash });
    $('#chgCount').textContent = `${upd.behind}`;
    list.innerHTML = versionsHtml(upd.log);
  } else {
    $('#verState').innerHTML = `<span class="pill ok"><i></i>${t('upd.current')}</span>`;
    $('#btnUpdate').disabled = true; $('#navUpdDot').classList.remove('on');
    banner.className = 'upd-banner current'; $('#updBannerText').textContent = t('upd.isCurrent', { h: upd.hash, d: fmtDate(upd.date) });
    ver.className = 'ss-ver ok'; ver.textContent = t('upd.verOk', { h: upd.hash });
    $('#chgCount').textContent = '';
    list.innerHTML = `<div class="muted">${t('upd.none')}</div>`;
  }
}
function openDialog() {
  $('#dlgTitle').textContent = t('dlg.titleN', { x: nVer(upd.behind) });
  $('#dlgChanges').innerHTML = versionsHtml(upd.log);
  $('#dlgNote').textContent = running ? t('dlg.noteRun') : isSkipped() ? t('upd.skippedNote') : t('dlg.note');
  $('#dlgInstall').disabled = running;
  $('#modal').classList.remove('hidden');
}
$('#dlgLater').onclick = () => $('#modal').classList.add('hidden');
$('#dlgSkip').onclick = () => { cfg[skipKey()] = latestKey(); save(); $('#modal').classList.add('hidden'); renderUpdates(); markProj(PROJECT, upd); };
$('#dlgInstall').onclick = () => { $('#modal').classList.add('hidden'); installUpdate(); };
$('#updBannerBtn').onclick = () => go('upd');
$('#btnCheck').onclick = () => checkUpdates(true);
$('#btnUpdate').onclick = () => installUpdate();

async function busy(fn) {
  go('upd');
  updating = true; renderTitleStatus();
  $('#btnUpdate').disabled = true; $('#btnCheck').disabled = true; $('#btnPlay').disabled = true; $('#btnRollback').disabled = true; lockProj(true);
  $('#updPhase').textContent = t('upd.running');
  const log = $('#updLog'); log.dataset.fresh = '1';
  const r = await fn();
  updating = false;
  $('#updPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  $('#btnPlay').disabled = false; $('#btnCheck').disabled = false; lockProj(false);
  await refreshSystem();
  return r;
}
async function installUpdate() {
  if (!upd?.ok || upd.behind === 0 || updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  await busy(() => window.vi.upd.run(PROJECT, pdir()));
  checkUpdates();
}

// Vorherige Version (liegt in <Ordner>\previous)
let prevVersion = null;
async function renderHistory() {
  const p = PROJECT;
  const list = await window.vi.upd.history(p, pdir());
  if (p !== PROJECT) return;
  prevVersion = list[0] || null;
  const btn = $('#btnRollback');
  btn.disabled = !prevVersion || updating;
  btn.title = prevVersion ? t('hist.tip', { h: prevVersion.hash, d: fmtDate(prevVersion.date), s: prevVersion.subject }) : t('hist.none');
}
$('#btnRollback').onclick = async () => {
  if (!prevVersion || updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  const v = prevVersion;
  const ok = await ask({ kicker: t('hist.askKicker'), title: t('hist.askTitle', { h: v.hash }), text: t('hist.askText'), list: [], yes: t('hist.yes', { h: v.hash }), no: t('src.no') });
  if (!ok) return;
  const skip = latestKey() || upd?.hash;
  const r = await busy(() => window.vi.upd.rollback(PROJECT, pdir()));
  if (r.ok && skip) { cfg[skipKey()] = skip; save(); }
  checkUpdates();
};
window.vi.on('upd:log', (l) => appendLog($('#updLog'), l));

// ------------------------------------------------------------ Spielen
function setRunning(on) {
  running = on;
  document.body.classList.toggle('running', on);
  lockProj(on);
  $('#playLabel').textContent = on ? t('play.stop') : t('play.play');
  $('#btnPlay svg').innerHTML = on ? '<rect x="7" y="7" width="10" height="10" rx="1.5"/>' : '<path d="M8 5.5v13l10.5-6.5z"/>';
  renderTitleStatus();
}
$('#btnPlay').onclick = async () => {
  if (running) { await window.vi.game.stop(); return; }
  await refreshSystem();
  const log = $('#gameLog'); log.dataset.fresh = '1';
  const r = await window.vi.game.play({ ...cfg, project: PROJECT });
  if (!r.ok) return toast(r.msg, 'err');
  appendLog(log, t('msg.starting'));
  setRunning(true);
};
window.vi.on('game:log', (l) => appendLog($('#gameLog'), l));
window.vi.on('game:exit', (code) => {
  setRunning(false);
  loadMenu();
  appendLog($('#gameLog'), code === 0 || code === null ? t('msg.ended') : t('msg.endedCode', { c: code }));
  if (upd?.ok && upd.behind > 0) { if (cfg.pkgAuto === 'on' && !isSkipped()) installUpdate(); else openDialog(); }
});
$('#btnLogs').onclick = () => window.vi.sys.logs(PROJECT, pdir());
$('#btnGraphics').onclick = () => window.vi.sys.graphics();

// ------------------------------------------------------------ Projekt installieren (LarpCity: Paket, Einrichten; VODKA: dazu Laufzeitdateien)
let istate = {};
function renderInst() {
  const ul = $('#isteps'); if (!ul) return; ul.innerHTML = '';
  let open = 0;
  P().steps.forEach((id, n) => {
    const s = istate[id] || 'auto';
    if (s === 'missing' || s === 'err') open++;
    const li = document.createElement('li'); li.className = s;
    const icon = s === 'ok' ? '✓' : s === 'err' ? '!' : String(n + 1);
    const label = { ok: 'inst.sOk', missing: 'inst.sMissing', run: 'inst.sRun', err: 'inst.sErr', auto: 'inst.sAuto' }[s];
    li.innerHTML = `<span class="ic">${icon}</span><span class="nm">${esc(t('inst.' + id))}</span><span class="st">${esc(t(label))}</span>`;
    ul.appendChild(li);
  });
  $('#instSummary').textContent = open === 1 ? t('inst.todo1') : open ? t('inst.todo', { n: open }) : t('inst.all');
  $('#btnInstall').textContent = istate.pkg === 'ok' ? t('inst.btnRe') : t('inst.btn');
}
async function checkInst() {
  const p = PROJECT;
  const s = await window.vi.inst.check(p, $('#inDir').value.trim() || pdir(), cfg);
  if (p !== PROJECT || installing) return;
  istate = {};
  for (const id of P().steps) istate[id] = s[id] ? 'ok' : 'missing';
  renderInst();
}
$('#btnInstCheck').onclick = checkInst;
$('#inDir').onchange = checkInst;
async function instRun(fn) {
  if (installing || updating) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  const dir = $('#inDir').value.trim() || pdir();
  installing = true; updating = true; renderTitleStatus(); lockProj(true);
  $('#btnInstall').disabled = true; $('#btnInstCheck').disabled = true; $('#btnInstZip').disabled = true; $('#btnPlay').disabled = true;
  $('#instPhase').textContent = t('upd.running');
  const log = $('#instLog'); log.dataset.fresh = '1';
  const r = await fn(dir);
  installing = false; updating = false; lockProj(false);
  $('#btnInstall').disabled = false; $('#btnInstCheck').disabled = false; $('#btnInstZip').disabled = false; $('#btnPlay').disabled = false;
  if (r.cancel) { $('#instPhase').textContent = ''; renderTitleStatus(); return; }
  $('#instPhase').textContent = r.ok ? t('upd.finished') : t('upd.aborted');
  appendLog(log, r.ok ? `✓ ${r.msg}` : `✗ ${r.msg}`);
  toast(r.msg, r.ok ? 'ok' : 'err');
  if (r.ok) { cfg[P().dirKey] = dir; save(); $('#inLarp').value = dir; await loadMenu(); checkUpdates(); }
  await refreshSystem(); checkInst(); renderTitleStatus();
}
$('#btnInstall').onclick = () => instRun((dir) => { appendLog($('#instLog'), `▸ ${t('inst.uac')}`); return window.vi.inst.run(PROJECT, dir, cfg); });
$('#btnInstZip').onclick = () => instRun((dir) => window.vi.inst.zip(PROJECT, dir));
window.vi.on('inst:log', (l) => appendLog($('#instLog'), l));
window.vi.on('inst:step', ({ id, state }) => { istate[id] = state; renderInst(); });

// ------------------------------------------------------------ Projekt-Umschalter (LarpCity / VODKA)
// Gesperrt, solange gespielt, aktualisiert oder installiert wird. Ein Punkt am Knopf: dort wartet ein Update.
function lockProj(on) { $$('#projSeg button').forEach((b) => (b.disabled = on && b.dataset.proj !== PROJECT)); }
function markProj(p, r) {
  const b = $(`#projSeg button[data-proj="${p}"]`);
  if (b) b.classList.toggle('has-upd', !!(r?.ok && r.behind > 0 && cfg[`skip_${p}`] !== r.log[0]?.hash));
}
function applyProject() {
  for (const p of Object.keys(PROJ)) document.body.classList.toggle(`p-${p}`, p === PROJECT);
  $$('#projSeg button').forEach((b) => b.classList.toggle('on', b.dataset.proj === PROJECT));
  $('#heroKicker').textContent = P().kicker;
  document.title = `LQID VI Launcher · ${P().name}`;
  applyI18n();
  $('#inLarp').value = pdir(); $('#inDir').value = pdir();
  istate = {}; renderInst();
  renderSettings();
}
async function setProject(p) {
  if (!PROJ[p] || p === PROJECT) return;
  if (running || updating || installing) return toast(t('msg.closeGame'), 'err');
  PROJECT = p; cfg.project = p; save();
  upd = null; askedFor = null; prevVersion = null; menu = {};
  $('#updLog').dataset.fresh = '1'; $('#updLog').innerHTML = `<span class="muted" data-i18n="upd.noLog">${esc(t('upd.noLog'))}</span>`;
  $('#gameLog').dataset.fresh = '1'; $('#gameLog').innerHTML = `<span class="muted" data-i18n="console.ready">${esc(t('console.ready'))}</span>`;
  applyProject(); renderSrc(); renderTitleStatus();
  await loadMenu(); checkInst(); refreshSystem();
  checkUpdates();
}
$$('#projSeg button').forEach((b) => (b.onclick = () => setProject(b.dataset.proj)));
// Das andere Projekt im Hintergrund prüfen (nur wenn installiert), damit sein Knopf ein Update anzeigt.
async function checkOther() {
  for (const p of Object.keys(PROJ)) {
    if (p === PROJECT) continue;
    const r = await window.vi.upd.check(p, dirOf(p));
    if (p !== PROJECT) markProj(p, r);
  }
}

// ------------------------------------------------------------ Launcher-Update
let selfInfo = null, selfAsked = null;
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
window.vi.on('self:progress', (f) => { $('#ssSelf').textContent = t('self.dl', { p: Math.round(f * 100) }); });

// ------------------------------------------------------------ Start
(async () => {
  cfg = await window.vi.cfg.load();
  // Aufräumen: Einträge der früheren Projekte (Darner, CNF, GIMZZY) braucht der Launcher nicht mehr.
  const old = ['victoryDir', 'victoryOld', 'cnfDir', 'gimzzyDir', 'darnerUrl', 'darnerMig', 'mnkMig', 'sources', 'sourcesAt', 'sourcesApi', 'sourcesGone', 'scanV', 'updSource', 'trustedFork', 'preloadMode', 'lastPreload', 'preloadDismissed', 'shaderTotal', 'savesAuto'];
  if (old.some((k) => k in cfg)) { for (const k of old) delete cfg[k]; save(); }
  // Ab 1.14.0 zwei Projekte: übersprungene Updates je Projekt; ein Rest „project“ aus alten Versionen gilt nicht.
  if ('skippedUpd' in cfg) { cfg.skip_larp = cfg.skippedUpd; delete cfg.skippedUpd; save(); }
  if (!PROJ[cfg.project]) { cfg.project = 'larp'; save(); }
  PROJECT = cfg.project;
  // Ab 1.13.1 fragt der Launcher wieder vor jedem Update (mit den Änderungen); automatisch nur, wenn man es einschaltet.
  if (!cfg.askMig) { cfg.pkgAuto = 'off'; cfg.askMig = 1; save(); }
  if (!cfg.pkgPre) { cfg.pkgPre = 'off'; save(); }
  setLang(cfg.lang || 'de', false);
  if (cfg.banner) { const kept = await window.vi.sys.importImage(cfg.banner); if (kept && kept !== cfg.banner) { cfg.banner = kept; save(); } }
  bindPaths(); applyProject(); applyBanner(); renderSrc();
  checkInst();
  await loadMenu();
  renderTitleStatus();
  await refreshSystem();
  setTimeout(() => checkUpdates(), 800);
  setTimeout(() => checkOther(), 5000);
  setInterval(() => { checkUpdates(); checkOther(); }, 30 * 60 * 1000);
  setTimeout(() => checkSelf(), 2500);
  setInterval(() => checkSelf(), 6 * 3600e3);
  window.addEventListener('focus', () => { refreshSystem(); loadMenu(); });
})();
