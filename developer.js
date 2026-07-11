// ============================================================
// Developer / contact configuration.
// Edit the placeholders below with real links.
// Phone number is intentionally NOT included, at the developer's request —
// contact is limited to email, LinkedIn, and GitHub.
// ============================================================
const DEV_CONFIG = {
  name: 'Ehatashamul Haque Tanim',
  role: 'Foreign Procurement & Import Operations',
  company: 'Akij Venture Group — Bicycle Industry Business Unit',
  location: 'Dhaka, Bangladesh',
  email: 'your.email@example.com',        // TODO: replace with your real email
  linkedin: 'https://linkedin.com/in/your-profile', // TODO: replace
  github: 'https://github.com/your-username',       // TODO: replace
  facebook: '',    // TODO: add your Facebook profile URL to enable this link
  website: '',     // TODO: add your personal website URL to enable this link
  resumeUrl: '',   // TODO: add a resume file URL to enable Download/View Resume
  whatsapp: '',    // Intentionally blank — no phone number is stored (see note below)
  summary: 'Supply chain and trade documentation professional specializing in LC/TT payment instruments, vendor negotiation, and import operations across multiple business units. Builds practical internal tools to simplify procurement workflows.',
  experience: [
    { org: 'Akij Venture Group', title: 'Foreign Procurement & Import Operations', period: 'Current' },
    { org: 'Hana System Limited', title: 'Supply Chain / Procurement', period: '' },
    { org: 'B&T Group', title: 'Supply Chain / Procurement', period: '' },
    { org: 'Eastern Bank Limited', title: 'Banking Operations', period: '' },
  ],
  education: [
    'MBA & BBA in Accounting — National University Bangladesh',
    'Post Graduate Diploma (in progress) — Bangladesh Institute of Management (BIM)',
  ],
  certifications: [],
  skills: [
    'LC / TT Payment Instruments', 'Vendor Negotiation', 'Trade Documentation',
    'Shipment Tracking', 'Import Policy Compliance', 'Excel & Power BI Dashboards',
  ],
  mission: 'Making trade and tariff information easier to search, compare, and act on.',
};

function renderDeveloperView(){
  const root = document.getElementById('developerRoot');
  root.innerHTML = `
    <div class="dev-cover"></div>
    <div class="dev-hero">
      <div class="avatar-placeholder"><span class="material-icons">person</span></div>
      <h2>${escapeHtml(DEV_CONFIG.name)}</h2>
      <div class="role">${escapeHtml(DEV_CONFIG.role)}</div>
      <div class="sub">${escapeHtml(DEV_CONFIG.company)} · ${escapeHtml(DEV_CONFIG.location)}</div>
    </div>

    <div class="panel-card" style="margin:0 14px 14px;">
      <h3>Professional summary</h3>
      <p>${escapeHtml(DEV_CONFIG.summary)}</p>

      <div class="section-title">Experience</div>
      <div class="timeline">
        ${DEV_CONFIG.experience.map(e => `
          <div class="timeline-item">
            <div class="timeline-dot"></div>
            <div class="timeline-body"><b>${escapeHtml(e.org)}</b><div>${escapeHtml(e.title)}${e.period ? ' · ' + escapeHtml(e.period) : ''}</div></div>
          </div>`).join('')}
      </div>

      <div class="section-title">Education</div>
      <ul class="plain-list">${DEV_CONFIG.education.map(e => `<li>${escapeHtml(e)}</li>`).join('')}</ul>

      ${DEV_CONFIG.certifications.length ? `
        <div class="section-title">Certifications</div>
        <ul class="plain-list">${DEV_CONFIG.certifications.map(c => `<li>${escapeHtml(c)}</li>`).join('')}</ul>
      ` : ''}

      <div class="section-title">Core skills</div>
      <div class="chip-row">${DEV_CONFIG.skills.map(s => `<div class="chip">${escapeHtml(s)}</div>`).join('')}</div>

      <p class="mission-line">"${escapeHtml(DEV_CONFIG.mission)}"</p>

      <div class="section-title">Resume</div>
      <div class="resume-preview">
        <span class="material-icons">description</span>
        <span>${DEV_CONFIG.resumeUrl ? 'Resume ready to view or download.' : 'No resume file configured yet — set resumeUrl in developer.js.'}</span>
      </div>
    </div>

    <div class="dev-actions">
      <button class="primary-btn" id="devContactBtn"><span class="material-icons">mail</span>Contact</button>
      <button class="secondary-btn" id="devViewResumeBtn"><span class="material-icons">visibility</span>View resume</button>
      <button class="secondary-btn" id="devResumeBtn"><span class="material-icons">description</span>Download resume</button>
    </div>
    <div class="dev-actions" style="padding-top:0;">
      <a class="secondary-btn" href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener"><span class="material-icons">link</span>LinkedIn</a>
      <a class="secondary-btn" href="${DEV_CONFIG.github}" target="_blank" rel="noopener"><span class="material-icons">code</span>GitHub</a>
      ${DEV_CONFIG.facebook ? `<a class="secondary-btn" href="${DEV_CONFIG.facebook}" target="_blank" rel="noopener"><span class="material-icons">groups</span>Facebook</a>` : ''}
      ${DEV_CONFIG.website ? `<a class="secondary-btn" href="${DEV_CONFIG.website}" target="_blank" rel="noopener"><span class="material-icons">language</span>Website</a>` : ''}
    </div>
  `;

  document.getElementById('devContactBtn').addEventListener('click', () => showView('contact'));
  document.getElementById('devViewResumeBtn').addEventListener('click', () => {
    if (DEV_CONFIG.resumeUrl){ window.open(DEV_CONFIG.resumeUrl, '_blank'); }
    else { showToast('Resume not configured yet — add a file and set resumeUrl in developer.js'); }
  });
  document.getElementById('devResumeBtn').addEventListener('click', () => {
    if (DEV_CONFIG.resumeUrl){
      const a = document.createElement('a');
      a.href = DEV_CONFIG.resumeUrl;
      a.download = 'Resume.pdf';
      a.click();
    } else { showToast('Resume not configured yet — add a file and set resumeUrl in developer.js'); }
  });

  renderContactView();
}

