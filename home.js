// ============================================================
// Home page — rich sections (search suggestions, recent searches,
// recently viewed, favorites, frequently viewed, latest tariff
// updates, quick actions, browse categories).
//
// Note on "Popular / Trending": this app runs entirely on-device
// with no server or analytics, so there's no real cross-user
// popularity signal to show. Rather than invent one, "Frequently
// viewed" below is computed honestly from *your own* local
// recently-viewed activity.
// ============================================================
function buildHomeSections(){
  const history = getHistory();
  const favs = getFavorites();
  const recentlyViewed = getRecentlyViewed();

  let html = '';

  // ---- Recent searches ----
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Recent searches</h3>${history.length ? '<button class="view-all" data-open="history">View all</button>' : ''}</div>`;
  if (history.length){
    html += `<div class="chip-row">` +
      history.slice(0, 8).map(item => `<div class="chip" data-query="${escapeHtml(item.q)}"><span class="material-icons">history</span>${escapeHtml(item.q)}</div>`).join('') +
      `</div>`;
  } else {
    html += `<div class="empty-inline">Your recent searches will show up here.</div>`;
  }
  html += `</div>`;

  // ---- Recently viewed ----
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Recently viewed</h3>${recentlyViewed.length ? '<button class="view-all" data-open="recently-viewed">View all</button>' : ''}</div>`;
  if (recentlyViewed.length){
    html += `<div class="chip-row">` +
      recentlyViewed.slice(0, 8).map(item => {
        const d = DATA.find(x => x.hs === item.hs);
        return `<div class="chip" data-query="${item.hs}"><span class="material-icons">visibility</span>${item.hs}${d ? ' · ' + fmtPct(d.tti) : ''}</div>`;
      }).join('') +
      `</div>`;
  } else {
    html += `<div class="empty-inline">HS codes you open will show up here.</div>`;
  }
  html += `</div>`;

  // ---- Favorites ----
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Favorites</h3>${favs.length ? '<button class="view-all" data-open="favorites">View all</button>' : ''}</div>`;
  if (favs.length){
    html += `<div class="chip-row">` +
      favs.slice(0, 8).map(hs => {
        const d = DATA.find(x => x.hs === hs);
        return `<div class="chip fav" data-query="${hs}"><span class="material-icons">star</span>${hs}${d ? ' · ' + fmtPct(d.tti) : ''}</div>`;
      }).join('') +
      `</div>`;
  } else {
    html += `<div class="empty-inline">Tap the star on any result to save it here.</div>`;
  }
  html += `</div>`;

  // ---- Frequently viewed (derived honestly from local activity) ----
  const freq = {};
  recentlyViewed.forEach(item => { freq[item.hs] = (freq[item.hs] || 0) + 1; });
  const frequent = Object.entries(freq).filter(([,c]) => c > 1).sort((a,b) => b[1]-a[1]).slice(0, 6);
  if (frequent.length){
    html += `<div class="home-section">
      <div class="home-section-head"><h3>Frequently viewed by you</h3></div>
      <div class="chip-row">` +
        frequent.map(([hs]) => {
          const d = DATA.find(x => x.hs === hs);
          return `<div class="chip" data-query="${hs}"><span class="material-icons">repeat</span>${hs}${d ? ' · ' + fmtPct(d.tti) : ''}</div>`;
        }).join('') +
      `</div></div>`;
  }

  // ---- Latest tariff updates (HS lines whose TTI changed vs FY 25-26) ----
  const changed = DATA.filter(d => d.prev && d.prev.tti != null && d.tti != null && Math.abs(d.tti - d.prev.tti) > 0.001)
    .map(d => ({ d, delta: d.tti - d.prev.tti }))
    .sort((a,b) => Math.abs(b.delta) - Math.abs(a.delta))
    .slice(0, 6);
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Latest tariff updates</h3></div>`;
  if (changed.length){
    changed.forEach(({d, delta}) => {
      const up = delta > 0;
      html += `<div class="update-row" data-query="${d.hs}">
        <span class="hs-mini">${d.hs}</span>
        <span class="desc-mini">${escapeHtml(d.desc)}</span>
        <span class="update-badge ${up ? 'up' : 'down'}">${up ? '▲' : '▼'} ${Math.abs(delta).toFixed(1)}pt</span>
      </div>`;
    });
  } else {
    html += `<div class="empty-inline">No FY 2026–27 vs FY 2025–26 changes detected in this dataset.</div>`;
  }
  html += `</div>`;

  // ---- Quick actions ----
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Quick actions</h3></div>
    <div class="quick-actions-grid">
      <button class="qa-btn" data-open="favorites"><span class="material-icons">star</span><span>Favorites</span></button>
      <button class="qa-btn" data-open="history"><span class="material-icons">schedule</span><span>History</span></button>
      <button class="qa-btn" data-nav-jump="calculator"><span class="material-icons">calculate</span><span>Duty Calc</span></button>
      <button class="qa-btn" data-nav-jump="becalc"><span class="material-icons">receipt_long</span><span>BE Calc</span></button>
      <button class="qa-btn" data-nav-jump="categories"><span class="material-icons">category</span><span>Categories</span></button>
      <button class="qa-btn" id="qaVoice"><span class="material-icons">mic</span><span>Voice search</span></button>
      <button class="qa-btn" id="qaScan"><span class="material-icons">qr_code_scanner</span><span>Scan</span></button>
      <button class="qa-btn" data-nav-jump="developer"><span class="material-icons">badge</span><span>Developer</span></button>
    </div>
  </div>`;

  // ---- Browse categories (preview) ----
  const counts = categoryCounts();
  const preview = CATEGORIES.slice(0, 4).map(c => ({...c, count: counts[c.id] || 0}));
  html += `<div class="home-section">
    <div class="home-section-head"><h3>Browse categories</h3><button class="view-all" data-nav-jump="categories">View all</button></div>
    <div class="category-grid">` +
      preview.map(c => `
        <button class="cat-card" data-query-cat="${c.id}">
          <span class="material-icons cat-icon">${c.icon}</span>
          <span class="cat-name">${c.name}</span>
          <span class="cat-count">${c.count.toLocaleString()} lines</span>
        </button>`).join('') +
    `</div>
  </div>`;

  homeSectionsEl.innerHTML = html;
  wireHomeSections();
}

function wireHomeSections(){
  homeSectionsEl.querySelectorAll('.chip[data-query], .update-row[data-query]').forEach(el => {
    el.addEventListener('click', () => setQuery(el.getAttribute('data-query')));
  });
  homeSectionsEl.querySelectorAll('[data-open]').forEach(btn => {
    btn.addEventListener('click', () => showView(btn.getAttribute('data-open')));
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
}
