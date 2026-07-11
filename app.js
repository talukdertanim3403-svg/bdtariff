// ============================================================
// Reference values (custom overrides support retained from original)
// No built-in minimum-reference-value dataset ships with this
// project, so this defaults to empty — buildRefValueMini() below
// simply shows nothing until real data is supplied via the
// 'refvalues_custom' localStorage override.
// ============================================================
// ============================================================
// Reference values (REF_VALUES_BUILTIN is defined in data.js;
// this just wires in optional local overrides on top of it)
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

const homeSectionsEl = document.getElementById('homeSections');
const searchResultsWrapEl = document.getElementById('searchResultsWrap');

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
// Home screen — delegates to buildHomeSections() in home.js
// ============================================================
function renderHome(){
  searchResultsWrapEl.hidden = true;
  homeSectionsEl.hidden = false;
  if (typeof buildHomeSections === 'function') buildHomeSections();
}

// ============================================================
// Results rendering (cards)
// ============================================================
function render(highlightTerms, raw, wholeWordFlag){
  homeSectionsEl.hidden = true;
  searchResultsWrapEl.hidden = false;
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
        wireDetailExtras(detail, d, card);
      }
      if (willOpen) addRecentlyViewed(d.hs);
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

  const cls = classifyHs(d.hs);

  return `
    <div class="detail-inner">
      <div class="classification-grid">
        ${cls.section ? `<div class="classif-chip"><span class="k">Section</span><span class="v">${escapeHtml(cls.section)}</span></div>` : ''}
        <div class="classif-chip"><span class="k">Chapter</span><span class="v">${escapeHtml(cls.chapter)}</span></div>
        ${cls.heading ? `<div class="classif-chip"><span class="k">Heading</span><span class="v">${escapeHtml(cls.heading)}</span></div>` : ''}
        ${cls.subheading ? `<div class="classif-chip"><span class="k">Subheading</span><span class="v">${escapeHtml(cls.subheading)}</span></div>` : ''}
      </div>

      <table class="duty-table">
        <thead><tr><th>Component</th><th style="text-align:right">Rate</th></tr></thead>
        <tbody>
          ${tableRows}
          <tr><td>TTI — Total Tax Incidence</td><td class="val">${fmtPct(d.tti)}</td></tr>
        </tbody>
      </table>
      ${(d.cd > 100 || d.sd > 100) ? '<p style="font-size:11px;color:var(--text-soft);margin-top:8px;">This entry carries a specific duty amount (not a percentage) per the source schedule.</p>' : ''}
      ${buildRefValueMini(d)}

      <div class="section-title" style="padding:10px 0 2px;">FY 2026–27 vs FY 2025–26</div>
      ${buildFyTable(d)}

      <div class="section-title" style="padding:10px 0 2px;">Import cost simulation</div>
      ${buildImportSimMarkup(d)}

      <div class="section-title" style="padding:10px 0 2px;">Additional fields</div>
      ${buildFieldList(d)}

      <button class="calc-cta" data-action="open-calc" data-hs="${d.hs}">
        <span class="material-icons">calculate</span>Calculate duty for this HS code
      </button>

      <div class="actions-row">
        <button class="mini-btn" data-action="copy-hs" data-hs="${d.hs}"><span class="material-icons">tag</span>Copy HS</button>
        <button class="mini-btn" data-action="copy-summary" data-hs="${d.hs}"><span class="material-icons">content_copy</span>Copy summary</button>
        <button class="mini-btn" data-action="print" data-hs="${d.hs}"><span class="material-icons">print</span>Print</button>
        <button class="mini-btn" data-action="pdf" data-hs="${d.hs}"><span class="material-icons">picture_as_pdf</span>PDF</button>
        <button class="mini-btn" data-action="jpeg" data-hs="${d.hs}"><span class="material-icons">image</span>JPEG</button>
        <button class="mini-btn" data-action="share" data-hs="${d.hs}"><span class="material-icons">share</span>Share</button>
        <button class="mini-btn" data-action="compare" data-hs="${d.hs}"><span class="material-icons">compare_arrows</span>Compare</button>
      </div>
    </div>
  `;
}

// ---------- Import Cost Simulation (default: 1 USD @ 123 BDT) ----------
function buildImportSimMarkup(d){
  return `
    <div class="sim-box" data-hs="${d.hs}">
      <div class="sim-inputs">
        <label>Invoice value (USD)<input type="number" class="sim-cif" min="0" step="any" value="1"></label>
        <label>Exchange rate (BDT)<input type="number" class="sim-rate" min="0" step="any" value="123"></label>
        <label>Freight (USD)<input type="number" class="sim-freight" min="0" step="any" value="0"></label>
        <label>Insurance (USD)<input type="number" class="sim-insurance" min="0" step="any" value="0"></label>
        <label>Quantity<input type="number" class="sim-qty" min="0" step="any" value="1"></label>
      </div>
      <div class="sim-result"></div>
      <div class="sim-sentence"></div>
    </div>
  `;
}

