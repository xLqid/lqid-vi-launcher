// LQID VI Launcher – Oberfläche (VODKA)
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const OPTIONS = {
  pkgAuto: [['off', '@opt.off'], ['on', '@opt.on']],
  pkgPre: [['off', '@opt.off'], ['on', '@opt.on']],
};
// Die beiden Projekte. PROJECT (i18n.js) ist das gewählte; jedes hat seinen eigenen Ordner, eigene Einstellungen, Quelle,
// Updates und Installation. Das Spiel (game_scarlett_master.exe) ist dasselbe.
const PROJ = {
  vodka: { name: 'Tequila', dirKey: 'vodkaDir', def: 'C:\\Dev\\vodka', kicker: 'Tequila · NVIDIA RTX', host: 'GitHub', repo: 'recompdev/tequila', web: 'https://github.com/recompdev/tequila', steps: ['pkg', 'rt', 'setup'] },
};
const P = () => PROJ.vodka;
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
  renderInst(); renderSrc(); if (typeof renderCsrc === 'function') { renderCsrc(); renderBuild(); } if (typeof renderSaves === 'function') renderSaves(); if (typeof renderMods === 'function' && $('#modList')) renderMods();
}
$$('#langSeg button').forEach((b) => (b.onclick = () => setLang(b.dataset.lang)));

