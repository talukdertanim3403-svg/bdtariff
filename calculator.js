// ============================================================
// Shared duty-cascade calculation.
//
// This is a simplified, transparent model for estimation purposes:
//   Assessable Value (AV) = (CIF + Freight + Insurance) × Exchange Rate
//   CD  = AV × cd%
//   RD  = AV × rd%
//   SD  = (AV + CD + RD) × sd%
//   VAT = (AV + CD + RD + SD) × vat%
//   AIT = AV × ait%
//   AT  = (AV + CD + RD + SD + VAT) × at%
//   Grand Total = AV + CD + RD + SD + VAT + AIT + AT
// Actual customs assessment can differ (minimum reference values,
// SRO exemptions, valuation rulings, etc.) — always confirm with
// the customs authority before relying on this for filing.
// ============================================================
function computeDutyCascade(d, inputs){
  const { cif, freight, insurance, rate, qty } = inputs;
  const avFc = (cif || 0) + (freight || 0) + (insurance || 0);
  const av = avFc * (rate || 1);
  const pct = (v) => (v || 0) / 100;

  const cd = av * pct(d.cd);
  const rd = av * pct(d.rd);
  const sd = (av + cd + rd) * pct(d.sd);
  const vat = (av + cd + rd + sd) * pct(d.vat);
  const ait = av * pct(d.ait);
  const at = (av + cd + rd + sd + vat) * pct(d.at);
  const total = av + cd + rd + sd + vat + ait + at;
  const perUnit = qty > 0 ? total / qty : null;

  return { av, cd, rd, sd, vat, ait, at, total, perUnit };
}

function fmtMoney(n){
  if (n == null || isNaN(n)) return '—';
  return n.toLocaleString('en-BD', { maximumFractionDigits: 2 });
}

function findDataByHs(hs){
  if (!hs) return null;
  return DATA.find(x => x.hs === hs) || null;
}

// ============================================================
// Duty Calculator view
// ============================================================
let calcPrefillHs = null;

function openCalculatorFor(hs){
  calcPrefillHs = hs;
  showView('calculator');
}

function renderCalculatorView(){
  const root = document.getElementById('calculatorRoot');
  root.innerHTML = `
    <div class="panel-card">
      <div class="calc-form">
        <label>HS Code
          <input type="text" id="calcHs" placeholder="e.g. 8712.00.10" value="${calcPrefillHs ? escapeHtml(calcPrefillHs) : ''}">
        </label>
        <div id="calcHsInfo" class="empty-inline"></div>
        <label>CIF Value (foreign currency)<input type="number" id="calcCif" min="0" step="any" placeholder="0.00"></label>
        <label>Freight (foreign currency, if not already in CIF)<input type="number" id="calcFreight" min="0" step="any" placeholder="0.00"></label>
        <label>Insurance (foreign currency, if not already in CIF)<input type="number" id="calcInsurance" min="0" step="any" placeholder="0.00"></label>
        <label>Exchange rate (to BDT)<input type="number" id="calcRate" min="0" step="any" placeholder="e.g. 122.50"></label>
        <label>Quantity (units, for per-unit cost)<input type="number" id="calcQty" min="0" step="any" placeholder="optional"></label>
        <button class="primary-btn" id="calcRunBtn"><span class="material-icons">calculate</span>Calculate</button>
      </div>
      <div id="calcResultRoot"></div>
      <div class="calc-disclaimer">
        This is a simplified estimate using a standard cascading duty model. Actual assessment may differ due to minimum reference values, SRO exemptions, or valuation rulings — always confirm with customs before filing.
      </div>
    </div>
  `;
  const hsEl = document.getElementById('calcHs');
  const infoEl = document.getElementById('calcHsInfo');
  const syncHsInfo = () => {
    const d = findDataByHs(hsEl.value.trim());
    infoEl.textContent = d ? `${d.desc} — CD ${fmtPct(d.cd)}, SD ${fmtPct(d.sd)}, RD ${fmtPct(d.rd)}, VAT ${fmtPct(d.vat)}, AIT ${fmtPct(d.ait)}, AT ${fmtPct(d.at)}` : (hsEl.value.trim() ? 'HS code not found in the FY 2026–27 schedule' : '');
  };
  hsEl.addEventListener('input', debounce(syncHsInfo, 150));
  syncHsInfo();

  document.getElementById('calcRunBtn').addEventListener('click', () => {
    const d = findDataByHs(hsEl.value.trim());
    if (!d){ showToast('Enter a valid HS code first'); return; }
    const inputs = {
      cif: parseFloat(document.getElementById('calcCif').value) || 0,
      freight: parseFloat(document.getElementById('calcFreight').value) || 0,
      insurance: parseFloat(document.getElementById('calcInsurance').value) || 0,
      rate: parseFloat(document.getElementById('calcRate').value) || 1,
      qty: parseFloat(document.getElementById('calcQty').value) || 0,
    };
    const r = computeDutyCascade(d, inputs);
    renderCalcResult(d, r);
  });

  calcPrefillHs = null;
}

