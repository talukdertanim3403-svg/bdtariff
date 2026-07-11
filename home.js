// ============================================================
// Home page — premium dashboard sections.
//
// Honesty note: this app runs entirely on-device with no server
// or analytics, so "Most Used" and "Popular" below are computed
// from *your own* local activity (search history + recently
// viewed), not a fabricated global trend.
// ============================================================
function buildHomeSections(){
  const history = getHistory();
  const favs = getFavorites();
  const recentlyViewed = getRecentlyViewed();

  let html = '';
  html += buildRecentSearchesSection(history);
  html += buildRecentlyViewedSection(recentlyViewed);
  html += buildFavoritesSection(favs);
  html += buildMostUsedSection(history, recentlyViewed);
  html += buildPopularCategoriesSection();
  html += buildLatestUpdatesSection();
  html += buildQuickActionsSection();

  homeSectionsEl.innerHTML = html;
  wireHomeSections();
  if (typeof updateCompareTray === 'function') updateCompareTray();
}

function miniDutyBadge(d){
  const cls = stampClass(d.tti);
  return `<span class="mini-tti-badge ${cls}">${fmtPct(d.tti)}</span>`;
}

// ---------- Recent searches (horizontal cards, date, pin, delete) ----------
function buildRecentSearchesSection(history){
  let html = `<div class="home-section">
    <div class="home-section-head"><h3>Recent searches</h3>${history.length ? '<button class="view-all" data-open="history">View all</button>' : ''}</div>`;
  if (history.length){
    html += `<div class="hcard-row">` + history.slice(0, 10).map(item => {
      const time = item.ts ? new Date(item.ts).toLocaleDateString([], { month: 'short', day: 'numeric' }) : '';
      return `
        <div class="hcard ${item.pinned ? 'pinned' : ''}" data-query="${escapeHtml(item.q)}">
          <div class="hcard-top">
            <span class="material-icons">${item.pinned ? 'push_pin' : 'history'}</span>
            <button class="icon-btn hcard-del" data-q="${escapeHtml(item.q)}" aria-label="Delete"><span class="material-icons">close</span></button>
          </div>
          <div class="hcard-q">${escapeHtml(item.q)}</div>
          <div class="hcard-date">${time}</div>
        </div>`;
    }).join('') + `</div>`;
  } else {
    html += `<div class="empty-inline">Your recent searches will show up here.</div>`;
  }
  return html + `</div>`;
}

// ---------- Recently viewed (HS / product / duty% / last viewed) ----------
function buildRecentlyViewedSection(recentlyViewed){
  let html = `<div class="home-section">
    <div class="home-section-head"><h3>Recently viewed</h3>${recentlyViewed.length ? '<button class="view-all" data-open="recently-viewed">View all</button>' : ''}</div>`;
  const items = recentlyViewed.slice(0, 6).map(item => ({ item, d: DATA.find(x => x.hs === item.hs) })).filter(x => x.d);
  if (items.length){
    html += `<div class="hcard-row">` + items.map(({item, d}) => {
      const when = item.ts ? timeAgo(item.ts) : '';
      return `
        <div class="rv-card" data-query="${d.hs}">
          <div class="rv-top"><span class="hs-mini">${d.hs}</span>${miniDutyBadge(d)}</div>
          <div class="rv-desc">${escapeHtml(d.desc)}</div>
          <div class="rv-when">${when}</div>
        </div>`;
    }).join('') + `</div>`;
  } else {
    html += `<div class="empty-inline">HS codes you open will show up here.</div>`;
  }
  return html + `</div>`;
}

