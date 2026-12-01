/**
 * CSOdisha Studio — Module 8: Study Library Studio (study-v549)
 * 4-Tab Odisha Academic, Competitive Study & Vidya Daan Command Center
 * Multi-Format Importer (PDF, PPTX, DOCX, XLSX, CSV, Photos), 1-Click $0 AI Complete Study Pack Generator,
 * Bottom-Scroll Fix, IST Sync Timestamp, Live Canonical Path Pill, Trash Bin Restore/Empty & Starter Pack Seeder.
 * Strict CSP: DOM APIs only, zero innerHTML/outerHTML/insertAdjacentHTML, zero .style.*
 * Every mutation sends `'X-CSO-CSRF': '1'` + `credentials: 'same-origin'`.
 * Every native <form> carries `data-cso-native-actions="1"`.
 */
(function (win, doc) {
  'use strict';

  const API = '/api/admin/study-studio';

  function formatIstSync(isoStr) {
    if (!isoStr) return '';
    try {
      const dt = new Date(isoStr);
      if (Number.isNaN(dt.getTime())) return String(isoStr).slice(11, 19);
      return new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(dt) + ' IST';
    } catch {
      return String(isoStr).slice(11, 19) + ' UTC';
    }
  }

  function makeLinkHealthPill(lh) {
    if (!lh) return null;
    if (!lh.hasUrl) return el('span', 'st523-pill st523-pill--ok', '✓ Web Guide');
    const ms = lh.latencyMs ?? lh.ms ?? 0;
    const isOk = Boolean(lh.ok);
    const label = isOk
      ? `✓ ${lh.status || 200} · ${ms}ms`
      : (lh.status ? `✕ Broken (HTTP ${lh.status})` : '✕ Broken');
    const pill = el('span', 'st523-pill ' + (isOk ? 'st523-pill--ok' : 'st523-pill--err'), label);
    if (lh.url) pill.title = lh.url;
    return pill;
  }

  function computeCanonicalStudyPath(d) {
    const slug = String(d.slug || d.title_en || 'new-study-note')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 80) || 'study-note';
    const cat = String(d.category_slug || d.pillar_slug || 'notes').trim();
    const sub = String(d.subcategory_slug || '').trim();
    if (cat && cat !== 'general-notes') {
      return sub ? `/study-library/${cat}/${sub}/${slug}/` : `/study-library/${cat}/${slug}/`;
    }
    return `/study-library/${d.pillar_slug || 'notes'}/${slug}/`;
  }

  const PILLARS = [
    { key: 'all', label: 'All', full: 'All Study Resources', icon: '📚', href: '/study-library/' },
    { key: 'school', label: 'CSO School Desk (Nursery–12)', full: 'CSO School Desk (Nursery–12)', icon: '🏫', href: '/study-library/school/' },
    { key: 'notes', label: 'Subject-Wise Notes', full: 'Subject-Wise Notes', icon: '📝', href: '/study-library/notes/' },
    { key: 'gk', label: 'General Knowledge (GK)', full: 'General Knowledge (GK)', icon: '🌍', href: '/study-library/gk/' },
    { key: 'current-affairs', label: 'Current Affairs (PDFs)', full: 'Current Affairs (PDFs)', icon: '🗞️', href: '/study-library/current-affairs/' },
    { key: 'syllabus', label: 'Exam Syllabus & Pattern', full: 'Exam Syllabus & Pattern', icon: '📋', href: '/study-library/syllabus/' },
    { key: 'pyqs', label: 'Previous Year Papers (PYQs)', full: 'Previous Year Papers (PYQs)', icon: '🗂️', href: '/study-library/pyqs/' }
  ];

  const BOARDS = [
    'All', 'OSEPA / SCERT', 'BSE Odisha', 'CHSE Odisha', 'CBSE / NCERT',
    'OPSC', 'OSSC', 'OSSSC', 'OAVS', 'OTET / OSSTET / CTET', 'NTA / UGC NET'
  ];

  const SCHOOL_STAGES = [
    { key: '', label: 'Not School / Competitive' },
    { key: 'foundational-n-2', label: 'Nursery–2 (Foundational)' },
    { key: 'preparatory-3-5', label: 'Class 3–5 (Preparatory)' },
    { key: 'middle-6-8', label: 'Class 6–8 (Middle)' },
    { key: 'secondary-9-12', label: 'Class 9–12 / +2 (Secondary)' }
  ];

  const CLASS_GRADES = [
    '', 'Nursery / LKG / UKG', 'Class 1', 'Class 2', 'Class 3', 'Class 4', 'Class 5',
    'Class 6', 'Class 7', 'Class 8', 'Class 9', 'Class 10 (BSE)', 'Class 11 (+2 1st Yr)', 'Class 12 (+2 2nd Yr)'
  ];

  const SOURCES = [
    'CSO Editorial', 'OSEPA', 'SCERT', 'NCERT', 'BSE Odisha', 'CHSE Odisha',
    'OPSC / OSSC / OSSSC', 'NTA / CBSE', 'Vidya Daan Contributor'
  ];

  function el(tag, cls, text) {
    const n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function clear(node) {
    if (node) node.replaceChildren();
  }

  function showToast(msg, tone) {
    const existing = doc.querySelector('.st523-toast');
    if (existing) existing.remove();
    const t = el('div', 'st523-toast' + (tone === 'ok' ? ' st523-toast--ok' : tone === 'err' ? ' st523-toast--err' : ''), msg);
    t.setAttribute('role', 'status');
    doc.body.appendChild(t);
    setTimeout(() => { if (t.parentNode) t.remove(); }, 4200);
  }

  async function apiGet(qs) {
    const res = await fetch(API + (qs ? '?' + qs : ''), { credentials: 'same-origin' });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  async function apiPost(payload) {
    const res = await fetch(API, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({ ok: false, error: `HTTP ${res.status}` }));
    if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`);
    return data;
  }

  function blankResource() {
    return {
      resource_key: '',
      slug: '',
      source: 'informative_guides',
      pillar_slug: 'notes',
      title_en: '',
      title_or: '',
      summary_en: '',
      summary_or: '',
      body_en: '',
      body_or: '',
      school_stage: '',
      class_grade: '',
      school_board: 'scert-bse',
      school_resource_kind: 'notes',
      board_exam: 'Odisha & Central',
      medium_lang: 'bilingual',
      subject_name: 'General Studies',
      academic_edition: '2026–27 Verified',
      pyq_year: '',
      pdf_url: '',
      pdf_size_label: '',
      page_count: 0,
      category_slug: 'odisha-history-culture',
      category_title_en: 'Odisha History & Culture',
      category_title_or: 'ଓଡ଼ିଶା ଇତିହାସ ଓ ସଂସ୍କୃତି',
      subcategory_slug: '',
      subcategory_title_en: '',
      subcategory_title_or: '',
      custom_sub_open: false,
      attached_files: [],
      attached_photos: [],
      mcqs: [],
      flashcards: [],
      reading_minutes: 3,
      key_topics_en_or: [{ en: '', or: '' }],
      related_lms_quiz_id: '',
      related_job_slug: '',
      source_attribution: 'CSO Editorial',
      status: 'published',
      publish_at: '',
      expire_at: '',
      is_pinned: 0,
      is_featured: 0
    };
  }

  function formatUtc(iso) {
    if (!iso) return '—';
    try {
      const d = new Date(iso);
      return d.toISOString().replace('T', ' ').slice(0, 16) + ' UTC';
    } catch {
      return String(iso).slice(0, 16);
    }
  }

  function pillarLabel(slug) {
    const p = PILLARS.find((x) => x.key === slug);
    return p ? `${p.icon} ${p.label}` : slug;
  }

  function render(rootEl, headerActions, initialMode) {
    clear(rootEl);
    if (headerActions) clear(headerActions);

    const state = {
      tab: (initialMode === 'vidya_daan' || initialMode === 'presets' || initialMode === 'portal') ? initialMode : 'resources', // resources | presets | vidya_daan | portal
      pillarFilter: 'all', // all | school | notes | gk | current-affairs | syllabus | pyqs | misfiled | trash
      boardFilter: 'All',
      stageFilter: 'all', // all | foundational-n-2 | preparatory-3-5 | middle-6-8 | secondary-9-12 | competitive
      mediumFilter: 'all',
      statusFilter: 'all',
      searchQ: '',
      selectedKeys: new Set(),
      bulkPillar: 'notes',
      activeKey: '',
      draft: blankResource(),
      dirty: false,
      revisions: [],
      previewViewport: 'desktop', // desktop | mobile
      previewLang: 'en', // en | or
      previewTheme: 'light', // light | dark
      linkHealth: {},
      vidyaSubTab: 'share', // share | request
      editingPreset: null,
      data: {
        syncedAt: '',
        kpis: { totalResources: 0, schoolDeskCount: 0, notesGkCount: 0, pdfsSyllabusPyqCount: 0, vidyaDaanPending: 0, missingOdia: 0, misfiledExamCount: 0 },
        sectionCounts: {},
        resources: [],
        trashedItems: [],
        presets: [],
        vidyaDaanQueue: [],
        portalConfig: null,
        crossLinkOptions: { lmsQuizzes: [], jobs: [] }
      }
    };

    const wrap = el('div', 'st523-wrap');
    rootEl.appendChild(wrap);

    function confirmUnsaved() {
      if (!state.dirty) return true;
      return win.confirm('You have unsaved changes in the Study Resource composer. Discard them?');
    }

    function selectResourceForEdit(item) {
      if (!confirmUnsaved()) return;
      if (!item) {
        state.activeKey = '';
        state.draft = blankResource();
        state.dirty = false;
        state.revisions = [];
        paint();
        return;
      }
      state.activeKey = item.resource_key;
      state.draft = {
        resource_key: item.resource_key,
        slug: item.slug || '',
        source: item.source || 'informative_guides',
        pillar_slug: item.pillar_slug || 'notes',
        title_en: item.title_en || '',
        title_or: item.title_or || '',
        summary_en: item.summary_en || '',
        summary_or: item.summary_or || '',
        body_en: item.body_en || '',
        body_or: item.body_or || '',
        school_stage: item.school_stage || '',
        class_grade: item.class_grade || '',
        school_board: item.school_board || 'scert-bse',
        school_resource_kind: item.school_resource_kind || 'notes',
        board_exam: item.board_exam || 'Odisha & Central',
        medium_lang: item.medium_lang || 'bilingual',
        subject_name: item.subject_name || '',
        academic_edition: item.academic_edition || '2026–27 Verified',
        pyq_year: item.pyq_year || '',
        pdf_url: item.pdf_url || '',
        pdf_size_label: item.pdf_size_label || '',
        page_count: Number(item.page_count || 0),
        category_slug: item.category_slug || 'general-notes',
        category_title_en: item.category_title_en || 'General Study Notes',
        category_title_or: item.category_title_or || 'ସାଧାରଣ ଅଧ୍ୟୟନ ନୋଟ୍',
        subcategory_slug: item.subcategory_slug || '',
        subcategory_title_en: item.subcategory_title_en || '',
        subcategory_title_or: item.subcategory_title_or || '',
        custom_sub_open: false,
        attached_files: Array.isArray(item.attached_files) ? item.attached_files.map((f) => ({
          title_en: f.title_en || f.title || '',
          title_or: f.title_or || '',
          url: f.url || '',
          format: f.format || 'pdf',
          size_label: f.size_label || ''
        })) : [],
        attached_photos: Array.isArray(item.attached_photos) ? item.attached_photos.map((p) => ({
          url: p.url || '',
          caption_en: p.caption_en || p.caption || '',
          caption_or: p.caption_or || ''
        })) : [],
        mcqs: Array.isArray(item.mcqs) ? item.mcqs : [],
        flashcards: Array.isArray(item.flashcards) ? item.flashcards : [],
        reading_minutes: Number(item.reading_minutes || 3),
        key_topics_en_or: Array.isArray(item.key_topics_en_or) && item.key_topics_en_or.length
          ? item.key_topics_en_or.map((t) => ({ en: t.en || '', or: t.or || '' }))
          : [{ en: '', or: '' }],
        related_lms_quiz_id: item.related_lms_quiz_id || '',
        related_job_slug: item.related_job_slug || '',
        source_attribution: item.source_attribution || 'CSO Editorial',
        status: item.status === 'draft' ? 'draft' : 'published',
        publish_at: item.publish_at || '',
        expire_at: item.expire_at || '',
        is_pinned: Number(item.is_pinned || 0),
        is_featured: Number(item.is_featured || 0)
      };
      state.dirty = false;
      state.revisions = [];
      paint();
      apiGet('resourceKey=' + encodeURIComponent(item.resource_key))
        .then((d) => {
          if (state.activeKey === item.resource_key) {
            state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
            paint();
          }
        })
        .catch(() => {});
    }

    async function loadStudio(preserveKey) {
      try {
        const qs = preserveKey ? 'resourceKey=' + encodeURIComponent(preserveKey) : '';
        const d = await apiGet(qs);
        state.data = d;
        if (win.CSOStudio && typeof win.CSOStudio.setStudyCount === 'function') {
          win.CSOStudio.setStudyCount(Number((d.kpis && d.kpis.totalResources) || 0));
        }
        if (win.CSOStudio && typeof win.CSOStudio.setExamUpdatesCount === 'function' && d.kpis && d.kpis.examUpdatesCount !== undefined) {
          win.CSOStudio.setExamUpdatesCount(Number(d.kpis.examUpdatesCount || 0));
        }
        if (initialMode === 'new' && !state._handledInitialNew) {
          state._handledInitialNew = true;
          state.activeKey = '';
          state.draft = blankResource();
          state.dirty = false;
        } else if (preserveKey) {
          const hit = (d.resources || []).find((x) => x.resource_key === preserveKey);
          if (hit) {
            state.activeKey = hit.resource_key;
            state.revisions = Array.isArray(d.revisions) ? d.revisions : [];
            if (!state.dirty) {
              state.draft = {
                ...blankResource(),
                ...hit,
                key_topics_en_or: Array.isArray(hit.key_topics_en_or) && hit.key_topics_en_or.length
                  ? hit.key_topics_en_or.map((t) => ({ en: t.en || '', or: t.or || '' }))
                  : [{ en: '', or: '' }]
              };
            }
          }
        } else if (!state.activeKey && !state.dirty && Array.isArray(d.resources) && d.resources.length) {
          // Auto-load first real study resource on landing
          selectResourceForEdit(d.resources[0]);
          return;
        }
        paint();
      } catch (err) {
        showToast('Failed to load Study Library Studio: ' + err.message, 'err');
      }
    }

    function openBulkPdfModal() {
      const bd = el('div', 'st523-modal-backdrop');
      const dlg = el('div', 'st523-modal');
      dlg.setAttribute('role', 'dialog');
      dlg.setAttribute('aria-modal', 'true');

      const hd = el('div', 'st523-modal__head');
      hd.appendChild(el('h3', '', '📦 Bulk Multi-Format Importer (PDF, PPTX, DOCX, XLSX, CSV, Photos)'));
      const closeBtn = el('button', 'st523-btn st523-btn--sm', '✕ Close');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', () => bd.remove());
      hd.appendChild(closeBtn);

      // v549: Multi-Format Direct R2 File Uploader + env.AI.toMarkdown() + $0 AI Bilingual Extractor
      const dropBox = el('div', 'st523-import-drop');
      dropBox.appendChild(el('strong', '', 'Upload Study Files (.pdf, .pptx, .docx, .xlsx, .csv, .jpg, .png, .webp)'));
      dropBox.appendChild(el('span', 'st523-muted', 'Stores in Cloudflare R2 (/files/study/...), registers in media_files, extracts text via env.AI.toMarkdown(), and auto-generates bilingual Notes + Flashcards + MCQs via $0 AI.'));

      const cfgRow = el('div', 'st523-hier-grid');
      const mfPillar = el('select', 'st523-select');
      PILLARS.filter((p) => p.key !== 'all').forEach((p) => mfPillar.appendChild(new Option(`${p.icon} ${p.label}`, p.key)));
      mfPillar.value = state.draft.pillar_slug || 'notes';

      const mfMode = el('select', 'st523-select');
      mfMode.appendChild(new Option('Create Separate Live Study Resource per File', 'create_resource'));
      mfMode.appendChild(new Option('Attach Multi-File Bundle to Active Composer Draft', 'attach_to_composer'));

      const mfBoard = el('input', 'st523-input');
      mfBoard.placeholder = 'Board / Exam Target (e.g. OPSC OAS, OSSC, BSE Odisha)';
      mfBoard.value = state.draft.board_exam || 'Odisha & Central';

      const mfInput = el('input', 'st523-input');
      mfInput.type = 'file';
      mfInput.multiple = true;
      mfInput.accept = '.pdf,.pptx,.ppt,.docx,.doc,.xlsx,.xls,.csv,.jpg,.jpeg,.png,.webp';

      cfgRow.append(mfPillar, mfMode, mfBoard, mfInput);

      const statusList = el('div', 'st523-import-status-list');
      const uploadActRow = el('div', 'st523-group');
      const mfRunBtn = el('button', 'st523-btn st523-btn--primary', '⬆ Upload, Extract & Auto-Generate ($0 AI)');
      mfRunBtn.type = 'button';

      mfRunBtn.addEventListener('click', async () => {
        const files = mfInput.files ? Array.from(mfInput.files) : [];
        if (!files.length) { showToast('Select at least 1 PDF, PPTX, DOCX, XLSX, CSV, or Photo file.', 'err'); return; }
        mfRunBtn.disabled = true;
        mfRunBtn.textContent = `⏳ Processing ${files.length} file(s)…`;
        statusList.replaceChildren();
        let okCount = 0;

        for (const file of files) {
          const row = el('div', 'st523-import-status-row');
          row.appendChild(el('span', '', `${file.name} (${Math.max(1, Math.round(file.size / 1024))} KB)`));
          const pill = el('span', 'st523-pill st523-pill--info', '⏳ Uploading to R2 & Extracting…');
          row.appendChild(pill);
          statusList.appendChild(row);

          try {
            const fd = new FormData();
            fd.append('action', 'multi_format_import');
            fd.append('file', file);
            fd.append('pillar_slug', mfPillar.value);
            fd.append('board_exam', mfBoard.value.trim() || 'Odisha & Central');
            fd.append('mode', mfMode.value);

            const res = await fetch(API, {
              method: 'POST',
              credentials: 'same-origin',
              headers: { 'X-CSO-CSRF': '1' },
              body: fd
            });
            const out = await res.json().catch(() => ({}));
            if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);

            if (mfMode.value === 'attach_to_composer' && out.file) {
              const d = state.draft;
              if (out.file.isImage) {
                d.attached_photos = Array.isArray(d.attached_photos) ? d.attached_photos : [];
                d.attached_photos.push({ url: out.file.url, caption_en: out.extracted?.title_en || file.name, caption_or: out.extracted?.title_or || '' });
              } else {
                d.attached_files = Array.isArray(d.attached_files) ? d.attached_files : [];
                d.attached_files.push({ title_en: file.name, title_or: out.extracted?.title_or || '', url: out.file.url, format: out.file.format || 'pdf', size_label: out.file.size_label || '' });
                if (out.file.format === 'pdf' && !d.pdf_url) {
                  d.pdf_url = out.file.url;
                  d.pdf_size_label = out.file.size_label || '';
                }
              }
              if (out.extracted) {
                if (!String(d.title_en || '').trim()) d.title_en = out.extracted.title_en || '';
                if (!String(d.title_or || '').trim()) d.title_or = out.extracted.title_or || '';
                if (!String(d.summary_en || '').trim()) d.summary_en = out.extracted.summary_en || '';
                if (!String(d.summary_or || '').trim()) d.summary_or = out.extracted.summary_or || '';
                if (!String(d.body_en || '').trim()) d.body_en = out.extracted.body_en || '';
                if (!String(d.body_or || '').trim()) d.body_or = out.extracted.body_or || '';
                if (!Array.isArray(d.flashcards) || !d.flashcards.length) d.flashcards = out.extracted.flashcards || [];
                if (!Array.isArray(d.mcqs) || !d.mcqs.length) d.mcqs = out.extracted.mcqs || [];
              }
              state.dirty = true;
            }

            okCount += 1;
            pill.className = 'st523-pill st523-pill--ok';
            pill.textContent = `✓ ${out.file?.size_label || 'OK'} · ${out.provider || '$0 AI'}`;
          } catch (err) {
            pill.className = 'st523-pill st523-pill--err';
            pill.textContent = `✕ ${err && err.message ? err.message : 'Failed'}`;
          }
        }

        mfRunBtn.disabled = false;
        mfRunBtn.textContent = '⬆ Upload, Extract & Auto-Generate ($0 AI)';
        if (okCount > 0) {
          showToast(
            mfMode.value === 'attach_to_composer'
              ? `Attached ${okCount} file(s) & extracted bilingual study fields into the active composer!`
              : `Imported ${okCount} multi-format study resource(s) live to D1 & R2!`,
            'ok'
          );
          if (mfMode.value === 'attach_to_composer') {
            paint();
          } else {
            await loadStudio();
          }
        }
      });

      uploadActRow.appendChild(mfRunBtn);
      dropBox.append(cfgRow, uploadActRow, statusList);

      // Preserved Bulk Pipe-Separated URL Importer below
      const hint = el('p', 'st523-muted', 'Or paste bulk existing R2 URLs (1 per line): Title | Pillar (school/notes/gk/current-affairs/syllabus/pyqs) | R2 URL (/files/...) | Board or Class | Edition Tag');
      const ta = el('textarea', 'st523-textarea');
      ta.rows = 4;
      ta.placeholder = 'Class 10 Sahitya Sindhu SCERT Textbook | school | /files/study-library/class10-odia.pdf | Class 10 | 2026–27 Verified';

      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const runBtn = el('button', 'st523-btn', '⬆ Import URL List into Study Library');
      runBtn.type = 'submit';
      form.append(ta, el('div', 'st523-composer-foot'));
      form.lastChild.append(el('span', 'st523-muted', 'Auto-verifies /files/ R2 links & purges public caches immediately.'), runBtn);

      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const items = ta.value.split('\n').map((line) => {
          const p = line.split('|').map((s) => s.trim());
          if (!p[0]) return null;
          return {
            title_en: p[0],
            pillar_slug: p[1] || 'notes',
            pdf_url: p[2] || '',
            board_exam: p[3] || 'Odisha & Central',
            class_grade: p[1] === 'school' ? (p[3] || '') : '',
            academic_edition: p[4] || '2026–27 Verified'
          };
        }).filter(Boolean);
        if (!items.length) { showToast('Paste at least 1 valid line.', 'err'); return; }
        runBtn.disabled = true;
        try {
          const out = await apiPost({ action: 'bulk_import_pdfs', items });
          showToast(`Imported ${out.imported} study resources live to D1.`, 'ok');
          bd.remove();
          await loadStudio();
        } catch (err) {
          showToast(err.message, 'err');
        } finally {
          runBtn.disabled = false;
        }
      });

      dlg.append(hd, dropBox, hint, form);
      bd.appendChild(dlg);
      doc.body.appendChild(bd);
    }

    async function runGenerateCompleteStudyPack(triggerBtn) {
      const d = state.draft;
      const title = String(d.title_en || '').trim();
      if (!title) {
        showToast('Enter a Study Resource Title (English) first before generating a Complete Study Pack.', 'err');
        return;
      }
      const hasCustom = Boolean(String(d.body_en || '').trim() || String(d.body_or || '').trim());
      const allowOverwrite = !hasCustom || win.confirm('Replace existing Notes Body & Summary with the AI-generated Complete Study Pack? Click Cancel to fill ONLY empty sections + add Flashcards & MCQs.');
      if (triggerBtn) {
        triggerBtn.disabled = true;
        triggerBtn.textContent = '⏳ Generating Complete Study Pack…';
      }
      try {
        const out = await apiPost({
          action: 'generate_complete_study_pack',
          title_en: title,
          pillar_slug: d.pillar_slug || 'notes',
          board_exam: d.board_exam || 'OPSC / OSSC / OSSSC / BSE Odisha',
          subject_name: d.subject_name || '',
          summary_en: d.summary_en || '',
          body_en: d.body_en || '',
          pdf_url: d.pdf_url || ''
        });
        const pack = out.pack || {};
        if (allowOverwrite || !String(d.title_or || '').trim()) d.title_or = pack.title_or || d.title_or;
        if (allowOverwrite || !String(d.summary_en || '').trim()) d.summary_en = pack.summary_en || d.summary_en;
        if (allowOverwrite || !String(d.summary_or || '').trim()) d.summary_or = pack.summary_or || d.summary_or;
        if (allowOverwrite || !String(d.body_en || '').trim()) d.body_en = pack.content_en || pack.body_en || d.body_en;
        if (allowOverwrite || !String(d.body_or || '').trim()) d.body_or = pack.content_or || pack.body_or || d.body_or;
        if (Array.isArray(pack.key_topics_en_or) && pack.key_topics_en_or.length && (allowOverwrite || !d.key_topics_en_or || !d.key_topics_en_or.some((t) => t.en))) {
          d.key_topics_en_or = pack.key_topics_en_or;
        }
        if (Array.isArray(pack.flashcards) && pack.flashcards.length) d.flashcards = pack.flashcards;
        if (Array.isArray(pack.mcqs) && pack.mcqs.length) d.mcqs = pack.mcqs;
        state.dirty = true;
        showToast(`✦ Complete Study Pack ready via ${out.provider || '$0 AI'} (${d.flashcards.length} flashcards · ${d.mcqs.length} MCQs)! Click Save to publish.`, 'ok');
        paint();
      } catch (err) {
        showToast('Complete Study Pack failed: ' + err.message, 'err');
      } finally {
        if (triggerBtn) {
          triggerBtn.disabled = false;
          triggerBtn.textContent = '✦ Generate Complete Study Pack';
        }
      }
    }

    async function runSeedStarterPack(triggerBtn) {
      if (triggerBtn) { triggerBtn.disabled = true; triggerBtn.textContent = '⏳ Seeding 6 Bilingual Starter Notes…'; }
      try {
        const out = await apiPost({ action: 'seed_starter_pack' });
        showToast(out.skipped ? out.message : `✦ Seeded ${out.seeded} flagship bilingual starter study packs across all 6 pillars!`, 'ok');
        await loadStudio();
      } catch (err) {
        showToast('Starter Pack seed failed: ' + err.message, 'err');
      } finally {
        if (triggerBtn) { triggerBtn.disabled = false; triggerBtn.textContent = '✦ Seed 6 Bilingual Starter Notes'; }
      }
    }

    async function runVerifyLinks() {
      showToast('Verifying R2 PDFs & official syllabus/textbook links…');
      try {
        const out = await apiPost({ action: 'verify_links' });
        state.linkHealth = out.results || {};
        showToast(`Verified ${out.checked} study resource links (${out.okCount ?? 0} OK · ${out.brokenCount ?? 0} Broken).`, 'ok');
        paint();
      } catch (err) {
        showToast('Link verification failed: ' + err.message, 'err');
      }
    }

    function exportCsv(rows) {
      const headers = ['resource_key', 'slug', 'pillar_slug', 'title_en', 'title_or', 'board_exam', 'academic_edition', 'status', 'seoScore', 'pdf_url'];
      const esc = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';
      const csv = [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = doc.createElement('a');
      a.href = url;
      a.download = `csodisha-study-library-${new Date().toISOString().slice(0, 10)}.csv`;
      doc.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast(`Exported ${rows.length} study resources to CSV.`, 'ok');
    }

    function copyBroadcast(item) {
      const liveUrl = `https://csodisha.com/study-library/${encodeURIComponent(item.slug || '')}`;
      const tpl = [
        `📚 ${item.title_en}`,
        item.title_or ? `📖 ${item.title_or}` : '',
        `🏛️ ${item.board_exam || 'Odisha & Central'} · ${item.academic_edition || '2026–27 Verified'}`,
        item.summary_en ? `✅ ${item.summary_en.slice(0, 160)}` : '',
        `🔗 Free Study Notes & PDF: ${liveUrl}`,
        `#CSOdisha #StudyLibrary #OdishaExams`
      ].filter(Boolean).join('\n');
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(tpl).then(() => showToast('Copied bilingual EN + ଓଡ଼ିଆ Telegram/WhatsApp broadcast!', 'ok')).catch(() => showToast('Copy failed — check clipboard permissions.', 'err'));
      } else {
        showToast('Clipboard API unavailable in this context.', 'err');
      }
    }

    function getFilteredResources() {
      const src = state.pillarFilter === 'trash' ? (state.data.trashedItems || []) : (state.data.resources || []);
      const q = state.searchQ.trim().toLowerCase();
      return src.filter((it) => {
        if (state.pillarFilter === 'misfiled') {
          if (!it.isMisfiledExam) return false;
        } else if (state.pillarFilter !== 'all' && state.pillarFilter !== 'trash') {
          if (it.pillar_slug !== state.pillarFilter) return false;
        }
        if (state.boardFilter !== 'All') {
          const hayB = `${it.board_exam} ${it.school_board} ${it.title_en}`.toLowerCase();
          const tokens = state.boardFilter.toLowerCase().split('/').map((x) => x.trim()).filter(Boolean);
          if (!tokens.some((tk) => hayB.includes(tk))) return false;
        }
        if (state.stageFilter !== 'all') {
          if (state.stageFilter === 'competitive') {
            if (it.pillar_slug === 'school' || it.school_stage) return false;
          } else if (it.school_stage !== state.stageFilter) {
            return false;
          }
        }
        if (state.mediumFilter !== 'all' && String(it.medium_lang || '').toLowerCase() !== state.mediumFilter) return false;
        if (state.statusFilter !== 'all') {
          if (state.statusFilter === 'live' && it.status !== 'published') return false;
          if (state.statusFilter === 'draft' && it.status !== 'draft') return false;
          if (state.statusFilter === 'scheduled' && it.status !== 'scheduled') return false;
        }
        if (q) {
          const hay = `${it.title_en} ${it.title_or} ${it.summary_en} ${it.board_exam} ${it.subject_name} ${it.slug} ${it.class_grade}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }

    async function saveCurrentDraft(overrideStatus) {
      const d = state.draft;
      if (!String(d.title_en || '').trim()) {
        showToast('Enter an English title before saving.', 'err');
        return;
      }
      if (overrideStatus === 'draft' || overrideStatus === 'published') {
        d.status = overrideStatus;
      }
      try {
        const res = await apiPost({ action: 'save_resource', resource: d });
        state.dirty = false;
        showToast(
          (d.status === 'draft' ? 'Saved as Draft: "' : 'Saved Live: "') +
          d.title_en + '" (' + (res.verified_official ? 'Verified Official' : 'Editorial') + ') & purged caches.',
          'ok'
        );
        await loadStudio(res.resource_key);
      } catch (err) {
        showToast('Save failed: ' + err.message, 'err');
      }
    }

    async function runBulkMisfiledSweep(misfiledCount) {
      if (!misfiledCount) return;
      const ok = win.confirm(
        `Move & deduplicate all ${misfiledCount} misfiled exam notice(s) from Study Library into Exam Updates?\n\nExisting Exam Updates will NEVER be duplicated (missing metadata will be merged) and snapshots are saved in Revision History.`
      );
      if (!ok) return;
      try {
        const res = await apiPost({ action: 'move_all_misfiled_to_exam_updates' });
        if (win.CSOStudio && typeof win.CSOStudio.setStudyCount === 'function' && res.studyCount !== undefined) {
          win.CSOStudio.setStudyCount(Number(res.studyCount));
        }
        if (win.CSOStudio && typeof win.CSOStudio.setExamUpdatesCount === 'function' && res.examUpdatesCount !== undefined) {
          win.CSOStudio.setExamUpdatesCount(Number(res.examUpdatesCount));
        }
        if (win.CSOStudio && typeof win.CSOStudio.refreshBrandSummary === 'function') {
          win.CSOStudio.refreshBrandSummary();
        }
        state.selectedKeys.clear();
        state.activeKey = '';
        if (state.pillarFilter === 'misfiled') state.pillarFilter = 'all';
        showToast(
          `Swept ${res.processed} misfiled exam notice(s): ${res.created} moved to Exam Updates, ${res.deduplicated} deduplicated (already existed).`,
          'ok'
        );
        await loadStudio();
      } catch (err) {
        showToast('Bulk misfiled sweep failed: ' + err.message, 'err');
      }
    }

    // Ctrl+S keyboard shortcut
    function onKeyDown(ev) {
      if (!rootEl.isConnected) {
        win.removeEventListener('keydown', onKeyDown);
        return;
      }
      if ((ev.ctrlKey || ev.metaKey) && String(ev.key || '').toLowerCase() === 's') {
        if (state.tab === 'resources') {
          ev.preventDefault();
          saveCurrentDraft();
        }
      }
    }
    win.addEventListener('keydown', onKeyDown);

    function drawTopBar() {
      const bar = el('div', 'st523-bar');
      const left = el('div', 'st523-group');
      const addBtn = el('button', 'st523-btn st523-btn--primary', '+ Add New Resource');
      addBtn.type = 'button';
      addBtn.addEventListener('click', () => {
        state.tab = 'resources';
        selectResourceForEdit(null);
      });
      const bulkPdfBtn = el('button', 'st523-btn', '📦 Bulk Multi-Format Importer (PDF, PPTX, DOCX, XLSX, CSV, Photos)');
      bulkPdfBtn.type = 'button';
      bulkPdfBtn.addEventListener('click', openBulkPdfModal);

      const verBtn = el('button', 'st523-btn', '🔗 Verify PDFs & Links');
      verBtn.type = 'button';
      verBtn.addEventListener('click', runVerifyLinks);
      left.append(addBtn, bulkPdfBtn, verBtn);

      if (Number((state.data.kpis || {}).totalResources || 0) === 0) {
        const seedTopBtn = el('button', 'st523-btn st523-btn--ok', '✦ Seed 6 Bilingual Starter Notes');
        seedTopBtn.type = 'button';
        seedTopBtn.addEventListener('click', () => runSeedStarterPack(seedTopBtn));
        left.appendChild(seedTopBtn);
      }

      const right = el('div', 'st523-group');
      const prevA = el('a', 'st523-btn', '👁️ Preview Draft Portal ↗');
      prevA.href = '/study-library/?preview=draft';
      prevA.target = '_blank';
      prevA.rel = 'noopener noreferrer';

      const liveA = el('a', 'st523-btn', 'Open Live Study Library ↗');
      liveA.href = '/study-library/';
      liveA.target = '_blank';
      liveA.rel = 'noopener noreferrer';

      const syncBadge = el('span', 'st523-pill', 'Synced ' + formatIstSync(state.data.syncedAt));
      if (state.data.syncedAt) syncBadge.title = 'UTC: ' + state.data.syncedAt;
      const refBtn = el('button', 'st523-btn', '↻ Refresh');
      refBtn.type = 'button';
      refBtn.addEventListener('click', () => loadStudio(state.activeKey));

      right.append(prevA, liveA, syncBadge, refBtn);
      bar.append(left, right);
      return bar;
    }

    function drawKpiStrip() {
      const k = state.data.kpis || {};
      const strip = el('div', 'st523-kpis');
      const cards = [
        { lbl: 'Total Resources', val: k.totalResources || 0, onClick: () => { state.tab = 'resources'; state.pillarFilter = 'all'; paint(); } },
        { lbl: 'School Desk (Nursery–12)', val: k.schoolDeskCount || 0, onClick: () => { state.tab = 'resources'; state.pillarFilter = 'school'; paint(); } },
        { lbl: 'Subject Notes & GK', val: k.notesGkCount || 0, onClick: () => { state.tab = 'resources'; state.pillarFilter = 'notes'; paint(); } },
        { lbl: 'CA PDFs, Syllabus & PYQs', val: k.pdfsSyllabusPyqCount || 0, onClick: () => { state.tab = 'resources'; state.pillarFilter = 'current-affairs'; paint(); } },
        { lbl: 'Vidya Daan Pending', val: k.vidyaDaanPending || 0, warn: (k.vidyaDaanPending || 0) > 0, onClick: () => { state.tab = 'vidya_daan'; paint(); } },
        { lbl: 'Missing ଓଡ଼ିଆ', val: k.missingOdia || 0, warn: (k.missingOdia || 0) > 0, onClick: () => { state.tab = 'resources'; state.pillarFilter = 'all'; state.searchQ = ''; paint(); } }
      ];
      cards.forEach((c) => {
        const b = el('button', 'st523-kpi' + (c.warn ? ' st523-kpi--warn' : ''));
        b.type = 'button';
        b.append(el('span', 'st523-kpi__lbl', c.lbl), el('span', 'st523-kpi__val', String(c.val)));
        b.addEventListener('click', c.onClick);
        strip.appendChild(b);
      });
      return strip;
    }

    function drawTabsBar() {
      const k = state.data.kpis || {};
      const bar = el('div', 'st523-tabs');
      bar.setAttribute('role', 'tablist');
      const tabs = [
        { key: 'resources', label: `📚 Study Resources (${k.totalResources || 0})` },
        { key: 'presets', label: `🚀 Quick Exam & School Presets (${(state.data.presets || []).length})` },
        { key: 'vidya_daan', label: `🎁 Vidya Daan Desk (${k.vidyaDaanPending || 0} Pending)` },
        { key: 'portal', label: '⚙️ Portal Features, SEO & Indexing' }
      ];
      tabs.forEach((t) => {
        const b = el('button', 'st523-btn' + (state.tab === t.key ? ' is-active' : ''), t.label);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.setAttribute('aria-selected', state.tab === t.key ? 'true' : 'false');
        b.addEventListener('click', () => { state.tab = t.key; paint(); });
        bar.appendChild(b);
      });
      return bar;
    }

    function drawLivePreviewCard() {
      const d = state.draft;
      const box = el('div', 'st523-preview-shell');

      const pBar = el('div', 'st523-preview-bar');
      const vpGrp = el('div', 'st523-group');
      const btnDesk = el('button', 'st523-btn st523-btn--sm' + (state.previewViewport === 'desktop' ? ' is-active' : ''), '🖥️ Desktop');
      btnDesk.type = 'button'; btnDesk.addEventListener('click', () => { state.previewViewport = 'desktop'; paint(); });
      const btnMob = el('button', 'st523-btn st523-btn--sm' + (state.previewViewport === 'mobile' ? ' is-active' : ''), '📱 Mobile 390px');
      btnMob.type = 'button'; btnMob.addEventListener('click', () => { state.previewViewport = 'mobile'; paint(); });
      const btnEn = el('button', 'st523-btn st523-btn--sm' + (state.previewLang === 'en' ? ' is-active' : ''), 'EN');
      btnEn.type = 'button'; btnEn.addEventListener('click', () => { state.previewLang = 'en'; paint(); });
      const btnOr = el('button', 'st523-btn st523-btn--sm' + (state.previewLang === 'or' ? ' is-active' : ''), 'ଓଡ଼ିଆ');
      btnOr.type = 'button'; btnOr.addEventListener('click', () => { state.previewLang = 'or'; paint(); });
      const btnLt = el('button', 'st523-btn st523-btn--sm' + (state.previewTheme === 'light' ? ' is-active' : ''), '☀️ Light');
      btnLt.type = 'button'; btnLt.addEventListener('click', () => { state.previewTheme = 'light'; paint(); });
      const btnDk = el('button', 'st523-btn st523-btn--sm' + (state.previewTheme === 'dark' ? ' is-active' : ''), '🌙 Dark');
      btnDk.type = 'button'; btnDk.addEventListener('click', () => { state.previewTheme = 'dark'; paint(); });
      vpGrp.append(btnDesk, btnMob, btnEn, btnOr, btnLt, btnDk);

      const linkGrp = el('div', 'st523-group');
      if (d.slug) {
        const vLive = el('a', 'st523-btn st523-btn--sm', 'View Live ↗');
        vLive.href = '/study-library/' + encodeURIComponent(d.slug);
        vLive.target = '_blank'; vLive.rel = 'noopener noreferrer';
        const vDraft = el('a', 'st523-btn st523-btn--sm', 'Preview Draft ↗');
        vDraft.href = '/study-library/?preview=draft&q=' + encodeURIComponent(d.title_en || d.slug);
        vDraft.target = '_blank'; vDraft.rel = 'noopener noreferrer';
        linkGrp.append(vLive, vDraft);
      }
      pBar.append(vpGrp, linkGrp);

      const stage = el('div', 'st523-preview-stage' + (state.previewViewport === 'mobile' ? ' is-mobile' : ''));
      const card = el('div', 'st523-preview-card' + (state.previewTheme === 'dark' ? ' is-dark' : ''));

      const chips = el('div', 'st523-meta-pills');
      chips.appendChild(el('span', 'st523-pill st523-pill--info', pillarLabel(d.pillar_slug)));
      if (d.academic_edition) chips.appendChild(el('span', 'st523-pill st523-pill--ok', d.academic_edition));
      if (d.board_exam) chips.appendChild(el('span', 'st523-pill', d.board_exam));
      if (d.medium_lang) chips.appendChild(el('span', 'st523-pill', d.medium_lang.toUpperCase()));
      if (d.class_grade) chips.appendChild(el('span', 'st523-pill', d.class_grade));
      card.appendChild(chips);

      const showOr = state.previewLang === 'or';
      card.appendChild(el('h4', '', (showOr && d.title_or) ? d.title_or : (d.title_en || 'Untitled Study Resource')));
      card.appendChild(el('p', '', (showOr && d.summary_or) ? d.summary_or : (d.summary_en || 'Concise bilingual study overview will appear here.')));

      const validTopics = (d.key_topics_en_or || []).filter((t) => (t.en || t.or));
      if (validTopics.length) {
        const ul = el('ul', 'st523-preview-topics');
        validTopics.slice(0, 4).forEach((tp) => {
          ul.appendChild(el('li', '', (showOr && tp.or) ? tp.or : (tp.en || tp.or)));
        });
        card.appendChild(ul);
      }

      const acts = el('div', 'st523-group');
      acts.appendChild(el('span', 'st523-btn st523-btn--primary st523-btn--sm', 'Open Study Guide →'));
      if (d.pdf_url) {
        acts.appendChild(el('span', 'st523-btn st523-btn--sm', 'Download PDF ↓' + (d.pdf_size_label ? ' · ' + d.pdf_size_label : '')));
      }
      card.appendChild(acts);

      stage.appendChild(card);
      box.append(pBar, stage);
      return box;
    }

    function drawComposerPane() {
      const pane = el('section', 'st523-card st523-sticky');
      const d = state.draft;
      const head = el('div', 'st523-modal__head');
      head.appendChild(el('h3', '', d.resource_key ? `Edit Study Resource (${d.source === 'cso_current_affairs' ? 'CA Capsule' : 'Guide'})` : '✨ New Study Resource'));
      const headRight = el('div', 'st523-group');
      const genPackHeadBtn = el('button', 'st523-btn st523-btn--ok st523-btn--sm', '✦ Generate Complete Study Pack');
      genPackHeadBtn.type = 'button';
      genPackHeadBtn.title = '+ AI Co-Pilot ($0): Generates bilingual Notes + Key Takeaways + 6-8 Flashcards + 8-10 MCQs';
      genPackHeadBtn.addEventListener('click', () => runGenerateCompleteStudyPack(genPackHeadBtn));
      headRight.appendChild(genPackHeadBtn);
      if (state.dirty) headRight.appendChild(el('span', 'st523-pill st523-pill--warn', '● Unsaved Changes'));
      head.appendChild(headRight);
      pane.appendChild(head);

      pane.appendChild(drawLivePreviewCard());

      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const grid = el('div', 'st523-form-grid');

      function mkField(lbl, inputEl, full) {
        const f = el('div', 'st523-field' + (full ? ' st523-field--full' : ''));
        f.append(el('label', '', lbl), inputEl);
        return f;
      }

      function mkInput(key, placeholder, type) {
        const inp = el('input', 'st523-input');
        inp.type = type || 'text';
        inp.placeholder = placeholder || '';
        inp.value = d[key] != null ? String(d[key]) : '';
        inp.addEventListener('input', () => {
          d[key] = type === 'number' ? Number(inp.value || 0) : inp.value;
          state.dirty = true;
        });
        return inp;
      }

      function mkArea(key, placeholder, rows) {
        const ta = el('textarea', 'st523-textarea');
        ta.rows = rows || 3;
        ta.placeholder = placeholder || '';
        ta.value = d[key] || '';
        ta.addEventListener('input', () => { d[key] = ta.value; state.dirty = true; });
        return ta;
      }

      function mkSelect(key, options, rerenderOnChange) {
        const sel = el('select', 'st523-select');
        options.forEach((opt) => {
          const val = Array.isArray(opt) ? opt[0] : opt;
          const txt = Array.isArray(opt) ? opt[1] : opt;
          sel.appendChild(new Option(txt, val));
        });
        sel.value = d[key] || '';
        sel.addEventListener('change', () => {
          d[key] = sel.value;
          state.dirty = true;
          if (rerenderOnChange) paint();
        });
        return sel;
      }

      const pillarOpts = PILLARS.filter((p) => p.key !== 'all').map((p) => [p.key, `${p.icon} ${p.full}`]);
      const mediumOpts = [['bilingual', 'Bilingual (EN + ଓଡ଼ିଆ)'], ['odia', 'Odia Medium (ଓଡ଼ିଆ)'], ['english', 'English Medium']];
      const statusOpts = [['published', 'Published (Live)'], ['draft', 'Draft (Hidden)']];
      const stageOpts = SCHOOL_STAGES.map((s) => [s.key, s.label]);
      const gradeOpts = CLASS_GRADES.map((g) => [g, g || 'Select Class / Grade']);
      const schoolBoardOpts = [['scert-bse', 'OSEPA / SCERT / BSE Odisha'], ['chse', 'CHSE Odisha (+2)'], ['ncert-cbse', 'CBSE / NCERT']];
      const schoolKindOpts = [['textbook', 'Official Textbook PDF'], ['notes', 'Chapter Notes'], ['worksheet', 'Worksheet / Activity'], ['sample-paper', 'Board Sample Paper']];
      const sourceOpts = SOURCES.map((s) => [s, s]);
      if (d.source_attribution && !SOURCES.includes(d.source_attribution)) sourceOpts.unshift([d.source_attribution, d.source_attribution]);

      const titleEnInp = mkInput('title_en', 'e.g. Odisha History Milestone Capsule / Class 10 Odia Grammar');
      const titleEnField = mkField('Title (English) *', titleEnInp, true);
      const canonPill = el('div', 'st523-canon-pill', 'Path: ' + computeCanonicalStudyPath(d));
      titleEnInp.addEventListener('input', () => {
        canonPill.textContent = 'Path: ' + computeCanonicalStudyPath(d);
      });
      titleEnField.appendChild(canonPill);

      grid.append(
        titleEnField,
        mkField('Title (ଓଡ଼ିଆ — Bilingual)', mkInput('title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ'), true),
        mkField('Study Pillar *', mkSelect('pillar_slug', pillarOpts, true)),
        mkField('Board / Exam Target', mkInput('board_exam', 'e.g. OPSC, OSSC, OSSSC, BSE Odisha, NCERT')),
        mkField('Academic Edition', mkInput('academic_edition', '2026–27 Verified')),
        mkField('Medium / Language', mkSelect('medium_lang', mediumOpts)),
        mkField('Subject / Topic', mkInput('subject_name', 'e.g. Odisha GK, Odia Grammar, Mathematics')),
        mkField('PYQ Year / Issue Month', mkInput('pyq_year', 'e.g. 2025, Nov 2026'))
      );

      // v535: Cascading Hierarchical Category & Sub-Category Box + Live URL Preview
      const catCatalog = (state.data && Array.isArray(state.data.studyCategories) && state.data.studyCategories.length)
        ? state.data.studyCategories
        : [
            { slug: 'odisha-history-culture', title_en: 'Odisha History & Culture', title_or: 'ଓଡ଼ିଶା ଇତିହାସ ଓ ସଂସ୍କୃତି', subcategories: [] },
            { slug: 'odisha-geography-economy', title_en: 'Odisha Geography & Economy', title_or: 'ଓଡ଼ିଶା ଭୂଗୋଳ ଓ ଅର୍ଥନୀତି', subcategories: [] },
            { slug: 'indian-polity-governance', title_en: 'Indian Polity & Governance', title_or: 'ଭାରତୀୟ ରାଜନୀତି ଓ ଶାସନ', subcategories: [] },
            { slug: 'general-science-environment', title_en: 'General Science & Environment', title_or: 'ସାଧାରଣ ବିଜ୍ଞାନ ଓ ପରିବେଶ', subcategories: [] },
            { slug: 'arithmetic-reasoning', title_en: 'Arithmetic & Reasoning', title_or: 'ଗଣିତ ଓ ଯୁକ୍ତି', subcategories: [] },
            { slug: 'odia-english-grammar', title_en: 'Odia & English Grammar', title_or: 'ଓଡ଼ିଆ ଓ ଇଂରାଜୀ ବ୍ୟାକରଣ', subcategories: [] },
            { slug: 'computer-digital-literacy', title_en: 'Computer & Digital Literacy', title_or: 'କମ୍ପ୍ୟୁଟର ଓ ଡିଜିଟାଲ ସାକ୍ଷରତା', subcategories: [] },
            { slug: 'current-affairs-notes', title_en: 'Current Affairs & Notes', title_or: 'ସାମ୍ପ୍ରତିକ ଘଟଣାବଳୀ ଓ ନୋଟ୍ସ', subcategories: [] }
          ];

      const hierBox = el('div', 'st523-hier-box st523-field--full');
      hierBox.appendChild(el('p', 'st523-hier-box__title', '🗂️ Dedicated Study Category, Sub-Category & Hierarchical URL (v535)'));

      const catSelect = el('select', 'st523-select');
      const genOpt = el('option', '', 'General Study Notes (Flat URL)');
      genOpt.value = 'general-notes';
      catSelect.appendChild(genOpt);
      catCatalog.forEach((c) => {
        const opt = el('option', '', `${c.icon ? c.icon + ' ' : ''}${c.title_en}`);
        opt.value = c.slug;
        catSelect.appendChild(opt);
      });
      if (d.category_slug && !Array.from(catSelect.options).some((o) => o.value === d.category_slug)) {
        const custOpt = el('option', '', `${d.category_title_en || d.category_slug} (Custom)`);
        custOpt.value = d.category_slug;
        catSelect.appendChild(custOpt);
      }
      catSelect.value = d.category_slug || 'general-notes';
      catSelect.addEventListener('change', () => {
        const chosen = catCatalog.find((c) => c.slug === catSelect.value);
        d.category_slug = catSelect.value;
        d.category_title_en = chosen ? chosen.title_en : (catSelect.value === 'general-notes' ? 'General Study Notes' : catSelect.value);
        d.category_title_or = chosen ? (chosen.title_or || '') : 'ସାଧାରଣ ଅଧ୍ୟୟନ ନୋଟ୍';
        d.subcategory_slug = '';
        d.subcategory_title_en = '';
        d.subcategory_title_or = '';
        d.custom_sub_open = false;
        state.dirty = true;
        paint();
      });

      const activeCat = catCatalog.find((c) => c.slug === d.category_slug) || null;
      const subSelect = el('select', 'st523-select');
      const noneSub = el('option', '', '— Direct under Category (No Sub-Category) —');
      noneSub.value = '';
      subSelect.appendChild(noneSub);
      ((activeCat && activeCat.subcategories) || []).forEach((sc) => {
        const opt = el('option', '', `${sc.title_en}${sc.title_or ? ' · ' + sc.title_or : ''}`);
        opt.value = sc.slug;
        subSelect.appendChild(opt);
      });
      if (d.subcategory_slug && !Array.from(subSelect.options).some((o) => o.value === d.subcategory_slug)) {
        const custSubOpt = el('option', '', `${d.subcategory_title_en || d.subcategory_slug} (Custom)`);
        custSubOpt.value = d.subcategory_slug;
        subSelect.appendChild(custSubOpt);
      }
      const addCustomSubOpt = el('option', '', '+ Add Custom Sub-Category…');
      addCustomSubOpt.value = '__custom__';
      subSelect.appendChild(addCustomSubOpt);
      subSelect.value = d.custom_sub_open ? '__custom__' : (d.subcategory_slug || '');

      subSelect.addEventListener('change', () => {
        if (subSelect.value === '__custom__') {
          d.custom_sub_open = true;
          paint();
          return;
        }
        d.custom_sub_open = false;
        const foundSub = ((activeCat && activeCat.subcategories) || []).find((s) => s.slug === subSelect.value);
        d.subcategory_slug = subSelect.value;
        d.subcategory_title_en = foundSub ? foundSub.title_en : '';
        d.subcategory_title_or = foundSub ? (foundSub.title_or || '') : '';
        state.dirty = true;
        paint();
      });

      const hierGrid = el('div', 'st523-hier-grid');
      hierGrid.append(
        mkField('Dedicated Category Page', catSelect),
        mkField('Sub-Category Sub-Page', subSelect)
      );

      if (d.custom_sub_open) {
        const csEn = el('input', 'st523-input');
        csEn.placeholder = 'Custom Sub-Category Title (English), e.g. Paika Rebellion';
        csEn.value = d.subcategory_title_en || '';
        csEn.addEventListener('input', () => {
          d.subcategory_title_en = csEn.value;
          d.subcategory_slug = csEn.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 72);
          state.dirty = true;
        });
        const csOr = el('input', 'st523-input');
        csOr.placeholder = 'Custom Sub-Category Title (ଓଡ଼ିଆ), e.g. ପାଇକ ବିଦ୍ରୋହ';
        csOr.value = d.subcategory_title_or || '';
        csOr.addEventListener('input', () => {
          d.subcategory_title_or = csOr.value;
          state.dirty = true;
        });
        hierGrid.append(
          mkField('Custom Sub-Category (English)', csEn),
          mkField('Custom Sub-Category (ଓଡ଼ିଆ)', csOr)
        );
      }

      const previewSlug = (d.slug || d.title_en || 'new-study-note').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'study-note';
      const previewPath = (d.category_slug && d.category_slug !== 'general-notes')
        ? (d.subcategory_slug
            ? `/study-library/${d.category_slug}/${d.subcategory_slug}/${previewSlug}/`
            : `/study-library/${d.category_slug}/${previewSlug}/`)
        : `/study-library/${previewSlug}`;
      const urlBar = el('div', 'st523-url-preview');
      urlBar.append(
        el('span', 'st523-muted', 'Live URL Preview:'),
        el('code', 'st523-url-code', previewPath)
      );
      const openHierLink = el('a', 'st523-btn st523-btn--sm', 'Open Live Page ↗');
      openHierLink.href = previewPath;
      openHierLink.target = '_blank';
      openHierLink.rel = 'noopener noreferrer';
      urlBar.appendChild(openHierLink);

      hierBox.append(hierGrid, urlBar);
      grid.appendChild(hierBox);

      // Prominent School Desk NEP 5+3+3+4 Stage & Class Box
      if (d.pillar_slug === 'school' || d.school_stage) {
        const sBox = el('div', 'st523-school-box');
        sBox.appendChild(el('p', 'st523-school-box__title', '🏫 CSO School Desk (Nursery–Class 12 / +2) — NEP 5+3+3+4 Mapping'));
        sBox.append(
          mkField('NEP School Stage', mkSelect('school_stage', stageOpts)),
          mkField('Class / Grade (Nursery–12)', mkSelect('class_grade', gradeOpts)),
          mkField('School Board', mkSelect('school_board', schoolBoardOpts)),
          mkField('School Resource Format', mkSelect('school_resource_kind', schoolKindOpts))
        );
        grid.appendChild(sBox);
      }

      grid.append(
        mkField('Summary (English)', mkArea('summary_en', 'Concise 1–2 sentence overview for cards & Article SEO description…', 2), true),
        mkField('Summary (ଓଡ଼ିଆ)', mkArea('summary_or', 'ସଂକ୍ଷିପ୍ତ ଓଡ଼ିଆ ବିବରଣୀ…', 2), true),
        mkField('Full Study Notes / Guide Body (English)', mkArea('body_en', 'Structured chapter notes, formulas, exam pattern, or high-yield bullet points…', 5), true),
        mkField('Full Study Notes / Guide Body (ଓଡ଼ିଆ)', mkArea('body_or', 'ସମ୍ପୂର୍ଣ୍ଣ ଓଡ଼ିଆ ନୋଟ୍ସ କିମ୍ବା ଅଧ୍ୟୟନ ବିବରଣୀ…', 4), true)
      );

      // Visual Key Topics / Chapters Checklist Builder (EN + ଓଡ଼ିଆ) — ZERO raw JSON boxes!
      const topicsField = el('div', 'st523-field st523-field--full');
      const tpHead = el('div', 'st523-modal__head');
      tpHead.appendChild(el('label', '', '✅ Visual Key Topics / Chapters Checklist Builder (EN + ଓଡ଼ିଆ)'));
      const addTpBtn = el('button', 'st523-btn st523-btn--sm', '+ Add Topic Row');
      addTpBtn.type = 'button';
      addTpBtn.addEventListener('click', () => {
        d.key_topics_en_or.push({ en: '', or: '' });
        state.dirty = true;
        paint();
      });
      tpHead.appendChild(addTpBtn);
      const tpList = el('div', 'st523-topics-list');
      (d.key_topics_en_or || []).forEach((tp, idx) => {
        const row = el('div', 'st523-topic-row');
        const inEn = el('input', 'st523-input');
        inEn.placeholder = `Topic #${idx + 1} (English)`;
        inEn.value = tp.en || '';
        inEn.addEventListener('input', () => { tp.en = inEn.value; state.dirty = true; });
        const inOr = el('input', 'st523-input');
        inOr.placeholder = `ବିଷୟ #${idx + 1} (ଓଡ଼ିଆ)`;
        inOr.value = tp.or || '';
        inOr.addEventListener('input', () => { tp.or = inOr.value; state.dirty = true; });
        const rmBtn = el('button', 'st523-btn st523-btn--sm st523-btn--danger', '✕');
        rmBtn.type = 'button';
        rmBtn.addEventListener('click', () => {
          d.key_topics_en_or.splice(idx, 1);
          if (!d.key_topics_en_or.length) d.key_topics_en_or.push({ en: '', or: '' });
          state.dirty = true;
          paint();
        });
        row.append(inEn, inOr, rmBtn);
        tpList.appendChild(row);
      });
      topicsField.append(tpHead, tpList);
      grid.appendChild(topicsField);

      // Direct Upload Study PDF to R2 (POST /api/admin/files with X-CSO-CSRF: 1)
      const pdfField = el('div', 'st523-field st523-field--full');
      pdfField.appendChild(el('label', '', '📄 Study PDF URL (Cloudflare R2 /files/... or Verified Official Textbook/Syllabus URL)'));
      const pdfRow = el('div', 'st523-pdf-row');
      const pdfInp = mkInput('pdf_url', '/files/study-library/notes.pdf or https://osepa.odisha.gov.in/...');
      const pdfFileInp = el('input', 'st523-file-hidden');
      pdfFileInp.type = 'file';
      pdfFileInp.accept = 'application/pdf,.pdf';
      const pdfUpBtn = el('button', 'st523-btn st523-btn--primary', '⬆ Upload Study PDF to R2');
      pdfUpBtn.type = 'button';
      const pdfOpen = el('a', 'st523-btn' + (d.pdf_url ? '' : ' st523-is-hidden'), 'Open PDF ↗');
      pdfOpen.href = d.pdf_url || '#';
      pdfOpen.target = '_blank'; pdfOpen.rel = 'noopener noreferrer';
      const pdfStatus = el('span', 'st523-muted', d.pdf_url ? 'PDF attached & ready for inline viewer.' : 'No PDF uploaded yet.');

      pdfInp.addEventListener('input', () => {
        if (pdfInp.value.trim()) {
          pdfOpen.href = pdfInp.value.trim();
          pdfOpen.classList.remove('st523-is-hidden');
        } else {
          pdfOpen.classList.add('st523-is-hidden');
        }
      });
      pdfUpBtn.addEventListener('click', () => pdfFileInp.click());
      pdfFileInp.addEventListener('change', async () => {
        const file = pdfFileInp.files && pdfFileInp.files[0];
        pdfFileInp.value = '';
        if (!file) return;
        pdfUpBtn.disabled = true;
        pdfUpBtn.textContent = 'Uploading…';
        pdfStatus.textContent = `Uploading "${file.name}" to Cloudflare R2…`;
        try {
          const fd = new FormData();
          fd.append('file', file);
          fd.append('folder', 'StudyLibrary');
          const res = await fetch('/api/admin/files', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-CSO-CSRF': '1' },
            body: fd
          });
          const out = await res.json().catch(() => ({}));
          if (!res.ok || !out.ok || !out.item) throw new Error(out.error || `HTTP ${res.status}`);
          const cleanUrl = out.item.clean_url || (out.item.file_key ? `/files/${out.item.file_key}` : '');
          const sizeMb = file.size >= 1048576 ? `${(file.size / 1048576).toFixed(2)} MB PDF` : `${Math.max(1, Math.round(file.size / 1024))} KB PDF`;
          d.pdf_url = cleanUrl;
          d.pdf_size_label = sizeMb;
          pdfInp.value = cleanUrl;
          pdfOpen.href = cleanUrl;
          pdfOpen.classList.remove('st523-is-hidden');
          pdfStatus.textContent = `✓ Uploaded to R2: ${cleanUrl} (${sizeMb})`;
          state.dirty = true;
          paint();
        } catch (err) {
          pdfStatus.textContent = 'Upload failed: ' + err.message;
          showToast('PDF upload failed: ' + err.message, 'err');
        } finally {
          pdfUpBtn.disabled = false;
          pdfUpBtn.textContent = '⬆ Upload Study PDF to R2';
        }
      });
      pdfRow.append(pdfInp, pdfFileInp, pdfUpBtn, pdfOpen);
      pdfField.append(pdfRow, pdfStatus);
      grid.appendChild(pdfField);

      grid.append(
        mkField('PDF Size Label', mkInput('pdf_size_label', 'e.g. 2.40 MB PDF')),
        mkField('Page Count', mkInput('page_count', '0', 'number')),
        mkField('Reading Time (mins)', mkInput('reading_minutes', '3', 'number')),
        mkField('Source Attribution', mkSelect('source_attribution', sourceOpts)),
        mkField('URL Slug (auto if blank)', mkInput('slug', 'odisha-history-milestone-capsule'))
      );

      // v535: Multi-Format Attachments Builder (PDF, PPT, DOC, Excel, /go/cloud/:slug wired to CSOVaultPicker)
      if (!Array.isArray(d.attached_files)) d.attached_files = [];
      const filesField = el('div', 'st523-field st523-field--full');
      const fHead = el('div', 'st523-modal__head');
      fHead.appendChild(el('label', '', '📎 Multi-Format Study Attachments (PDF, PPT, DOC, Excel & Cloud Folders)'));
      const fBtns = el('div', 'st523-group');
      const addFileVaultBtn = el('button', 'st523-btn st523-btn--sm st523-btn--primary', '📁 Insert from Vault (R2 / Cloud)');
      addFileVaultBtn.type = 'button';
      addFileVaultBtn.addEventListener('click', () => {
        if (win.CSOVaultPicker && typeof win.CSOVaultPicker.open === 'function') {
          win.CSOVaultPicker.open({
            onSelect: (pickedUrl, pickedMeta) => {
              const u = String(typeof pickedUrl === 'string' ? pickedUrl : (pickedUrl?.url || '')).trim();
              if (!u) return;
              const meta = (pickedMeta && typeof pickedMeta === 'object') ? pickedMeta : (typeof pickedUrl === 'object' ? pickedUrl : {});
              const low = u.toLowerCase();
              const fmt = low.startsWith('/go/cloud/') ? 'cloud'
                : /\.(?:pptx?)$/.test(low) ? 'ppt'
                : /\.(?:docx?)$/.test(low) ? 'doc'
                : /\.(?:xlsx?|csv)$/.test(low) ? 'excel' : 'pdf';
              d.attached_files.push({
                title_en: meta.title_en || meta.title || meta.original_name || u.split('/').pop() || 'Study Attachment',
                title_or: meta.title_or || '',
                url: u,
                format: fmt,
                size_label: meta.size_label || meta.size || ''
              });
              state.dirty = true;
              paint();
            }
          });
        } else {
          d.attached_files.push({ title_en: '', title_or: '', url: '', format: 'pdf', size_label: '' });
          state.dirty = true;
          paint();
        }
      });
      const addFileRowBtn = el('button', 'st523-btn st523-btn--sm', '+ Add File Row');
      addFileRowBtn.type = 'button';
      addFileRowBtn.addEventListener('click', () => {
        d.attached_files.push({ title_en: '', title_or: '', url: '', format: 'pdf', size_label: '' });
        state.dirty = true;
        paint();
      });
      fBtns.append(addFileVaultBtn, addFileRowBtn);
      fHead.appendChild(fBtns);
      const fList = el('div', 'st523-topics-list');
      d.attached_files.forEach((af, idx) => {
        const row = el('div', 'st523-att-row');
        const selFmt = el('select', 'st523-select');
        [['pdf', 'PDF'], ['ppt', 'PPT'], ['doc', 'DOC'], ['excel', 'Excel'], ['cloud', 'Cloud']].forEach(([v, lbl]) => {
          const o = el('option', '', lbl); o.value = v; selFmt.appendChild(o);
        });
        selFmt.value = af.format || 'pdf';
        selFmt.addEventListener('change', () => { af.format = selFmt.value; state.dirty = true; });

        const inTitle = el('input', 'st523-input');
        inTitle.placeholder = 'Attachment Title (English)';
        inTitle.value = af.title_en || '';
        inTitle.addEventListener('input', () => { af.title_en = inTitle.value; state.dirty = true; });

        const inUrl = el('input', 'st523-input');
        inUrl.placeholder = '/files/... or /go/cloud/...';
        inUrl.value = af.url || '';
        inUrl.addEventListener('input', () => { af.url = inUrl.value; state.dirty = true; });

        const rmBtn = el('button', 'st523-btn st523-btn--sm st523-btn--danger', '✕');
        rmBtn.type = 'button';
        rmBtn.addEventListener('click', () => { d.attached_files.splice(idx, 1); state.dirty = true; paint(); });
        row.append(selFmt, inTitle, inUrl, rmBtn);
        fList.appendChild(row);
      });
      if (!d.attached_files.length) fList.appendChild(el('span', 'st523-muted', 'No extra PDF/PPT/DOC/Excel/Cloud attachments yet. Click "Insert from Vault" above.'));
      filesField.append(fHead, fList);
      grid.appendChild(filesField);

      // v535: Embedded Photos & Diagrams Builder (wired to CSOVaultPicker with bilingual EN & ଓଡ଼ିଆ captions)
      if (!Array.isArray(d.attached_photos)) d.attached_photos = [];
      const photosField = el('div', 'st523-field st523-field--full');
      const pHead = el('div', 'st523-modal__head');
      pHead.appendChild(el('label', '', '🖼️ Embedded Study Photos, Maps & Diagrams (EN + ଓଡ଼ିଆ Captions)'));
      const pBtns = el('div', 'st523-group');
      const addPhotoVaultBtn = el('button', 'st523-btn st523-btn--sm st523-btn--primary', '📁 Pick Photo from Vault');
      addPhotoVaultBtn.type = 'button';
      addPhotoVaultBtn.addEventListener('click', () => {
        if (win.CSOVaultPicker && typeof win.CSOVaultPicker.open === 'function') {
          win.CSOVaultPicker.open({
            onSelect: (pickedUrl, pickedMeta) => {
              const u = String(typeof pickedUrl === 'string' ? pickedUrl : (pickedUrl?.url || '')).trim();
              if (!u) return;
              const meta = (pickedMeta && typeof pickedMeta === 'object') ? pickedMeta : (typeof pickedUrl === 'object' ? pickedUrl : {});
              d.attached_photos.push({ url: u, caption_en: meta.title_en || meta.title || meta.original_name || 'Study Diagram', caption_or: meta.title_or || '' });
              state.dirty = true;
              paint();
            }
          });
        } else {
          d.attached_photos.push({ url: '', caption_en: '', caption_or: '' });
          state.dirty = true;
          paint();
        }
      });
      const addPhotoRowBtn = el('button', 'st523-btn st523-btn--sm', '+ Add Photo Row');
      addPhotoRowBtn.type = 'button';
      addPhotoRowBtn.addEventListener('click', () => {
        d.attached_photos.push({ url: '', caption_en: '', caption_or: '' });
        state.dirty = true;
        paint();
      });
      pBtns.append(addPhotoVaultBtn, addPhotoRowBtn);
      pHead.appendChild(pBtns);
      const pList = el('div', 'st523-topics-list');
      d.attached_photos.forEach((ph, idx) => {
        const row = el('div', 'st523-photo-row');
        const inUrl = el('input', 'st523-input');
        inUrl.placeholder = '/files/images/diagram.webp';
        inUrl.value = ph.url || '';
        inUrl.addEventListener('input', () => { ph.url = inUrl.value; state.dirty = true; });

        const inCapEn = el('input', 'st523-input');
        inCapEn.placeholder = 'Caption (English)';
        inCapEn.value = ph.caption_en || '';
        inCapEn.addEventListener('input', () => { ph.caption_en = inCapEn.value; state.dirty = true; });

        const inCapOr = el('input', 'st523-input');
        inCapOr.placeholder = 'କ୍ୟାପ୍ସନ୍ (ଓଡ଼ିଆ)';
        inCapOr.value = ph.caption_or || '';
        inCapOr.addEventListener('input', () => { ph.caption_or = inCapOr.value; state.dirty = true; });

        const rmBtn = el('button', 'st523-btn st523-btn--sm st523-btn--danger', '✕');
        rmBtn.type = 'button';
        rmBtn.addEventListener('click', () => { d.attached_photos.splice(idx, 1); state.dirty = true; paint(); });
        row.append(inUrl, inCapEn, inCapOr, rmBtn);
        pList.appendChild(row);
      });
      if (!d.attached_photos.length) pList.appendChild(el('span', 'st523-muted', 'No study diagrams or photos attached yet.'));
      photosField.append(pHead, pList);
      grid.appendChild(photosField);

      // v536: Bilingual 5-MCQ Self-Test & Key-Fact Flashcards Status + 1-Click $0 AI Generator
      if (!Array.isArray(d.mcqs)) d.mcqs = [];
      if (!Array.isArray(d.flashcards)) d.flashcards = [];
      const drillsField = el('div', 'st523-field st523-field--full');
      const dHead = el('div', 'st523-modal__head');
      dHead.appendChild(el('label', '', `🧠 Interactive Self-Test & Flashcards (${d.mcqs.length} MCQs · ${d.flashcards.length} Flip Cards)`));
      const dHeadBtns = el('div', 'st523-group');
      const genFullPackBtn = el('button', 'st523-btn st523-btn--sm st523-btn--ok', '✦ Generate Complete Study Pack');
      genFullPackBtn.type = 'button';
      genFullPackBtn.addEventListener('click', () => runGenerateCompleteStudyPack(genFullPackBtn));
      const genDrillsBtn = el('button', 'st523-btn st523-btn--sm st523-btn--primary', '✦ AI Generate 5 MCQs + Flashcards');
      genDrillsBtn.type = 'button';
      genDrillsBtn.addEventListener('click', async () => {
        genDrillsBtn.disabled = true;
        genDrillsBtn.textContent = '⏳ Generating…';
        try {
          const res = await fetch('/api/admin/studio-ai', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
            body: JSON.stringify({ mode: 'generate_note_drills', hubSlug: 'study-library', title_en: d.title_en, content_en: d.body_en || d.summary_en })
          });
          const out = await res.json().catch(() => ({}));
          if (!res.ok || !out.ok) throw new Error(out.error || `HTTP ${res.status}`);
          d.mcqs = Array.isArray(out.mcqs) ? out.mcqs : [];
          d.flashcards = Array.isArray(out.flashcards) ? out.flashcards : [];
          state.dirty = true;
          showToast(`Generated ${d.mcqs.length} bilingual MCQs + ${d.flashcards.length} flashcards! Click Save to publish.`, 'ok');
          paint();
        } catch (err) {
          showToast('AI drill generation failed: ' + err.message, 'err');
        } finally {
          genDrillsBtn.disabled = false;
          genDrillsBtn.textContent = '✦ AI Generate 5 MCQs + Flashcards';
        }
      });
      dHeadBtns.append(genFullPackBtn, genDrillsBtn);
      dHead.appendChild(dHeadBtns);
      const dSummary = el('span', 'st523-muted', d.mcqs.length || d.flashcards.length
        ? `Ready for live reader: ${d.mcqs.length} bilingual practice MCQ(s) & ${d.flashcards.length} flip card(s) attached.`
        : 'No MCQs or flashcards attached yet — generate in 1 click using the $0 AI Suite.');
      drillsField.append(dHead, dSummary);
      grid.appendChild(drillsField);

      // v536: Incoming Reader Topic Requests from study_topic_requests
      const reqs = (state.data && Array.isArray(state.data.topicRequests)) ? state.data.topicRequests : [];
      if (reqs.length) {
        const reqField = el('div', 'st523-field st523-field--full');
        reqField.appendChild(el('label', '', `💡 Student Topic Requests (${reqs.length} recent)`));
        const reqList = el('div', 'st523-group');
        reqs.slice(0, 6).forEach((rq) => {
          reqList.appendChild(el('span', 'st523-pill st523-pill--info', rq.topic_text));
        });
        reqField.appendChild(reqList);
        grid.appendChild(reqField);
      }

      // Cross-Link to Student LMS Quiz / Parent Job
      const lmsOpts = [['', 'None (No LMS Quiz linked)'], ...((state.data.crossLinkOptions && state.data.crossLinkOptions.lmsQuizzes) || []).map((c) => [String(c.id), `${c.title_en} (${c.exam_track || 'LMS'})`])];
      const jobOpts = [['', 'None (No Parent Job linked)'], ...((state.data.crossLinkOptions && state.data.crossLinkOptions.jobs) || []).map((j) => [j.slug, `${j.title_en.slice(0, 62)}`])];
      grid.append(
        mkField('Cross-Link to Student LMS Quiz / Course', mkSelect('related_lms_quiz_id', lmsOpts)),
        mkField('Cross-Link to Parent Job Notice', mkSelect('related_job_slug', jobOpts))
      );

      // Lifecycle Status & Scheduling
      grid.append(
        mkField('Lifecycle Status', mkSelect('status', statusOpts)),
        mkField('Publish At (Schedule ISO, optional)', mkInput('publish_at', '2026-12-01T09:00:00Z')),
        mkField('Expire At (Optional)', mkInput('expire_at', '2027-06-30T23:59:59Z'))
      );

      const flagsField = el('div', 'st523-field');
      flagsField.appendChild(el('label', '', 'Visibility Flags'));
      const flagGrp = el('div', 'st523-group');
      const pinLbl = el('label', 'st523-check-inline');
      const pinCb = el('input', ''); pinCb.type = 'checkbox'; pinCb.checked = Boolean(d.is_pinned);
      pinCb.addEventListener('change', () => { d.is_pinned = pinCb.checked ? 1 : 0; state.dirty = true; });
      pinLbl.append(pinCb, el('span', '', '📌 Pin to Top'));

      const featLbl = el('label', 'st523-check-inline');
      const featCb = el('input', ''); featCb.type = 'checkbox'; featCb.checked = Boolean(d.is_featured);
      featCb.addEventListener('change', () => { d.is_featured = featCb.checked ? 1 : 0; state.dirty = true; });
      featLbl.append(featCb, el('span', '', '⭐ Featured Study Rail'));
      flagGrp.append(pinLbl, featLbl);
      flagsField.appendChild(flagGrp);
      grid.appendChild(flagsField);

      const foot = el('div', 'st523-composer-foot');
      const footLeft = el('div', 'st523-group');
      const saveBtn = el('button', 'st523-btn st523-btn--primary', d.resource_key ? '💾 Save Resource' : '🚀 Publish Resource');
      saveBtn.type = 'submit';
      const draftBtn = el('button', 'st523-btn', '📝 Save as Draft');
      draftBtn.type = 'button';
      draftBtn.addEventListener('click', async () => {
        draftBtn.disabled = true;
        await saveCurrentDraft('draft');
        draftBtn.disabled = false;
      });
      footLeft.append(saveBtn, draftBtn);

      const footRight = el('div', 'st523-group');
      if (d.slug) {
        const liveBtnFoot = el('a', 'st523-btn st523-btn--sm', 'View Live ↗');
        liveBtnFoot.href = '/study-library/' + encodeURIComponent(d.slug);
        liveBtnFoot.target = '_blank';
        liveBtnFoot.rel = 'noopener noreferrer';
        footRight.appendChild(liveBtnFoot);
      }
      const resetBtn = el('button', 'st523-btn st523-btn--sm', 'Reset');
      resetBtn.type = 'button';
      resetBtn.addEventListener('click', () => selectResourceForEdit(null));
      footRight.appendChild(resetBtn);
      foot.append(footLeft, footRight);

      form.dataset.csoMcqs = JSON.stringify(d.mcqs || []);
      form.dataset.csoFlashcards = JSON.stringify(d.flashcards || []);
      form.append(grid, foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        saveBtn.disabled = true;
        await saveCurrentDraft();
        saveBtn.disabled = false;
      });
      pane.appendChild(form);

      // 5-Version Revision Rollback Section
      if (state.revisions.length) {
        const revWrap = el('div', 'st523-rev-list');
        revWrap.appendChild(el('strong', 'st523-muted', `🕒 Revision History (Latest ${state.revisions.length} Snapshots)`));
        state.revisions.forEach((rv) => {
          const rRow = el('div', 'st523-rev-item');
          rRow.appendChild(el('span', '', `${rv.label} · ${formatUtc(rv.created_at)}`));
          const rbBtn = el('button', 'st523-btn st523-btn--sm', '↺ Rollback');
          rbBtn.type = 'button';
          rbBtn.addEventListener('click', async () => {
            if (!win.confirm(`Restore revision "${rv.label}" from ${formatUtc(rv.created_at)}?`)) return;
            try {
              await apiPost({ action: 'rollback_revision', revision_id: rv.id });
              state.dirty = false;
              showToast('Revision restored & synced live.', 'ok');
              await loadStudio(state.activeKey);
            } catch (err) {
              showToast(err.message, 'err');
            }
          });
          rRow.appendChild(rbBtn);
          revWrap.appendChild(rRow);
        });
        pane.appendChild(revWrap);
      }

      return pane;
    }

    function drawTabResources() {
      const box = el('div', 'st523-wrap');
      const k = state.data.kpis || {};
      const counts = state.data.sectionCounts || {};

      // Zero-Overlap Filter Card
      const fCard = el('div', 'st523-card st523-filters');
      const pillRow = el('div', 'st523-pill-row');
      const filterPills = [
        ...PILLARS.map((p) => ({ key: p.key, label: `${p.icon} ${p.label} (${counts[p.key] || 0})` })),
        { key: 'misfiled', label: `⚠️ Misfiled Exam Alerts (${k.misfiledExamCount || 0})`, warn: (k.misfiledExamCount || 0) > 0 },
        { key: 'trash', label: `🗑️ Trash Bin (${(state.data.trashedItems || []).length})` }
      ];
      filterPills.forEach((fp) => {
        const b = el('button', 'st523-btn st523-btn--sm' + (state.pillarFilter === fp.key ? ' is-active' : (fp.warn ? ' st523-btn--warn' : '')), fp.label);
        b.type = 'button';
        b.addEventListener('click', () => { state.pillarFilter = fp.key; state.selectedKeys.clear(); paint(); });
        pillRow.appendChild(b);
      });

      const secGrid = el('div', 'st523-filter-grid');
      const selBoard = el('select', 'st523-select');
      BOARDS.forEach((b) => selBoard.appendChild(new Option('Board/Exam: ' + b, b)));
      selBoard.value = state.boardFilter;
      selBoard.addEventListener('change', () => { state.boardFilter = selBoard.value; paint(); });

      const selStage = el('select', 'st523-select');
      [
        ['all', 'Stage: All'], ['foundational-n-2', 'Nursery–2'], ['preparatory-3-5', 'Class 3–5'],
        ['middle-6-8', 'Class 6–8'], ['secondary-9-12', 'Class 9–12 / +2'], ['competitive', 'Competitive Exams']
      ].forEach((s) => selStage.appendChild(new Option(s[1], s[0])));
      selStage.value = state.stageFilter;
      selStage.addEventListener('change', () => { state.stageFilter = selStage.value; paint(); });

      const selMed = el('select', 'st523-select');
      [['all', 'Medium: All'], ['bilingual', 'Bilingual'], ['odia', 'Odia'], ['english', 'English']].forEach((m) => selMed.appendChild(new Option(m[1], m[0])));
      selMed.value = state.mediumFilter;
      selMed.addEventListener('change', () => { state.mediumFilter = selMed.value; paint(); });

      const selStat = el('select', 'st523-select');
      [['all', 'Status: All'], ['live', 'Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled']].forEach((s) => selStat.appendChild(new Option(s[1], s[0])));
      selStat.value = state.statusFilter;
      selStat.addEventListener('change', () => { state.statusFilter = selStat.value; paint(); });

      const searchInp = el('input', 'st523-input');
      searchInp.type = 'search';
      searchInp.placeholder = 'Search English or ଓଡ଼ିଆ title, board, subject…';
      searchInp.value = state.searchQ;
      searchInp.addEventListener('input', () => { state.searchQ = searchInp.value; paint(); });

      secGrid.append(selBoard, selStage, selMed, selStat, searchInp);
      fCard.append(pillRow, secGrid);
      box.appendChild(fCard);

      const filtered = getFilteredResources();
      const misfiledCount = Number(k.misfiledExamCount || 0);

      // 1-Click Misfiled Exam Sweep Alert Banner (shown whenever misfiled exam notices exist in All or Misfiled view)
      if (misfiledCount > 0 && (state.pillarFilter === 'misfiled' || state.pillarFilter === 'all')) {
        const mBanner = el('div', 'st523-misfiled-banner');
        const mCopy = el('div', 'st523-misfiled-banner__copy');
        mCopy.appendChild(el('span', '', `⚠️ ${misfiledCount} misfiled exam notice${misfiledCount === 1 ? '' : 's'} (Results / Admit Cards / Exam Schedules) detected inside Study Library.`));
        const mSweepBtn = el('button', 'st523-btn st523-btn--primary st523-btn--sm', `↪ Move & Deduplicate All Misfiled (${misfiledCount})`);
        mSweepBtn.type = 'button';
        mSweepBtn.addEventListener('click', async () => {
          mSweepBtn.disabled = true;
          await runBulkMisfiledSweep(misfiledCount);
          mSweepBtn.disabled = false;
        });
        mBanner.append(mCopy, mSweepBtn);
        box.appendChild(mBanner);
      }

      // Collapsible 1-Line Bulk Action Bar
      const selCount = state.selectedKeys.size;
      const bulkBar = el('div', 'st523-bulk-bar ' + (selCount > 0 ? 'is-expanded' : 'is-compact'));
      const bLeft = el('div', 'st523-group');
      const selAllLbl = el('label', 'st523-check-inline');
      const selAllCb = el('input', '');
      selAllCb.type = 'checkbox';
      selAllCb.checked = filtered.length > 0 && filtered.every((r) => state.selectedKeys.has(r.resource_key));
      selAllCb.addEventListener('change', () => {
        if (selAllCb.checked) filtered.forEach((r) => state.selectedKeys.add(r.resource_key));
        else state.selectedKeys.clear();
        paint();
      });
      selAllLbl.append(
        selAllCb,
        el('span', '', selCount > 0 ? `${selCount} selected of ${filtered.length}` : `Select All (${filtered.length})`)
      );
      bLeft.appendChild(selAllLbl);
      if (selCount === 0) {
        bLeft.appendChild(el('span', 'st523-muted', `Showing ${filtered.length} resource${filtered.length === 1 ? '' : 's'}`));
      }

      const bRight = el('div', 'st523-group');
      const bCsv = el('button', 'st523-btn st523-btn--sm', '⬇ Export CSV');
      bCsv.type = 'button';
      bCsv.addEventListener('click', () => exportCsv(filtered));

      if (selCount > 0) {
        async function runBulk(op, extra) {
          const keys = Array.from(state.selectedKeys);
          if (!keys.length) { showToast('Select at least 1 resource first.', 'err'); return; }
          try {
            const out = await apiPost({ action: 'bulk_action', bulkOp: op, keys, ...(extra || {}) });
            state.selectedKeys.clear();
            showToast(`Bulk "${op}" completed on ${out.affected} resource(s).`, 'ok');
            await loadStudio(state.activeKey);
          } catch (err) {
            showToast(err.message, 'err');
          }
        }
        const bPub = el('button', 'st523-btn st523-btn--sm', 'Publish'); bPub.type = 'button'; bPub.addEventListener('click', () => runBulk('publish'));
        const bDrf = el('button', 'st523-btn st523-btn--sm', 'Draft'); bDrf.type = 'button'; bDrf.addEventListener('click', () => runBulk('draft'));
        const bPilSel = el('select', 'st523-select st523-select--compact');
        PILLARS.filter((p) => p.key !== 'all').forEach((p) => bPilSel.appendChild(new Option(p.label, p.key)));
        bPilSel.value = state.bulkPillar;
        bPilSel.addEventListener('change', () => { state.bulkPillar = bPilSel.value; });
        const bPilBtn = el('button', 'st523-btn st523-btn--sm', 'Assign Pillar'); bPilBtn.type = 'button'; bPilBtn.addEventListener('click', () => runBulk('assign_pillar', { pillar_slug: state.bulkPillar }));
        const bEd = el('button', 'st523-btn st523-btn--sm', 'Stamp 2026–27 Verified'); bEd.type = 'button'; bEd.addEventListener('click', () => runBulk('mark_edition_2026_27'));
        const bTr = el('button', 'st523-btn st523-btn--sm st523-btn--danger', 'Trash'); bTr.type = 'button'; bTr.addEventListener('click', () => runBulk('trash'));
        const bClr = el('button', 'st523-btn st523-btn--sm', 'Clear Selection'); bClr.type = 'button'; bClr.addEventListener('click', () => { state.selectedKeys.clear(); paint(); });
        bRight.append(bPub, bDrf, bPilSel, bPilBtn, bEd, bTr, bClr, bCsv);
      } else {
        bRight.appendChild(bCsv);
      }
      bulkBar.append(bLeft, bRight);
      box.appendChild(bulkBar);

      // v549: Dedicated Trash Bin Restore Selected & Empty Trash Bar
      const trashedAll = state.data.trashedItems || [];
      if (state.pillarFilter === 'trash') {
        const tBar = el('div', 'st523-trash-bar');
        tBar.appendChild(el('strong', '', `🗑️ Trash Bin (${trashedAll.length} item${trashedAll.length === 1 ? '' : 's'}) — Restore selected to Draft or Empty Trash permanently.`));
        const tActs = el('div', 'st523-group');
        const restSelBtn = el('button', 'st523-btn st523-btn--ok st523-btn--sm', `↺ Restore Selected to Draft (${state.selectedKeys.size || trashedAll.length})`);
        restSelBtn.type = 'button';
        restSelBtn.disabled = !trashedAll.length;
        restSelBtn.addEventListener('click', async () => {
          const keys = state.selectedKeys.size ? Array.from(state.selectedKeys) : trashedAll.map((x) => x.resource_key);
          if (!keys.length) return;
          try {
            const out = await apiPost({ action: 'restore_item', keys });
            state.selectedKeys.clear();
            showToast(`Restored ${out.restoredCount || keys.length} resource(s) to Draft.`, 'ok');
            await loadStudio();
          } catch (err) {
            showToast(err.message, 'err');
          }
        });
        const emptyTrashBtn = el('button', 'st523-btn st523-btn--danger st523-btn--sm', `🔥 Empty Trash Permanently (${trashedAll.length})`);
        emptyTrashBtn.type = 'button';
        emptyTrashBtn.disabled = !trashedAll.length;
        emptyTrashBtn.addEventListener('click', async () => {
          if (!win.confirm(`Permanently delete ALL ${trashedAll.length} trashed study resources from D1? This cannot be undone.`)) return;
          try {
            const out = await apiPost({ action: 'empty_trash', confirm: true });
            state.selectedKeys.clear();
            showToast(`Emptied Trash Bin (${out.purged || 0} resources permanently deleted).`, 'ok');
            await loadStudio();
          } catch (err) {
            showToast(err.message, 'err');
          }
        });
        tActs.append(restSelBtn, emptyTrashBtn);
        tBar.appendChild(tActs);
        box.appendChild(tBar);
      }

      // v549: Non-destructive Starter Pack Seeder Callout when Total Resources === 0
      if (state.pillarFilter !== 'trash' && Number(k.totalResources || 0) === 0) {
        const sCall = el('div', 'st523-starter-callout');
        sCall.appendChild(el('span', '', `0 active Study Library resources published yet (${trashedAll.length} in Trash Bin). Seed 6 flagship bilingual starter notes across School Desk, Notes, GK, Current Affairs, Syllabus & PYQs:`));
        const seedBtn = el('button', 'st523-btn st523-btn--ok st523-btn--sm', '✦ Seed 6 Bilingual Starter Notes');
        seedBtn.type = 'button';
        seedBtn.addEventListener('click', () => runSeedStarterPack(seedBtn));
        sCall.appendChild(seedBtn);
        box.appendChild(sCall);
      }

      // Split-Screen Master-Detail
      const split = el('div', 'st523-split');
      const leftPane = el('div', 'st523-list');

      if (!filtered.length) {
        leftPane.appendChild(el('div', 'st523-empty', 'No study resources match the active filters. Click "+ Add New Resource", "Seed 6 Bilingual Starter Notes", or clear filters.'));
      } else {
        filtered.forEach((it) => {
          const isTrash = state.pillarFilter === 'trash';
          const row = el('article', 'st523-row' + (state.activeKey === it.resource_key ? ' is-selected' : '') + (it.isMisfiledExam ? ' is-misfiled' : ''));

          const top = el('div', 'st523-row__top');
          const cb = el('input', '');
          cb.type = 'checkbox';
          cb.checked = state.selectedKeys.has(it.resource_key);
          cb.addEventListener('change', () => {
            if (cb.checked) state.selectedKeys.add(it.resource_key);
            else state.selectedKeys.delete(it.resource_key);
            paint();
          });

          const body = el('div', 'st523-row__body');
          body.appendChild(el('h4', 'st523-row__title', (it.is_pinned ? '📌 ' : '') + (it.is_featured ? '⭐ ' : '') + it.title_en));
          if (it.title_or) body.appendChild(el('p', 'st523-row__title-or', it.title_or));

          const pills = el('div', 'st523-meta-pills');
          pills.appendChild(el('span', 'st523-pill st523-pill--info', pillarLabel(it.pillar_slug)));
          if (it.board_exam) pills.appendChild(el('span', 'st523-pill', it.board_exam));
          if (it.academic_edition) pills.appendChild(el('span', 'st523-pill', it.academic_edition));
          if (it.pdf_url) pills.appendChild(el('span', 'st523-pill st523-pill--ok', '📄 PDF' + (it.pdf_size_label ? ' · ' + it.pdf_size_label : '')));

          const parityCls = it.enOrParity === 'bilingual' ? ' st523-pill--ok' : (it.enOrParity === 'partial' ? ' st523-pill--warn' : ' st523-pill--err');
          const parityLbl = it.enOrParity === 'bilingual' ? 'EN+ଓଡ଼ିଆ ✓' : (it.enOrParity === 'partial' ? 'Partial ଓଡ଼ିଆ' : 'Missing ଓଡ଼ିଆ');
          pills.appendChild(el('span', 'st523-pill' + parityCls, parityLbl));

          const seoCls = it.seoScore >= 80 ? ' st523-pill--ok' : (it.seoScore >= 55 ? ' st523-pill--warn' : ' st523-pill--err');
          pills.appendChild(el('span', 'st523-pill' + seoCls, `SEO ${it.seoScore}%`));

          const lhPill = makeLinkHealthPill(state.linkHealth[it.resource_key]);
          if (lhPill) pills.appendChild(lhPill);
          const tel = it.telemetry || { views: 0, pdfDownloads: 0 };
          pills.appendChild(el('span', 'st523-pill', `👁️ ${tel.views} · ↓ ${tel.pdfDownloads}`));
          if (it.isMisfiledExam) {
            pills.appendChild(el('span', 'st523-pill st523-pill--warn', '⚠️ Misfiled Exam Notice'));
          }
          body.appendChild(pills);
          top.append(cb, body);

          const acts = el('div', 'st523-row__acts');
          if (isTrash) {
            const restBtn = el('button', 'st523-btn st523-btn--act st523-btn--ok', '↺ Restore to Draft');
            restBtn.type = 'button';
            restBtn.addEventListener('click', async () => {
              try {
                await apiPost({ action: 'restore_item', resource_key: it.resource_key });
                showToast('Restored from Trash to Draft.', 'ok');
                await loadStudio();
              } catch (err) { showToast(err.message, 'err'); }
            });
            const delBtn = el('button', 'st523-btn st523-btn--act st523-btn--danger', '🔥 Delete Permanently');
            delBtn.type = 'button';
            delBtn.addEventListener('click', async () => {
              if (!win.confirm(`Permanently delete "${it.title_en}" from D1? This cannot be undone.`)) return;
              try {
                await apiPost({ action: 'delete_permanent', resource_key: it.resource_key, confirm: true });
                showToast('Permanently deleted.', 'ok');
                await loadStudio();
              } catch (err) { showToast(err.message, 'err'); }
            });
            acts.append(restBtn, delBtn);
          } else {
            const liveBtn = el('button', 'st523-btn st523-btn--act ' + (it.status === 'published' ? 'st523-btn--ok' : ''), it.status === 'published' ? '● Live ON' : '○ Draft OFF');
            liveBtn.type = 'button';
            liveBtn.addEventListener('click', async () => {
              try {
                await apiPost({ action: 'toggle_live', resource_key: it.resource_key });
                showToast('Toggled live status.', 'ok');
                await loadStudio(state.activeKey);
              } catch (err) { showToast(err.message, 'err'); }
            });

            const pinBtn = el('button', 'st523-btn st523-btn--act' + (it.is_pinned ? ' is-active' : ''), it.is_pinned ? '📌 Pinned' : 'Pin');
            pinBtn.type = 'button';
            pinBtn.addEventListener('click', async () => {
              try {
                await apiPost({ action: 'toggle_pin', resource_key: it.resource_key });
                await loadStudio(state.activeKey);
              } catch (err) { showToast(err.message, 'err'); }
            });

            const editBtn = el('button', 'st523-btn st523-btn--act st523-btn--primary', 'Edit');
            editBtn.type = 'button';
            editBtn.addEventListener('click', () => selectResourceForEdit(it));

            const bcBtn = el('button', 'st523-btn st523-btn--act', '📢 Broadcast');
            bcBtn.type = 'button';
            bcBtn.addEventListener('click', () => copyBroadcast(it));

            const dupBtn = el('button', 'st523-btn st523-btn--act', 'Duplicate');
            dupBtn.type = 'button';
            dupBtn.addEventListener('click', async () => {
              try {
                const res = await apiPost({ action: 'duplicate_resource', resource_key: it.resource_key });
                showToast('Duplicated as draft.', 'ok');
                await loadStudio(res.resource_key);
              } catch (err) { showToast(err.message, 'err'); }
            });

            const trashBtn = el('button', 'st523-btn st523-btn--act st523-btn--danger', 'Trash');
            trashBtn.type = 'button';
            trashBtn.addEventListener('click', async () => {
              if (!win.confirm(`Move "${it.title_en}" to Trash Bin?`)) return;
              try {
                await apiPost({ action: 'trash_resource', resource_key: it.resource_key });
                showToast('Moved to Trash Bin.', 'ok');
                if (state.activeKey === it.resource_key) state.activeKey = '';
                await loadStudio();
              } catch (err) { showToast(err.message, 'err'); }
            });

            acts.append(liveBtn, pinBtn, editBtn, bcBtn, dupBtn, trashBtn);
          }

          row.appendChild(top);
          // Render "Move to Exam Updates" STRICTLY on misfiled exam cards — zero clutter on pure GK/School/Syllabus/PYQ/Notes cards
          if (!isTrash && it.isMisfiledExam) {
            const mfStrip = el('div', 'st523-misfiled-row');
            mfStrip.appendChild(el('span', '', '⚠️ Misfiled Exam Notice — belongs in Exam Updates'));
            const moveExamBtn = el('button', 'st523-btn st523-btn--act st523-btn--warn', '→ Move to Exam Updates');
            moveExamBtn.type = 'button';
            moveExamBtn.addEventListener('click', async () => {
              if (!win.confirm(`Move "${it.title_en}" to Exam Updates (duplicate-safe) and cleanly remove from Study Library?`)) return;
              try {
                const res = await apiPost({ action: 'move_to_exam_updates', resource_key: it.resource_key });
                if (win.CSOStudio && typeof win.CSOStudio.setStudyCount === 'function' && res.studyCount !== undefined) {
                  win.CSOStudio.setStudyCount(Number(res.studyCount));
                }
                if (win.CSOStudio && typeof win.CSOStudio.setExamUpdatesCount === 'function' && res.examUpdatesCount !== undefined) {
                  win.CSOStudio.setExamUpdatesCount(Number(res.examUpdatesCount));
                }
                if (win.CSOStudio && typeof win.CSOStudio.refreshBrandSummary === 'function') {
                  win.CSOStudio.refreshBrandSummary();
                }
                showToast(res.message || 'Moved to Exam Updates.', 'ok');
                if (state.activeKey === it.resource_key) state.activeKey = '';
                await loadStudio();
              } catch (err) { showToast(err.message, 'err'); }
            });
            mfStrip.appendChild(moveExamBtn);
            row.appendChild(mfStrip);
          }
          row.appendChild(acts);
          leftPane.appendChild(row);
        });
      }

      split.append(leftPane, drawComposerPane());
      box.appendChild(split);
      return box;
    }

    function drawTabPresets() {
      const wrapGrid = el('div', 'st523-split');
      const listCard = el('section', 'st523-card');
      const presets = state.data.presets || [];

      const hd = el('div', 'st523-modal__head');
      hd.appendChild(el('h3', '', `🚀 Quick Exam & School Presets (${presets.length})`));
      const newBtn = el('button', 'st523-btn st523-btn--primary st523-btn--sm', '+ New Preset');
      newBtn.type = 'button';
      newBtn.addEventListener('click', () => {
        state.editingPreset = { title_en: '', title_or: '', subtitle_en: '', subtitle_or: '', badge_label: 'Starter Kit', target_url: '/study-library/', filter_section: 'notes', filter_query: '', sort_order: (presets.length + 1) * 10, status: 'published' };
        paint();
      });
      hd.appendChild(newBtn);
      listCard.appendChild(hd);

      if (!presets.length) {
        listCard.appendChild(el('div', 'st523-empty', 'No Quick Exam or School presets configured yet.'));
      } else {
        const list = el('div', 'st523-list');
        presets.forEach((p, idx) => {
          const row = el('div', 'st523-row');
          const top = el('div', 'st523-row__top');
          const b = el('div', 'st523-row__body');
          b.appendChild(el('h4', 'st523-row__title', `${p.title_en} ${p.badge_label ? '[' + p.badge_label + ']' : ''}`));
          if (p.subtitle_en) b.appendChild(el('p', 'st523-row__title-or', p.subtitle_en));
          const mp = el('div', 'st523-meta-pills');
          mp.appendChild(el('span', 'st523-pill ' + (p.status === 'published' ? 'st523-pill--ok' : 'st523-pill--warn'), p.status === 'published' ? 'Active' : 'Paused'));
          mp.appendChild(el('span', 'st523-pill', 'Order: ' + (p.sort_order || 0)));
          mp.appendChild(el('span', 'st523-pill', p.target_url || '/study-library/'));
          b.appendChild(mp);
          top.appendChild(b);

          const acts = el('div', 'st523-row__acts');
          const upB = el('button', 'st523-btn st523-btn--sm', '↑'); upB.type = 'button'; upB.disabled = idx === 0;
          upB.addEventListener('click', async () => {
            try {
              await apiPost({ action: 'save_preset', preset: { ...p, sort_order: Math.max(0, Number(p.sort_order || 10) - 15) } });
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          const dnB = el('button', 'st523-btn st523-btn--sm', '↓'); dnB.type = 'button'; dnB.disabled = idx === presets.length - 1;
          dnB.addEventListener('click', async () => {
            try {
              await apiPost({ action: 'save_preset', preset: { ...p, sort_order: Number(p.sort_order || 10) + 15 } });
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          const togB = el('button', 'st523-btn st523-btn--sm', p.status === 'published' ? 'Pause' : 'Enable'); togB.type = 'button';
          togB.addEventListener('click', async () => {
            try {
              await apiPost({ action: 'toggle_preset', id: p.id });
              showToast('Preset status updated.', 'ok');
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          const edB = el('button', 'st523-btn st523-btn--sm st523-btn--primary', 'Edit'); edB.type = 'button';
          edB.addEventListener('click', () => { state.editingPreset = { ...p }; paint(); });
          const delB = el('button', 'st523-btn st523-btn--sm st523-btn--danger', 'Delete'); delB.type = 'button';
          delB.addEventListener('click', async () => {
            if (!win.confirm(`Delete preset "${p.title_en}"?`)) return;
            try {
              await apiPost({ action: 'delete_preset', id: p.id });
              showToast('Preset deleted.', 'ok');
              state.editingPreset = null;
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          acts.append(upB, dnB, togB, edB, delB);
          row.append(top, acts);
          list.appendChild(row);
        });
        listCard.appendChild(list);
      }

      // Right pane: Preset Editor Form
      const formCard = el('section', 'st523-card st523-sticky');
      const curP = state.editingPreset || { title_en: '', title_or: '', subtitle_en: '', subtitle_or: '', badge_label: 'Starter Kit', target_url: '/study-library/', filter_section: 'notes', filter_query: '', sort_order: 10, status: 'published' };
      formCard.appendChild(el('h3', '', curP.id ? `Edit Preset #${curP.id}` : 'Create Exam / School Preset Chip'));

      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');
      const grid = el('div', 'st523-form-grid');
      function fIn(lbl, key, ph, type, full) {
        const w = el('div', 'st523-field' + (full ? ' st523-field--full' : ''));
        w.appendChild(el('label', '', lbl));
        const inp = el('input', 'st523-input');
        inp.type = type || 'text';
        inp.placeholder = ph || '';
        inp.value = curP[key] != null ? String(curP[key]) : '';
        inp.addEventListener('input', () => { curP[key] = type === 'number' ? Number(inp.value || 0) : inp.value; });
        w.appendChild(inp);
        return w;
      }
      grid.append(
        fIn('Title (English) *', 'title_en', 'e.g. OPSC OAS Starter Kit / Class 1–8 New OCF-SE Books', 'text', true),
        fIn('Title (ଓଡ଼ିଆ)', 'title_or', 'ଓଡ଼ିଆ ଶୀର୍ଷକ', 'text', true),
        fIn('Subtitle (English)', 'subtitle_en', 'Syllabus, PYQs & Odisha GK Pack', 'text', true),
        fIn('Badge Label', 'badge_label', 'Starter Kit / School Pack'),
        fIn('Sort Order', 'sort_order', '10', 'number'),
        fIn('Target URL', 'target_url', '/study-library/school/?board=scert-bse', 'text', true),
        fIn('Filter Section', 'filter_section', 'school / notes / gk / syllabus / pyqs'),
        fIn('Filter Query', 'filter_query', 'OPSC / BSE / CHSE')
      );
      const foot = el('div', 'st523-composer-foot');
      const saveP = el('button', 'st523-btn st523-btn--primary', curP.id ? '💾 Save Preset' : '+ Save New Preset');
      saveP.type = 'submit';
      foot.append(el('span', 'st523-muted', 'Powers the Starter Kits shelf on /study-library/.'), saveP);
      form.append(grid, foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await apiPost({ action: 'save_preset', preset: curP });
          showToast('Preset saved & synced live.', 'ok');
          state.editingPreset = null;
          await loadStudio(state.activeKey);
        } catch (err) { showToast(err.message, 'err'); }
      });
      formCard.appendChild(form);

      wrapGrid.append(listCard, formCard);
      return wrapGrid;
    }

    function drawTabVidyaDaan() {
      const card = el('section', 'st523-card');
      const all = state.data.vidyaDaanQueue || [];
      const shares = all.filter((x) => x.submission_type !== 'request');
      const reqs = all.filter((x) => x.submission_type === 'request');

      const hd = el('div', 'st523-modal__head');
      hd.appendChild(el('h3', '', '🤝 CSO Vidya Daan — Community Contribution & Wishlist Moderation'));
      const subBar = el('div', 'st523-group');
      const bShare = el('button', 'st523-btn st523-btn--sm' + (state.vidyaSubTab === 'share' ? ' is-active' : ''), `📤 Shared Notes Submissions (${shares.length})`);
      bShare.type = 'button'; bShare.addEventListener('click', () => { state.vidyaSubTab = 'share'; paint(); });
      const bReq = el('button', 'st523-btn st523-btn--sm' + (state.vidyaSubTab === 'request' ? ' is-active' : ''), `🙋 Student Note Requests (${reqs.length})`);
      bReq.type = 'button'; bReq.addEventListener('click', () => { state.vidyaSubTab = 'request'; paint(); });
      subBar.append(bShare, bReq);
      hd.appendChild(subBar);
      card.appendChild(hd);

      const list = state.vidyaSubTab === 'share' ? shares : reqs;
      if (!list.length) {
        card.appendChild(el('div', 'st523-empty', state.vidyaSubTab === 'share' ? 'No shared notes submissions in queue.' : 'No student note requests in queue.'));
        return card;
      }

      const stack = el('div', 'st523-list');
      list.forEach((s) => {
        const row = el('article', 'st523-row');
        const body = el('div', 'st523-row__body');
        body.appendChild(el('h4', 'st523-row__title', `#${s.id} · ${s.title_en}`));
        if (s.summary_en || s.notes_body) {
          body.appendChild(el('p', 'st523-row__title-or', (s.summary_en || s.notes_body).slice(0, 220)));
        }
        const mp = el('div', 'st523-meta-pills');
        mp.appendChild(el('span', 'st523-pill ' + (s.status === 'pending' ? 'st523-pill--warn' : s.status === 'approved' || s.status === 'fulfilled' ? 'st523-pill--ok' : 'st523-pill--err'), s.status.toUpperCase()));
        mp.appendChild(el('span', 'st523-pill st523-pill--info', pillarLabel(s.study_section || 'notes')));
        mp.appendChild(el('span', 'st523-pill', `👤 ${s.contributor_name || 'Learner'} (${s.contributor_district || 'Odisha'}) · ${s.contributor_role || 'Student'}`));
        if (s.pdf_size_bytes) {
          mp.appendChild(el('span', 'st523-pill st523-pill--ok', `📄 ${(Number(s.pdf_size_bytes) / 1048576).toFixed(2)} MB PDF`));
        }
        if (s.submission_type === 'request') {
          mp.appendChild(el('span', 'st523-pill', `👍 ${s.upvote_count || 0} Upvotes`));
        }
        if (s.published_slug) {
          mp.appendChild(el('span', 'st523-pill st523-pill--ok', `Live: /study-library/${s.published_slug}`));
        }
        body.appendChild(mp);

        const acts = el('div', 'st523-row__acts');
        if (s.pdf_r2_key) {
          const pdfA = el('a', 'st523-btn st523-btn--sm', '👁️ Preview Pending PDF ↗');
          pdfA.href = `/api/admin/study-library/submissions/${encodeURIComponent(s.id)}/pdf`;
          pdfA.target = '_blank'; pdfA.rel = 'noopener noreferrer';
          acts.appendChild(pdfA);
        }

        if (state.vidyaSubTab === 'share') {
          const crLbl = el('label', 'st523-check-inline');
          const crCb = el('input', ''); crCb.type = 'checkbox';
          crLbl.append(crCb, el('span', '', 'Copyright & Source Verified'));

          const appBtn = el('button', 'st523-btn st523-btn--sm st523-btn--ok', '✅ Approve & Publish to Library');
          appBtn.type = 'button';
          appBtn.addEventListener('click', async () => {
            if (!crCb.checked) { showToast('Check "Copyright & Source Verified" before publishing.', 'err'); return; }
            try {
              const out = await apiPost({ action: 'moderate_vidya_daan', id: s.id, modAction: 'approve_and_publish', copyright_verified: true });
              showToast(`Approved & published live at /study-library/${out.slug}!`, 'ok');
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          acts.append(crLbl, appBtn);
        } else {
          const slugSel = el('select', 'st523-select');
          slugSel.appendChild(new Option('Select Published Resource to Fulfill…', ''));
          (state.data.resources || []).forEach((r) => slugSel.appendChild(new Option(r.title_en.slice(0, 65), r.slug)));
          const fulBtn = el('button', 'st523-btn st523-btn--sm st523-btn--ok', '🔗 Link & Fulfill Request');
          fulBtn.type = 'button';
          fulBtn.addEventListener('click', async () => {
            if (!slugSel.value) { showToast('Choose a published resource to fulfill this request.', 'err'); return; }
            try {
              await apiPost({ action: 'moderate_vidya_daan', id: s.id, modAction: 'mark_request_fulfilled', published_slug: slugSel.value });
              showToast('Student request marked fulfilled & linked live!', 'ok');
              await loadStudio(state.activeKey);
            } catch (err) { showToast(err.message, 'err'); }
          });
          acts.append(slugSel, fulBtn);
        }

        const revBtn = el('button', 'st523-btn st523-btn--sm st523-btn--warn', '↩ Request Revision');
        revBtn.type = 'button';
        revBtn.addEventListener('click', async () => {
          const note = win.prompt('Revision note for contributor:', 'Please upload clearer PDF or cite official source.');
          if (note === null) return;
          try {
            await apiPost({ action: 'moderate_vidya_daan', id: s.id, modAction: 'request_revision', reviewer_note: note });
            showToast('Marked as revision requested.', 'ok');
            await loadStudio(state.activeKey);
          } catch (err) { showToast(err.message, 'err'); }
        });

        const rejBtn = el('button', 'st523-btn st523-btn--sm st523-btn--danger', '🚫 Reject Spam');
        rejBtn.type = 'button';
        rejBtn.addEventListener('click', async () => {
          if (!win.confirm('Reject this submission as spam and purge any pending R2 PDF?')) return;
          try {
            await apiPost({ action: 'moderate_vidya_daan', id: s.id, modAction: 'reject_spam' });
            showToast('Rejected & purged pending PDF.', 'ok');
            await loadStudio(state.activeKey);
          } catch (err) { showToast(err.message, 'err'); }
        });

        acts.append(revBtn, rejBtn);
        row.append(body, acts);
        stack.appendChild(row);
      });
      card.appendChild(stack);
      return card;
    }

    function drawTabPortal() {
      const cfg = state.data.portalConfig || { pillars: [], school_stages: [] };
      const grid = el('div', 'st523-grid-2');

      // Card 1: 7 Study Pillars + Vidya Daan & Portal Toggles
      const c1 = el('section', 'st523-card');
      c1.appendChild(el('h3', '', '🧭 7 Study Pillars & Vidya Daan Visibility / Order'));
      const form = el('form', '');
      form.setAttribute('data-cso-native-actions', '1');

      const pList = el('div', 'st523-list');
      (cfg.pillars || []).forEach((pl, idx) => {
        const row = el('div', 'st523-rev-item');
        const lbl = el('label', 'st523-check-inline');
        const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = pl.enabled !== false;
        cb.addEventListener('change', () => { pl.enabled = cb.checked; });
        lbl.append(cb, el('span', '', `${pl.icon || '📚'} ${pl.label_en} (${pl.href})`));
        const ordGrp = el('div', 'st523-group');
        const up = el('button', 'st523-btn st523-btn--sm', '↑'); up.type = 'button'; up.disabled = idx === 0;
        up.addEventListener('click', () => { const tmp = cfg.pillars[idx - 1]; cfg.pillars[idx - 1] = pl; cfg.pillars[idx] = tmp; paint(); });
        const dn = el('button', 'st523-btn st523-btn--sm', '↓'); dn.type = 'button'; dn.disabled = idx === cfg.pillars.length - 1;
        dn.addEventListener('click', () => { const tmp = cfg.pillars[idx + 1]; cfg.pillars[idx + 1] = pl; cfg.pillars[idx] = tmp; paint(); });
        ordGrp.append(up, dn);
        row.append(lbl, ordGrp);
        pList.appendChild(row);
      });
      form.appendChild(pList);

      form.appendChild(el('h4', '', '🏫 School Desk Nursery–12 NEP 5+3+3+4 Stage Tabs'));
      const stList = el('div', 'st523-pill-row');
      (cfg.school_stages || []).forEach((st) => {
        const l = el('label', 'st523-check-inline');
        const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = st.enabled !== false;
        cb.addEventListener('change', () => { st.enabled = cb.checked; });
        l.append(cb, el('span', '', st.label_en));
        stList.appendChild(l);
      });
      form.appendChild(stList);

      form.appendChild(el('h4', '', '✨ Portal Features & Cross-Links'));
      const featList = el('div', 'st523-pill-row');
      [
        ['show_starter_kits', 'Starter Kits Shelf'],
        ['show_featured_rail', 'Featured Study Rail'],
        ['show_school_scholarship_strip', 'School Scholarships Strip'],
        ['show_lms_quiz_crosslinks', 'Student LMS Quiz Cross-Links'],
        ['show_jobs_crosslinks', 'Jobs Cross-Links'],
        ['vidya_daan_enabled', 'CSO Vidya Daan Portal']
      ].forEach(([key, lbl]) => {
        const l = el('label', 'st523-check-inline');
        const cb = el('input', ''); cb.type = 'checkbox'; cb.checked = cfg[key] !== false;
        cb.addEventListener('change', () => { cfg[key] = cb.checked; });
        l.append(cb, el('span', '', lbl));
        featList.appendChild(l);
      });
      form.appendChild(featList);

      const foot = el('div', 'st523-composer-foot');
      const saveCfg = el('button', 'st523-btn st523-btn--primary', '💾 Save Portal Config');
      saveCfg.type = 'submit';
      const expBtn = el('button', 'st523-btn', '⬇ Export Config JSON');
      expBtn.type = 'button';
      expBtn.addEventListener('click', async () => {
        try {
          const out = await apiPost({ action: 'export_config' });
          const blob = new Blob([JSON.stringify(out, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = doc.createElement('a'); a.href = url; a.download = 'csodisha-study-portal-config.json';
          doc.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
          showToast('Exported portal config JSON.', 'ok');
        } catch (err) { showToast(err.message, 'err'); }
      });
      const impInp = el('input', 'st523-file-hidden'); impInp.type = 'file'; impInp.accept = 'application/json';
      const impBtn = el('button', 'st523-btn', '⬆ Import Config JSON'); impBtn.type = 'button';
      impBtn.addEventListener('click', () => impInp.click());
      impInp.addEventListener('change', async () => {
        const f = impInp.files && impInp.files[0]; impInp.value = '';
        if (!f) return;
        try {
          const parsed = JSON.parse(await f.text());
          await apiPost({ action: 'import_config', config: parsed.portalConfig || parsed });
          showToast('Imported Study Library portal config.', 'ok');
          await loadStudio(state.activeKey);
        } catch (err) { showToast('Invalid config JSON: ' + err.message, 'err'); }
      });
      foot.append(saveCfg, expBtn, impBtn, impInp);
      form.appendChild(foot);
      form.addEventListener('submit', async (ev) => {
        ev.preventDefault();
        try {
          await apiPost({ action: 'save_portal_config', config: cfg });
          showToast('Study Library portal configuration saved & synced.', 'ok');
          await loadStudio(state.activeKey);
        } catch (err) { showToast(err.message, 'err'); }
      });
      c1.appendChild(form);

      // Card 2: SEO Readiness Matrix, R2 Link Health & IndexNow
      const c2 = el('section', 'st523-card');
      c2.appendChild(el('h3', '', '🔍 Active 2026 SEO Matrix, R2 Link Audit & IndexNow'));
      c2.appendChild(el('p', 'st523-muted', 'Active schema enforced: Article + BreadcrumbList + ItemList JSON-LD with real dateModified. Zero retired PracticeProblem, CourseInfo, LearningVideo, or FAQPage schema.'));

      const idxBar = el('div', 'st523-group');
      const pingBtn = el('button', 'st523-btn st523-btn--primary', '🚀 Ping IndexNow for Active Study URLs');
      pingBtn.type = 'button';
      pingBtn.addEventListener('click', async () => {
        pingBtn.disabled = true;
        try {
          const out = await apiPost({ action: 'ping_indexing' });
          showToast(`IndexNow ${out.indexNow.status} for ${out.urlCount} active /study-library/ URLs!`, 'ok');
        } catch (err) { showToast(err.message, 'err'); }
        finally { pingBtn.disabled = false; }
      });
      const verBtn = el('button', 'st523-btn', '🔗 Run R2 PDF & .gov.in Audit');
      verBtn.type = 'button';
      verBtn.addEventListener('click', runVerifyLinks);
      const sm1 = el('a', 'st523-btn st523-btn--sm', '/sitemap.xml ↗'); sm1.href = '/sitemap.xml'; sm1.target = '_blank'; sm1.rel = 'noopener noreferrer';
      const sm2 = el('a', 'st523-btn st523-btn--sm', '/sitemap-study-library.xml ↗'); sm2.href = '/sitemap-study-library.xml'; sm2.target = '_blank'; sm2.rel = 'noopener noreferrer';
      const sm3 = el('a', 'st523-btn st523-btn--sm', '/feed.xml ↗'); sm3.href = '/feed.xml'; sm3.target = '_blank'; sm3.rel = 'noopener noreferrer';
      idxBar.append(pingBtn, verBtn, sm1, sm2, sm3);
      c2.appendChild(idxBar);

      const tWrap = el('div', 'st523-table-wrap');
      const tbl = el('table', 'st523-table');
      const thead = el('thead');
      const hr = el('tr');
      ['Resource', 'SEO %', 'EN+ଓଡ଼ିଆ', 'PDF / Link Health'].forEach((h) => hr.appendChild(el('th', '', h)));
      thead.appendChild(hr);
      const tbody = el('tbody');
      (state.data.resources || []).slice(0, 25).forEach((r) => {
        const tr = el('tr');
        tr.appendChild(el('td', '', r.title_en.slice(0, 56)));
        tr.appendChild(el('td', '', `${r.seoScore}%`));
        tr.appendChild(el('td', '', r.enOrParity === 'bilingual' ? '✓ Bilingual' : r.enOrParity));
        const lh = state.linkHealth[r.resource_key];
        const lTxt = lh ? (lh.hasUrl ? `${lh.ok ? '✓' : '✕'} ${lh.status || 'ERR'} (${lh.ms}ms)` : 'Web Guide') : (r.pdf_url ? 'Attached (Unchecked)' : 'Web Guide');
        tr.appendChild(el('td', '', lTxt));
        tbody.appendChild(tr);
      });
      tbl.append(thead, tbody);
      tWrap.appendChild(tbl);
      c2.appendChild(tWrap);

      grid.append(c1, c2);
      return grid;
    }

    function paint() {
      clear(wrap);
      wrap.append(drawTopBar(), drawKpiStrip(), drawTabsBar());
      if (state.tab === 'presets') wrap.appendChild(drawTabPresets());
      else if (state.tab === 'vidya_daan') {
        if (win.CSOVidyaDaanV557 && typeof win.CSOVidyaDaanV557.render === 'function') {
          const vdHost = el('div', 'st523-vd-host');
          wrap.appendChild(vdHost);
          win.CSOVidyaDaanV557.render(vdHost);
        } else {
          wrap.appendChild(drawTabVidyaDaan());
        }
      }
      else if (state.tab === 'portal') wrap.appendChild(drawTabPortal());
      else wrap.appendChild(drawTabResources());
      win.dispatchEvent(new CustomEvent('cso:studio-form-repainted', { detail: { hubSlug: 'study-library' } }));
    }

    if (win.__csoStudyDrillsListener) {
      win.removeEventListener('cso:apply-note-drills', win.__csoStudyDrillsListener);
    }
    win.__csoStudyDrillsListener = (ev) => {
      const det = (ev && ev.detail) || {};
      if (!state.draft) return;
      if (Array.isArray(det.mcqs)) state.draft.mcqs = det.mcqs;
      if (Array.isArray(det.flashcards)) state.draft.flashcards = det.flashcards;
      state.dirty = true;
    };
    win.addEventListener('cso:apply-note-drills', win.__csoStudyDrillsListener);

    paint();
    loadStudio();
  }

  win.CSOStudyStudioV523 = { render };
})(window, document);