function wireDetailExtras(detailEl, d, cardEl){
  const box = detailEl.querySelector('.sim-box');
  if (!box) return;
  const cifEl = box.querySelector('.sim-cif');
  const rateEl = box.querySelector('.sim-rate');
  const freightEl = box.querySelector('.sim-freight');
  const insuranceEl = box.querySelector('.sim-insurance');
  const qtyEl = box.querySelector('.sim-qty');
  const resultEl = box.querySelector('.sim-result');
  const sentenceEl = box.querySelector('.sim-sentence');

  function recalc(){
    const inputs = {
      cif: parseFloat(cifEl.value) || 0,
      freight: parseFloat(freightEl.value) || 0,
      insurance: parseFloat(insuranceEl.value) || 0,
      rate: parseFloat(rateEl.value) || 0,
      qty: parseFloat(qtyEl.value) || 0,
    };
    const r = computeDutyCascade(d, inputs);
    const govDuties = r.cd + r.rd + r.sd + r.vat + r.ait + r.at;
    resultEl.innerHTML = `
      <div class="calc-result-row"><span class="k">Assessable Value</span><span>BDT ${fmtMoney(r.av)}</span></div>
      <div class="calc-result-row"><span class="k">CD</span><span>BDT ${fmtMoney(r.cd)}</span></div>
      <div class="calc-result-row"><span class="k">RD</span><span>BDT ${fmtMoney(r.rd)}</span></div>
      <div class="calc-result-row"><span class="k">SD</span><span>BDT ${fmtMoney(r.sd)}</span></div>
      <div class="calc-result-row"><span class="k">VAT</span><span>BDT ${fmtMoney(r.vat)}</span></div>
      <div class="calc-result-row"><span class="k">AIT</span><span>BDT ${fmtMoney(r.ait)}</span></div>
      <div class="calc-result-row"><span class="k">AT</span><span>BDT ${fmtMoney(r.at)}</span></div>
      <div class="calc-result-row"><span class="k">Total government duties</span><span>BDT ${fmtMoney(govDuties)}</span></div>
      <div class="calc-result-row total"><span class="k">Final landed cost</span><span>BDT ${fmtMoney(r.total)}</span></div>
    `;
    sentenceEl.textContent = `For every USD ${fmtMoney(inputs.cif || 1)} imported at an exchange rate of ${fmtMoney(inputs.rate)} BDT, the estimated duty payable is ৳${fmtMoney(govDuties)}, and the estimated landed cost is ৳${fmtMoney(r.total)}.`;
    if (cardEl.classList.contains('open')) detailEl.style.maxHeight = detailEl.scrollHeight + 'px';
  }

  [cifEl, rateEl, freightEl, insuranceEl, qtyEl].forEach(el => el.addEventListener('input', debounce(recalc, 150)));
  recalc();
}

function buildFyTable(d){
  const prev = d.prev;
  if (!prev){
    return `<div class="compare-banner flat"><span class="material-icons">info</span>Previous fiscal year data not available.</div>`;
  }
  const rows = [
    ['CD', d.cd, prev.cd], ['RD', d.rd, prev.rd], ['SD', d.sd, prev.sd],
    ['VAT', d.vat, prev.vat], ['AIT', d.ait, prev.ait], ['AT', d.at, prev.at],
    ['TTI', d.tti, prev.tti],
  ];
  const body = rows.map(([label, curr, prv]) => {
    const chg = fyChangeLabel(curr, prv);
    return `<tr><td>${label}</td><td class="num">${fmtPct(curr)}</td><td class="num">${fmtPct(prv)}</td><td class="num ${chg.cls}">${chg.text}</td></tr>`;
  }).join('');
  const changed = rows.filter(([,c,p]) => c != null && p != null && Math.abs(c - p) > 0.001);
  let whatsChanged;
  if (!changed.length){
    whatsChanged = 'No duty components changed for this HS code between FY 2025–26 and FY 2026–27.';
  } else {
    const parts = changed.map(([label, c, p]) => `${label} moved from ${fmtPct(p)} to ${fmtPct(c)}`);
    whatsChanged = `What's changed: ${parts.join('; ')}.`;
  }
  return `
    <table class="fy-table">
      <thead><tr><th>Duty</th><th style="text-align:right">FY 26–27</th><th style="text-align:right">FY 25–26</th><th style="text-align:right">Change</th></tr></thead>
      <tbody>${body}</tbody>
    </table>
    <div class="whats-changed">${escapeHtml(whatsChanged)}</div>
  `;
}

