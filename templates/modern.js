/**
 * Modern template — sidebar layout, teal accents.
 */

(function () {
  'use strict';
  window.HendrickTemplateRenderers = window.HendrickTemplateRenderers || {};

  function esc(s) { return window.HendrickApp.escapeHtml(s); }
  function br(s) { return window.HendrickApp.nl2br(s); }
  function dr(s, e, c) { return window.HendrickApp.dateRange(s, e, c); }

  function render(cv) {
    const p = cv.personal;
    const vis = cv.sectionVisibility;
    const s = cv.skills;

    let side = `<aside class="cv-side">
      <h1 class="cv-name">${esc(p.fullName) || 'Your Name'}</h1>
      <div class="cv-side-block">
        ${p.email ? `<div class="cv-side-line">${esc(p.email)}</div>` : ''}
        ${p.phone ? `<div class="cv-side-line">${esc(p.phone)}</div>` : ''}
        ${p.location ? `<div class="cv-side-line">${esc(p.location)}</div>` : ''}
        ${p.linkedin ? `<div class="cv-side-line">${esc(p.linkedin)}</div>` : ''}
        ${p.website ? `<div class="cv-side-line">${esc(p.website)}</div>` : ''}
      </div>`;

    if (vis.skills) {
      const groups = [];
      if (s.technical.length) groups.push(['Technical Skills', s.technical]);
      if (s.interpersonal.length) groups.push(['Interpersonal', s.interpersonal]);
      if (s.industry.length) groups.push(['Industry', s.industry]);
      if (groups.length) {
        side += `<div class="cv-side-block">
          <h2 class="cv-side-title">Skills</h2>
          ${groups.map(([label, arr]) => `
            <div class="cv-side-label">${esc(label)}</div>
            <ul class="cv-side-list">${arr.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
          `).join('')}
        </div>`;
      }
    }

    if (vis.languages && cv.languages.length) {
      side += `<div class="cv-side-block">
        <h2 class="cv-side-title">Languages</h2>
        <ul class="cv-side-list">
          ${cv.languages.map((l) => `<li>${esc(l.language)} <span class="cv-side-muted">(${esc(l.proficiency)})</span></li>`).join('')}
        </ul>
      </div>`;
    }

    if (vis.certifications && cv.certifications.length) {
      side += `<div class="cv-side-block">
        <h2 class="cv-side-title">Certifications</h2>
        <ul class="cv-side-list">
          ${cv.certifications.map((c) => `<li>${esc(c.name)}${c.issuer ? `<br><span class="cv-side-muted">${esc(c.issuer)}</span>` : ''}</li>`).join('')}
        </ul>
      </div>`;
    }

    side += `</aside>`;

    let main = `<div class="cv-main">`;

    if (vis.summary && cv.summary.trim()) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Profile</h2>
        <p class="cv-paragraph">${br(cv.summary)}</p>
      </section>`;
    }

    if (vis.experience && cv.experience.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Experience</h2>
        ${cv.experience.map((e) => `
          <div class="cv-entry">
            <div class="cv-entry__head">
              <h3 class="cv-entry__title">${esc(e.jobTitle) || 'Job Title'}</h3>
              <span class="cv-entry__dates">${esc(dr(e.startDate, e.endDate, e.current))}</span>
            </div>
            <div class="cv-entry__sub">${esc(e.company)}</div>
            ${e.responsibilities ? `<p class="cv-paragraph">${br(e.responsibilities)}</p>` : ''}
            ${e.achievements ? `<p class="cv-paragraph"><strong>Achievements:</strong> ${br(e.achievements)}</p>` : ''}
          </div>`).join('')}
      </section>`;
    }

    if (vis.education && cv.education.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Education</h2>
        ${cv.education.map((e) => `
          <div class="cv-entry">
            <div class="cv-entry__head">
              <h3 class="cv-entry__title">${esc(e.qualification) || 'Qualification'}</h3>
              <span class="cv-entry__dates">${esc(dr(e.startDate, e.endDate, false))}</span>
            </div>
            <div class="cv-entry__sub">${esc(e.institution)}${e.field ? ' · ' + esc(e.field) : ''}</div>
          </div>`).join('')}
      </section>`;
    }

    if (vis.projects && cv.projects.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Projects</h2>
        ${cv.projects.map((x) => `
          <div class="cv-entry">
            <h3 class="cv-entry__title">${esc(x.name)}</h3>
            ${x.url ? `<div class="cv-entry__sub">${esc(x.url)}</div>` : ''}
            ${x.description ? `<p class="cv-paragraph">${br(x.description)}</p>` : ''}
          </div>`).join('')}
      </section>`;
    }

    if (vis.volunteer && cv.volunteer.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Volunteer</h2>
        ${cv.volunteer.map((x) => `
          <div class="cv-entry">
            <div class="cv-entry__head">
              <h3 class="cv-entry__title">${esc(x.role)}</h3>
              <span class="cv-entry__dates">${esc(dr(x.startDate, x.endDate, false))}</span>
            </div>
            <div class="cv-entry__sub">${esc(x.organization)}</div>
            ${x.description ? `<p class="cv-paragraph">${br(x.description)}</p>` : ''}
          </div>`).join('')}
      </section>`;
    }

    if (vis.awards && cv.awards.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">Awards</h2>
        ${cv.awards.map((a) => `
          <div class="cv-inline">
            <strong>${esc(a.title)}</strong>${a.issuer ? ' — ' + esc(a.issuer) : ''}${a.date ? ' · ' + esc(a.date) : ''}
          </div>`).join('')}
      </section>`;
    }

    if (vis.references && cv.references.length) {
      main += `<section class="cv-section">
        <h2 class="cv-section__title">References</h2>
        ${cv.references.map((r) => `
          <div class="cv-entry cv-entry--ref">
            <div class="cv-entry__title">${esc(r.name)}</div>
            <div class="cv-entry__sub">${esc([r.role, r.company].filter(Boolean).join(' · '))}</div>
            <div class="cv-entry__sub">${esc([r.email, r.phone].filter(Boolean).join(' · '))}</div>
          </div>`).join('')}
      </section>`;
    }

    main += `</div>`;

    return `<div class="cv-template cv-template--modern">${side}${main}</div>`;
  }

  window.HendrickTemplateRenderers.modern = render;
})();
