// ============================================================
// View router. Bottom nav: home / categories / calculator / becalc / developer.
// Favorites, history, recently-viewed, and contact are sub-pages
// reached via links from Home or Developer (no dedicated nav tab).
// ============================================================
const NAV_VIEWS = ['home', 'categories', 'calculator', 'becalc', 'developer'];
const SUB_VIEWS = ['favorites', 'history', 'recently-viewed', 'contact', 'compare'];
const ALL_VIEWS = NAV_VIEWS.concat(SUB_VIEWS);

function showView(target){
  ALL_VIEWS.forEach(v => {
    const el = document.getElementById('view-' + v);
    if (el) el.hidden = (v !== target);
  });
  document.querySelectorAll('.nav-item[data-nav]').forEach(x => {
    x.classList.toggle('active', x.getAttribute('data-nav') === target);
  });
  window.scrollTo(0, 0);
  if (target === 'categories') renderCategoriesView();
  if (target === 'favorites') renderFavoritesPage();
  if (target === 'history') renderHistoryPage();
  if (target === 'recently-viewed') renderRecentlyViewedPage();
  if (target === 'compare' && typeof renderCompareView === 'function') renderCompareView();
  if (target === 'calculator' && typeof renderCalculatorView === 'function') renderCalculatorView();
  if (target === 'becalc' && typeof renderBeCalcView === 'function') renderBeCalcView();
  if (target === 'developer' && typeof renderDeveloperView === 'function') renderDeveloperView();
}

document.querySelectorAll('.nav-item[data-nav]').forEach(item => {
  item.addEventListener('click', () => {
    const target = item.getAttribute('data-nav');
    if (target === 'home'){
      document.getElementById('search').value = '';
      renderHome();
    }
    showView(target);
  });
});

document.getElementById('favBackBtn').addEventListener('click', () => showView('home'));
document.getElementById('rvBackBtn').addEventListener('click', () => showView('home'));

// ---------- Categories (full catalogue: browse, search-within, sort) ----------
let activeCategoryId = null;

function renderCategoriesView(){
  const grid = document.getElementById('categoryGrid');
  const counts = categoryCounts();
  const cards = CATEGORIES.map(c => ({...c, count: counts[c.id] || 0}));
  cards.push({ id: 'others', name: 'Others', icon: 'apps', count: counts['others'] || 0 });
  grid.innerHTML = cards.map(c => `
    <button class="cat-card" data-cat="${c.id}">
      <span class="material-icons cat-icon">${c.icon}</span>
      <span class="cat-name">${c.name}</span>
      <span class="cat-count">${c.count.toLocaleString()} lines</span>
    </button>
  `).join('');
  grid.querySelectorAll('.cat-card').forEach(btn => {
    btn.addEventListener('click', () => openCategoryDetail(btn.getAttribute('data-cat'), btn.querySelector('.cat-name').textContent));
  });
  document.getElementById('categoryDetail').innerHTML = '';
}

