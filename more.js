// ============================================================
// Developer / contact configuration.
// Edit the placeholders below with your real links — none of this
// is invented contact info, and no phone number is included by request.
// ============================================================
const DEV_CONFIG = {
  name: 'Ehatashamul Haque Tanim',
  role: 'Foreign Procurement & Import Operations',
  company: 'Akij Venture Group — Bicycle Industry Business Unit',
  location: 'Dhaka, Bangladesh',
  email: 'your.email@example.com',        // TODO: replace with your real email
  linkedin: 'https://linkedin.com/in/your-profile', // TODO: replace
  github: 'https://github.com/your-username',       // TODO: replace
  summary: 'Supply chain and trade documentation professional specializing in LC/TT payment instruments, vendor negotiation, and import operations across multiple business units. Builds practical internal tools to simplify procurement workflows.',
  experience: [
    { org: 'Akij Venture Group', title: 'Foreign Procurement & Import Operations' },
    { org: 'Hana System Limited', title: 'Supply Chain / Procurement' },
    { org: 'B&T Group', title: 'Supply Chain / Procurement' },
    { org: 'Eastern Bank Limited', title: 'Banking Operations' },
  ],
  education: [
    'MBA & BBA in Accounting — National University Bangladesh',
    'Post Graduate Diploma (in progress) — Bangladesh Institute of Management (BIM)',
  ],
  skills: [
    'LC / TT Payment Instruments', 'Vendor Negotiation', 'Trade Documentation',
    'Shipment Tracking', 'Import Policy Compliance', 'Excel & Power BI Dashboards',
  ],
  mission: 'Making trade and tariff information easier to search, compare, and act on.',
};

// ---------- More list navigation ----------
document.querySelectorAll('.more-item[data-panel]').forEach(btn => {
  btn.addEventListener('click', () => openMorePanel(btn.getAttribute('data-panel')));
});

function openMorePanel(id){
  document.getElementById('moreList').hidden = true;
  document.querySelectorAll('#view-more .panel').forEach(p => p.hidden = true);
  const panel = document.getElementById('panel-' + id);
  if (!panel) return;
  panel.hidden = false;
  if (!panel.dataset.built){
    panel.innerHTML = buildPanel(id);
    panel.dataset.built = '1';
    wirePanel(id, panel);
  }
}

function closeMorePanels(){
  document.getElementById('moreList').hidden = false;
  document.querySelectorAll('#view-more .panel').forEach(p => p.hidden = true);
}

function backButton(){
  return `<button class="back-btn" data-back><span class="material-icons">arrow_back</span>Back</button>`;
}