function renderCalcResult(d, r){
  const root = document.getElementById('calcResultRoot');
  const rows = [
    ['Assessable Value', r.av],
    ['Customs Duty (CD)', r.cd],
    ['Regulatory Duty (RD)', r.rd],
    ['Supplementary Duty (SD)', r.sd],
    ['VAT', r.vat],
    ['Advance Income Tax (AIT)', r.ait],
    ['Advance Tax (AT)', r.at],
  ];
  root.innerHTML = `
    <div class="calc-result">
      ${rows.map(([k,v]) => `<div class="calc-result-row"><span class="k">${k}</span><span>BDT ${fmtMoney(v)}</span></div>`).join('')}
      <div class="calc-result-row total"><span class="k">Grand Total</span><span>BDT ${fmtMoney(r.total)}</span></div>
      ${r.perUnit != null ? `<div class="calc-result-row"><span class="k">Per unit</span><span>BDT ${fmtMoney(r.perUnit)}</span></div>` : ''}
    </div>
  `;
}

// ============================================================
// BE Calculator — Bill of Entry style worksheet
// ============================================================
function renderBeCalcView(){
  const root = document.getElementById('beCalcRoot');
  root.innerHTML = `
    <div class="panel-card">
      <div class="calc-form">
        <label>HS Code<input type="text" id="beHs" placeholder="e.g. 8712.00.10"></label>
        <label>Product / Item name<input type="text" id="beProduct" placeholder="Product description"></label>
        <label>CIF Value (foreign currency)<input type="number" id="beCif" min="0" step="any" placeholder="0.00"></label>
        <label>Freight<input type="number" id="beFreight" min="0" step="any" placeholder="0.00"></label>
        <label>Insurance<input type="number" id="beInsurance" min="0" step="any" placeholder="0.00"></label>
        <label>Exchange rate (to BDT)<input type="number" id="beRate" min="0" step="any" placeholder="e.g. 122.50"></label>
        <label>Quantity<input type="number" id="beQty" min="0" step="any" placeholder="optional"></label>
        <button class="primary-btn" id="beRunBtn"><span class="material-icons">receipt_long</span>Generate worksheet</button>
      </div>
      <div id="beDocRoot"></div>
      <div class="calc-disclaimer">
        This worksheet is a reference estimate only, not an official Bill of Entry. File your actual BE through the customs system (ASYCUDA World) with a licensed C&F agent.
      </div>
    </div>
  `;
  document.getElementById('beRunBtn').addEventListener('click', () => {
    const hs = document.getElementById('beHs').value.trim();
    const d = findDataByHs(hs);
    if (!d){ showToast('Enter a valid HS code first'); return; }
    const product = document.getElementById('beProduct').value.trim() || d.desc;
    const inputs = {
      cif: parseFloat(document.getElementById('beCif').value) || 0,
      freight: parseFloat(document.getElementById('beFreight').value) || 0,
      insurance: parseFloat(document.getElementById('beInsurance').value) || 0,
      rate: parseFloat(document.getElementById('beRate').value) || 1,
      qty: parseFloat(document.getElementById('beQty').value) || 0,
    };
    const r = computeDutyCascade(d, inputs);
    renderBeDoc(d, product, inputs, r);
  });
}