function openCategoryDetail(id, name){
  activeCategoryId = id;
  const root = document.getElementById('categoryDetail');
  root.innerHTML = `
    <div class="page-header-row" style="padding-top:6px;">
      <div><h2 style="font-size:16px;">${escapeHtml(name)}</h2><p id="catCount"></p></div>
      <button class="text-btn" id="catBackBtn"><span class="material-icons">arrow_back</span></button>
    </div>
    <div class="mini-toolbar">
      <div class="mini-search"><span class="material-icons">search</span><input id="catSearch" placeholder="Search within ${escapeHtml(name)}..."></div>
      <select id="catSort" class="mini-select">
        <option value="default">By chapter</option>
        <option value="hs">HS code (A–Z)</option>
        <option value="tti_desc">Tax % (high–low)</option>
        <option value="tti_asc">Tax % (low–high)</option>
      </select>
    </div>
    <div id="catResults"></div>
  `;
  document.getElementById('categoryGrid').style.display = 'none';
  document.getElementById('catBackBtn').addEventListener('click', () => {
    document.getElementById('categoryGrid').style.display = '';
    root.innerHTML = '';
  });
  const catSearchEl = document.getElementById('catSearch');
  const catSortEl = document.getElementById('catSort');
  const catResultsEl = document.getElementById('catResults');

  const PAGE_SIZE = 40;
  let fullList = [];
  let renderedCount = 0;
  let currentHighlight = [];
  let sentinelObserver = null;
  let lastChapter = null;
  let groupByChapter = true;

  function renderNextPage(){
    if (renderedCount >= fullList.length) return;
    const batch = fullList.slice(renderedCount, renderedCount + PAGE_SIZE);
    const frag = document.createDocumentFragment();
    batch.forEach(d => {
      if (groupByChapter){
        const chapter = classifyHs(d.hs).chapter;
        if (chapter !== lastChapter){
          lastChapter = chapter;
          const header = document.createElement('div');
          header.className = 'chapter-group-header';
          header.textContent = chapter;
          frag.appendChild(header);
        }
      }
      frag.appendChild(buildCardEl(d, currentHighlight, false));
    });
    // insert before the sentinel so the sentinel always stays last
    const sentinel = document.getElementById('catSentinel');
    catResultsEl.insertBefore(frag, sentinel);
    renderedCount += batch.length;
    if (sentinel) sentinel.dataset.loaded = String(renderedCount >= fullList.length ? 'all' : '');
  }

  function setupInfiniteScroll(){
    if (sentinelObserver) sentinelObserver.disconnect();
    const sentinel = document.getElementById('catSentinel');
    if (!sentinel) return;
    sentinelObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => { if (entry.isIntersecting) renderNextPage(); });
    }, { root: null, rootMargin: '400px' });
    sentinelObserver.observe(sentinel);
  }

  function render(){
    fullList = dataForCategory(id);
    const q = (catSearchEl.value || '').trim().toLowerCase();
    currentHighlight = q ? [q] : [];
    if (q) fullList = fullList.filter(d => d.hs.includes(q) || d._descLower.includes(q));
    const sort = catSortEl.value;
    groupByChapter = (sort === 'default');
    if (sort === 'default' || sort === 'hs') fullList = fullList.slice().sort((a,b) => a.hs.localeCompare(b.hs));
    else if (sort === 'tti_desc') fullList = fullList.slice().sort((a,b) => (b.tti ?? -1) - (a.tti ?? -1));
    else if (sort === 'tti_asc') fullList = fullList.slice().sort((a,b) => (a.tti ?? 9e9) - (b.tti ?? 9e9));

    document.getElementById('catCount').textContent = `${fullList.length.toLocaleString()} HS lines`;
    renderedCount = 0;
    lastChapter = null;
    if (!fullList.length){
      catResultsEl.innerHTML = `<div class="empty-state"><span class="material-icons">search_off</span><h3>No matches</h3></div>`;
      if (sentinelObserver) sentinelObserver.disconnect();
      return;
    }
    catResultsEl.innerHTML = `<div class="load-sentinel" id="catSentinel"></div>`;
    setupInfiniteScroll();
    renderNextPage();
  }
  catSearchEl.addEventListener('input', debounce(render, 120));
  catSortEl.addEventListener('change', render);
  render();
}

// ---------- Favorites page (with search + sort) ----------
const favSearchEl = document.getElementById('favSearch');
const favSortEl = document.getElementById('favSort');
const favResultsEl = document.getElementById('favResults');

function renderFavoritesPage(){
  const favs = getFavorites();
  if (!favs.length){
    favResultsEl.innerHTML = `
      <div class="empty-state">
        <span class="material-icons">star_border</span>
        <h3>No favorites yet</h3>
        <p>Tap the star on any result to save it for quick access.</p>
      </div>`;
    return;
  }
  let list = favs.map(hs => DATA.find(x => x.hs === hs)).filter(Boolean);
  const q = (favSearchEl.value || '').trim().toLowerCase();
  if (q) list = list.filter(d => d.hs.includes(q) || d._descLower.includes(q));

  const sort = favSortEl.value;
  if (sort === 'hs') list = list.slice().sort((a,b) => a.hs.localeCompare(b.hs));
  else if (sort === 'tti_desc') list = list.slice().sort((a,b) => (b.tti ?? -1) - (a.tti ?? -1));
  else if (sort === 'tti_asc') list = list.slice().sort((a,b) => (a.tti ?? 9e9) - (b.tti ?? 9e9));

  if (!list.length){
    favResultsEl.innerHTML = `<div class="empty-state"><span class="material-icons">search_off</span><h3>No matches</h3></div>`;
    return;
  }
  favResultsEl.innerHTML = '';
  const frag = document.createDocumentFragment();
  list.forEach(d => frag.appendChild(buildCardEl(d, [], false)));
  favResultsEl.appendChild(frag);
}
favSearchEl.addEventListener('input', debounce(renderFavoritesPage, 120));
favSortEl.addEventListener('change', renderFavoritesPage);

// Build a standalone card element (used on Favorites / Categories / Recently-viewed pages)
function buildCardEl(d, highlightTerms, wholeWordFlag){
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
    if (!document.getElementById('view-favorites').hidden) renderFavoritesPage();
  });

  card.appendChild(main);
  card.appendChild(detail);
  return card;
}