// ---------- Favorites (mini duty-badge cards) ----------
function buildFavoritesSection(favs){
  let html = `<div class="home-section">
    <div class="home-section-head"><h3>Favorites</h3>${favs.length ? '<button class="view-all" data-open="favorites">View all</button>' : ''}</div>`;
  const items = favs.slice(0, 6).map(hs => DATA.find(x => x.hs === hs)).filter(Boolean);
  if (items.length){
    html += `<div class="hcard-row">` + items.map(d => `
      <div class="rv-card fav" data-query="${d.hs}">
        <div class="rv-top"><span class="hs-mini">${d.hs}</span>${miniDutyBadge(d)}</div>
        <div class="rv-desc">${escapeHtml(d.desc)}</div>
        <div class="rv-when"><span class="material-icons" style="font-size:13px;vertical-align:middle;color:var(--warning);">star</span> Saved</div>
      </div>`).join('') + `</div>`;
  } else {
    html += `<div class="empty-inline">Tap the star on any result to save it here.</div>`;
  }
  return html + `</div>`;
}

// ---------- Most used HS codes (derived from your local activity) ----------
function buildMostUsedSection(history, recentlyViewed){
  const freq = {};
  recentlyViewed.forEach(item => { freq[item.hs] = (freq[item.hs] || 0) + 1; });
  history.forEach(item => {
    const d = DATA.find(x => x.hs === item.q || x.hs.replace(/\./g,'') === item.q.replace(/\./g,''));
    if (d) freq[d.hs] = (freq[d.hs] || 0) + 1;
  });
  const most = Object.entries(freq).sort((a,b) => b[1]-a[1]).slice(0, 6)
    .map(([hs, count]) => ({ d: DATA.find(x => x.hs === hs), count })).filter(x => x.d);

  if (!most.length) return '';
  return `<div class="home-section">
    <div class="home-section-head"><h3>Most used HS codes</h3></div>
    <div class="hcard-row">` +
      most.map(({d, count}) => `
        <div class="rv-card" data-query="${d.hs}">
          <div class="rv-top"><span class="hs-mini">${d.hs}</span>${miniDutyBadge(d)}</div>
          <div class="rv-desc">${escapeHtml(d.desc)}</div>
          <div class="rv-when"><span class="material-icons" style="font-size:13px;vertical-align:middle;">repeat</span> Used ${count}×</div>
        </div>`).join('') +
    `</div></div>`;
}

// ---------- Popular categories (icon, name, count, short description) ----------
function buildPopularCategoriesSection(){
  const counts = categoryCounts();
  const ranked = CATEGORIES.map(c => ({...c, count: counts[c.id] || 0})).sort((a,b) => b.count - a.count).slice(0, 4);
  return `<div class="home-section">
    <div class="home-section-head"><h3>Popular categories</h3><button class="view-all" data-nav-jump="categories">View all</button></div>
    <div class="pop-cat-list">` +
      ranked.map(c => `
        <button class="pop-cat-card" data-query-cat="${c.id}">
          <span class="material-icons cat-icon">${c.icon}</span>
          <div class="pop-cat-body">
            <div class="pop-cat-name">${c.name}</div>
            <div class="pop-cat-desc">${c.desc}</div>
          </div>
          <div class="pop-cat-count">${c.count.toLocaleString()}<span>HS codes</span></div>
        </button>`).join('') +
    `</div></div>`;
}

// ---------- Latest tariff updates (filterable) ----------
let updatesFilter = 'all';
function buildLatestUpdatesSection(){
  return `<div class="home-section">
    <div class="home-section-head"><h3>Latest tariff updates</h3></div>
    <div class="filter-tabs" id="updatesFilterTabs">
      <button data-filter="all" class="${updatesFilter==='all'?'active':''}">All</button>
      <button data-filter="up" class="${updatesFilter==='up'?'active':''}">Increased</button>
      <button data-filter="down" class="${updatesFilter==='down'?'active':''}">Decreased</button>
    </div>
    <div id="updatesListWrap">${renderUpdatesList()}</div>
  </div>`;
}

