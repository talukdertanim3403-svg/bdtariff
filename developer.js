// ============================================================
// Developer / contact configuration — filled in from the real
// resume and photo provided.
// Phone number is intentionally NOT included, per an earlier explicit
// request — contact is limited to email, LinkedIn, Facebook, and website.
// ============================================================
const DEV_CONFIG = {
  name: 'Ehatashamul Haque Tanim',
  role: 'Executive, Supply Chain Management (Import)',
  company: 'Akij Venture Group',
  location: 'West Rampura, Dhaka-1208, Bangladesh',
  email: 'ehtanim01@gmail.com',
  linkedin: 'https://linkedin.com/in/ehtanim01',
  facebook: 'https://facebook.com/ehtanim01',
  website: 'https://ehtanim01.blogspot.com/?m=1',
  resumeUrl: 'resume.pdf',
  whatsapp: '',    // Intentionally blank — no phone number is stored (see note above)
  summary: 'Results-driven supply chain management professional with experience in procurement, sourcing, logistics coordination, and supplier management. Skilled in managing end-to-end supply chain activities including supplier sourcing, purchase order management, shipment follow-up, and import documentation, with strong relationships across vendors, freight partners, and banks.',
  experience: [
    { org: 'Akij Venture Group', title: 'Executive, Supply Chain Management (Import)', period: 'Sep 2025 – present' },
    { org: 'Hana System Limited', title: 'Operative Purchaser (Foreign Procurement)', period: 'Nov 2024 – Aug 2025' },
    { org: 'B&T Group', title: 'Executive, Supply Chain Management (Import)', period: 'May 2024 – Oct 2024' },
    { org: 'Eastern Bank Limited', title: 'Trainee Assistant Officer', period: 'Dec 2022 – Oct 2023' },
  ],
  education: [
    'MBA in Accounting — National University Bangladesh (3.42/4.00, 2021)',
    'BBA in Accounting — National University Bangladesh (3.41/4.00, 2020)',
    'HSC in Business Studies — Govt. Adamjee Nagar M.W. College (2016)',
    'SSC in Business Studies — Gulishakhali Rafiz Smriti Secondary School (2014)',
  ],
  certifications: [
    'Post Graduate Diploma in SCM (PGDSCM), Bangladesh Institute of Management — in progress',
    'Chartered Management Accountant (CMA), ICMAB — in progress',
    'Supply Chain Career Bootcamp — Human Development Network Bangladesh (2025)',
    'Procurement & Sourcing Introduction — Coursera (2024)',
    'Excel Skills for Business: Intermediate I — Coursera (2023)',
  ],
  skills: [
    'Procurement & Sourcing', 'Supplier Management', 'Purchase Order Management',
    'Import & LC Coordination', 'Logistics & Shipment Tracking', 'Supply Planning',
    'Vendor Negotiation', 'Cost Optimization', 'ERP Systems & Data Management', 'Supply Chain Reporting',
  ],
  mission: 'Making trade and tariff information easier to search, compare, and act on.',
};

function renderDeveloperView(){
  const root = document.getElementById('developerRoot');
  root.innerHTML = `
    <div class="dev-cover"></div>
    <div class="dev-hero">
      <div class="avatar-placeholder avatar-photo"><img src="photo.jpg" alt="${escapeHtml(DEV_CONFIG.name)}"></div>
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
        <span>${DEV_CONFIG.resumeUrl ? 'Ehatashamul_Haque_Tanim_Resume.pdf — ready to view or download.' : 'No resume file configured yet — set resumeUrl in developer.js.'}</span>
      </div>
    </div>

    <div class="dev-actions">
      <button class="primary-btn" id="devContactBtn"><span class="material-icons">mail</span>Contact</button>
      <button class="secondary-btn" id="devViewResumeBtn"><span class="material-icons">visibility</span>View resume</button>
      <button class="secondary-btn" id="devResumeBtn"><span class="material-icons">description</span>Download resume</button>
    </div>
    <div class="dev-actions" style="padding-top:0;">
      ${DEV_CONFIG.linkedin ? `<a class="secondary-btn" href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener"><span class="material-icons">link</span>LinkedIn</a>` : ''}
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
      a.download = 'Ehatashamul_Haque_Tanim_Resume.pdf';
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
      ${DEV_CONFIG.linkedin ? `<div class="link-row"><span class="material-icons">link</span><a href="${DEV_CONFIG.linkedin}" target="_blank" rel="noopener">LinkedIn</a></div>` : ''}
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
