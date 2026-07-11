// ---------- Summary building ----------
function statusOf(d){
  const prev = d.prev;
  if (!prev) return { cls: 'flat', label: 'No FY 2025-26 record' };
  if (prev.tti === d.tti) return { cls: 'flat', label: 'Unchanged vs FY 2025-26' };
  const a = prev.tti ?? 0, b = d.tti ?? 0;
  return (b - a) > 0
    ? { cls: 'up', label: 'Increased vs FY 2025-26' }
    : { cls: 'down', label: 'Reduced vs FY 2025-26' };
}

function summaryPlainText(d){
  const now = new Date();
  const lines = [
    'Customs Tariff Explorer — FY 2026-27',
    `HS Code: ${d.hs}`,
    `Description: ${d.desc}`,
    `Customs Duty (CD): ${fmtPct(d.cd)}`,
    `Supplementary Duty (SD): ${fmtPct(d.sd)}`,
    `Regulatory Duty (RD): ${fmtPct(d.rd)}`,
    `VAT: ${fmtPct(d.vat)}`,
    `Advance Income Tax (AIT): ${fmtPct(d.ait)}`,
    `Advance Tax (AT): ${fmtPct(d.at)}`,
    `Total Tax Incidence (TTI): ${fmtPct(d.tti)}`,
    `Chapter: ${d.hs.slice(0,2)}`,
    `Status: ${statusOf(d).label}`,
    `Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`,
  ];
  return lines.join('\n');
}

function renderSummaryCard(d){
  const now = new Date();
  const st = statusOf(d);
  const card = document.getElementById('summaryCard');
  card.innerHTML = `
    <div class="summary-header">
      <div>
        <h2>Customs Tariff Explorer</h2>
        <div class="meta">FY 2026-27 · Duty Structure Summary</div>
      </div>
      <div class="meta" style="text-align:right;">
        ${now.toLocaleDateString()}<br>${now.toLocaleTimeString()}
      </div>
    </div>
    <table class="summary-table">
      <tr><td>HS Code</td><td>${escapeHtml(d.hs)}</td></tr>
      <tr><td>Description</td><td style="text-align:left; font-weight:400;">${escapeHtml(d.desc)}</td></tr>
      <tr><td>Chapter</td><td>${d.hs.slice(0,2)}</td></tr>
      <tr><td>CD</td><td>${fmtPct(d.cd)}</td></tr>
      <tr><td>SD</td><td>${fmtPct(d.sd)}</td></tr>
      <tr><td>RD</td><td>${fmtPct(d.rd)}</td></tr>
      <tr><td>VAT</td><td>${fmtPct(d.vat)}</td></tr>
      <tr><td>AIT</td><td>${fmtPct(d.ait)}</td></tr>
      <tr><td>AT</td><td>${fmtPct(d.at)}</td></tr>
      <tr><td>TTI</td><td>${fmtPct(d.tti)}</td></tr>
    </table>
    <span class="summary-status ${st.cls}">${st.label}</span>
  `;
}

// ---------- Print ----------
function printSummary(d){
  renderSummaryCard(d);
  setTimeout(() => window.print(), 60);
}

// ---------- Copy ----------
async function copySummary(d){
  const ok = await copyText(summaryPlainText(d));
  showToast(ok ? 'Summary copied' : 'Could not copy');
}

// ---------- Share ----------
async function shareSummary(d){
  await shareText(`HS ${d.hs} — Duty Summary`, summaryPlainText(d));
}

// ---------- JPEG export (html2canvas) ----------
async function captureCardAsJpeg(filename){
  if (!window.html2canvas){
    showToast('Image library still loading — try again');
    return;
  }
  const card = document.getElementById('summaryCard');
  const prevStyle = { display: card.style.display, position: card.style.position, left: card.style.left, top: card.style.top, zIndex: card.style.zIndex };
  card.style.display = 'block';
  card.style.position = 'fixed';
  card.style.left = '-9999px';
  card.style.top = '0';
  card.style.zIndex = '-1';
  try {
    const canvas = await html2canvas(card, { scale: 2, backgroundColor: '#ffffff' });
    const url = canvas.toDataURL('image/jpeg', 0.95);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
  } catch(err){
    showToast('Could not generate image');
  } finally {
    card.style.display = prevStyle.display;
    card.style.position = prevStyle.position;
    card.style.left = prevStyle.left;
    card.style.top = prevStyle.top;
    card.style.zIndex = prevStyle.zIndex;
  }
}

async function downloadSummaryJpeg(d){
  renderSummaryCard(d);
  await captureCardAsJpeg(`HS-${d.hs}-duty-summary.jpg`);
}

// ---------- PDF download (jsPDF) ----------
async function downloadSummaryPdf(d){
  if (!window.jspdf){
    showToast('PDF library still loading — try again');
    return;
  }
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const now = new Date();
  const margin = 48;
  let y = margin;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(63, 127, 224);
  doc.text('Customs Tariff Explorer', margin, y);
  y += 20;
  doc.setFontSize(11);
  doc.setTextColor(90, 90, 90);
  doc.setFont('helvetica', 'normal');
  doc.text('FY 2026-27 · Duty Structure Summary', margin, y);
  y += 14;
  doc.text(`Generated: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}`, margin, y);
  y += 24;

  doc.setDrawColor(220, 220, 220);
  doc.line(margin, y, 545 - margin, y);
  y += 22;

  doc.setFontSize(12);
  doc.setTextColor(20, 20, 20);
  doc.setFont('helvetica', 'bold');
  doc.text(`HS Code: ${d.hs}`, margin, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  const descLines = doc.splitTextToSize(`Description: ${d.desc}`, 545 - margin * 2);
  doc.text(descLines, margin, y);
  y += descLines.length * 14 + 10;

  const rows = [
    ['Customs Duty (CD)', fmtPct(d.cd)],
    ['Supplementary Duty (SD)', fmtPct(d.sd)],
    ['Regulatory Duty (RD)', fmtPct(d.rd)],
    ['Value Added Tax (VAT)', fmtPct(d.vat)],
    ['Advance Income Tax (AIT)', fmtPct(d.ait)],
    ['Advance Tax (AT)', fmtPct(d.at)],
  ];
  rows.forEach(([label, val]) => {
    doc.setFont('helvetica', 'normal');
    doc.text(label, margin, y);
    doc.setFont('helvetica', 'bold');
    doc.text(val, 545 - margin, y, { align: 'right' });
    y += 18;
  });

  y += 6;
  doc.setDrawColor(220, 220, 220);
  doc.line(margin, y, 545 - margin, y);
  y += 20;

  doc.setFontSize(13);
  doc.setTextColor(63, 127, 224);
  doc.setFont('helvetica', 'bold');
  doc.text('Total Tax Incidence (TTI)', margin, y);
  doc.text(fmtPct(d.tti), 545 - margin, y, { align: 'right' });
  y += 26;

  const st = statusOf(d);
  doc.setFontSize(10.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(st.cls === 'up' ? 198 : st.cls === 'down' ? 46 : 100,
                    st.cls === 'up' ? 40 : st.cls === 'down' ? 125 : 100,
                    st.cls === 'up' ? 40 : st.cls === 'down' ? 50 : 100);
  doc.text(st.label, margin, y);
  y += 24;

  doc.setTextColor(140, 140, 140);
  doc.setFontSize(9);
  doc.text('For official purposes, verify against the gazetted NBR tariff schedule.', margin, y);

  doc.save(`HS-${d.hs}-duty-summary.pdf`);
}