function renderBeDoc(d, product, inputs, r){
  const now = new Date();
  const root = document.getElementById('beDocRoot');
  const rows = [
    ['Customs Duty (CD)', d.cd, r.cd],
    ['Regulatory Duty (RD)', d.rd, r.rd],
    ['Supplementary Duty (SD)', d.sd, r.sd],
    ['VAT', d.vat, r.vat],
    ['Advance Income Tax (AIT)', d.ait, r.ait],
    ['Advance Tax (AT)', d.at, r.at],
  ];
  root.innerHTML = `
    <div class="be-doc" id="beDocPrintable">
      <h4>Bill of Entry — Duty Worksheet (Estimate)</h4>
      <table>
        <tr><td>Generated</td><td>${now.toLocaleDateString()} ${now.toLocaleTimeString()}</td></tr>
        <tr><td>HS Code</td><td>${escapeHtml(d.hs)}</td></tr>
        <tr><td>Item</td><td>${escapeHtml(product)}</td></tr>
        <tr><td>CIF (FC)</td><td>${fmtMoney(inputs.cif)}</td></tr>
        <tr><td>Freight (FC)</td><td>${fmtMoney(inputs.freight)}</td></tr>
        <tr><td>Insurance (FC)</td><td>${fmtMoney(inputs.insurance)}</td></tr>
        <tr><td>Exchange rate</td><td>${fmtMoney(inputs.rate)}</td></tr>
        <tr><td>Assessable Value (BDT)</td><td>${fmtMoney(r.av)}</td></tr>
        ${rows.map(([label,rate,val]) => `<tr><td>${label} (${fmtPct(rate)})</td><td>${fmtMoney(val)}</td></tr>`).join('')}
        <tr><td><b>Grand Total (BDT)</b></td><td><b>${fmtMoney(r.total)}</b></td></tr>
        ${r.perUnit != null ? `<tr><td>Per unit (BDT)</td><td>${fmtMoney(r.perUnit)}</td></tr>` : ''}
      </table>
    </div>
    <div class="actions-row" style="margin-top:12px;">
      <button class="mini-btn" id="bePrintBtn"><span class="material-icons">print</span>Print</button>
      <button class="mini-btn" id="bePdfBtn"><span class="material-icons">picture_as_pdf</span>PDF</button>
      <button class="mini-btn" id="beJpegBtn"><span class="material-icons">image</span>JPEG</button>
      <button class="mini-btn" id="beShareBtn"><span class="material-icons">share</span>Share</button>
    </div>
  `;
  document.getElementById('bePrintBtn').addEventListener('click', () => printBeDoc(d, product, inputs, r, now));
  document.getElementById('bePdfBtn').addEventListener('click', () => downloadBeDocPdf(d, product, inputs, r, now));
  document.getElementById('beJpegBtn').addEventListener('click', async () => {
    printBeDoc(d, product, inputs, r, now, true);
    await captureCardAsJpeg(`BE-worksheet-HS-${d.hs}.jpg`);
  });
  document.getElementById('beShareBtn').addEventListener('click', async () => {
    const text = `Bill of Entry Worksheet — HS ${d.hs}\nItem: ${product}\nAssessable Value: BDT ${fmtMoney(r.av)}\nGrand Total: BDT ${fmtMoney(r.total)}`;
    await shareText('BE Worksheet', text);
  });
}

