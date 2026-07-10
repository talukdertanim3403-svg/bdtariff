// ============================================================
// View router — Home / Categories / Favorites / History / More
// ============================================================
const VIEWS = ['home', 'categories', 'favorites', 'history', 'more'];

function showView(target){
  VIEWS.forEach(v => {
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

// ---------- Categories ----------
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
    btn.addEventListener('click', () => {
      const list = dataForCategory(btn.getAttribute('data-cat'));
      const name = btn.querySelector('.cat-name').textContent;
      currentResults = list;
      shown = 0;
      showView('home');
      document.getElementById('search').value = '';
      resultsCountEl.innerHTML = `<b>${list.length.toLocaleString()}</b> HS lines in ${escapeHtml(name)}`;
      resultsEl.innerHTML = '';
      if (!list.length){
        resultsEl.innerHTML = `<div class="empty-state"><span class="material-icons">inbox</span><h3>No entries</h3></div>`;
      } else {
        appendCards([], false);
      }
    });
  });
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

// Build a standalone card element (used on the Favorites page)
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
    if (!document.getElementById('view-favorites').hidden) renderFavoritesPage();
  });

  card.appendChild(main);
  card.appendChild(detail);
  return card;
}

// Reuse the same mini-btn (copy/print/pdf/share) delegate on the favorites list
favResultsEl.addEventListener('click', async (e) => {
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
  else if (action === 'share'){ shareSummary(d); }
});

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
      html += `
        <div class="history-row" data-query="${escapeHtml(item.q)}">
          <span class="material-icons">history</span>
          <span class="history-q">${escapeHtml(item.q)}</span>
          <span class="history-time">${time}</span>
          <button class="icon-btn history-del" data-q="${escapeHtml(item.q)}" aria-label="Delete"><span class="material-icons">close</span></button>
        </div>`;
    });
    html += `</div>`;
  });
  historyResultsEl.innerHTML = html;

  historyResultsEl.querySelectorAll('.history-row').forEach(row => {
    row.addEventListener('click', (e) => {
      if (e.target.closest('.history-del')) return;
      setQuery(row.getAttribute('data-query'));
      showView('home');
    });
  });
  historyResultsEl.querySelectorAll('.history-del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeHistoryItem(btn.getAttribute('data-q'));
      renderHistoryPage();
    });
  });
}
document.getElementById('clearAllHistory').addEventListener('click', () => {
  clearHistory();
  renderHistoryPage();
  showToast('Search history cleared');
});

// ---------- FAB quick menu ----------
const fabBtn = document.getElementById('fabBtn');
const fabMenu = document.getElementById('fabMenu');
fabBtn.addEventListener('click', () => {
  const open = fabMenu.hidden;
  fabMenu.hidden = !open;
  fabBtn.classList.toggle('open', open);
});
fabMenu.querySelectorAll('.fab-mini').forEach(btn => {
  btn.addEventListener('click', () => {
    fabMenu.hidden = true;
    fabBtn.classList.remove('open');
    const action = btn.getAttribute('data-fab');
    if (action === 'recent'){ showView('history'); }
    else if (action === 'favorites'){ showView('favorites'); }
    else if (action === 'contact'){ showView('more'); openMorePanel('contact'); }
    else if (action === 'top'){ window.scrollTo({ top: 0, behavior: 'smooth' }); }
  });
});
document.addEventListener('click', (e) => {
  if (!fabMenu.hidden && !e.target.closest('.fab-wrap')){
    fabMenu.hidden = true;
    fabBtn.classList.remove('open');
  }
});

// ---------- Deep-link from manifest shortcuts (?nav=categories etc.) ----------
(function initFromQuery(){
  const params = new URLSearchParams(location.search);
  const nav = params.get('nav');
  if (nav && VIEWS.includes(nav) && nav !== 'home') showView(nav);
})();