function buildPanel(id){
  if (id === 'about') return `
    ${backButton()}
    <div class="panel-card">
      <h3>About BD Tariff 26-27</h3>
      <p>BD Tariff 26-27 is a fast, offline-capable explorer for Bangladesh's customs duty schedule — Customs Duty, Supplementary Duty, Regulatory Duty, VAT, AIT, AT, and Total Tax Incidence — for the FY 2026-27 tariff year.</p>
      <p>Search by HS code or product keyword, browse by industry category, save favorites, and export or share any result as a PDF, image, or plain summary.</p>
      <p style="color:var(--text-soft);font-size:12.5px;">All duty figures are drawn from the published FY 2026-27 schedule and are provided for reference only — always confirm with the relevant customs authority before filing.</p>
    </div>`;

  if (id === 'portfolio') return `
    ${backButton()}
    <div class="panel-card portfolio-card">
      <div class="avatar-placeholder"><span class="material-icons">person</span></div>
      <h3>${DEV_CONFIG.name}</h3>
      <div class="portfolio-role">${DEV_CONFIG.role}</div>
      <div class="portfolio-sub">${DEV_CONFIG.company}</div>
      <p class="portfolio-summary">${DEV_CONFIG.summary}</p>
      <div class="section-title">Experience</div>
      <ul class="plain-list">${DEV_CONFIG.experience.map(e => `<li><b>${e.org}</b> — ${e.title}</li>`).join('')}</ul>
      <div class="section-title">Education</div>
      <ul class="plain-list">${DEV_CONFIG.education.map(e => `<li>${e}</li>`).join('')}</ul>
      <div class="section-title">Core Skills</div>
      <div class="chip-row">${DEV_CONFIG.skills.map(s => `<div class="chip">${s}</div>`).join('')}</div>
      <div class="section-title">Contact</div>
      <div class="link-row"><span class="material-icons">mail</span><a href="mailto:${DEV_CONFIG.email}">${DEV_CONFIG.email}</a></div>
      <div class="link-row"><span class="material-icons">link</span><a href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>
      <div class="link-row"><span class="material-icons">code</span><a href="${DEV_CONFIG.github}" target="_blank" rel="noopener">GitHub</a></div>
      <div class="link-row"><span class="material-icons">place</span><span>${DEV_CONFIG.location}</span></div>
      <p class="mission-line">"${DEV_CONFIG.mission}"</p>
    </div>`;

  if (id === 'contact') return `
    ${backButton()}
    <div class="panel-card">
      <h3>Get in touch</h3>
      <div class="link-row"><span class="material-icons">mail</span><a href="mailto:${DEV_CONFIG.email}">${DEV_CONFIG.email}</a></div>
      <div class="link-row"><span class="material-icons">link</span><a href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>
      <div class="link-row"><span class="material-icons">code</span><a href="${DEV_CONFIG.github}" target="_blank" rel="noopener">GitHub</a></div>
      <div class="link-row"><span class="material-icons">place</span><span>${DEV_CONFIG.location}</span></div>
      <div class="map-placeholder"><span class="material-icons">map</span>Map embed placeholder</div>
      <form id="contactForm" class="contact-form">
        <label>Name<input type="text" id="cf-name" required></label>
        <label>Email<input type="email" id="cf-email" required></label>
        <label>Subject<input type="text" id="cf-subject"></label>
        <label>Message<textarea id="cf-message" rows="4" required></textarea></label>
        <button type="submit" class="primary-btn">Send message</button>
      </form>
    </div>`;

  if (id === 'settings') return `
    ${backButton()}
    <div class="panel-card">
      <h3>Settings</h3>
      <div class="section-title">Theme</div>
      <div class="segmented" id="themeSeg">
        <button data-mode="light">Light</button>
        <button data-mode="dark">Dark</button>
        <button data-mode="auto">System</button>
      </div>
      <div class="section-title">Font size</div>
      <input type="range" id="fontSizeSlider" min="13" max="18" step="1">
      <div class="section-title">Data</div>
      <button class="settings-row" id="exportDataBtn"><span class="material-icons">file_download</span>Export favorites &amp; history</button>
      <label class="settings-row" for="importDataInput"><span class="material-icons">file_upload</span>Import data</label>
      <input type="file" id="importDataInput" accept=".json" hidden>
      <button class="settings-row danger" id="clearHistoryBtn"><span class="material-icons">delete_sweep</span>Clear history</button>
      <button class="settings-row danger" id="clearCacheBtn"><span class="material-icons">cached</span>Clear cache</button>
      <button class="settings-row danger" id="resetAppBtn"><span class="material-icons">restart_alt</span>Reset app</button>
      <div class="section-title">Install</div>
      <button class="settings-row" id="installAppBtn"><span class="material-icons">install_mobile</span>Install app</button>
    </div>`;

  if (id === 'privacy') return `
    ${backButton()}
    <div class="panel-card">
      <h3>Privacy Policy</h3>
      <p>BD Tariff 26-27 runs entirely on your device. Search history, favorites, and settings are stored locally in your browser and are never transmitted to a server.</p>
      <p>The app does not collect analytics, does not use tracking cookies, and does not share data with third parties. Clearing your browser data or using "Reset app" in Settings permanently removes all locally stored information.</p>
    </div>`;

  if (id === 'terms') return `
    ${backButton()}
    <div class="panel-card">
      <h3>Terms of Use</h3>
      <p>This app is provided for informational reference only and does not constitute legal, customs, or tax advice. Duty rates may change; always verify figures against the official published tariff schedule before relying on them for filing or business decisions.</p>
      <p>The app is provided "as is" without warranty of any kind.</p>
    </div>`;

  if (id === 'feedback') return `
    ${backButton()}
    <div class="panel-card">
      <h3>Feedback</h3>
      <p>Found an incorrect rate, a missing HS code, or have an idea for a new feature? Send a message and it'll open in your email app.</p>
      <button class="primary-btn" id="sendFeedbackBtn"><span class="material-icons">mail</span>Email feedback</button>
    </div>`;

  return '';
}

