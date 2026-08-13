/**
 * Defensive utility helpers to prevent template rendering crashes.
 */
function cleanStr(val: any): string {
  if (val === undefined || val === null) return '';
  return String(val).trim();
}

function safeGetBullets(bullets: any): string[] {
  if (Array.isArray(bullets)) {
    return bullets.map(b => typeof b === 'string' ? b : JSON.stringify(b)).filter(b => b.trim().length > 0);
  }
  if (typeof bullets === 'string') {
    return bullets.split('\n').map(b => b.replace(/^[•\-\*\s]+/, '').trim()).filter(b => b.length > 0);
  }
  return [];
}

function safeGetSkillsArray(skillField: any): string[] {
  if (typeof skillField === 'string') {
    return skillField.split(',').map(s => s.trim()).filter(s => s.length > 0);
  }
  if (Array.isArray(skillField)) {
    return skillField.map(s => String(s).trim()).filter(s => s.length > 0);
  }
  return [];
}

function compileContactLine(personalInfo: any): string {
  if (!personalInfo) return '';
  const entries = Object.entries(personalInfo)
    .filter(([key, val]) => key !== 'fullName' && val)
    .map(([key, val]) => {
      const value = cleanStr(val);
      if (key === 'email') {
        return `<span><a href="mailto:${value}" style="color:inherit;text-decoration:none;">${value}</a></span>`;
      }
      if (key === 'website' || key === 'linkedin' || key === 'github') {
        let displayVal = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
        return `<span><a href="${value}" style="color:inherit;text-decoration:none;" target="_blank">${displayVal}</a></span>`;
      }
      return `<span>${value}</span>`;
    });
  return entries.join('\n');
}

function compileContactSidebar(personalInfo: any): string {
  if (!personalInfo) return '';
  return Object.entries(personalInfo)
    .filter(([key, val]) => key !== 'fullName' && val)
    .map(([key, val]) => {
      const value = cleanStr(val);
      const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1');
      if (key === 'email') {
        return `<div class="contact-item"><strong>${label}</strong><a href="mailto:${value}" style="color:#93c5fd;text-decoration:none;">${value}</a></div>`;
      }
      if (key === 'website' || key === 'linkedin' || key === 'github') {
        let displayVal = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
        return `<div class="contact-item"><strong>${label}</strong><a href="${value}" style="color:#93c5fd;text-decoration:none;" target="_blank">${displayVal}</a></div>`;
      }
      return `<div class="contact-item"><strong>${label}</strong>${value}</div>`;
    }).join('\n');
}