// ------------------------------------------------------------ Fenster & Navigation
$('#wMin').onclick = () => window.vi.win.min();
$('#wMax').onclick = () => window.vi.win.max();
$('#wClose').onclick = () => window.vi.win.close();
function go(page) {
  $$('.nav-item').forEach((n) => n.classList.toggle('active', n.dataset.page === page));
  $$('.page').forEach((p) => p.classList.toggle('active', p.id === `page-${page}`));
  if (page === 'mods' && typeof loadMods === 'function') loadMods();   // frischer Stand, Knöpfe passend zum Jetzt
  if (page === 'gfx' && typeof loadNr === 'function') loadNr();       // DLSS-5-Datei, Grafikkarte, Treiber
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

// ------------------------------------------------------------ Start-Einstellungen (lqid-vodka-settings.txt und VODKAs settings.ini)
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
      if (it.type === 'nr') {
        row.classList.add('nr-row');
        row.innerHTML = `<div class="rl"><b>${esc(L(it.l))}</b><small id="nrInfo">…</small></div><div class="nr-side"><div class="nr-bar" id="nrBar" hidden><i></i></div><button class="btn primary" id="btnNr">${esc(t('nr.get'))}</button></div>`;
        body.appendChild(row);
        continue;
      }
      if (it.type === 'sw') {
        const sw = document.createElement('div'); sw.className = 'switch';
        sw.onclick = () => setMenu(it.v, mv(it.v) === it.on ? it.off : it.on);
        row.appendChild(sw);
      } else if (it.type === 'sel') {
        const sel = document.createElement('select'); sel.className = 'sel';
        sel.innerHTML = it.o.map(([val, lab]) => `<option value="${esc(val)}">${esc(L(lab))}</option>`).join('');
        sel.onchange = () => setMenu(it.v, sel.value);
        row.appendChild(sel);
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
  const nb = $('#btnNr'); if (nb) nb.onclick = nrInstall;
  renderNr();
}
// ------------------------------------------------------------ DLSS 5: Datei-Status und Laden
let nr = null, nrLoading = false;
async function loadNr() { try { nr = await window.vi.nr.status(pdir()); } catch { nr = null; } renderNr(); }
function renderNr() {
  const info = $('#nrInfo'), btn = $('#btnNr'); if (!info || !btn) return;
  if (!nr) { info.textContent = '…'; btn.disabled = true; return; }
  const bits = [];
  if (nr.gpu) bits.push(nr.gpu + (nr.driver ? ` · ${t('nr.driver', { v: nr.driver })}` : ''));
  bits.push(nr.ready ? t('nr.ready') : t('nr.missing', { mb: nr.sizeMb }));
  if (nr.gpu && !nr.rtx) bits.push(t('nr.noRtx'));
  if (!nr.driverOk) bits.push(t('nr.oldDriver'));
  const up = mv('upscaler');
  if (mv('neural_rendering') === 'on' && !['dlss', 'fsr', 'xess'].includes(up)) bits.push(t('nr.needUp'));
  info.textContent = bits.join(' · ');
  info.classList.toggle('warn', !nr.ready || !nr.driverOk || (nr.gpu && !nr.rtx));
  btn.textContent = nrLoading ? t('nr.loading') : nr.ready ? t('nr.again') : t('nr.get', { mb: nr.sizeMb });
  btn.className = `btn ${nr.ready ? 'ghost' : 'primary'}`;
  btn.disabled = nrLoading || running || updating || installing;
}
async function nrInstall() {
  if (running) return toast(t('msg.closeGame'), 'err');
  nrLoading = true; renderNr();
  const r = await window.vi.nr.install(pdir());
  nrLoading = false;
  if (r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  await loadNr();
}
window.vi.on('nr:progress', (f) => {
  const bar = $('#nrBar'); if (!bar) return;
  bar.hidden = f < 0; bar.firstElementChild.style.width = `${Math.round(Math.max(0, f) * 100)}%`;
  const b = $('#btnNr'); if (b && f >= 0) b.textContent = `${t('nr.loading')} ${Math.round(f * 100)}%`;
});
window.vi.on('nr:log', (l) => { if (/^✗/.test(l)) toast(l.replace(/^✗\s*/, ''), 'err'); });
function syncSettings() {
  $$('#settingsRoot .row').forEach((row) => {
    const it = findItem(row.dataset.v); const v = mv(it.v);
    const sw = row.querySelector('.switch'); if (sw) sw.classList.toggle('on', v === it.on);
    row.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('on', b.dataset.val === v));
    const sel = row.querySelector('select.sel'); if (sel) sel.value = it.o.some(([k]) => k === v) ? v : 'default';
  });
  renderNr();
  // Startseite
  {
    const std = (v, txt) => (v === 'default' ? t('tile.inGame') : txt);
    const res = mv('VODKA_RES'), up = mv('upscaler'), fg = mv('frame_generation'), fps = mv('frame_rate');
    $('#tProfile').textContent = optLabel('VODKA_CONSOLE', mv('VODKA_CONSOLE'));
    $('#tRes').textContent = mv('VODKA_UW') === '1' ? 'Ultrawide' : res === 'default' ? (mv('VODKA_CONSOLE') === 'series-x' ? '3840×2160' : '1920×1080') : res.replace('x', '×');
    $('#tDlss').textContent = std(up, up === 'off' ? t('opt.off') : `${optLabel('upscaler', up)} ${mv('upscaler_mode') === 'default' ? '' : optLabel('upscaler_mode', mv('upscaler_mode'))}`.trim());
    $('#tFg').textContent = std(fg, optLabel('frame_generation', fg));
    { const g = mv('frame_generator'); $('#tFgType').textContent = g === 'fsr' ? 'AMD FSR' : g === 'xess' ? 'Intel XeSS' : 'NVIDIA DLSS'; }
    $('#tFps').textContent = fps === 'default' ? t('tile.inGame') : `${fps} FPS`;
    $('#heroSub').textContent = [$('#tProfile').textContent, $('#tRes').textContent, fps === 'default' ? '' : `${fps} FPS`, t('tile.hintV')].filter(Boolean).join('  ·  ');
  }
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
  // Die Mods-Knöpfe hängen am selben Zustand (läuft/aktualisiert/installiert): mit neu zeichnen, sonst blieben sie nach
  // einem VODKA-Update gesperrt, bis die nächste Mod-Prüfung kommt (1.18.0).
  try { renderMods(); } catch { /* noch nicht bereit */ }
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

// ------------------------------------------------------------ Quelle (GitHub skuza-oss/vodka, sonst die GTA-HUB-Kopie)
function renderSrc() {
  const s = upd?.source;
  const st = !upd ? '' : upd.ok ? `  <span class="ok">${esc(t('proj.conn'))}</span>` : `  <span class="bad">${esc(t('proj.noConn'))}</span>`;
  const web = s?.web || P().web;
  const host = s?.host || P().host;
  const repo = s ? (s.mirror ? `${s.id} ${t('proj.copy')}` : s.custom ? `${s.id} ${t('csrc.tag')}` : s.id) : P().repo;
  $('#projSrcV').innerHTML = `<b>${esc(host)}</b> · ${esc(repo)}${st}`;
  $('#projSrc').title = web;
  $('#projSrc').onclick = () => window.vi.upd.open(web);
}
// ------------------------------------------------------------ Tequila statt VODKA: Wechsel und VODKA-Reste
const curBuild = () => 'tequila';
let leftovers = [];
async function renderBuild() {
  const card = $('#vodkaCard'); if (!card) return;
  leftovers = await window.vi.vodka.leftovers(pdir()).catch(() => []);
  card.classList.toggle('hidden', !leftovers.length);
  $('#vodkaList').innerHTML = leftovers.map((x) => `<li>${esc(x)}</li>`).join('');
}
async function removeVodka(askFirst = true) {
  leftovers = await window.vi.vodka.leftovers(pdir()).catch(() => []);
  if (!leftovers.length) return;
  if (running) return toast(t('msg.closeGame'), 'err');
  if (askFirst) {
    const ok = await ask({ kicker: 'VODKA', title: t('vdk.askT'), text: t('vdk.askX'), list: leftovers.map((x) => ({ hash: '✕', subject: x })), yes: t('vdk.yes'), no: t('vdk.no') });
    if (!ok) return renderBuild();
  }
  const r = await busy(() => window.vi.vodka.remove(pdir()));
  if (r && r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  renderBuild();
}
function bindBuild() {
  if ($('#btnVodkaDel')) $('#btnVodkaDel').onclick = () => removeVodka(true);
  renderBuild();
}
// ------------------------------------------------------------ Eigene Quellen (GitHub oder Gitea/Forgejo, vor den eingebauten)
const csrcAll = () => (Array.isArray(cfg.customSources) ? cfg.customSources : []);
const csrcList = () => csrcAll().filter((x) => x.build === curBuild());
// Die Liste des gewählten Builds ersetzen, die des anderen Builds bleibt stehen.
const csrcSet = (l) => { cfg.customSources = [...csrcAll().filter((x) => x.build !== curBuild()), ...l.map((x) => ({ ...x, build: curBuild() }))]; };
function csrcErr(r) {
  return r.error === 'net' ? t('csrc.net', { m: r.msg || '' }) : t('csrc.err.' + (r.error || 'url'));
}
function csrcShow(r) {
  const el = $('#csrcRes');
  el.className = 'muted csrc-res ' + (r ? (r.ok && r.count ? 'ok' : 'bad') : '');
  el.textContent = !r ? '' : !r.ok ? csrcErr(r)
    : r.count ? t('csrc.found', { h: r.host, r: r.id, n: r.count, v: r.newest }) : t('csrc.empty', { h: r.host, r: r.id });
}
function renderCsrc() {
  const list = csrcList(), box = $('#csrcList');
  if (!box) return;
  $('#csrcCount').textContent = list.length ? t('csrc.count', { n: list.filter((x) => x.on !== false).length, m: list.length }) : '';
  box.innerHTML = list.length ? '' : `<div class="muted" style="padding:6px 0">${esc(t('csrc.none'))}</div>`;
  list.forEach((x, i) => {
    const row = document.createElement('div');
    row.className = 'csrc-row' + (x.on === false ? ' off' : '');
    row.innerHTML = `<span class="u" title="${esc(x.url)}">${esc(x.url)}</span><span class="st">${i === 0 ? esc(t('csrc.first')) : ''}</span>` +
      `<button class="btn ghost sm" data-a="up" ${i === 0 ? 'disabled' : ''}>↑</button>` +
      `<button class="btn ghost sm" data-a="test">${esc(t('csrc.test'))}</button>` +
      `<button class="btn ghost sm" data-a="on">${esc(x.on === false ? t('csrc.on') : t('csrc.off'))}</button>` +
      `<button class="btn ghost sm danger" data-a="del">${esc(t('csrc.del'))}</button>`;
    row.querySelectorAll('button').forEach((b) => { b.onclick = async () => {
      const l = csrcList().slice();
      if (b.dataset.a === 'test') { b.disabled = true; csrcShow(await window.vi.upd.testSource(x.url)); b.disabled = false; return; }
      if (b.dataset.a === 'up' && i > 0) [l[i - 1], l[i]] = [l[i], l[i - 1]];
      if (b.dataset.a === 'on') l[i] = { ...l[i], on: l[i].on === false };
      if (b.dataset.a === 'del') l.splice(i, 1);
      csrcSet(l); save(); renderCsrc(); checkUpdates();
    }; });
    box.appendChild(row);
  });
}
function bindCsrc() {
  if (!$('#btnCsrcAdd')) return;
  $('#btnCsrcTest').onclick = async () => {
    const u = $('#inCsrc').value.trim(); if (!u) return;
    $('#btnCsrcTest').disabled = true; csrcShow({ ok: true, count: 0, host: '…', id: '' }); $('#csrcRes').textContent = t('csrc.testing');
    csrcShow(await window.vi.upd.testSource(u)); $('#btnCsrcTest').disabled = false;
  };
  $('#btnCsrcAdd').onclick = async () => {
    const u = $('#inCsrc').value.trim(); if (!u) return;
    if (csrcList().some((x) => x.url === u)) { csrcShow({ ok: false, error: 'dup' }); return; }
    $('#btnCsrcAdd').disabled = true;
    const r = await window.vi.upd.testSource(u);
    $('#btnCsrcAdd').disabled = false;
    csrcShow(r);
    if (!r.ok && r.error !== 'net') return;       // Tippfehler: nicht speichern; offline: trotzdem speichern
    csrcSet([...csrcList(), { url: u, on: true }]); save();
    $('#inCsrc').value = ''; renderCsrc(); checkUpdates(true);
  };
  $('#inCsrc').onkeydown = (e) => { if (e.key === 'Enter') $('#btnCsrcAdd').click(); };
  renderCsrc();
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
  renderSrc(); renderUpdates(); renderHistory(); renderBuild();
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
$('#dlgSkip').onclick = () => { cfg[skipKey()] = latestKey(); save(); $('#modal').classList.add('hidden'); renderUpdates(); };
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
  updating = false; renderTitleStatus();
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
  const wasSwap = !!upd.swap;
  const r = await busy(() => window.vi.upd.run(PROJECT, pdir()));
  await checkUpdates();
  if (wasSwap && r && r.ok) await removeVodka(true);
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
  renderMods();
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

// ------------------------------------------------------------ VODKA installieren (Paket, Laufzeitdateien, Einrichten)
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

// ------------------------------------------------------------ Spielstände (gemeinsam mit VODKAs eigenem Launcher)
let savesInfo = null;
async function syncSaves() {
  savesInfo = await window.vi.saves.sync(pdir());
  renderSaves();
}
function renderSaves() {
  if (!savesInfo) return;
  $('#inSaves').value = savesInfo.data;
  $('#savesHint').textContent = t(savesInfo.shared ? 'paths.savesShared' : 'paths.savesOwn');
  loadBackups();
}
// Spielstand-Sicherungen: vor jedem Spielstart und jeder Mod-Änderung angelegt (main.js, backupSaves).
let backups = [];
const when = (iso) => (iso ? new Date(iso).toLocaleString(LANG === 'en' ? 'en-GB' : 'de-DE', { dateStyle: 'short', timeStyle: 'short' }) : '?');
async function loadBackups() {
  backups = await window.vi.saves.backups();
  const sel = $('#selBak');
  sel.innerHTML = backups.length
    ? backups.map((b) => `<option value="${esc(b.name)}">${esc(t('paths.bakItem', { t: when(b.at), s: when(b.newest) }))}${b.why ? ` (${esc(t(`paths.bakWhy.${b.why}`))})` : ''}</option>`).join('')
    : `<option value="">${esc(t('paths.bakNone'))}</option>`;
  $('#btnBakRestore').disabled = !backups.length;
}
$('#btnBakOpen').onclick = () => window.vi.saves.openBak();
$('#btnBakRestore').onclick = async () => {
  if (running) return toast(t('msg.closeGame'), 'err');
  const b = backups.find((x) => x.name === $('#selBak').value);
  if (!b) return;
  const yes = await ask({ kicker: t('paths.bak'), title: t('paths.bakQ'), text: t('paths.bakQText', { t: when(b.newest || b.at) }), yes: t('paths.bakRestore'), no: t('dlg.later') });
  if (!yes) return;
  const r = await window.vi.saves.restore(pdir(), b.name);
  if (r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  loadBackups();
};

// ------------------------------------------------------------ Mods (optional)
// Jeder Mod einzeln: installieren, aktualisieren, an/aus. Nichts passiert ohne Klick; Updates werden nur angezeigt.
const MOD_INFO = {
  'protagonist-swap': {
    retired: { de: 'Nicht mehr dabei – der Modmee Character Editor übernimmt das (Looks anderer Figuren). Bitte entfernen.', en: 'No longer included – the Modmee Character Editor covers this (other characters’ looks). Please remove it.' },
    desc: { de: 'Spiele jede Story-Figur anstelle von Lucia oder Jason: eigenes Gesicht, Körper, Haare und Outfits, Missionen und Zwischensequenzen bleiben. Alle 312 Figuren, eigenes Menü im Spiel mit F5.', en: 'Play any story character in place of Lucia or Jason: their own face, body, hair and outfits, with missions and cutscenes unchanged. All 312 characters, its own in-game menu on F5.' },
    hint: { de: 'Im Spiel: F5 öffnet das Menü des Mods (Xbox-Controller: RB + Steuerkreuz rechts). Nach einem Figurenwechsel einmal speichern und laden.', en: 'In game: F5 opens the mod’s menu (Xbox controller: RB + D-pad right). After changing character, save and load once.' },
    off: { de: 'Ein Spielstand als andere Figur behält deren Kleidung. Vor dem Ausschalten im Spiel: F5 → Mod auf AUS, speichern, laden, Lucia und Jason je einmal spielen, wieder speichern. Erst dann ausschalten.', en: 'A save made as another character keeps their clothes. Before switching off, in game: F5 → Mod OFF, save, load, play as Lucia and Jason once each, save again. Only then switch it off.' },
  },
  modmee: {
    icon: '<circle cx="12" cy="7.5" r="3.5"/><path d="M5 21c.6-4 3.3-6.5 7-6.5s6.4 2.5 7 6.5"/><path d="M16.5 3.5l1.2-1.2M19.5 6.5l1.4-.4M18.8 10l1.2.8"/>',
    desc: { de: 'Charakter-Editor im Spiel: Gesicht, Körper, Größe, Hautton, Haare, Make-up, Tattoos und Kleidung von Lucia und Jason anpassen oder den ganzen Look einer anderen Figur übernehmen. Läuft auf VISE.', en: 'In-game character editor: reshape Lucia’s and Jason’s face, body, size, skin tone, hair, make-up, tattoos and clothes, or take over another character’s whole look. Runs on VISE.' },
    hint: { de: 'Im Spiel: F5 öffnet den Editor (Controller: RB halten + Steuerkreuz rechts). „Repair body“ und „Back to the original“ reparieren eine Figur, die unvollständig aussieht. Der Launcher sichert vor jedem Spielstart deine Spielstände (Pfade → Spielstand-Sicherungen).', en: 'In game: F5 opens the editor (controller: hold RB + D-pad right). “Repair body” and “Back to the original” fix a character that looks incomplete. The launcher backs up your saves before every game start (Paths → Save backups).' },
    off: { de: 'Ein Spielstand kann den geänderten Look behalten. Vor dem Ausschalten im Spiel: F5 → „Back to the original“ für Lucia und Jason, F5 schließen, in einen neuen Platz speichern. Erst dann ausschalten.', en: 'A save can keep the changed look. Before switching off, in game: F5 → “Back to the original” for Lucia and Jason, close F5, save to a new slot. Only then switch it off.' },
    del: { de: 'Ein Spielstand kann den geänderten Look behalten – ohne Modmee lässt er sich dann nicht mehr reparieren. Vorher im Spiel: F5 → „Back to the original“ für Lucia und Jason, F5 schließen, in einen neuen Platz speichern. Entfernt werden auch deine gespeicherten Figuren und Looks (modmee_characters, modmee_saved) und modmee.ini.', en: 'A save can keep the changed look – without Modmee it can’t be repaired any more. First, in game: F5 → “Back to the original” for Lucia and Jason, close F5, save to a new slot. Your saved characters and looks (modmee_characters, modmee_saved) and modmee.ini are removed too.' },
  },
  vise: {
    icon: '<path d="M4 7l8-4 8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 17l8 4 8-4"/>',
    desc: { de: 'VI Script Extender: der Lader, auf dem der Modmee Character Editor läuft. Installiert wird nur der Kern – ohne VISEs eigenes Menü (F4/F10) und ohne seine Maus-/Tastatur-Steuerung, damit VODKAs Steuerung bleibt, wie sie ist.', en: 'VI Script Extender: the loader the Modmee Character Editor runs on. Only its core is installed – without VISE’s own menu (F4/F10) and without its mouse/keyboard layer, so VODKA’s controls stay as they are.' },
  },
  kerosene: {
    icon: '<path d="M12 3c1.2 3.4 5 5.3 5 10a5 5 0 0 1-10 0c0-2.2 1-3.7 2.2-4.9.3 1.6 1.1 2.6 2.3 3.1C11 9 11.2 5.8 12 3z"/><path d="M12 21a2.3 2.3 0 0 1-2.3-2.3c0-1.5 1.3-2.3 2.3-3.7 1 1.4 2.3 2.2 2.3 3.7A2.3 2.3 0 0 1 12 21z"/>',
    desc: { de: 'Mod-Menü und Trainer für den Story-Modus: Fahrzeuge, Figuren und Objekte erzeugen, Teleport, Garderobe, Mod-Shop, Wetter, Spooner, Sandbox und mehr – alles in einem Menü im Spiel. Nur Story-Modus, nie online.', en: 'A story-mode mod menu and trainer: spawn vehicles, peds and objects, teleport, wardrobe, mod shop, weather, Spooner, Sandbox and more – all in one in-game menu. Story mode only, never online.' },
    hint: { de: 'Im Spiel: F4 öffnet das Menü (Xbox-Controller: RB + Steuerkreuz links). Unter VODKA außerdem F1 Spooner, F2 Ghost Observer, F3 saubere Aufnahme, F11 Noclip, F12 Ich-Perspektive. Meldet Windows Defender Kerosene.asi als „Wacatac.B!ml“, ist das laut Kerosene ein Fehlalarm (eine Vermutung, kein bekannter Schädling).', en: 'In game: F4 opens the menu (Xbox controller: RB + D-pad left). Under VODKA also F1 Spooner, F2 Ghost Observer, F3 clean recording, F11 Noclip, F12 first person. If Windows Defender flags Kerosene.asi as “Wacatac.B!ml”, Kerosene says that is a false positive (a guess, not a known threat).' },
  },
};
let mods = [];
const L2 = (x) => (x ? x[LANG] ?? x.de : '');
function renderMods() {
  const busyNow = running || updating || installing;
  $('#modList').innerHTML = mods.map((m) => {
    const info = MOD_INFO[m.id] || {};
    const badge = m.update ? `<span class="mod-badge upd">${esc(t('mods.updBadge'))}</span>`
      : m.state === 'on' ? `<span class="mod-badge on">${esc(t('mods.on'))}</span>`
        : m.state === 'off' ? `<span class="mod-badge">${esc(t('mods.off'))}</span>` : `<span class="mod-badge">${esc(t('mods.notInst'))}</span>`;
    const ver = m.state === 'none' ? (m.latest ? t('mods.latest', { v: m.latest.tag }) : '')
      : `${t('mods.installed', { v: m.tag })}${m.update && m.latest ? ` · ${t('mods.newer', { v: m.latest.tag })}` : ''}`;
    const btns = m.retired
      ? `<button class="btn ghost danger" data-mod-del="${m.id}" ${busyNow ? 'disabled' : ''}>${esc(t('mods.remove'))}</button>`
      : m.state === 'none'
      ? `<button class="btn primary" data-mod-inst="${m.id}" ${busyNow ? 'disabled' : ''}>${esc(t('mods.install'))}</button>`
      : `${m.update ? `<button class="btn primary" data-mod-inst="${m.id}" ${busyNow ? 'disabled' : ''}>${esc(t('mods.update'))}</button>` : ''}
         <button class="btn ghost" data-mod-tog="${m.id}" data-on="${m.state === 'on' ? 0 : 1}" ${busyNow ? 'disabled' : ''}>${esc(t(m.state === 'on' ? 'mods.turnOff' : 'mods.turnOn'))}</button>
         <button class="btn ghost danger" data-mod-del="${m.id}" ${busyNow ? 'disabled' : ''}>${esc(t('mods.remove'))}</button>`;
    const notes = m.update && m.latest?.notes ? `<details class="mod-notes"><summary>${esc(t('mods.whatsNew', { v: m.latest.tag }))}</summary><div class="notes">${notesHtml(m.latest.notes, 25)}</div></details>` : '';
    const warn = (m.retired ? `<div class="mod-warn">⚠ ${esc(info.retired ? L2(info.retired) : t('mods.retired'))}</div>` : '')
      + (m.neededBy?.length ? `<div class="mod-desc mod-hint">${esc(t('mods.base', { m: m.neededBy.map((id) => mods.find((x) => x.id === id)?.name || id).join(', ') }))}</div>` : '')
      + (m.conflicts || []).map((f) => `<div class="mod-warn">⚠ ${esc(t('mods.conflict', { f }))}</div>`).join('') + (m.ok === false ? `<div class="mod-warn">${esc(t('mods.offline'))}</div>` : '');
    return `<div class="card mod-card">
      <div class="mod-top">
        <div class="mod-ic"><svg viewBox="0 0 24 24">${info.icon || '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19a5.5 5.5 0 0 1 11 0"/><path d="M16 7.5h4.5M18.5 5.5l2 2-2 2M20.5 15.5H16M18 13.5l-2 2 2 2"/>'}</svg></div>
        <div class="mod-main">
          <div class="mod-name">${esc(m.name)}</div>
          <div class="mod-by">${esc(t('mods.by', { a: m.by }))}</div>
          <div class="mod-desc">${esc(L2(info.desc))}</div>
        </div>
        <div class="mod-side">${badge}</div>
      </div>
      ${m.state === 'on' && info.hint ? `<div class="mod-desc mod-hint">${esc(L2(info.hint))}</div>` : ''}
      ${warn}${notes}
      <div class="mod-row">
        <span class="muted">${esc(ver)}</span><span class="sp"></span>
        <button class="btn ghost" data-mod-web="${esc(m.web)}">${esc(t('mods.page'))}</button>
        ${btns}
      </div>
    </div>`;
  }).join('') || `<div class="card"><div class="muted" style="padding:14px 0">${esc(t('mods.none'))}</div></div>`;
  $$('[data-mod-web]').forEach((b) => (b.onclick = () => window.vi.upd.open(b.dataset.modWeb)));
  $$('[data-mod-inst]').forEach((b) => (b.onclick = () => modInstall(b.dataset.modInst)));
  $$('[data-mod-tog]').forEach((b) => (b.onclick = () => modToggle(b.dataset.modTog, b.dataset.on === '1')));
  $$('[data-mod-del]').forEach((b) => (b.onclick = () => modRemove(b.dataset.modDel)));
  $('#navModsDot').classList.toggle('on', mods.some((m) => m.update));
}
async function loadMods(online = false) {
  const dir = pdir();
  const list = await window.vi.mods.list(dir);
  const prev = Object.fromEntries(mods.map((m) => [m.id, m]));
  mods = list.map((m) => ({ ...prev[m.id], ...m, update: prev[m.id]?.latest ? m.state !== 'none' && m.tag !== prev[m.id].latest.tag : false }));
  renderMods();
  if (!online) return;
  $('#btnModsCheck').disabled = true;
  mods = await window.vi.mods.check(dir);
  $('#btnModsCheck').disabled = false;
  renderMods();
}
async function modInstall(id) {
  if (running) return toast(t('msg.closeGame'), 'err');
  const log = $('#modsLog'); if (log.dataset.fresh !== '0') { log.innerHTML = ''; log.dataset.fresh = '0'; }
  installing = true; renderMods(); renderTitleStatus();
  const r = await window.vi.mods.install(pdir(), id);
  installing = false;
  if (r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  await loadMods(true);
  renderTitleStatus();
}
async function modToggle(id, on) {
  if (running) return toast(t('msg.closeGame'), 'err');
  const info = MOD_INFO[id] || {};
  if (!on && info.off) {
    const m = mods.find((x) => x.id === id);
    const yes = await ask({ kicker: t('mods.title'), title: t('mods.offQ', { m: m?.name || id }), text: L2(info.off), yes: t('mods.turnOff'), no: t('dlg.later') });
    if (!yes) return;
  }
  const r = await window.vi.mods.toggle(pdir(), id, on);
  if (r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  await loadMods();
}
async function modRemove(id) {
  if (running) return toast(t('msg.closeGame'), 'err');
  const m = mods.find((x) => x.id === id);
  const del = (MOD_INFO[id] || {}).del;
  const yes = await ask({ kicker: t('mods.title'), title: t('mods.removeQ', { m: m?.name || id }), text: (del ? `${L2(del)}\n\n` : '') + t('mods.removeText'), yes: t('mods.remove'), no: t('mods.keep') });
  if (!yes) return;
  const log = $('#modsLog'); if (log.dataset.fresh !== '0') { log.innerHTML = ''; log.dataset.fresh = '0'; }
  installing = true; renderMods(); renderTitleStatus();
  const r = await window.vi.mods.remove(pdir(), id);
  installing = false;
  if (r.msg) toast(r.msg, r.ok ? 'ok' : 'err');
  await loadMods();
  renderTitleStatus();
}
window.vi.on('mods:log', (l) => appendLog($('#modsLog'), l));
$('#btnModsCheck').onclick = () => loadMods(true);
$('#btnModsFolder').onclick = () => window.vi.mods.open(pdir());

// ------------------------------------------------------------ Projekt (nur noch VODKA; bis 1.14 auch LarpCity)
function lockProj() { /* kein Umschalter mehr */ }
function applyProject() {
  document.body.classList.add('p-vodka');
  $('#heroKicker').textContent = P().kicker;
  document.title = `LQID VI Launcher · ${P().name}`;
  applyI18n();
  $('#inLarp').value = pdir(); $('#inDir').value = pdir();
  istate = {}; renderInst();
  renderSettings();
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
  // Ab 1.15 nur noch VODKA: LarpCity-Reste aus der Konfiguration (der alte Ordner larpDir bleibt für den Umstieg).
  for (const k of ['skippedUpd', 'skip_larp']) if (k in cfg) { delete cfg[k]; save(); }
  if (cfg.project !== 'vodka') { cfg.project = 'vodka'; save(); }
  PROJECT = cfg.project;
  // Ab 1.13.1 fragt der Launcher wieder vor jedem Update (mit den Änderungen); automatisch nur, wenn man es einschaltet.
  if (!cfg.askMig) { cfg.pkgAuto = 'off'; cfg.askMig = 1; save(); }
  if (!cfg.pkgPre) { cfg.pkgPre = 'off'; save(); }
  setLang(cfg.lang || 'de', false);
  if (cfg.banner) { const kept = await window.vi.sys.importImage(cfg.banner); if (kept && kept !== cfg.banner) { cfg.banner = kept; save(); } }
  bindPaths(); applyProject(); applyBanner(); renderSrc(); bindCsrc(); bindBuild();
  checkInst();
  await loadMenu();
  renderTitleStatus();
  await refreshSystem();
  setTimeout(() => checkUpdates(), 800);
  setInterval(() => checkUpdates(), 30 * 60 * 1000);
  syncSaves();
  loadMods();
  setTimeout(() => loadMods(true), 4000);
  setInterval(() => loadMods(true), 30 * 60 * 1000);
  setTimeout(() => checkSelf(), 2500);
  setInterval(() => checkSelf(), 6 * 3600e3);
  window.addEventListener('focus', () => { refreshSystem(); loadMenu(); });
})();