function renderContactView(){
  const root = document.getElementById('contactRoot');
  if (!root || root.dataset.built) return;
  root.dataset.built = '1';
  root.innerHTML = `
    <div class="page-header-row">
      <div><h2>Contact</h2><p>Get in touch</p></div>
      <button class="text-btn" id="contactBackBtn"><span class="material-icons">arrow_back</span></button>
    </div>
    <div class="panel-card" style="margin:0 14px 14px;">
      <div class="link-row"><span class="material-icons">mail</span><a href="mailto:${DEV_CONFIG.email}">${DEV_CONFIG.email}</a></div>
      <div class="link-row"><span class="material-icons">link</span><a href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>
      <div class="link-row"><span class="material-icons">code</span><a href="${DEV_CONFIG.github}" target="_blank" rel="noopener">GitHub</a></div>
      ${DEV_CONFIG.facebook ? `<div class="link-row"><span class="material-icons">groups</span><a href="${DEV_CONFIG.facebook}" target="_blank" rel="noopener">Facebook</a></div>` : ''}
      ${DEV_CONFIG.website ? `<div class="link-row"><span class="material-icons">language</span><a href="${DEV_CONFIG.website}" target="_blank" rel="noopener">Website</a></div>` : ''}
      <div class="link-row"><span class="material-icons">chat</span><span style="color:var(--text-soft);">WhatsApp not enabled (no phone number is stored)</span></div>
      <div class="link-row"><span class="material-icons">place</span><span>${DEV_CONFIG.location}</span></div>
      <div class="map-placeholder"><span class="material-icons">map</span>Map embed placeholder</div>
      <form id="contactForm" class="contact-form">
        <label>Name<input type="text" id="cf-name" required></label>
        <label>Email<input type="email" id="cf-email" required></label>
        <label>Subject<input type="text" id="cf-subject"></label>
        <label>Message<textarea id="cf-message" rows="4" required></textarea></label>
        <button type="submit" class="primary-btn">Send message</button>
      </form>
    </div>
  `;
  document.getElementById('contactBackBtn').addEventListener('click', () => showView('developer'));
  document.getElementById('contactForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('cf-name').value;
    const email = document.getElementById('cf-email').value;
    const subject = document.getElementById('cf-subject').value || 'Message from Customs Tariff Explorer';
    const message = document.getElementById('cf-message').value;
    const body = `From: ${name} (${email})\n\n${message}`;
    window.location.href = `mailto:${DEV_CONFIG.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    showToast('Opening your email app...');
  });
}