function compileContactCreative(personalInfo: any): string {
  if (!personalInfo) return '';
  const iconMap: Record<string, string> = {
    email: 'fa-envelope',
    phone: 'fa-phone',
    location: 'fa-location-dot',
    website: 'fa-globe',
    linkedin: 'fa-brands fa-linkedin',
    github: 'fa-brands fa-github'
  };
  return Object.entries(personalInfo)
    .filter(([key, val]) => key !== 'fullName' && val)
    .map(([key, val]) => {
      const value = cleanStr(val);
      const iconClass = iconMap[key] || 'fa-info-circle';
      const isBrand = iconClass.includes('fa-brands') || iconClass.startsWith('fa-brands');
      if (key === 'email') {
        return `<span><i class="${isBrand ? 'fa-brands' : 'fa-solid'} ${iconClass}"></i> <a href="mailto:${value}" style="color:inherit;text-decoration:none;">${value}</a></span>`;
      }
      if (key === 'website' || key === 'linkedin' || key === 'github') {
        let displayVal = value.replace(/^https?:\/\//, '').replace(/^www\./, '');
        return `<span><i class="${isBrand ? 'fa-brands' : 'fa-solid'} ${iconClass}"></i> <a href="${value}" style="color:inherit;text-decoration:none;" target="_blank">${displayVal}</a></span>`;
      }
      return `<span><i class="fa-solid ${iconClass}"></i> ${value}</span>`;
    }).join('\n');
}

function compileSkillsRows(skills: any): string {
  if (!skills) return '';
  const labelMap: Record<string, string> = {
    programmingLanguages: 'Programming Languages',
    languages: 'Languages',
    frameworks: 'Frameworks & Libraries',
    databases: 'Databases',
    tools: 'Tools & Technologies',
    aiMl: 'AI/ML Skills'
  };

  const skillEntries = Object.entries(skills).filter(([_, val]) => val && String(val).trim());
  const langVal = cleanStr(skills.languages);
  const progLangVal = cleanStr(skills.programmingLanguages);
  
  const filteredEntries = skillEntries.filter(([key, val]) => {
    if (key === 'languages' && langVal === progLangVal) {
      return false;
    }
    return true;
  });

  return filteredEntries.map(([key, val]) => {
    const label = labelMap[key] || (key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1'));
    return `<div class="skill-row"><span class="skill-category">${label}:</span><span>${cleanStr(val)}</span></div>`;
  }).join('\n');
}

function compileSkillsSidebar(skills: any): string {
  if (!skills) return '';
  const labelMap: Record<string, string> = {
    programmingLanguages: 'Programming Languages',
    languages: 'Languages',
    frameworks: 'Frameworks',
    databases: 'Databases',
    tools: 'Tools',
    aiMl: 'AI/ML Skills'
  };

  const skillEntries = Object.entries(skills).filter(([_, val]) => val && String(val).trim());
  const langVal = cleanStr(skills.languages);
  const progLangVal = cleanStr(skills.programmingLanguages);
  
  const filteredEntries = skillEntries.filter(([key, val]) => {
    if (key === 'languages' && langVal === progLangVal) {
      return false;
    }
    return true;
  });

  return filteredEntries.map(([key, val]) => {
    const label = labelMap[key] || (key.charAt(0).toUpperCase() + key.slice(1).replace(/([A-Z])/g, ' $1'));
    return `<div class="skills-block"><strong>${label}</strong>${cleanStr(val)}</div>`;
  }).join('\n');
}

function compileSkillsCreative(skills: any): string {
  if (!skills) return '';
  const allSkills: string[] = [];
  const langVal = cleanStr(skills.languages);
  const progLangVal = cleanStr(skills.programmingLanguages);

  Object.entries(skills).forEach(([key, val]) => {
    if (key === 'languages' && langVal === progLangVal) return;
    if (val && typeof val === 'string') {
      val.split(',').forEach(s => {
        const trimmed = s.trim();
        if (trimmed && !allSkills.includes(trimmed)) allSkills.push(trimmed);
      });
    }
  });

  if (allSkills.length === 0) return '';
  return `
    <div class="section-title"><i class="fa-solid fa-gears"></i> Core Skills</div>
    <div class="skill-badges">
      ${allSkills.map(s => `<span class="skill-badge">${s}</span>`).join('')}
    </div>
  `;
}

/**
 * Generates the CSS variable definitions based on template type.
 */
function getTemplateVariables(color: string) {
  return `
    :root {
      --resume-font-size: 11px;
      --resume-line-height: 1.4;
      --resume-section-gap: 12px;
      --resume-margin: 15mm;
      --resume-color-primary: ${color};
      --resume-color-secondary: #475569;
      --resume-color-text: #1e293b;
      --resume-color-bg: #ffffff;
      --resume-color-border: #e2e8f0;
    }
  `;
}

/**
 * Modern Minimalist layout compiler (Single Column).
 */
export function compileModernMinimalist(data: any, themeColor: string): string {
  if (!data) return '<h3>No resume data available.</h3>';
  const p = data.personalInfo || {};
  const sStr = data.skills || {};
  
  const experienceHtml = (data.experience || []).map((exp: any) => {
    if (!exp) return '';
    const bullets = safeGetBullets(exp.bullets);
    return `
      <div class="job-item section-gap">
        <div class="job-header">
          <span class="company-name">${cleanStr(exp.company)}</span>
          <span class="job-dates">${cleanStr(exp.startDate)}${exp.endDate ? ` – ${cleanStr(exp.endDate)}` : ''}</span>
        </div>
        <div class="job-sub">
          <span class="job-role">${cleanStr(exp.role)}</span>
          <span class="job-loc">${cleanStr(exp.location)}</span>
        </div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const educationHtml = (data.education || []).map((edu: any) => {
    if (!edu) return '';
    const bullets = safeGetBullets(edu.bullets);
    return `
      <div class="edu-item section-gap">
        <div class="edu-header">
          <span class="school-name">${cleanStr(edu.school)}</span>
          <span class="edu-dates">${cleanStr(edu.startDate)}${edu.endDate ? ` – ${cleanStr(edu.endDate)}` : ''}</span>
        </div>
        <div class="edu-sub">
          <span class="edu-degree">${cleanStr(edu.degree)}</span>
          <span class="edu-loc">${cleanStr(edu.location)}</span>
        </div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const projectsHtml = (data.projects || []).map((proj: any) => {
    if (!proj) return '';
    return `
      <div class="proj-item section-gap">
        <div class="proj-header">
          <span class="proj-title">${cleanStr(proj.title)}</span>
          ${proj.link ? `<a class="proj-link" href="${cleanStr(proj.link)}" target="_blank">${cleanStr(proj.link)}</a>` : ''}
        </div>
        ${proj.techStack ? `<div class="proj-stack">Technologies: ${cleanStr(proj.techStack)}</div>` : ''}
        ${proj.description ? `<p class="proj-desc">${cleanStr(proj.description)}</p>` : ''}
      </div>
    `;
  }).join('');

  const certsHtml = (data.certifications || []).map((cert: string) => {
    if (!cert) return '';
    return `<li class="cert-item">${cleanStr(cert)}</li>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    ${getTemplateVariables(themeColor)}
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: var(--resume-font-size);
      line-height: var(--resume-line-height);
      color: var(--resume-color-text);
      background-color: var(--resume-color-bg);
      padding: var(--resume-margin);
    }
    
    /* Contact Header */
    .resume-header {
      text-align: center;
      margin-bottom: calc(var(--resume-section-gap) * 1.5);
      border-bottom: 2px solid var(--resume-color-primary);
      padding-bottom: 12px;
    }
    
    .resume-header h1 {
      font-size: 2.2em;
      font-weight: 700;
      color: var(--resume-color-primary);
      margin-bottom: 4px;
    }
    
    .contact-line {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 10px;
      font-size: 0.9em;
      color: var(--resume-color-secondary);
    }
    
    .contact-line span::after {
      content: " •";
      margin-left: 10px;
    }
    .contact-line span:last-child::after {
      content: "";
    }
    
    /* Section Structures */
    .section-title {
      font-size: 1.2em;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--resume-color-primary);
      margin-top: calc(var(--resume-section-gap) * 1.2);
      margin-bottom: calc(var(--resume-section-gap) * 0.6);
      border-bottom: 1px solid var(--resume-color-border);
      padding-bottom: 3px;
      letter-spacing: 0.05em;
    }
    
    .summary-text {
      text-align: justify;
      margin-bottom: var(--resume-section-gap);
    }
    
    .job-item, .edu-item, .proj-item {
      margin-bottom: var(--resume-section-gap);
    }
    .job-item:last-child, .edu-item:last-child, .proj-item:last-child {
      margin-bottom: 0;
    }
    
    .job-header, .edu-header, .proj-header {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
      color: #0f172a;
    }
    
    .job-sub, .edu-sub {
      display: flex;
      justify-content: space-between;
      color: var(--resume-color-secondary);
      font-style: italic;
      margin-bottom: 4px;
    }
    
    .bullet-list {
      padding-left: 15px;
      margin-top: 2px;
    }
    
    .bullet-list li {
      margin-bottom: 2px;
    }
    
    /* Projects & Skills */
    .proj-stack {
      font-style: italic;
      color: var(--resume-color-secondary);
      margin-bottom: 3px;
    }
    
    .skills-grid {
      display: flex;
      flex-direction: column;
      gap: 4px;
      margin-bottom: var(--resume-section-gap);
    }
    
    .skill-row {
      display: flex;
    }
    
    .skill-category {
      font-weight: 700;
      width: 150px;
      min-width: 150px;
      color: var(--resume-color-primary);
    }
    
    .certs-list {
      padding-left: 15px;
    }
    
    @media print {
      body { padding: var(--resume-margin) !important; }
    }
  </style>
</head>
<body>
  <div class="resume-header">
    <h1>${p.fullName}</h1>
    <div class="contact-line">
      ${compileContactLine(p)}
    </div>
  </div>
  
  ${data.summary ? `
    <div class="section-title">Summary</div>
    <p class="summary-text">${data.summary}</p>
  ` : ''}
  
  ${data.experience && data.experience.length ? `
    <div class="section-title">Experience</div>
    <div class="experience-list">${experienceHtml}</div>
  ` : ''}
 
  ${data.education && data.education.length ? `
    <div class="section-title">Education</div>
    <div class="education-list">${educationHtml}</div>
  ` : ''}
 
  ${data.projects && data.projects.length ? `
    <div class="section-title">Projects</div>
    <div class="projects-list">${projectsHtml}</div>
  ` : ''}
 
  ${Object.values(sStr).some(val => val && String(val).trim()) ? `
    <div class="section-title">Skills</div>
    <div class="skills-grid">
      ${compileSkillsRows(sStr)}
    </div>
  ` : ''}

  ${data.certifications && data.certifications.length ? `
    <div class="section-title">Certifications</div>
    <ul class="certs-list">${certsHtml}</ul>
  ` : ''}
</body>
</html>
  `;
}

/**
 * Two-Column Slate layout compiler.
 */
export function compileTwoColumnSlate(data: any, themeColor: string): string {
  if (!data) return '<h3>No resume data available.</h3>';
  const p = data.personalInfo || {};
  const sStr = data.skills || {};
  
  const experienceHtml = (data.experience || []).map((exp: any) => {
    if (!exp) return '';
    const bullets = safeGetBullets(exp.bullets);
    return `
      <div class="job-item section-gap">
        <div class="item-header">
          <span class="item-title">${cleanStr(exp.role)}</span>
          <span class="item-date">${cleanStr(exp.startDate)}${exp.endDate ? ` – ${cleanStr(exp.endDate)}` : ''}</span>
        </div>
        <div class="item-subtitle">${cleanStr(exp.company)} | ${cleanStr(exp.location)}</div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const educationHtml = (data.education || []).map((edu: any) => {
    if (!edu) return '';
    const bullets = safeGetBullets(edu.bullets);
    return `
      <div class="edu-item section-gap">
        <div class="item-header">
          <span class="item-title">${cleanStr(edu.degree)}</span>
          <span class="item-date">${cleanStr(edu.startDate)}${edu.endDate ? ` – ${cleanStr(edu.endDate)}` : ''}</span>
        </div>
        <div class="item-subtitle">${cleanStr(edu.school)}</div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const projectsHtml = (data.projects || []).map((proj: any) => {
    if (!proj) return '';
    return `
      <div class="proj-item section-gap">
        <div class="item-header">
          <span class="item-title">${cleanStr(proj.title)}</span>
          ${proj.link ? `<a class="proj-link" href="${cleanStr(proj.link)}" target="_blank">Link</a>` : ''}
        </div>
        ${proj.techStack ? `<div class="proj-tech">Tech: ${cleanStr(proj.techStack)}</div>` : ''}
        ${proj.description ? `<p>${cleanStr(proj.description)}</p>` : ''}
      </div>
    `;
  }).join('');

  const certsHtml = (data.certifications || []).map((cert: string) => {
    if (!cert) return '';
    return `<li style="margin-bottom:4px;">${cleanStr(cert)}</li>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet">
  <style>
    ${getTemplateVariables(themeColor)}
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: var(--resume-font-size);
      line-height: var(--resume-line-height);
      color: var(--resume-color-text);
      background-color: var(--resume-color-bg);
    }
    
    .container {
      display: grid;
      grid-template-columns: 280px 1fr;
      min-height: 100vh;
    }
    
    /* Left Sidebar */
    .sidebar {
      background-color: #1e293b;
      color: #f8fafc;
      padding: var(--resume-margin);
      border-right: 1px solid var(--resume-color-border);
    }
    
    .sidebar h1 {
      font-size: 1.8em;
      font-weight: 700;
      color: #ffffff;
      margin-bottom: 15px;
      line-height: 1.2;
    }
    
    .sidebar-section {
      margin-bottom: calc(var(--resume-section-gap) * 1.5);
    }
    
    .sidebar-title {
      font-size: 1.1em;
      font-weight: 700;
      text-transform: uppercase;
      color: #93c5fd;
      margin-bottom: calc(var(--resume-section-gap) * 0.6);
      border-bottom: 1px solid rgba(255, 255, 255, 0.15);
      padding-bottom: 4px;
      letter-spacing: 0.05em;
    }
    
    .contact-item {
      margin-bottom: 6px;
      word-break: break-all;
      font-size: 0.9em;
    }
    .contact-item strong {
      color: #ffffff;
      display: block;
      font-size: 0.8em;
      text-transform: uppercase;
      margin-bottom: 1px;
    }
    
    .skills-block {
      margin-bottom: 8px;
    }
    .skills-block strong {
      display: block;
      color: #ffffff;
      margin-bottom: 2px;
      font-size: 0.9em;
    }
    
    /* Right Panel */
    .main-panel {
      padding: var(--resume-margin);
    }
    
    .main-section-title {
      font-size: 1.2em;
      font-weight: 700;
      text-transform: uppercase;
      color: var(--resume-color-primary);
      margin-top: calc(var(--resume-section-gap) * 1.2);
      margin-bottom: calc(var(--resume-section-gap) * 0.6);
      border-bottom: 2px solid var(--resume-color-border);
      padding-bottom: 3px;
      letter-spacing: 0.05em;
    }
    .main-section-title:first-of-type {
      margin-top: 0;
    }
    
    .item-header {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
      color: #0f172a;
      font-size: 1.05em;
    }
    .item-subtitle {
      font-weight: 500;
      color: var(--resume-color-secondary);
      font-style: italic;
      margin-bottom: 4px;
    }
    .item-date {
      color: var(--resume-color-secondary);
      font-weight: 500;
    }
    
    .bullet-list {
      padding-left: 15px;
      margin-top: 3px;
    }
    
    .bullet-list li {
      margin-bottom: 3px;
    }
    
    .proj-tech {
      font-style: italic;
      color: var(--resume-color-secondary);
      margin-bottom: 3px;
    }
    
    @media print {
      .container { display: grid; grid-template-columns: 240px 1fr; }
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="sidebar">
      <h1>${p.fullName}</h1>
      
      <div class="sidebar-section">
        <div class="sidebar-title">Contact</div>
        ${compileContactSidebar(p)}
      </div>
      
      ${Object.values(sStr).some(val => val && String(val).trim()) ? `
        <div class="sidebar-section">
          <div class="sidebar-title">Skills</div>
          ${compileSkillsSidebar(sStr)}
        </div>
      ` : ''}
      
      ${data.certifications && data.certifications.length ? `
        <div class="sidebar-section">
          <div class="sidebar-title">Certificates</div>
          <ul style="padding-left:15px;font-size:0.95em;">${certsHtml}</ul>
        </div>
      ` : ''}
    </div>
    
    <div class="main-panel">
      ${data.summary ? `
        <div class="main-section-title">Profile Summary</div>
        <p style="text-align:justify;margin-bottom:var(--resume-section-gap);">${data.summary}</p>
      ` : ''}
      
      ${data.experience && data.experience.length ? `
        <div class="main-section-title">Work Experience</div>
        <div>${experienceHtml}</div>
      ` : ''}
      
      ${data.projects && data.projects.length ? `
        <div class="main-section-title">Key Projects</div>
        <div>${projectsHtml}</div>
      ` : ''}
      
      ${data.education && data.education.length ? `
        <div class="main-section-title">Education</div>
        <div>${educationHtml}</div>
      ` : ''}
    </div>
  </div>
</body>
</html>
  `;
}

/**
 * Creative Indigo layout compiler (gradient headers / modern cards).
 */
export function compileCreativeIndigo(data: any, themeColor: string): string {
  if (!data) return '<h3>No resume data available.</h3>';
  const p = data.personalInfo || {};
  const sStr = data.skills || {};
  
  const experienceHtml = (data.experience || []).map((exp: any) => {
    if (!exp) return '';
    const bullets = safeGetBullets(exp.bullets);
    return `
      <div class="job-card section-gap">
        <div class="job-meta">
          <span class="company-badge">${cleanStr(exp.company)}</span>
          <span class="job-dates">${cleanStr(exp.startDate)}${exp.endDate ? ` – ${cleanStr(exp.endDate)}` : ''}</span>
        </div>
        <div class="job-role-header">${cleanStr(exp.role)} <span class="job-loc">(${cleanStr(exp.location)})</span></div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const educationHtml = (data.education || []).map((edu: any) => {
    if (!edu) return '';
    const bullets = safeGetBullets(edu.bullets);
    return `
      <div class="edu-item section-gap">
        <div class="job-meta">
          <span class="school-title">${cleanStr(edu.school)}</span>
          <span class="job-dates">${cleanStr(edu.startDate)}${edu.endDate ? ` – ${cleanStr(edu.endDate)}` : ''}</span>
        </div>
        <div class="job-role-header">${cleanStr(edu.degree)}</div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const projectsHtml = (data.projects || []).map((proj: any) => {
    if (!proj) return '';
    return `
      <div class="project-card section-gap">
        <div class="project-header">
          <span class="proj-title">${cleanStr(proj.title)}</span>
          ${proj.link ? `<a class="proj-link" href="${cleanStr(proj.link)}" target="_blank"><i class="fa-solid fa-link"></i></a>` : ''}
        </div>
        ${proj.techStack ? `<div class="proj-tech">Stack: ${cleanStr(proj.techStack)}</div>` : ''}
        ${proj.description ? `<p>${cleanStr(proj.description)}</p>` : ''}
      </div>
    `;
  }).join('');

  const certsHtml = (data.certifications || []).map((cert: string) => {
    if (!cert) return '';
    return `<span class="cert-badge">${cleanStr(cert)}</span>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;600;700;800&family=Plus+Jakarta+Sans:wght@400;500;600&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    ${getTemplateVariables(themeColor)}
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Plus Jakarta Sans', sans-serif;
      font-size: var(--resume-font-size);
      line-height: var(--resume-line-height);
      color: var(--resume-color-text);
      background-color: var(--resume-color-bg);
      padding: var(--resume-margin);
    }
    
    /* Header styling with gradient indicator */
    .header-block {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: calc(var(--resume-section-gap) * 1.5);
      border-left: 6px solid var(--resume-color-primary);
      padding-left: 15px;
    }
    
    .header-block h1 {
      font-family: 'Outfit', sans-serif;
      font-size: 2.5em;
      font-weight: 800;
      color: #0f172a;
      line-height: 1.1;
      margin-bottom: 4px;
    }
    
    .header-contact {
      text-align: right;
      font-size: 0.9em;
      color: var(--resume-color-secondary);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }
    
    .header-contact i {
      color: var(--resume-color-primary);
      margin-right: 5px;
      width: 14px;
    }
    
    /* Content sections */
    .section-title {
      font-family: 'Outfit', sans-serif;
      font-size: 1.3em;
      font-weight: 700;
      color: #0f172a;
      margin-top: calc(var(--resume-section-gap) * 1.3);
      margin-bottom: calc(var(--resume-section-gap) * 0.7);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    
    .section-title::after {
      content: "";
      height: 2px;
      flex: 1;
      background: linear-gradient(90deg, var(--resume-color-primary), transparent);
    }
    
    .job-card {
      margin-bottom: var(--resume-section-gap);
    }
    
    .job-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 3px;
    }
    
    .company-badge {
      background: rgba(59, 130, 246, 0.08);
      color: var(--resume-color-primary);
      font-weight: 700;
      padding: 3px 8px;
      border-radius: 5px;
      font-size: 1.05em;
    }
    
    .school-title {
      font-weight: 700;
      font-size: 1.05em;
      color: #0f172a;
    }
    
    .job-dates {
      font-size: 0.9em;
      color: var(--resume-color-secondary);
      font-weight: 500;
    }
    
    .job-role-header {
      font-weight: 600;
      font-size: 1.05em;
      color: #1e293b;
      margin-bottom: 5px;
    }
    
    .job-loc {
      font-weight: 400;
      font-size: 0.9em;
      color: var(--resume-color-secondary);
    }
    
    .bullet-list {
      padding-left: 15px;
      margin-top: 3px;
    }
    .bullet-list li {
      margin-bottom: 3px;
    }
    
    /* Project cards list */
    .project-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 12px;
    }
    
    .project-card {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 8px;
      padding: 10px 12px;
    }
    
    .project-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-weight: 700;
      margin-bottom: 2px;
    }
    
    .proj-title {
      color: var(--resume-color-primary);
    }
    .proj-link {
      color: var(--resume-color-secondary);
      text-decoration: none;
    }
    .proj-link:hover { color: var(--resume-color-primary); }
    
    .proj-tech {
      font-size: 0.85em;
      font-style: italic;
      color: var(--resume-color-secondary);
      margin-bottom: 5px;
    }
    
    /* Skill tags */
    .skill-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      margin-bottom: var(--resume-section-gap);
    }
    
    .skill-badge {
      background: #f1f5f9;
      border: 1px solid #e2e8f0;
      color: #334155;
      padding: 4px 10px;
      border-radius: 20px;
      font-size: 0.9em;
      font-weight: 500;
    }
    
    .cert-badges {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .cert-badge {
      background: rgba(139, 92, 246, 0.08);
      border: 1px solid rgba(139, 92, 246, 0.15);
      color: #7c3aed;
      padding: 4px 10px;
      border-radius: 6px;
      font-size: 0.9em;
      font-weight: 500;
    }
  </style>
</head>
<body>
  <div class="header-block">
    <div>
      <h1>${p.fullName}</h1>
      <p style="font-size:1.1em;color:var(--resume-color-primary);font-weight:600;margin-top:2px;">Software Engineer</p>
    </div>
    <div class="header-contact">
      ${compileContactCreative(p)}
    </div>
  </div>
  
  ${data.summary ? `
    <div class="section-title"><i class="fa-solid fa-user"></i> Summary</div>
    <p style="text-align:justify;">${data.summary}</p>
  ` : ''}
  
  ${data.experience && data.experience.length ? `
    <div class="section-title"><i class="fa-solid fa-briefcase"></i> Experience</div>
    <div>${experienceHtml}</div>
  ` : ''}

  ${data.projects && data.projects.length ? `
    <div class="section-title"><i class="fa-solid fa-code"></i> Projects</div>
    <div class="project-grid">${projectsHtml}</div>
  ` : ''}

  ${data.education && data.education.length ? `
    <div class="section-title"><i class="fa-solid fa-graduation-cap"></i> Education</div>
    <div>${educationHtml}</div>
  ` : ''}

  ${compileSkillsCreative(sStr)}

  ${data.certifications && data.certifications.length ? `
    <div class="section-title"><i class="fa-solid fa-award"></i> Certifications</div>
    <div class="cert-badges">${certsHtml}</div>
  ` : ''}
</body>
</html>
  `;
}

/**
 * Classic Executive layout compiler (Serif formal layout).
 */
export function compileClassicExecutive(data: any, themeColor: string): string {
  if (!data) return '<h3>No resume data available.</h3>';
  const p = data.personalInfo || {};
  const sStr = data.skills || {};
  
  const experienceHtml = (data.experience || []).map((exp: any) => {
    if (!exp) return '';
    const bullets = safeGetBullets(exp.bullets);
    return `
      <div class="job-item section-gap">
        <div class="job-header">
          <span class="company-name">${cleanStr(exp.company)}</span>
          <span class="job-dates">${cleanStr(exp.startDate)}${exp.endDate ? ` – ${cleanStr(exp.endDate)}` : ''}</span>
        </div>
        <div class="job-sub">
          <span class="job-role">${cleanStr(exp.role)}</span>
          <span class="job-loc">${cleanStr(exp.location)}</span>
        </div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const educationHtml = (data.education || []).map((edu: any) => {
    if (!edu) return '';
    const bullets = safeGetBullets(edu.bullets);
    return `
      <div class="edu-item section-gap">
        <div class="edu-header">
          <span class="school-name">${cleanStr(edu.school)}</span>
          <span class="edu-dates">${cleanStr(edu.startDate)}${edu.endDate ? ` – ${cleanStr(edu.endDate)}` : ''}</span>
        </div>
        <div class="edu-sub">
          <span class="edu-degree">${cleanStr(edu.degree)}</span>
          <span class="edu-loc">${cleanStr(edu.location)}</span>
        </div>
        ${bullets.length ? `
        <ul class="bullet-list">
          ${bullets.map((b: string) => `<li>${cleanStr(b)}</li>`).join('')}
        </ul>
        ` : ''}
      </div>
    `;
  }).join('');

  const projectsHtml = (data.projects || []).map((proj: any) => {
    if (!proj) return '';
    return `
      <div class="proj-item section-gap">
        <div class="proj-header">
          <span class="proj-title">${cleanStr(proj.title)}</span>
          ${proj.link ? `<a class="proj-link" href="${cleanStr(proj.link)}" target="_blank">${cleanStr(proj.link).replace('https://','')}</a>` : ''}
        </div>
        ${proj.techStack ? `<div class="proj-stack">Core Stack: ${cleanStr(proj.techStack)}</div>` : ''}
        ${proj.description ? `<p class="proj-desc">${cleanStr(proj.description)}</p>` : ''}
      </div>
    `;
  }).join('');

  const certsHtml = (data.certifications || []).map((cert: string) => {
    if (!cert) return '';
    return `<li>${cleanStr(cert)}</li>`;
  }).join('');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link href="https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;0,700;1,400&display=swap" rel="stylesheet">
  <style>
    ${getTemplateVariables(themeColor)}
    
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: 'Lora', 'Garamond', 'Times New Roman', serif;
      font-size: var(--resume-font-size);
      line-height: var(--resume-line-height);
      color: #111111;
      background-color: var(--resume-color-bg);
      padding: var(--resume-margin);
    }
    
    /* Classical Centered Header */
    .resume-header {
      text-align: center;
      margin-bottom: calc(var(--resume-section-gap) * 1.3);
    }
    
    .resume-header h1 {
      font-size: 2.4em;
      font-weight: 700;
      color: #000000;
      margin-bottom: 6px;
      font-family: 'Lora', serif;
      letter-spacing: -0.01em;
    }
    
    .contact-line {
      display: flex;
      justify-content: center;
      flex-wrap: wrap;
      gap: 12px;
      font-size: 0.92em;
      color: #334155;
    }
    
    .contact-line span::after {
      content: "  |  ";
      margin-left: 12px;
      color: #94a3b8;
    }
    .contact-line span:last-child::after {
      content: "";
    }
    
    /* Elegant rules with centered text */
    .section-title {
      font-size: 1.1em;
      font-weight: 700;
      text-transform: uppercase;
      color: #000000;
      margin-top: calc(var(--resume-section-gap) * 1.3);
      margin-bottom: calc(var(--resume-section-gap) * 0.6);
      border-bottom: 1px solid #111111;
      padding-bottom: 2px;
      letter-spacing: 0.08em;
    }
    
    .summary-text {
      text-align: justify;
      margin-bottom: var(--resume-section-gap);
      font-style: italic;
    }
    
    .job-item, .edu-item, .proj-item {
      margin-bottom: var(--resume-section-gap);
    }
    .job-item:last-child, .edu-item:last-child, .proj-item:last-child {
      margin-bottom: 0;
    }
    
    .job-header, .edu-header, .proj-header {
      display: flex;
      justify-content: space-between;
      font-weight: 700;
    }
    
    .company-name, .school-name, .proj-title {
      font-size: 1.05em;
    }
    
    .job-sub, .edu-sub {
      display: flex;
      justify-content: space-between;
      color: #475569;
      font-style: italic;
      margin-bottom: 3px;
    }
    
    .bullet-list {
      padding-left: 18px;
      margin-top: 2px;
    }
    .bullet-list li {
      margin-bottom: 3px;
      text-align: justify;
    }
    
    .proj-stack {
      font-style: italic;
      color: #475569;
      margin-bottom: 3px;
    }
    
    .skills-grid {
      display: flex;
      flex-direction: column;
      gap: 3px;
      margin-bottom: var(--resume-section-gap);
    }
    
    .skill-row {
      display: flex;
    }
    
    .skill-category {
      font-weight: 700;
      width: 140px;
      min-width: 140px;
    }
    
    .certs-list {
      padding-left: 18px;
    }
    .certs-list li {
      margin-bottom: 2px;
    }
  </style>
</head>
<body>
  <div class="resume-header">
    <h1>${p.fullName}</h1>
    <div class="contact-line">
      ${compileContactLine(p)}
    </div>
  </div>
  
  ${data.summary ? `
    <div class="section-title">Professional Summary</div>
    <p class="summary-text">${data.summary}</p>
  ` : ''}
  
  ${data.experience && data.experience.length ? `
    <div class="section-title">Employment History</div>
    <div>${experienceHtml}</div>
  ` : ''}
 
  ${data.projects && data.projects.length ? `
    <div class="section-title">Key Engineering Projects</div>
    <div>${projectsHtml}</div>
  ` : ''}
 
  ${data.education && data.education.length ? `
    <div class="section-title">Education</div>
    <div>${educationHtml}</div>
  ` : ''}
 
  ${Object.values(sStr).some(val => val && String(val).trim()) ? `
    <div class="section-title">Skills & Competencies</div>
    <div class="skills-grid">
      ${compileSkillsRows(sStr)}
    </div>
  ` : ''}

  ${data.certifications && data.certifications.length ? `
    <div class="section-title">Professional Certifications</div>
    <ul class="certs-list">${certsHtml}</ul>
  ` : ''}
</body>
</html>
  `;
}
