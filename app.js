// ============================================================
// Reference values (custom overrides support retained from original)
// ============================================================
let REF_VALUES = REF_VALUES_BUILTIN;
async function loadRefValueOverrides(){
  try{
    const raw = localStorage.getItem('refvalues_custom');
    if (raw){
      const custom = JSON.parse(raw);
      REF_VALUES = {
        source: custom.source || REF_VALUES_BUILTIN.source,
        exact: { ...REF_VALUES_BUILTIN.exact, ...(custom.exact || {}) },
        prefix: { ...REF_VALUES_BUILTIN.prefix, ...(custom.prefix || {}) },
      };
    }
  } catch(e){ /* no custom overrides */ }
}
loadRefValueOverrides();

// pre-lowercase descriptions for faster search (same as original)
DATA.forEach(d => { d._descLower = d.desc.toLowerCase(); });

// ============================================================
// Search state (mode/wholeWord/sort kept at original defaults;
// controls simplified out of the UI per redesign, logic untouched)
// ============================================================
const PAGE_SIZE = 20;
let currentResults = [];
let shown = 0;
const mode = 'both';       // 'hs' | 'desc' | 'both' — unchanged default from original
const wholeWord = false;   // unchanged default from original
const sortMode = 'default';// unchanged default from original

const searchEl = document.getElementById('search');
const resultsEl = document.getElementById('results');
const resultsCountEl = document.getElementById('resultsCount');
const loadMoreBtn = document.getElementById('loadMore');
const clearBtn = document.getElementById('clearBtn');
const micBtn = document.getElementById('micBtn');
const scanBtn = document.getElementById('scanBtn');

document.getElementById('totalCount').textContent = DATA.length.toLocaleString();
const chapters = new Set(DATA.map(d => d.hs.slice(0,2)));
document.getElementById('chapterCount').textContent = chapters.size;
document.getElementById('lastUpdated').textContent = 'FY 26-27';