function wirePanel(id, panel){
  panel.querySelector('[data-back]').addEventListener('click', closeMorePanels);

  if (id === 'contact'){
    panel.querySelector('#contactForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const name = panel.querySelector('#cf-name').value;
      const email = panel.querySelector('#cf-email').value;
      const subject = panel.querySelector('#cf-subject').value || 'Message from BD Tariff 26-27';
      const message = panel.querySelector('#cf-message').value;
      const body = `From: ${name} (${email})\n\n${message}`;
      window.location.href = `mailto:${DEV_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      showToast('Opening your email app...');
    });
  }

  if (id === 'feedback'){
    panel.querySelector('#sendFeedbackBtn').addEventListener('click', () => {
      window.location.href = `mailto:${DEV_CONFIG.email}?subject=${encodeURIComponent('BD Tariff 26-27 feedback')}`;
    });
  }

  if (id === 'settings'){
    const seg = panel.querySelector('#themeSeg');
    const syncSeg = () => {
      seg.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.getAttribute('data-mode') === getTheme()));
    };
    syncSeg();
    seg.querySelectorAll('button').forEach(b => {
      b.addEventListener('click', () => { setTheme(b.getAttribute('data-mode')); syncSeg(); });
    });

    const slider = panel.querySelector('#fontSizeSlider');
    slider.value = localStorage.getItem('tariff_font_size') || '15';
    document.body.style.fontSize = slider.value + 'px';
    slider.addEventListener('input', () => {
      document.body.style.fontSize = slider.value + 'px';
      localStorage.setItem('tariff_font_size', slider.value);
    });

    panel.querySelector('#exportDataBtn').addEventListener('click', () => {
      const payload = {
        favorites: getFavorites(),
        history: getHistory(),
        exportedAt: new Date().toISOString(),
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'bd-tariff-data.json'; a.click();
      URL.revokeObjectURL(url);
      showToast('Data exported');
    });

    panel.querySelector('#importDataInput').addEventListener('change', async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      try {
        const text = await file.text();
        const parsed = JSON.parse(text);
        if (Array.isArray(parsed.favorites)) localStorage.setItem(LS_FAVORITES, JSON.stringify(parsed.favorites));
        if (Array.isArray(parsed.history)) localStorage.setItem(LS_HISTORY, JSON.stringify(parsed.history));
        showToast('Data imported');
      } catch(err){ showToast('Invalid file'); }
    });

    panel.querySelector('#clearHistoryBtn').addEventListener('click', () => { clearHistory(); showToast('History cleared'); });
    panel.querySelector('#clearCacheBtn').addEventListener('click', async () => {
      if ('caches' in window){ const keys = await caches.keys(); await Promise.all(keys.map(k => caches.delete(k))); }
      showToast('Cache cleared');
    });
    panel.querySelector('#resetAppBtn').addEventListener('click', () => {
      if (confirm('Reset app? This clears favorites, history, and settings.')){
        localStorage.clear();
        location.reload();
      }
    });
    panel.querySelector('#installAppBtn').addEventListener('click', () => {
      if (window.deferredInstallPrompt){
        window.deferredInstallPrompt.prompt();
      } else {
        showToast('App is already installed or install isn\'t available yet');
      }
    });
  }
}

// ---------- Share / Rate / Check updates ----------
document.getElementById('shareAppBtn').addEventListener('click', async () => {
  const ok = await shareText('BD Tariff 26-27', 'Search Bangladesh customs duty rates — ' + location.href);
  if (!ok) showToast('Link copied to clipboard');
});
document.getElementById('rateAppBtn').addEventListener('click', () => {
  showToast('Rating link will be added once the app is published to a store');
});
document.getElementById('checkUpdatesBtn').addEventListener('click', async () => {
  if ('serviceWorker' in navigator){
    const reg = await navigator.serviceWorker.getRegistration();
    if (reg){ reg.update(); showToast('Checking for updates...'); return; }
  }
  showToast('You are on the latest version');
});