function printBeDoc(d, product, inputs, r, now, skipPrint){
  const card = document.getElementById('summaryCard');
  card.innerHTML = `
    <div class="summary-header">
      <div><h2>Customs Tariff Explorer</h2><div class="meta">Bill of Entry — Duty Worksheet (Estimate)</div></div>
      <div class="meta" style="text-align:right;">${now.toLocaleDateString()}<br>${now.toLocaleTimeString()}</div>
    </div>
    <table class="summary-table">
      <tr><td>HS Code</td><td>${escapeHtml(d.hs)}</td></tr>
      <tr><td>Item</td><td style="text-align:left;font-weight:400;">${escapeHtml(product)}</td></tr>
      <tr><td>Assessable Value (BDT)</td><td>${fmtMoney(r.av)}</td></tr>
      <tr><td>CD</td><td>${fmtMoney(r.cd)}</td></tr>
      <tr><td>RD</td><td>${fmtMoney(r.rd)}</td></tr>
      <tr><td>SD</td><td>${fmtMoney(r.sd)}</td></tr>
      <tr><td>VAT</td><td>${fmtMoney(r.vat)}</td></tr>
      <tr><td>AIT</td><td>${fmtMoney(r.ait)}</td></tr>
      <tr><td>AT</td><td>${fmtMoney(r.at)}</td></tr>
      <tr><td>Grand Total</td><td>${fmtMoney(r.total)}</td></tr>
    </table>
    <span class="summary-status flat">Estimate only — not an official Bill of Entry</span>
  `;
  if (!skipPrint) setTimeout(() => window.print(), 60);
}

async function downloadBeDocPdf(d, product, inputs, r, now){
  if (!window.jspdf){ showToast('PDF library still loading — try again'); return; }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  let y = margin;
  doc.setFont('helvetica', 'bold'); doc.setFontSize(16); doc.setTextColor(63, 127, 224);
  doc.text('Customs Tariff Explorer', margin, y); y += 20;
  doc.setFontSize(11); doc.setTextColor(90,90,90); doc.setFont('helvetica', 'normal');
  doc.text('Bill of Entry — Duty Worksheet (Estimate)', margin, y); y += 14;
  doc.text(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, margin, y); y += 24;
  doc.setDrawColor(220,220,220); doc.line(margin, y, 545-margin, y); y += 22;

  doc.setFontSize(12); doc.setTextColor(20,20,20); doc.setFont('helvetica','bold');
  doc.text(`HS Code: ${d.hs}`, margin, y); y += 18;
  doc.setFont('helvetica','normal');
  const descLines = doc.splitTextToSize(`Item: ${product}`, 545 - margin*2);
  doc.text(descLines, margin, y); y += descLines.length*14 + 10;

  const rows = [
    ['Assessable Value (BDT)', fmtMoney(r.av)],
    ['Customs Duty (CD)', fmtMoney(r.cd)],
    ['Regulatory Duty (RD)', fmtMoney(r.rd)],
    ['Supplementary Duty (SD)', fmtMoney(r.sd)],
    ['VAT', fmtMoney(r.vat)],
    ['Advance Income Tax (AIT)', fmtMoney(r.ait)],
    ['Advance Tax (AT)', fmtMoney(r.at)],
  ];
  rows.forEach(([label,val]) => {
    doc.setFont('helvetica','normal'); doc.text(label, margin, y);
    doc.setFont('helvetica','bold'); doc.text(String(val), 545-margin, y, { align:'right' });
    y += 18;
  });
  y += 6; doc.setDrawColor(220,220,220); doc.line(margin, y, 545-margin, y); y += 20;
  doc.setFontSize(13); doc.setTextColor(63,127,224); doc.setFont('helvetica','bold');
  doc.text('Grand Total (BDT)', margin, y);
  doc.text(String(fmtMoney(r.total)), 545-margin, y, { align:'right' }); y += 26;

  doc.setFontSize(9.5); doc.setTextColor(140,140,140); doc.setFont('helvetica','normal');
  doc.text('Estimate only — not an official Bill of Entry. Verify with customs before filing.', margin, y);

  doc.save(`BE-worksheet-HS-${d.hs}.pdf`);
}