// ============================================================
// Core search — filtering and sorting logic reproduced exactly
// from the original implementation (not modified).
// ============================================================
function runSearch(recordHistory){
  const raw = searchEl.value.trim();
  shown = 0;

  if (!raw){
    currentResults = [];
    renderHome();
    resultsCountEl.textContent = '';
    loadMoreBtn.style.display = 'none';
    return;
  }

  const q = raw.toLowerCase();
  const isNumericQuery = /^\d+$/.test(raw);
  const words = q.split(/\s+/).filter(Boolean);
  const wordRegexes = words.map(w => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'));

  let matches = DATA.filter(d => {
    let hsMatch = false, descMatch = false;
    if (mode === 'hs' || mode === 'both'){
      hsMatch = d.hs.includes(q);
    }
    if (mode === 'desc' || mode === 'both'){
      const dl = d._descLower;
      descMatch = wholeWord
        ? wordRegexes.every(re => re.test(dl))
        : words.every(w => dl.includes(w));
    }
    if (mode === 'hs') return hsMatch;
    if (mode === 'desc') return descMatch;
    return hsMatch || descMatch;
  });

  if (sortMode === 'tti_desc'){
    matches = matches.slice().sort((a,b) => (b.tti ?? -1) - (a.tti ?? -1));
  } else if (sortMode === 'tti_asc'){
    matches = matches.slice().sort((a,b) => (a.tti ?? 9e9) - (b.tti ?? 9e9));
  } else if (isNumericQuery && (mode === 'hs' || mode === 'both')){
    matches = matches.slice().sort((a,b) => {
      const aExact = a.hs === raw, bExact = b.hs === raw;
      if (aExact !== bExact) return aExact ? -1 : 1;
      const aPre = a.hs.startsWith(raw), bPre = b.hs.startsWith(raw);
      if (aPre !== bPre) return aPre ? -1 : 1;
      return a.hs.localeCompare(b.hs);
    });
  } else if ((mode === 'desc' || mode === 'both') && words.length){
    const wordRes = words.map(w => new RegExp('\\b' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\b', 'i'));
    const scoreOf = (d) => {
      const dl = d._descLower;
      const firstWord = (dl.match(/^[a-z0-9]+/) || [''])[0];
      let score = 0;
      words.forEach((w, i) => {
        if (dl === w) score += 1000;
        else if (firstWord === w || firstWord.startsWith(w) || w.startsWith(firstWord)) score += 400;
        else if (dl.startsWith(w)) score += 350;
        else if (wordRes[i].test(dl)) score += 100;
        else {
          const idx = dl.indexOf(w);
          if (idx > 0) score += Math.max(0, 20 - idx);
        }
      });
      return score;
    };
    matches = matches
      .map(d => ({ d, s: scoreOf(d) }))
      .sort((a, b) => (b.s - a.s) || a.d.hs.localeCompare(b.d.hs))
      .map(x => x.d);
  }

  currentResults = matches;
  if (recordHistory) addHistory(raw);
  const highlightTerms = mode === 'hs' ? [] : words.concat(isNumericQuery ? [raw] : []);
  render(highlightTerms, raw, wholeWord);
}

const debouncedSearch = debounce(() => runSearch(false), 150);
searchEl.addEventListener('input', debouncedSearch);
searchEl.addEventListener('change', () => runSearch(true));
searchEl.addEventListener('keydown', (e) => { if (e.key === 'Enter') runSearch(true); });

clearBtn.addEventListener('click', () => {
  searchEl.value = '';
  runSearch(false);
  searchEl.focus();
});

function setQuery(text){
  searchEl.value = text;
  runSearch(true);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ============================================================
// Home screen: quick stats already in DOM; recent searches + favorites
// ============================================================
function renderHome(){
  resultsCountEl.textContent = '';
  const history = getHistory();
  const favs = getFavorites();

  let html = '';

  html += `<div class="section-title" style="padding-left:2px;">Recent searches</div>`;
  if (history.length){
    html += `<div class="chip-row" style="padding:0 0 6px;">` +
      history.slice(0, 8).map(item => `<div class="chip" data-query="${escapeHtml(item.q)}"><span class="material-icons">history</span>${escapeHtml(item.q)}</div>`).join('') +
      `</div>`;
  } else {
    html += `<div class="empty-state" style="padding:16px 0;"><p>Your recent searches will show up here.</p></div>`;
  }

  html += `<div class="section-title" style="padding-left:2px;">Favorites</div>`;
  if (favs.length){
    html += `<div class="chip-row" style="padding:0 0 6px;">` +
      favs.map(hs => {
        const d = DATA.find(x => x.hs === hs);
        return `<div class="chip fav" data-query="${hs}"><span class="material-icons">star</span>${hs}${d ? ' · ' + fmtPct(d.tti) : ''}</div>`;
      }).join('') +
      `</div>`;
  } else {
    html += `<div class="empty-state" style="padding:16px 0;"><p>Tap the star on any result to save it here.</p></div>`;
  }

  resultsEl.innerHTML = html;

  resultsEl.querySelectorAll('.chip[data-query]').forEach(chip => {
    chip.addEventListener('click', () => setQuery(chip.getAttribute('data-query')));
  });

  loadMoreBtn.style.display = 'none';
}

// ============================================================
// Results rendering (cards)
// ============================================================
function render(highlightTerms, raw, wholeWordFlag){
  resultsEl.innerHTML = '';
  if (currentResults.length === 0){
    resultsEl.innerHTML = `
      <div class="empty-state">
        <span class="material-icons">search_off</span>
        <h3>No matching entries</h3>
        <p>Nothing in the FY 2026–27 schedule matches "${escapeHtml(raw)}". Try a shorter term or a different HS prefix.</p>
      </div>`;
    resultsCountEl.textContent = '';
    loadMoreBtn.style.display = 'none';
    return;
  }
  resultsCountEl.innerHTML = `<b>${currentResults.length.toLocaleString()}</b> matching HS lines`;
  appendCards(highlightTerms, wholeWordFlag);
}

function appendCards(highlightTerms, wholeWordFlag){
  const slice = currentResults.slice(shown, shown + PAGE_SIZE);
  const frag = document.createDocumentFragment();

  slice.forEach(d => {
    const card = document.createElement('div');
    card.className = 'card';

    const sCls = stampClass(d.tti);
    const favActive = isFavorite(d.hs) ? 'active' : '';

    const main = document.createElement('div');
    main.className = 'card-main';
    main.innerHTML = `
      <div style="flex:1; min-width:0; display:flex; flex-direction:column; gap:3px;">
        <div class="hs-code">${highlight(d.hs, highlightTerms, wholeWordFlag)}</div>
        <div class="card-desc">${highlight(d.desc, highlightTerms, wholeWordFlag)}</div>
      </div>
      <div class="tti-badge ${sCls}"><span class="lbl">TTI</span>${fmtPct(d.tti)}</div>
      <button class="fav-btn ${favActive}" aria-label="Toggle favorite" data-hs="${d.hs}">
        <span class="material-icons">${favActive ? 'star' : 'star_border'}</span>
      </button>
      <span class="material-icons chev">expand_more</span>
    `;

    const detail = document.createElement('div');
    detail.className = 'card-detail';

    main.addEventListener('click', (e) => {
      if (e.target.closest('.fav-btn')) return;
      const willOpen = !card.classList.contains('open');
      card.classList.toggle('open');
      if (willOpen && !detail.dataset.built){
        detail.innerHTML = buildDetail(d);
        detail.dataset.built = '1';
      }
      detail.style.maxHeight = willOpen ? detail.scrollHeight + 'px' : 0;
    });

    main.querySelector('.fav-btn').addEventListener('click', (e) => {
      e.stopPropagation();
      const nowActive = toggleFavorite(d.hs);
      const btn = e.currentTarget;
      btn.classList.toggle('active', nowActive);
      btn.querySelector('.material-icons').textContent = nowActive ? 'star' : 'star_border';
      showToast(nowActive ? 'Added to favorites' : 'Removed from favorites');
    });

    card.appendChild(main);
    card.appendChild(detail);
    frag.appendChild(card);
  });

  resultsEl.appendChild(frag);
  shown += slice.length;
  loadMoreBtn.style.display = shown < currentResults.length ? 'block' : 'none';
}

loadMoreBtn.addEventListener('click', () => {
  const raw = searchEl.value.trim();
  const isNumericQuery = /^\d+$/.test(raw);
  const words = raw.toLowerCase().split(/\s+/).filter(Boolean);
  const highlightTerms = mode === 'hs' ? [] : words.concat(isNumericQuery ? [raw.toLowerCase()] : []);
  appendCards(highlightTerms, wholeWord);
});

// ============================================================
// Card detail: duty table + reference value + FY comparison + actions
// ============================================================
function buildDetail(d){
  const rows = [
    ['CD', 'Customs Duty', d.cd],
    ['SD', 'Supplementary Duty', d.sd],
    ['RD', 'Regulatory Duty', d.rd],
    ['VAT', 'Value Added Tax', d.vat],
    ['AIT', 'Advance Income Tax', d.ait],
    ['AT', 'Advance Tax', d.at],
  ];
  const tableRows = rows.map(([code,label,v]) =>
    `<tr><td>${code} — ${label}</td><td class="val">${fmtPct(v)}</td></tr>`
  ).join('');

  return `
    <div class="detail-inner">
      <table class="duty-table">
        <thead><tr><th>Component</th><th style="text-align:right">Rate</th></tr></thead>
        <tbody>
          ${tableRows}
          <tr><td>TTI — Total Tax Incidence</td><td class="val">${fmtPct(d.tti)}</td></tr>
        </tbody>
      </table>
      ${(d.cd > 100 || d.sd > 100) ? '<p style="font-size:11px;color:var(--text-soft);margin-top:8px;">This entry carries a specific duty amount (not a percentage) per the source schedule.</p>' : ''}
      ${buildRefValueMini(d)}
      ${buildCompareMini(d)}
      <div class="actions-row">
        <button class="mini-btn" data-action="copy-hs" data-hs="${d.hs}"><span class="material-icons">tag</span>Copy HS</button>
        <button class="mini-btn" data-action="copy-summary" data-hs="${d.hs}"><span class="material-icons">content_copy</span>Copy summary</button>
        <button class="mini-btn" data-action="print" data-hs="${d.hs}"><span class="material-icons">print</span>Print</button>
        <button class="mini-btn" data-action="pdf" data-hs="${d.hs}"><span class="material-icons">picture_as_pdf</span>PDF</button>
        <button class="mini-btn" data-action="share" data-hs="${d.hs}"><span class="material-icons">share</span>Share</button>
      </div>
    </div>
  `;
}

function buildRefValueMini(d){
  const entry = REF_VALUES.exact[d.hs] || REF_VALUES.prefix[d.hs.slice(0,4)];
  if (!entry) return '';
  const amount = entry.value === null ? 'Formula-based' : `${fmt(entry.value)} USD / ${entry.unit}`;
  return `<p style="font-size:11.5px;color:var(--text-soft);margin-top:10px;"><b style="color:var(--text);">Min. reference value:</b> ${escapeHtml(amount)}${entry.note ? ' — ' + escapeHtml(entry.note) : ''}</p>`;
}

function buildCompareMini(d){
  const prev = d.prev;
  if (!prev) return `<div class="compare-banner flat"><span class="material-icons">info</span>No FY 2025-26 record for this code</div>`;
  if (prev.tti === d.tti) return `<div class="compare-banner flat"><span class="material-icons">check_circle</span>Unchanged vs FY 2025-26</div>`;
  const a = prev.tti ?? 0, b = d.tti ?? 0;
  const up = (b - a) > 0;
  return `<div class="compare-banner ${up ? 'up' : 'down'}">
    <span class="material-icons">${up ? 'trending_up' : 'trending_down'}</span>
    TTI ${fmtPct(prev.tti)} → ${fmtPct(d.tti)} vs FY 2025-26
  </div>`;
}

// Delegate action buttons (copy / print / pdf / share)
resultsEl.addEventListener('click', async (e) => {
  const btn = e.target.closest('.mini-btn');
  if (!btn) return;
  e.stopPropagation();
  const hs = btn.getAttribute('data-hs');
  const d = DATA.find(x => x.hs === hs);
  if (!d) return;
  const action = btn.getAttribute('data-action');

  if (action === 'copy-hs'){
    const ok = await copyText(d.hs);
    flashCopied(btn, ok);
  } else if (action === 'copy-summary'){
    const ok = await copyText(summaryPlainText(d));
    flashCopied(btn, ok);
    showToast(ok ? 'Summary copied' : 'Could not copy');
  } else if (action === 'print'){
    printSummary(d);
  } else if (action === 'pdf'){
    downloadSummaryPdf(d);
  } else if (action === 'share'){
    shareSummary(d);
  }
});

function flashCopied(btn, ok){
  if (!ok) return;
  btn.classList.add('copied');
  const icon = btn.querySelector('.material-icons');
  const orig = icon.textContent;
  icon.textContent = 'check';
  setTimeout(() => { btn.classList.remove('copied'); icon.textContent = orig; }, 1200);
}

// ============================================================
// Voice search (Web Speech API)
// ============================================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognition){
  const recog = new SpeechRecognition();
  recog.lang = 'en-US';
  recog.interimResults = false;
  recog.maxAlternatives = 1;
  micBtn.addEventListener('click', () => {
    micBtn.classList.add('mic-listening');
    try { recog.start(); } catch(e){ /* already started */ }
  });
  recog.addEventListener('result', (e) => {
    const text = e.results[0][0].transcript;
    searchEl.value = text;
    runSearch(true);
  });
  recog.addEventListener('end', () => micBtn.classList.remove('mic-listening'));
  recog.addEventListener('error', () => {
    micBtn.classList.remove('mic-listening');
    showToast('Voice search unavailable');
  });
} else {
  micBtn.disabled = true;
}

// Barcode/QR — placeholder for future release
scanBtn.addEventListener('click', () => showToast('Barcode/QR scan — coming soon'));

// ============================================================
// Theme toggle
// ============================================================
applyTheme();
document.getElementById('themeToggle').addEventListener('click', () => {
  toggleTheme();
});

// ============================================================
// View router placeholder (replaced below)
// ============================================================

// ============================================================
// Scroll-to-top button
// ============================================================
const scrollTopBtn = document.getElementById('scrollTopBtn');
window.addEventListener('scroll', () => {
  scrollTopBtn.classList.toggle('show', window.scrollY > 500);
}, { passive: true });
scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

// ============================================================
// PWA: service worker + install prompt
// ============================================================
if ('serviceWorker' in navigator){
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.deferredInstallPrompt = e;
});
window.addEventListener('appinstalled', () => {
  window.deferredInstallPrompt = null;
  showToast('App installed');
});

// ============================================================
// Initial paint
// ============================================================
renderHome();
