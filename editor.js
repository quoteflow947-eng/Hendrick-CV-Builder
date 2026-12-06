/**
 * Hendrick CV Builder — Editor
 * Renders the form, binds events, auto-saves, and updates the live preview.
 */

(function () {
  'use strict';

  const Schema = window.HendrickSchema;
  const Storage = window.HendrickStorage;
  const Templates = window.HendrickTemplates;
  const Validation = window.HendrickValidation;
  const App = window.HendrickApp;

  const PROFICIENCY_OPTIONS = ['Basic', 'Conversational', 'Professional', 'Fluent', 'Native'];

  class CVEditor {
    constructor(opts) {
      this.editorEl = opts.editorEl;
      this.previewEl = opts.previewEl;
      this.previewPageEl = opts.previewPageEl;
      this.statusEl = opts.statusEl;
      this.cv = opts.cv;
      this.saveTimer = null;
      this.collapsed = {};
      this.issues = [];

      this.render();
      this.bind();
      this.renderPreview();
      this.validateAndMark();
      this.updateStatus('saved');
    }

    // ---------------- Form rendering ----------------

    render() {
      const order = this.cv.sectionOrder;
      this.editorEl.innerHTML =
        this.renderCVNameField() +
        order.map((key, i) => this.renderSection(key, i)).join('');
    }

    renderCVNameField() {
      return `
        <div class="ed-cv-name">
          <label class="ed-label" for="cv-name-input">CV name (only you see this)</label>
          <input id="cv-name-input" class="ed-input" type="text"
                 value="${App.escapeHtml(this.cv.name)}"
                 placeholder="e.g. Marketing CV — 2026">
        </div>`;
    }

    renderSection(key, index) {
      const order = this.cv.sectionOrder;
      const collapsed = !!this.collapsed[key];
      const visible = this.cv.sectionVisibility[key] !== false;
      const isFirst = index === 0;
      const isLast = index === order.length - 1;
      const body = collapsed ? '' : `<div class="ed-section__body">${this.renderSectionBody(key)}</div>`;

      return `
        <section class="ed-section${collapsed ? ' is-collapsed' : ''}${visible ? '' : ' is-hidden'}" data-key="${key}">
          <header class="ed-section__header">
            <button type="button" class="ed-section__toggle" data-action="toggle-collapse" data-key="${key}"
                    aria-expanded="${!collapsed}">
              <span class="ed-section__chev" aria-hidden="true">${collapsed ? '▸' : '▾'}</span>
              <span class="ed-section__title">${App.escapeHtml(Schema.SECTION_LABELS[key])}</span>
            </button>
            <div class="ed-section__controls">
              <label class="ed-switch" title="Show or hide in CV">
                <input type="checkbox" data-action="toggle-visibility" data-key="${key}" ${visible ? 'checked' : ''}>
                <span class="ed-switch__track"><span class="ed-switch__thumb"></span></span>
              </label>
              <button type="button" class="ed-icon-btn" data-action="move-up" data-key="${key}" ${isFirst ? 'disabled' : ''} title="Move up">↑</button>
              <button type="button" class="ed-icon-btn" data-action="move-down" data-key="${key}" ${isLast ? 'disabled' : ''} title="Move down">↓</button>
            </div>
          </header>
          ${body}
        </section>`;
    }

    renderSectionBody(key) {
      switch (key) {
        case 'personal': return this.renderPersonal();
        case 'summary': return this.renderSummary();
        case 'experience': return this.renderExperience();
        case 'education': return this.renderEducation();
        case 'skills': return this.renderSkills();
        case 'certifications': return this.renderCertifications();
        case 'languages': return this.renderLanguages();
        case 'projects': return this.renderProjects();
        case 'volunteer': return this.renderVolunteer();
        case 'awards': return this.renderAwards();
        case 'references': return this.renderReferences();
        default: return '';
      }
    }

    input(name, label, value, opts) {
      opts = opts || {};
      return `
        <div class="ed-field">
          <label class="ed-label">${App.escapeHtml(label)}</label>
          <input class="ed-input" type="${opts.type || 'text'}" data-field="${name}"
                 value="${App.escapeHtml(value || '')}"
                 placeholder="${App.escapeHtml(opts.placeholder || '')}"
                 ${opts.required ? 'required' : ''}>
        </div>`;
    }

    textarea(name, label, value, rows) {
      return `
        <div class="ed-field ed-field--full">
          <label class="ed-label">${App.escapeHtml(label)}</label>
          <textarea class="ed-input ed-textarea" rows="${rows || 4}" data-field="${name}"
                    placeholder="One point per line works well">${App.escapeHtml(value || '')}</textarea>
        </div>`;
    }

    renderPersonal() {
      const p = this.cv.personal;
      return `<div class="ed-grid">
        ${this.input('personal.fullName', 'Full name', p.fullName, { required: true, placeholder: 'Thandiwe Mkhize' })}
        ${this.input('personal.email', 'Email', p.email, { type: 'email', placeholder: 'you@example.com' })}
        ${this.input('personal.phone', 'Phone', p.phone, { placeholder: '+27 82 555 0123' })}
        ${this.input('personal.location', 'Location', p.location, { placeholder: 'Cape Town, South Africa' })}
        ${this.input('personal.linkedin', 'LinkedIn (optional)', p.linkedin, { placeholder: 'linkedin.com/in/you' })}
        ${this.input('personal.website', 'Website (optional)', p.website, { placeholder: 'yoursite.com' })}
      </div>`;
    }

    renderSummary() {
      return this.textarea('summary', 'Professional summary', this.cv.summary, 5);
    }

    entryHead(index, total, sectionKey) {
      return `<div class="ed-entry__head">
        <span class="ed-entry__num">Entry ${index + 1} of ${total}</span>
        <div class="ed-entry__controls">
          <button type="button" class="ed-icon-btn" data-action="entry-up" data-key="${sectionKey}" data-index="${index}" ${index === 0 ? 'disabled' : ''} title="Move up">↑</button>
          <button type="button" class="ed-icon-btn" data-action="entry-down" data-key="${sectionKey}" data-index="${index}" ${index === total - 1 ? 'disabled' : ''} title="Move down">↓</button>
          <button type="button" class="ed-text-btn ed-text-btn--danger" data-action="entry-remove" data-key="${sectionKey}" data-index="${index}">Remove</button>
        </div>
      </div>`;
    }

    renderExperience() {
      const arr = this.cv.experience;
      const entries = arr.map((e, i) => `
        <div class="ed-entry" data-entry-id="${e.id}">
          ${this.entryHead(i, arr.length, 'experience')}
          <div class="ed-grid">
            ${this.input(`experience.${i}.jobTitle`, 'Job title', e.jobTitle, { placeholder: 'Marketing Manager' })}
            ${this.input(`experience.${i}.company`, 'Company', e.company, { placeholder: 'Acme Inc.' })}
            ${this.input(`experience.${i}.startDate`, 'Start', e.startDate, { type: 'month' })}
            <div class="ed-field">
              <label class="ed-label">End</label>
              <input class="ed-input" type="month" data-field="experience.${i}.endDate"
                     value="${App.escapeHtml(e.endDate)}" ${e.current ? 'disabled' : ''}>
              <label class="ed-inline-check">
                <input type="checkbox" data-field="experience.${i}.current" ${e.current ? 'checked' : ''}>
                <span>Current role</span>
              </label>
            </div>
            ${this.textarea(`experience.${i}.responsibilities`, 'Responsibilities', e.responsibilities, 4)}
            ${this.textarea(`experience.${i}.achievements`, 'Achievements', e.achievements, 3)}
          </div>
        </div>`).join('');

      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="experience">+ Add experience</button>`;
    }

    renderEducation() {
      const arr = this.cv.education;
      const entries = arr.map((e, i) => `
        <div class="ed-entry" data-entry-id="${e.id}">
          ${this.entryHead(i, arr.length, 'education')}
          <div class="ed-grid">
            ${this.input(`education.${i}.institution`, 'Institution', e.institution, { placeholder: 'University of Cape Town' })}
            ${this.input(`education.${i}.qualification`, 'Qualification', e.qualification, { placeholder: 'BCom Marketing' })}
            ${this.input(`education.${i}.field`, 'Field of study', e.field, { placeholder: 'Marketing' })}
            ${this.input(`education.${i}.startDate`, 'Start', e.startDate, { type: 'month' })}
            ${this.input(`education.${i}.endDate`, 'End', e.endDate, { type: 'month' })}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="education">+ Add education</button>`;
    }

    renderSkills() {
      const s = this.cv.skills;
      const toStr = (arr) => (arr || []).join(', ');
      return `<div class="ed-grid">
        <div class="ed-field ed-field--full">
          <label class="ed-label">Technical skills</label>
          <input class="ed-input" type="text" data-field="skills.technical"
                 value="${App.escapeHtml(toStr(s.technical))}"
                 placeholder="e.g. Excel, SQL, Figma, Python">
          <small class="ed-hint">Separate with commas.</small>
        </div>
        <div class="ed-field ed-field--full">
          <label class="ed-label">Interpersonal skills</label>
          <input class="ed-input" type="text" data-field="skills.interpersonal"
                 value="${App.escapeHtml(toStr(s.interpersonal))}"
                 placeholder="e.g. Communication, Leadership, Problem-solving">
          <small class="ed-hint">Separate with commas.</small>
        </div>
        <div class="ed-field ed-field--full">
          <label class="ed-label">Industry-specific skills</label>
          <input class="ed-input" type="text" data-field="skills.industry"
                 value="${App.escapeHtml(toStr(s.industry))}"
                 placeholder="e.g. SEO, Financial Modelling, TIG Welding">
          <small class="ed-hint">Separate with commas.</small>
        </div>
      </div>`;
    }

    renderCertifications() {
      const arr = this.cv.certifications;
      const entries = arr.map((c, i) => `
        <div class="ed-entry" data-entry-id="${c.id}">
          ${this.entryHead(i, arr.length, 'certifications')}
          <div class="ed-grid">
            ${this.input(`certifications.${i}.name`, 'Name', c.name, { placeholder: 'Google Analytics Certified' })}
            ${this.input(`certifications.${i}.issuer`, 'Issuer', c.issuer, { placeholder: 'Google' })}
            ${this.input(`certifications.${i}.date`, 'Date', c.date, { placeholder: '2024' })}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="certifications">+ Add certification</button>`;
    }

    renderLanguages() {
      const arr = this.cv.languages;
      const entries = arr.map((l, i) => `
        <div class="ed-entry" data-entry-id="${l.id}">
          ${this.entryHead(i, arr.length, 'languages')}
          <div class="ed-grid">
            ${this.input(`languages.${i}.language`, 'Language', l.language, { placeholder: 'isiZulu' })}
            <div class="ed-field">
              <label class="ed-label">Proficiency</label>
              <select class="ed-input" data-field="languages.${i}.proficiency">
                ${PROFICIENCY_OPTIONS.map((o) => `<option value="${o}" ${o === l.proficiency ? 'selected' : ''}>${o}</option>`).join('')}
              </select>
            </div>
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="languages">+ Add language</button>`;
    }

    renderProjects() {
      const arr = this.cv.projects;
      const entries = arr.map((p, i) => `
        <div class="ed-entry" data-entry-id="${p.id}">
          ${this.entryHead(i, arr.length, 'projects')}
          <div class="ed-grid">
            ${this.input(`projects.${i}.name`, 'Project name', p.name, { placeholder: 'Portfolio site' })}
            ${this.input(`projects.${i}.url`, 'URL (optional)', p.url, { placeholder: 'https://…' })}
            ${this.textarea(`projects.${i}.description`, 'Description', p.description, 3)}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="projects">+ Add project</button>`;
    }

    renderVolunteer() {
      const arr = this.cv.volunteer;
      const entries = arr.map((v, i) => `
        <div class="ed-entry" data-entry-id="${v.id}">
          ${this.entryHead(i, arr.length, 'volunteer')}
          <div class="ed-grid">
            ${this.input(`volunteer.${i}.role`, 'Role', v.role, { placeholder: 'Volunteer Coordinator' })}
            ${this.input(`volunteer.${i}.organization`, 'Organization', v.organization, { placeholder: 'Local NGO' })}
            ${this.input(`volunteer.${i}.startDate`, 'Start', v.startDate, { type: 'month' })}
            ${this.input(`volunteer.${i}.endDate`, 'End', v.endDate, { type: 'month' })}
            ${this.textarea(`volunteer.${i}.description`, 'Description', v.description, 3)}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="volunteer">+ Add volunteer experience</button>`;
    }

    renderAwards() {
      const arr = this.cv.awards;
      const entries = arr.map((a, i) => `
        <div class="ed-entry" data-entry-id="${a.id}">
          ${this.entryHead(i, arr.length, 'awards')}
          <div class="ed-grid">
            ${this.input(`awards.${i}.title`, 'Title', a.title, { placeholder: 'Employee of the Year' })}
            ${this.input(`awards.${i}.issuer`, 'Issuer', a.issuer, { placeholder: 'Acme Inc.' })}
            ${this.input(`awards.${i}.date`, 'Date', a.date, { placeholder: '2024' })}
            ${this.textarea(`awards.${i}.description`, 'Description (optional)', a.description, 2)}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="awards">+ Add award</button>`;
    }

    renderReferences() {
      const arr = this.cv.references;
      const entries = arr.map((r, i) => `
        <div class="ed-entry" data-entry-id="${r.id}">
          ${this.entryHead(i, arr.length, 'references')}
          <div class="ed-grid">
            ${this.input(`references.${i}.name`, 'Name', r.name, { placeholder: 'Jane Dlamini' })}
            ${this.input(`references.${i}.role`, 'Role', r.role, { placeholder: 'Marketing Director' })}
            ${this.input(`references.${i}.company`, 'Company', r.company, { placeholder: 'Acme Inc.' })}
            ${this.input(`references.${i}.email`, 'Email', r.email, { type: 'email', placeholder: 'jane@example.com' })}
            ${this.input(`references.${i}.phone`, 'Phone', r.phone, { placeholder: '+27 82 555 0123' })}
          </div>
        </div>`).join('');
      return `${entries}
        <button type="button" class="ed-add" data-action="entry-add" data-key="references">+ Add reference</button>`;
    }

    // ---------------- Events ----------------

    bind() {
      this.editorEl.addEventListener('input', (e) => this.onInput(e));
      this.editorEl.addEventListener('change', (e) => this.onInput(e));
      this.editorEl.addEventListener('click', (e) => this.onClick(e));
    }

    onInput(e) {
      const t = e.target;
      const field = t.getAttribute && t.getAttribute('data-field');

      if (t.id === 'cv-name-input') {
        this.cv.name = t.value;
        this.scheduleSave();
        return;
      }

      if (!field) return;

      const value = t.type === 'checkbox' ? t.checked : t.value;

      if (field.startsWith('personal.')) {
        this.cv.personal[field.slice(9)] = value;
        this.scheduleSave();
        this.renderPreview();
        return;
      }

      if (field === 'summary') {
        this.cv.summary = value;
        this.scheduleSave();
        this.renderPreview();
        return;
      }

      if (field.startsWith('skills.')) {
        const key = field.slice(7);
        this.cv.skills[key] = String(value).split(',').map((s) => s.trim()).filter(Boolean);
        this.scheduleSave();
        this.renderPreview();
        return;
      }

      const match = /^(\w+)\.(\d+)\.(\w+)$/.exec(field);
      if (match) {
        const [, sectionKey, idxStr, prop] = match;
        const idx = parseInt(idxStr, 10);
        if (this.cv[sectionKey] && this.cv[sectionKey][idx]) {
          this.cv[sectionKey][idx][prop] = value;
          if (sectionKey === 'experience' && prop === 'current') {
            const container = t.closest('.ed-entry');
            const endInput = container && container.querySelector('input[data-field$=".endDate"]');
            if (endInput) {
              endInput.disabled = value;
              if (value) endInput.value = '';
            }
            if (value) this.cv.experience[idx].endDate = '';
          }
          this.scheduleSave();
          this.renderPreview();
        }
      }
    }

    onClick(e) {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-action');
      const key = btn.getAttribute('data-key');
      const idx = btn.getAttribute('data-index');

      if (action === 'toggle-collapse') {
        this.collapsed[key] = !this.collapsed[key];
        this.render();
        return;
      }
      if (action === 'toggle-visibility') {
        this.cv.sectionVisibility[key] = btn.checked;
        this.scheduleSave();
        this.renderPreview();
        return;
      }
      if (action === 'move-up' || action === 'move-down') {
        this.moveSection(key, action === 'move-up' ? -1 : 1);
        return;
      }
      if (action === 'entry-add') {
        this.cv[key].push(Schema.createEntry(key));
        this.collapsed[key] = false;
        this.render();
        this.scheduleSave();
        this.renderPreview();
        return;
      }
      if (action === 'entry-remove') {
        if (!confirm('Remove this entry?')) return;
        this.cv[key].splice(parseInt(idx, 10), 1);
        this.render();
        this.scheduleSave();
        this.renderPreview();
        return;
      }
      if (action === 'entry-up' || action === 'entry-down') {
        const i = parseInt(idx, 10);
        const j = action === 'entry-up' ? i - 1 : i + 1;
        if (j < 0 || j >= this.cv[key].length) return;
        const tmp = this.cv[key][i];
        this.cv[key][i] = this.cv[key][j];
        this.cv[key][j] = tmp;
        this.render();
        this.scheduleSave();
        this.renderPreview();
        return;
      }
    }

    moveSection(key, dir) {
      const order = this.cv.sectionOrder;
      const i = order.indexOf(key);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= order.length) return;
      [order[i], order[j]] = [order[j], order[i]];
      this.render();
      this.scheduleSave();
    }

    // ---------------- Preview ----------------

    renderPreview() {
      const html = Templates.render(this.cv.templateId, this.cv);
      this.previewPageEl.innerHTML = html;
    }

    // ---------------- Save ----------------

    scheduleSave() {
      this.updateStatus('saving');
      clearTimeout(this.saveTimer);
      this.saveTimer = setTimeout(() => this.save(), 400);
    }

    save() {
      const result = Storage.saveCV(this.cv);
      if (result.ok) {
        this.updateStatus('saved');
        this.validateAndMark();
      } else if (result.reason === 'quota') {
        this.updateStatus('error');
        App.toast('Storage full — export your CV to back it up.', 'error');
      } else if (result.reason === 'size') {
        this.updateStatus('idle');
        App.toast('Save cancelled — your CV is still open but not persisted.', 'error', 4000);
      } else {
        this.updateStatus('idle');
      }
    }

    updateStatus(state) {
      if (!this.statusEl) return;
      this.statusEl.classList.remove('save-status--ok', 'save-status--error');
      if (state === 'saving') {
        this.statusEl.textContent = 'Saving…';
      } else if (state === 'saved') {
        this.statusEl.textContent = 'All changes saved';
        this.statusEl.classList.add('save-status--ok');
      } else if (state === 'error') {
        this.statusEl.textContent = 'Save failed';
        this.statusEl.classList.add('save-status--error');
      } else {
        this.statusEl.textContent = 'Not saved';
      }
    }

    validateAndMark() {
      this.issues = Validation.validate(this.cv);
      this.editorEl.querySelectorAll('.ed-field.has-error, .ed-field.has-warning')
        .forEach((el) => el.classList.remove('has-error', 'has-warning'));

      this.issues.forEach((issue) => {
        if (issue.level !== 'error' && issue.level !== 'warning') return;
        const el = this.editorEl.querySelector(`[data-field="${issue.field}"]`);
        if (el) {
          const wrap = el.closest('.ed-field');
          if (wrap) wrap.classList.add(issue.level === 'error' ? 'has-error' : 'has-warning');
        }
      });

      this.updateDownloadState();
    }

    updateDownloadState() {
      const btn = document.getElementById('btn-download');
      if (!btn) return;
      const ok = Validation.canDownload(this.cv);
      btn.disabled = !ok;
      btn.title = ok ? 'Download as PDF' : 'Add your full name to enable download';
    }
  }

  window.HendrickEditor = CVEditor;
})();