function buildFieldList(d){
  const fields = [
    ['Unit', d.unit || null],
    ['Import policy notes', d.notes || null],
    ['Conditions', d.conditions || null],
    ['Restrictions', d.restrictions || null],
    ['Exemptions', d.exemptions || null],
    ['Legal / SRO references', d.legalRef || null],
    ['Required documents', d.documents || null],
  ];
  return `<div class="field-list">` + fields.map(([k, v]) => `
    <div class="field-row">
      <div class="fk">${escapeHtml(k)}</div>
      <div class="fv ${v ? '' : 'muted'}">${v ? escapeHtml(v) : 'Not specified in the FY 2026–27 schedule data'}</div>
    </div>
  `).join('') + `</div>`;
}

function buildRefValueMini(d){
  const entry = REF_VALUES.exact[d.hs] || REF_VALUES.prefix[d.hs.slice(0,4)];
  if (!entry) return '';
  const amount = entry.value === null ? 'Formula-based' : `${fmt(entry.value)} USD / ${entry.unit}`;
  return `<p style="font-size:11.5px;color:var(--text-soft);margin-top:10px;"><b style="color:var(--text);">Min. reference value:</b> ${escapeHtml(amount)}${entry.note ? ' — ' + escapeHtml(entry.note) : ''}</p>`;
}

// Delegate action buttons (copy / print / pdf / share / open-calc)
resultsEl.addEventListener('click', async (e) => {
  const calcBtn = e.target.closest('.calc-cta');
  if (calcBtn){
    e.stopPropagation();
    openCalculatorFor(calcBtn.getAttribute('data-hs'));
    return;
  }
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
  } else if (action === 'jpeg'){
    downloadSummaryJpeg(d);
  } else if (action === 'compare'){
    addToCompare(d.hs);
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
// Header: search shortcut + overflow menu
// ============================================================
document.getElementById('headerSearchBtn').addEventListener('click', () => {
  showView('home');
  searchEl.focus();
});

const overflowBtn = document.getElementById('overflowBtn');
const overflowMenu = document.getElementById('overflowMenu');
const overflowBackdrop = document.getElementById('overflowBackdrop');
function closeOverflowMenu(){ overflowMenu.hidden = true; overflowBackdrop.hidden = true; }
overflowBtn.addEventListener('click', () => {
  const willOpen = overflowMenu.hidden;
  overflowMenu.hidden = !willOpen;
  overflowBackdrop.hidden = !willOpen;
});
overflowBackdrop.addEventListener('click', closeOverflowMenu);

const infoSheet = document.getElementById('infoSheet');
const infoSheetBody = document.getElementById('infoSheetBody');
function openInfoSheet(html){ infoSheetBody.innerHTML = html; infoSheet.hidden = false; }
document.getElementById('infoSheetClose').addEventListener('click', () => { infoSheet.hidden = true; });
infoSheet.addEventListener('click', (e) => { if (e.target === infoSheet) infoSheet.hidden = true; });

overflowMenu.querySelectorAll('[data-overflow]').forEach(btn => {
  btn.addEventListener('click', async () => {
    closeOverflowMenu();
    const action = btn.getAttribute('data-overflow');
    if (action === 'share'){
      const ok = await shareText('Customs Tariff Explorer', 'Search Bangladesh customs duty rates — ' + location.href);
      if (!ok) showToast('Link copied to clipboard');
    } else if (action === 'about'){
      openInfoSheet(`
        <h3>About Customs Tariff Explorer</h3>
        <p>Search Bangladesh customs duty and tax rates by HS code, product, or keyword — CD, SD, RD, VAT, AIT, and AT — for FY 2026–27, with FY comparison, an import cost simulator, and duty/BE calculators.</p>
        <p style="color:var(--text-soft);font-size:12px;">All figures are drawn from the published FY 2026–27 schedule and are provided for reference only — confirm with customs before filing.</p>
      `);
    } else if (action === 'privacy'){
      openInfoSheet(`
        <h3>Privacy &amp; Terms</h3>
        <p><b>Privacy:</b> This app runs entirely on your device. Favorites, history, and settings are stored locally in your browser and are never transmitted anywhere.</p>
        <p><b>Terms:</b> Provided for informational reference only, not legal or customs advice. Duty rates may change — verify against the official schedule before relying on them for filing.</p>
      `);
    }
  });
});

// ============================================================
// Ripple effect (Material-style) for buttons and cards
// ============================================================
document.addEventListener('click', (e) => {
  const el = e.target.closest('.ripple-target, button, .cat-card, .chip, .qa-btn, .nav-item, .card-main, .update-row, .history-row');
  if (!el) return;
  const rect = el.getBoundingClientRect();
  const ripple = document.createElement('span');
  ripple.className = 'ripple-fx';
  const size = Math.max(rect.width, rect.height);
  ripple.style.width = ripple.style.height = size + 'px';
  ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
  ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
  const prevPosition = getComputedStyle(el).position;
  if (prevPosition === 'static') el.style.position = 'relative';
  el.style.overflow = el.style.overflow || 'hidden';
  el.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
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
// Initial paint happens once home.js has loaded (see bottom of home.js) —
// calling renderHome() here would silently no-op since buildHomeSections()
// isn't defined yet at this point in the script load order.
// ============================================================