// Shared action delegate (copy / print / pdf / share / open-calc) for all standalone-card pages
function wireCardActionDelegate(container){
  container.addEventListener('click', async (e) => {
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
    if (action === 'copy-hs'){ flashCopied(btn, await copyText(d.hs)); }
    else if (action === 'copy-summary'){ const ok = await copyText(summaryPlainText(d)); flashCopied(btn, ok); showToast(ok ? 'Summary copied' : 'Could not copy'); }
    else if (action === 'print'){ printSummary(d); }
    else if (action === 'pdf'){ downloadSummaryPdf(d); }
    else if (action === 'jpeg'){ downloadSummaryJpeg(d); }
    else if (action === 'compare'){ addToCompare(d.hs); }
    else if (action === 'share'){ shareSummary(d); }
  });
}
wireCardActionDelegate(favResultsEl);
wireCardActionDelegate(document.getElementById('categoryDetail'));
wireCardActionDelegate(document.getElementById('recentlyViewedResults'));

// ---------- History page (grouped Today / Yesterday / Older) ----------
const historyResultsEl = document.getElementById('historyResults');
function renderHistoryPage(){
  const hist = getHistory(); // array of {q, ts}
  if (!hist.length){
    historyResultsEl.innerHTML = `
      <div class="empty-state">
        <span class="material-icons">schedule</span>
        <h3>No search history</h3>
        <p>Searches you make will appear here.</p>
      </div>`;
    return;
  }
  const now = new Date();
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const today0 = startOfDay(now);
  const yest0 = today0 - 86400000;

  const groups = { Today: [], Yesterday: [], Older: [] };
  hist.forEach(item => {
    const ts = item.ts || now.getTime();
    if (ts >= today0) groups.Today.push(item);
    else if (ts >= yest0) groups.Yesterday.push(item);
    else groups.Older.push(item);
  });

  let html = '';
  Object.entries(groups).forEach(([label, items]) => {
    if (!items.length) return;
    html += `<div class="section-title">${label}</div><div class="history-list">`;
    items.forEach(item => {
      const time = item.ts ? new Date(item.ts).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit'}) : '';
      const date = item.ts ? new Date(item.ts).toLocaleDateString([], {month:'short', day:'numeric'}) : '';
      html += `
        <div class="history-row ${item.pinned ? 'pinned' : ''}" data-query="${escapeHtml(item.q)}">
          <span class="material-icons">${item.pinned ? 'push_pin' : 'history'}</span>
          <span class="history-q">${escapeHtml(item.q)}</span>
          <span class="history-time">${date} · ${time}</span>
          <button class="icon-btn history-pin ${item.pinned ? 'active' : ''}" data-q="${escapeHtml(item.q)}" aria-label="Pin"><span class="material-icons">push_pin</span></button>
          <button class="icon-btn history-del" data-q="${escapeHtml(item.q)}" aria-label="Delete"><span class="material-icons">close</span></button>
        </div>`;
    });
    html += `</div>`;
  });
  historyResultsEl.innerHTML = html;

  historyResultsEl.querySelectorAll('.history-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.history-del') || e.target.closest('.history-pin')) return;
      showView('home');
      setQuery(row.getAttribute('data-query'));
    });
  });
  historyResultsEl.querySelectorAll('.history-del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeHistoryItem(btn.getAttribute('data-q'));
      renderHistoryPage();
    });
  });
  historyResultsEl.querySelectorAll('.history-pin').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      togglePinHistory(btn.getAttribute('data-q'));
      renderHistoryPage();
    });
  });
}
document.getElementById('clearAllHistory').addEventListener('click', () => {
  clearHistory();
  renderHistoryPage();
  showToast('Search history cleared');
});

// ---------- Recently viewed page ----------
function renderRecentlyViewedPage(){
  const root = document.getElementById('recentlyViewedResults');
  const list = getRecentlyViewed().map(item => DATA.find(x => x.hs === item.hs)).filter(Boolean);
  if (!list.length){
    root.innerHTML = `
      <div class="empty-state">
        <span class="material-icons">visibility</span>
        <h3>Nothing viewed yet</h3>
        <p>HS codes you open will be listed here.</p>
      </div>`;
    return;
  }
  root.innerHTML = '';
  const frag = document.createDocumentFragment();
  list.forEach(d => frag.appendChild(buildCardEl(d, [], false)));
  root.appendChild(frag);
}

// ---------- Deep-link from manifest shortcuts (?nav=categories etc.) ----------
(function initFromQuery(){
  const params = new URLSearchParams(location.search);
  const nav = params.get('nav');
  if (nav && NAV_VIEWS.includes(nav) && nav !== 'home') showView(nav);
})();