function renderUpdatesList(){
  let changed = DATA.filter(d => d.prev && d.prev.tti != null && d.tti != null && Math.abs(d.tti - d.prev.tti) > 0.001)
    .map(d => ({ d, delta: d.tti - d.prev.tti }));
  if (updatesFilter === 'up') changed = changed.filter(x => x.delta > 0);
  if (updatesFilter === 'down') changed = changed.filter(x => x.delta < 0);
  changed = changed.sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 8);

  if (!changed.length){
    return `<div class="empty-inline">No FY 2026–27 vs FY 2025–26 changes match this filter.</div>`;
  }
  return changed.map(({d, delta}) => {
    const up = delta > 0;
    return `<div class="update-row" data-query="${d.hs}">
      <span class="hs-mini">${d.hs}</span>
      <div class="update-mid">
        <span class="desc-mini">${escapeHtml(d.desc)}</span>
        <span class="update-fy">FY 25–26: ${fmtPct(d.prev.tti)} → FY 26–27: ${fmtPct(d.tti)} · effective FY 2026–27</span>
      </div>
      <span class="update-badge ${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}pt</span>
    </div>`;
  }).join('');
}

// ---------- Quick actions ----------
function buildQuickActionsSection(){
  return `<div class="home-section">
    <div class="home-section-head"><h3>Quick actions</h3></div>
    <div class="quick-actions-grid">
      <button class="qa-btn" data-nav-jump="calculator"><span class="material-icons">calculate</span><span>Duty Calc</span></button>
      <button class="qa-btn" data-nav-jump="becalc"><span class="material-icons">receipt_long</span><span>BE Calc</span></button>
      <button class="qa-btn" data-open="compare-hint"><span class="material-icons">compare_arrows</span><span>Compare</span></button>
      <button class="qa-btn" data-nav-jump="categories"><span class="material-icons">category</span><span>Categories</span></button>
      <button class="qa-btn" data-open="favorites"><span class="material-icons">star</span><span>Favorites</span></button>
      <button class="qa-btn" data-open="history"><span class="material-icons">schedule</span><span>History</span></button>
      <button class="qa-btn" id="qaVoice"><span class="material-icons">mic</span><span>Voice search</span></button>
      <button class="qa-btn" id="qaScan"><span class="material-icons">qr_code_scanner</span><span>Scan</span></button>
    </div>
  </div>`;
}

function wireHomeSections(){
  homeSectionsEl.querySelectorAll('[data-query]').forEach(el => {
    el.addEventListener('click', (e) => {
      if (e.target.closest('.hcard-del')) return;
      setQuery(el.getAttribute('data-query'));
    });
  });
  homeSectionsEl.querySelectorAll('.hcard-del').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      removeHistoryItem(btn.getAttribute('data-q'));
      buildHomeSections();
    });
  });
  homeSectionsEl.querySelectorAll('[data-open]').forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.getAttribute('data-open');
      if (target === 'compare-hint'){
        showToast(compareHsList.length ? 'Open the Compare bar at the bottom, or add another HS code' : 'Tap "Compare" inside any HS code\'s details to start');
        return;
      }
      showView(target);
    });
  });
  homeSectionsEl.querySelectorAll('[data-nav-jump]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.getAttribute('data-nav-jump')));
  });
  const qaVoice = document.getElementById('qaVoice');
  if (qaVoice) qaVoice.addEventListener('click', () => document.getElementById('micBtn').click());
  const qaScan = document.getElementById('qaScan');
  if (qaScan) qaScan.addEventListener('click', () => document.getElementById('scanBtn').click());
  homeSectionsEl.querySelectorAll('[data-query-cat]').forEach(btn => {
    btn.addEventListener('click', () => {
      showView('categories');
      setTimeout(() => {
        const gridBtn = document.querySelector(`#categoryGrid .cat-card[data-cat="${btn.getAttribute('data-query-cat')}"]`);
        if (gridBtn) gridBtn.click();
      }, 0);
    });
  });
  const tabs = document.getElementById('updatesFilterTabs');
  if (tabs){
    tabs.querySelectorAll('button').forEach(btn => {
      btn.addEventListener('click', () => {
        updatesFilter = btn.getAttribute('data-filter');
        tabs.querySelectorAll('button').forEach(b => b.classList.toggle('active', b === btn));
        document.getElementById('updatesListWrap').innerHTML = renderUpdatesList();
        document.getElementById('updatesListWrap').querySelectorAll('[data-query]').forEach(el => {
          el.addEventListener('click', () => setQuery(el.getAttribute('data-query')));
        });
      });
    });
  }
}
