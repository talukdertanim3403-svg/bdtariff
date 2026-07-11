// ---------- Formatting ----------
function fmt(n){
  if (n === null || n === undefined) return '—';
  return (n % 1 === 0) ? n.toFixed(0) : n.toFixed(2);
}
function fmtPct(n){
  if (n === null || n === undefined) return '—';
  return fmt(n) + '%';
}
function escapeHtml(str){
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
function highlight(text, terms, wholeWord){
  if (!terms || !terms.length) return escapeHtml(text);
  let escaped = escapeHtml(text);
  terms.forEach(t => {
    if (!t) return;
    const esc = t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = wholeWord ? ('\\b(' + esc + ')\\b') : ('(' + esc + ')');
    const re = new RegExp(pattern, 'ig');
    escaped = escaped.replace(re, '<mark>$1</mark>');
  });
  return escaped;
}
function stampClass(tti){
  if (tti === null || tti === undefined) return 'gray';
  if (tti <= 10) return 'green';
  if (tti <= 30) return 'amber';
  return 'red';
}

// ---------- Debounce ----------
function debounce(fn, wait){
  let t;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
}

// ---------- Local storage helpers (favorites / history) ----------
const LS_FAVORITES = 'tariff_favorites_v1';
const LS_HISTORY = 'tariff_history_v1';

function getFavorites(){
  try { return JSON.parse(localStorage.getItem(LS_FAVORITES) || '[]'); }
  catch(e){ return []; }
}
function isFavorite(hs){
  return getFavorites().includes(hs);
}
function toggleFavorite(hs){
  let favs = getFavorites();
  if (favs.includes(hs)) favs = favs.filter(x => x !== hs);
  else favs.unshift(hs);
  localStorage.setItem(LS_FAVORITES, JSON.stringify(favs.slice(0, 100)));
  return favs.includes(hs);
}

function getHistory(){
  let raw;
  try { raw = JSON.parse(localStorage.getItem(LS_HISTORY) || '[]'); }
  catch(e){ return []; }
  if (!Array.isArray(raw)) return [];
  const list = raw.map(item => (typeof item === 'string') ? { q: item, ts: Date.now(), pinned: false } : item);
  return list.slice().sort((a,b) => {
    if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
    return (b.ts || 0) - (a.ts || 0);
  });
}
function addHistory(query){
  if (!query) return;
  const existing = getHistory().find(item => item.q.toLowerCase() === query.toLowerCase());
  let hist = getHistory().filter(item => item.q.toLowerCase() !== query.toLowerCase());
  hist.unshift({ q: query, ts: Date.now(), pinned: existing ? !!existing.pinned : false });
  localStorage.setItem(LS_HISTORY, JSON.stringify(hist.slice(0, 60)));
}
function removeHistoryItem(query){
  const hist = getHistory().filter(item => item.q !== query);
  localStorage.setItem(LS_HISTORY, JSON.stringify(hist));
}
function togglePinHistory(query){
  const hist = getHistory().map(item => item.q === query ? { ...item, pinned: !item.pinned } : item);
  localStorage.setItem(LS_HISTORY, JSON.stringify(hist));
}
function clearHistory(){
  const pinned = getHistory().filter(item => item.pinned);
  localStorage.setItem(LS_HISTORY, JSON.stringify(pinned));
}

function timeAgo(ts){
  if (!ts) return '';
  const diff = Date.now() - ts;
  const min = 60000, hr = 3600000, day = 86400000;
  if (diff < min) return 'Just now';
  if (diff < hr) return Math.floor(diff / min) + 'm ago';
  if (diff < day) return Math.floor(diff / hr) + 'h ago';
  if (diff < day * 7) return Math.floor(diff / day) + 'd ago';
  return new Date(ts).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ---------- Recently viewed (separate from search history) ----------
const LS_RECENT_VIEWED = 'tariff_recent_viewed_v1';
function addRecentlyViewed(hs){
  if (!hs) return;
  let list = getRecentlyViewed().filter(item => item.hs !== hs);
  list.unshift({ hs, ts: Date.now() });
  localStorage.setItem(LS_RECENT_VIEWED, JSON.stringify(list.slice(0, 40)));
}
function getRecentlyViewed(){
  try { const raw = JSON.parse(localStorage.getItem(LS_RECENT_VIEWED) || '[]'); return Array.isArray(raw) ? raw : []; }
  catch(e){ return []; }
}

// ---------- Theme ----------
function getTheme(){
  return localStorage.getItem('tariff_theme') || 'auto';
}
function setTheme(mode){
  localStorage.setItem('tariff_theme', mode);
  applyTheme();
}
function applyTheme(){
  const mode = getTheme();
  const root = document.documentElement;
  if (mode === 'auto') root.removeAttribute('data-theme');
  else root.setAttribute('data-theme', mode);
}
function toggleTheme(){
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const current = getTheme();
  const effectiveDark = current === 'dark' || (current === 'auto' && prefersDark);
  setTheme(effectiveDark ? 'light' : 'dark');
}

// ---------- Copy to clipboard ----------
async function copyText(text){
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch(e){
    return false;
  }
}

// ---------- Share ----------
async function shareText(title, text){
  if (navigator.share){
    try { await navigator.share({ title, text }); return true; }
    catch(e){ return false; }
  }
  return copyText(text);
}

// ---------- Toast ----------
let toastTimer;
function showToast(msg){
  let el = document.getElementById('toast');
  if (!el){
    el = document.createElement('div');
    el.id = 'toast';
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 1800);
}
