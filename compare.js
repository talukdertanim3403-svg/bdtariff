// ============================================================
// Compare Duties — pick up to 2 HS codes from any card and see
// their full duty structure side by side. This selection is
// intentionally session-only (not persisted) since it's a
// transient working set, not saved data.
// ============================================================
let compareHsList = [];

function addToCompare(hs){
  if (compareHsList.includes(hs)){
    showToast('Already in comparison');
    updateCompareTray();
    return;
  }
  if (compareHsList.length >= 2){
    showToast('Compare holds 2 HS codes — remove one first');
    return;
  }
  compareHsList.push(hs);
  showToast(`Added ${hs} to comparison`);
  updateCompareTray();
}

function removeFromCompare(hs){
  compareHsList = compareHsList.filter(x => x !== hs);
  updateCompareTray();
  if (!document.getElementById('view-compare').hidden) renderCompareView();
}

function clearCompare(){
  compareHsList = [];
  updateCompareTray();
}

function updateCompareTray(){
  const tray = document.getElementById('compareTray');
  const text = document.getElementById('compareTrayText');
  if (!tray) return;
  if (compareHsList.length === 0){
    tray.hidden = true;
    return;
  }
  tray.hidden = false;
  text.textContent = `Compare (${compareHsList.length}/2)`;
  document.getElementById('compareTrayView').disabled = compareHsList.length < 2;
}

document.getElementById('compareTrayClear').addEventListener('click', clearCompare);
document.getElementById('compareTrayView').addEventListener('click', () => {
  if (compareHsList.length < 2){ showToast('Add one more HS code to compare'); return; }
  showView('compare');
});

function renderCompareView(){
  const root = document.getElementById('compareRoot');
  const items = compareHsList.map(hs => DATA.find(x => x.hs === hs)).filter(Boolean);

  if (items.length < 2){
    root.innerHTML = `
      <div class="page-header-row">
        <div><h2>Compare duties</h2><p>Pick 2 HS codes to compare</p></div>
        <button class="text-btn" id="compareBackBtn"><span class="material-icons">arrow_back</span></button>
      </div>
      <div class="empty-state">
        <span class="material-icons">compare_arrows</span>
        <h3>Add another HS code</h3>
        <p>Tap "Compare" on any result card to add it here — you need 2 to compare.</p>
      </div>`;
    document.getElementById('compareBackBtn').addEventListener('click', () => showView('home'));
    return;
  }

  const [a, b] = items;
  const rows = [
    ['CD', a.cd, b.cd], ['RD', a.rd, b.rd], ['SD', a.sd, b.sd],
    ['VAT', a.vat, b.vat], ['AIT', a.ait, b.ait], ['AT', a.at, b.at],
    ['TTI', a.tti, b.tti],
  ];

  root.innerHTML = `
    <div class="page-header-row">
      <div><h2>Compare duties</h2><p>Side-by-side duty structure</p></div>
      <button class="text-btn" id="compareBackBtn"><span class="material-icons">arrow_back</span></button>
    </div>
    <div class="compare-heads">
      <div class="compare-head">
        <div class="hs-code">${escapeHtml(a.hs)}</div>
        <div class="card-desc">${escapeHtml(a.desc)}</div>
        <button class="text-btn danger" data-remove="${a.hs}">Remove</button>
      </div>
      <div class="compare-head">
        <div class="hs-code">${escapeHtml(b.hs)}</div>
        <div class="card-desc">${escapeHtml(b.desc)}</div>
        <button class="text-btn danger" data-remove="${b.hs}">Remove</button>
      </div>
    </div>
    <table class="compare-table">
      <thead><tr><th>Duty</th><th>${escapeHtml(a.hs)}</th><th>${escapeHtml(b.hs)}</th></tr></thead>
      <tbody>
        ${rows.map(([label, av, bv]) => {
          const winner = (av == null || bv == null) ? '' : (av < bv ? 'lower-a' : av > bv ? 'lower-b' : '');
          return `<tr>
            <td>${label}</td>
            <td class="${winner === 'lower-a' ? 'better' : ''}">${fmtPct(av)}</td>
            <td class="${winner === 'lower-b' ? 'better' : ''}">${fmtPct(bv)}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
    <div class="whats-changed">Highlighted cells show the lower rate between the two codes for each duty component.</div>
  `;

  document.getElementById('compareBackBtn').addEventListener('click', () => showView('home'));
  root.querySelectorAll('[data-remove]').forEach(btn => {
    btn.addEventListener('click', () => removeFromCompare(btn.getAttribute('data-remove')));
  });
}
