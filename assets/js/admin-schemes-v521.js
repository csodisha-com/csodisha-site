/**
 * Admin Studio — Schemes & Benefits Studio (schemes-v548)
 * Unified Scheme List + Promote-to-Verified-Guide Workflow, Batch $0 AI Enrichment,
 * Single-Row Mobile (390px) / Dark Mode Rich Mini-Preview, Upload Guideline PDF-to-Post,
 * Bilingual Documents/Exclusions Generators, Inline .gov.in Link Verification & Trash Bin.
 * Strict CSP · Safe DOM APIs only · X-CSO-CSRF: 1 · data-cso-native-actions="1"
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  const DOMAINS = [
    ['women-welfare', '👩 Women, Child & Social Welfare'],
    ['education-scholarships', '🎓 Education & Scholarships'],
    ['agriculture-livelihoods', '🌾 Agriculture & Farmers'],
    ['health-housing-protection', '🏥 Health, Housing & Protection'],
    ['skill-startup-msme', '🚀 Skill, Startup & MSME'],
    ['citizen-services', '🪪 Citizen Services & e-District'],
    ['central-govt', '🇮🇳 Central & National Schemes']
  ];
  const DOMAIN_LABEL = Object.fromEntries(DOMAINS);

  const AUDIENCES = [
    ['women', 'Women'],
    ['students', 'Students'],
    ['farmers', 'Farmers'],
    ['senior-pwbd', 'Seniors / PwBD'],
    ['workers', 'Workers / Artisans'],
    ['entrepreneurs', 'Entrepreneurs'],
    ['all-citizens', 'All Citizens']
  ];

  const PREREQUISITES = [
    ['npci_dbt', 'NPCI-Mapped DBT Bank'],
    ['aadhaar_ekyc', 'Aadhaar e-KYC'],
    ['nfsa_card', 'NFSA / SFSS Ration Card'],
    ['agristack_id', 'AgriStack Farmer ID'],
    ['student_otr', 'OSSP OTR & Freeship Card'],
    ['mgnrega_card', 'MGNREGA Job Card'],
    ['income_cert', 'Income / Caste / Residence Cert']
  ];
  const PREREQ_LABEL = Object.fromEntries(PREREQUISITES);
  const PREREQ_BY_LOWER = {};
  PREREQUISITES.forEach(([k, lbl]) => {
    PREREQ_BY_LOWER[k.toLowerCase()] = k;
    PREREQ_BY_LOWER[lbl.toLowerCase()] = k;
  });
  PREREQ_BY_LOWER.caste_cert = 'income_cert';

  function normalizePrereqList(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    arr.forEach((v) => {
      const s = String(v || '').trim();
      if (!s) return;
      const mapped = PREREQ_BY_LOWER[s.toLowerCase()] || s;
      if (!out.includes(mapped)) out.push(mapped);
    });
    return out;
  }

  const TOUCHPOINTS = [
    ['mo_seva_kendra', 'Mo Seva Kendra'],
    ['csc', 'CSC (Common Service Centre)'],
    ['anganwadi', 'Anganwadi Centre'],
    ['tehsil', 'Block / Tahasil Office'],
    ['college_nodal', 'Institute Nodal Officer'],
    ['gp_office', 'Gram Panchayat Office'],
    ['bank_branch', 'Bank Branch (DBT Seeding)']
  ];
  const TOUCHPOINT_LABEL = Object.fromEntries(TOUCHPOINTS);
  const TOUCH_BY_LOWER = {};
  TOUCHPOINTS.forEach(([k, lbl]) => {
    TOUCH_BY_LOWER[k.toLowerCase()] = k;
    TOUCH_BY_LOWER[lbl.toLowerCase()] = k;
  });

  function normalizeTouchpointList(arr) {
    if (!Array.isArray(arr)) return [];
    const out = [];
    arr.forEach((v) => {
      const s = String(v || '').trim();
      if (!s) return;
      const mapped = TOUCH_BY_LOWER[s.toLowerCase()] || s;
      if (!out.includes(mapped)) out.push(mapped);
    });
    return out;
  }

  const DISBURSEMENT_MODES = [
    ['dbt_bank', 'DBT to NPCI-Seeded Bank Account'],
    ['scholarship_ossp', 'OSSP / NSP Scholarship DBT'],
    ['cashless_card', 'Cashless Health / Benefit Card'],
    ['subsidy_loan', 'Subsidy / Interest Subvention'],
    ['service_certificate', 'e-District Certificate / Service']
  ];
  const DISB_LABEL = Object.fromEntries(DISBURSEMENT_MODES);

  const WINDOW_STATUSES = [
    ['open', 'Open'],
    ['always_open', 'Always Open (Year-Round)'],
    ['closing_soon', 'Closing Soon'],
    ['closed', 'Closed']
  ];
  const WINDOW_LABEL = Object.fromEntries(WINDOW_STATUSES);

  const ODISHA_HELPLINE_PRESETS = [
    ['14678', 'Subhadra 14678'],
    ['14545', 'CM Helpline 14545'],
    ['155333', 'Krushi 155333'],
    ['104', 'Health 104'],
    ['1800-345-6770', 'e-District 1800-345-6770']
  ];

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

  function makeLinkBadge(lr) {
    if (!lr) return null;
    const isOk = lr.ok !== undefined ? Boolean(lr.ok) : (lr.status >= 200 && lr.status < 400);
    const ms = lr.latencyMs ?? lr.ms ?? 0;
    const label = isOk
      ? `✓ ${lr.status} · ${ms}ms`
      : (lr.status ? `✕ Broken (HTTP ${lr.status})` : '✕ Broken');
    const pill = el('span', `sc521-pill ${isOk ? 'sc521-pill--ok' : 'sc521-pill--err'}`, label);
    if (lr.url) pill.title = lr.url;
    return pill;
  }

  function downloadCsv(filename, headers, rows) {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(u);
  }

  const state = {
    mountEl: null,
    tab: 'guides', // guides (All Schemes + Verified Guides) | catalog | portal | seo
    listScope: 'all', // all | guides | catalog | trash
    tabInitialized: false,
    queueTab: 'closingSoon7d',
    queueFilterActive: false,
    domainFilter: 'all',
    audienceFilter: 'all',
    tierFilter: 'all',
    windowFilter: 'all',
    statusFilter: 'all',
    search: '',
    catalogDomainFilter: 'all',
    catalogSearch: '',
    selectedKey: null,
    selectedRuleKey: null,
    checkedKeys: new Set(),
    linkResults: {},
    previewViewport: 'desktop',
    previewLang: 'en',
    previewTheme: 'light',
    simProfile: { age: 25, gender: 'female', income: 180000, category: 'SEBC', group: 'women', ration: 'NFSA', course: 'none' },
    batchEnriching: false,
    pdfExtracting: false,
    generatingPairs: '',
    pendingExtracted: null,
    dirty: false,
    data: null,
    error: '',
    toast: '',
    toastKind: 'ok'
  };

  function guardDirty(nextFn) {
    if (state.dirty && !window.confirm('You have unsaved edits in the composer. Discard them?')) return;
    state.dirty = false;
    nextFn();
  }

  async function loadStudio() {
    state.error = '';
    try {
      const k = state.tab === 'catalog' ? state.selectedRuleKey : state.selectedKey;
      const qs = k && !k.startsWith('__new') ? `?schemeKey=${encodeURIComponent(k)}` : '';
      const r = await fetch(`/api/admin/schemes-studio${qs}`, { credentials: 'same-origin' });
      if (!r.ok) {
        state.error = `Schemes Studio API returned HTTP ${r.status}.`;
      } else {
        const d = await r.json();
        if (d && d.ok) {
          state.data = d;
          state.dirty = false;
          if (window.CSOStudio && typeof window.CSOStudio.setSchemesCount === 'function' && d.kpis) {
            window.CSOStudio.setSchemesCount(Number(d.kpis.totalSchemes || 0));
          }
          // v548: Default to unified All Schemes view so all 15 directory schemes & verified guides appear immediately
          if (!state.tabInitialized) {
            state.tabInitialized = true;
            state.listScope = 'all';
          }
          if (!state.selectedKey && d.guides && d.guides.length) state.selectedKey = d.guides[0].scheme_key;
          if (!state.selectedRuleKey && d.catalogRules && d.catalogRules.length) state.selectedRuleKey = d.catalogRules[0].scheme_key;
        } else {
          state.error = (d && d.error) || 'Failed to load Schemes Studio.';
        }
      }
    } catch {
      state.error = 'Network error contacting /api/admin/schemes-studio.';
    }
    render();
  }

  async function postStudio(payload, okMsg) {
    try {
      const r = await fetch('/api/admin/schemes-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json', 'X-CSO-CSRF': '1' },
        body: JSON.stringify(payload)
      });
      const res = await r.json().catch(() => ({}));
      if (r.ok && res.ok !== false) {
        if (payload.action === 'verify_links' && res.results) {
          state.linkResults = res.results;
          state.toastKind = 'ok';
          state.toast = `Verified ${res.checked || 0} official .gov.in & PDF links (${res.okCount ?? 0} OK · ${res.brokenCount ?? 0} Broken).`;
          render();
          return res;
        }
        if (payload.action === 'batch_enrich_schemes' || payload.action === 'enrich_scheme') {
          state.batchEnriching = false;
          state.toastKind = 'ok';
          state.toast = `✦ Enriched ${res.enrichedCount || 0} of ${res.totalScanned || 0} schemes via ${res.provider || '$0 AI'} & synced live.`;
          await loadStudio();
          return res;
        }
        if (payload.action === 'promote_to_verified_guide') {
          state.tab = 'guides';
          state.listScope = 'all';
          if (res.scheme_key) state.selectedKey = res.scheme_key;
          state.toastKind = 'ok';
          state.toast = `★ Promoted to Verified Guide (/schemes/${res.slug || ''}) via ${res.provider || '$0 AI'} & synced live.`;
          await loadStudio();
          return res;
        }
        if (payload.action === 'generate_docs_exclusions') {
          return res;
        }
        if (payload.action === 'empty_trash') {
          state.toastKind = 'ok';
          state.toast = `Emptied Trash Bin (${res.purged || 0} items permanently removed).`;
          await loadStudio();
          return res;
        }
        if (payload.action === 'ping_indexing') {
          state.toastKind = 'ok';
          state.toast = `IndexNow ${res.indexNow?.status || 'queued'} for ${res.indexNow?.count || 0} /schemes/ URLs.`;
          render();
          return res;
        }
        if (payload.action === 'export_config' && res.portalConfig) {
          const blob = new Blob([JSON.stringify(res.portalConfig, null, 2)], { type: 'application/json' });
          const u = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = u;
          a.download = 'cso-schemes-portal-config.json';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(u);
          state.toastKind = 'ok';
          state.toast = 'Exported Schemes Portal config JSON.';
          render();
          return res;
        }
        if (res.scheme_key) {
          if (res.scheme_key.startsWith('rule:')) state.selectedRuleKey = res.scheme_key;
          else state.selectedKey = res.scheme_key;
        }
        state.pendingExtracted = null;
        state.checkedKeys.clear();
        state.dirty = false;
        state.toastKind = 'ok';
        state.toast = okMsg || 'Saved & synced live to /schemes/.';
        await loadStudio();
        return res;
      } else {
        state.batchEnriching = false;
        state.toastKind = 'err';
        state.toast = `Action failed (HTTP ${r.status}${res.error ? ': ' + res.error : ''}).`;
        render();
        return null;
      }
    } catch {
      state.batchEnriching = false;
      state.toastKind = 'err';
      state.toast = 'Network error saving to D1.';
      render();
      return null;
    }
  }

  async function uploadGuidelinePdfToPost(file) {
    if (!file) return;
    state.pdfExtracting = true;
    state.toastKind = 'ok';
    state.toast = `Uploading "${file.name}" to Cloudflare R2 & extracting bilingual scheme fields via $0 AI…`;
    render();
    try {
      const fd = new FormData();
      fd.append('action', 'pdf_to_post');
      fd.append('file', file);
      const r = await fetch('/api/admin/schemes-studio', {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'X-CSO-CSRF': '1' },
        body: fd
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok || !res.ok || !res.extracted) {
        throw new Error((res && res.error) || `HTTP ${r.status}`);
      }
      state.pendingExtracted = res.extracted;
      state.tab = 'guides';
      state.selectedKey = '__new_guide__';
      state.dirty = true;
      state.toastKind = 'ok';
      state.toast = `📄 Extracted "${res.extracted.title_en}" via ${res.provider || '$0 AI'} & attached R2 PDF (${res.guideline_pdf_url || 'uploaded'}). Review & Save!`;
    } catch (err) {
      state.toastKind = 'err';
      state.toast = `PDF-to-Post failed: ${err && err.message ? err.message : 'Unable to process PDF.'}`;
    } finally {
      state.pdfExtracting = false;
      render();
    }
  }

  function copyBroadcast(item) {
    const url = item.slug ? `https://csodisha.com/schemes/${encodeURIComponent(item.slug)}` : 'https://csodisha.com/schemes/';
    const txt = [
      `🏛️ ${item.title_en}`,
      item.title_or ? `🇮🇳 ${item.title_or}` : '',
      item.benefit_headline ? `💰 Benefit: ${item.benefit_headline}` : '',
      item.fresh_deadline ? `📅 Deadline: ${item.fresh_deadline}` : '',
      item.official_apply_url ? `🌐 Official Portal: ${item.official_apply_url}` : '',
      item.helpline_number ? `☎️ Helpline: ${item.helpline_number}` : '',
      `🔗 Eligibility & Docs Guide: ${url}`,
      '⚠️ Note: Official Govt scheme applications are FREE. Do not pay middlemen or share OTP.'
    ].filter(Boolean).join('\n');
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(() => {
        state.toastKind = 'ok';
        state.toast = 'Copied EN + ଓଡ଼ିଆ Welfare Alert (with Free-Application Disclaimer)!';
        render();
      }).catch(() => {});
    }
  }

  function makeField(label, type, val, options, full) {
    const f = el('div', `sc521-field${full ? ' sc521-field--full' : ''}`);
    f.appendChild(el('label', '', label));
    let inp;
    if (options) {
      inp = el('select', 'sc521-input');
      options.forEach(([v, l]) => {
        const o = document.createElement('option');
        o.value = v;
        o.textContent = l;
        if (String(v) === String(val ?? '')) o.selected = true;
        inp.appendChild(o);
      });
    } else if (type === 'textarea') {
      inp = el('textarea', 'sc521-textarea');
      inp.value = val || '';
    } else {
      inp = el('input', 'sc521-input');
      inp.type = type || 'text';
      inp.value = val || '';
    }
    inp.addEventListener('input', () => { state.dirty = true; });
    inp.addEventListener('change', () => { state.dirty = true; });
    f.appendChild(inp);
    return { f, inp };
  }

  function renderTrashList(list, d) {
    const trashed = d.trashedItems || [];
    const head = el('div', 'sc521-box__head');
    head.appendChild(el('strong', 'sc521-subhead', `Trash Bin (${trashed.length}) — Restore to Draft or Empty Permanently`));
    if (trashed.length) {
      const emptyBtn = el('button', 'sc521-btn sc521-btn--danger sc521-btn--sm', `Empty Trash (${trashed.length})`);
      emptyBtn.type = 'button';
      emptyBtn.addEventListener('click', () => {
        if (window.confirm(`Permanently delete all ${trashed.length} trashed schemes? This cannot be undone.`)) {
          postStudio({ action: 'empty_trash' });
        }
      });
      head.appendChild(emptyBtn);
    }
    list.appendChild(head);

    if (!trashed.length) {
      list.appendChild(el('div', 'sc521-empty', 'Trash Bin is empty.'));
      return;
    }

    trashed.forEach((it) => {
      const row = el('div', 'sc521-row');
      const main = el('div', 'sc521-row__main');
      main.appendChild(el('div', 'sc521-row__title', it.title_en));
      const meta = el('div', 'sc521-row__meta');
      meta.append(
        el('span', 'sc521-pill', it.item_kind === 'guide' ? 'Verified Guide' : 'Directory Catalog'),
        el('span', 'sc521-pill', DOMAIN_LABEL[it.welfare_domain] || it.welfare_domain)
      );
      main.appendChild(meta);
      const acts = el('div', 'sc521-group');
      const resBtn = el('button', 'sc521-btn sc521-btn--ok', 'Restore to Draft');
      resBtn.type = 'button';
      resBtn.addEventListener('click', () => postStudio({ action: 'restore_item', scheme_key: it.scheme_key }, 'Restored scheme to Draft.'));
      const delBtn = el('button', 'sc521-btn sc521-btn--danger', 'Delete Permanently');
      delBtn.type = 'button';
      delBtn.addEventListener('click', () => {
        if (window.confirm(`Permanently delete "${it.title_en}"?`)) {
          postStudio({ action: 'delete_permanent', scheme_key: it.scheme_key }, 'Deleted permanently.');
        }
      });
      acts.append(resBtn, delBtn);
      row.append(main, acts);
      list.appendChild(row);
    });
  }

  function renderGuidesTab(wrap, d) {
    // Urgent Windows & Verification Strip (wires immediate filtering on click)
    const qCard = el('section', 'sc521-card');
    const qTabs = el('div', 'sc521-group');
    qTabs.appendChild(el('strong', '', 'Urgent Windows & Verification:'));
    [
      ['closingSoon7d', `Closing Soon <=7d (${d.queues.closingSoon7d.length})`],
      ['needsVerification60d', `Needs Verification >60d (${d.queues.needsVerification60d.length})`],
      ['openScholarships', `Open Scholarships (${d.queues.openScholarships.length})`],
      ['recentInstallments', `Recent Installments (${d.queues.recentInstallments.length})`]
    ].forEach(([k, lbl]) => {
      const isActive = state.queueTab === k && state.queueFilterActive;
      const b = el('button', `sc521-btn${isActive ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => {
        if (state.queueTab === k && state.queueFilterActive) {
          state.queueFilterActive = false;
        } else {
          state.queueTab = k;
          state.queueFilterActive = true;
          if (state.listScope === 'trash') state.listScope = 'all';
          if (state.statusFilter === 'trash') state.statusFilter = 'all';
        }
        render();
      });
      qTabs.appendChild(b);
    });
    if (state.queueFilterActive) {
      const clr = el('button', 'sc521-btn sc521-btn--sm', '✕ Clear Queue Filter');
      clr.type = 'button';
      clr.addEventListener('click', () => { state.queueFilterActive = false; render(); });
      qTabs.appendChild(clr);
    }
    qCard.appendChild(qTabs);

    const qRows = (d.queues[state.queueTab] || []).slice(0, 5);
    if (qRows.length && (state.queueFilterActive || state.queueTab === 'closingSoon7d')) {
      const ql = el('div', 'sc521-list');
      qRows.forEach((it) => {
        const row = el('div', 'sc521-row');
        if (state.queueTab === 'recentInstallments') {
          row.appendChild(el('div', 'sc521-row__title', `${it.cycle_label} (${it.scheme_key})`));
          row.appendChild(el('div', 'sc521-row__meta', `${it.release_date || ''} · ${it.amount_note || ''} · ${it.beneficiaries_note || ''}`));
        } else {
          const m = el('div', 'sc521-row__main');
          m.appendChild(el('div', 'sc521-row__title', it.title_en));
          m.appendChild(el('div', 'sc521-row__meta', `Deadline: ${it.fresh_deadline || 'Always Open'} · Verified: ${it.last_verified_at || 'Pending'}`));
          const acts = el('div', 'sc521-group');
          const ext = el('button', 'sc521-btn sc521-btn--sm', '+7d Extend');
          ext.type = 'button';
          ext.addEventListener('click', () => postStudio({ action: 'extend_window', scheme_key: it.scheme_key }, 'Extended window +7d.'));
          const ver = el('button', 'sc521-btn sc521-btn--sm', 'Mark Verified Today');
          ver.type = 'button';
          ver.addEventListener('click', () => postStudio({ action: 'extend_window', scheme_key: it.scheme_key, mode: 'mark_verified_today' }, 'Marked verified today.'));
          const ed = el('button', 'sc521-btn sc521-btn--sm', 'Edit');
          ed.type = 'button';
          ed.addEventListener('click', () => guardDirty(() => {
            if (it.scheme_key.startsWith('rule:')) { state.tab = 'catalog'; state.selectedRuleKey = it.scheme_key; }
            else { state.selectedKey = it.scheme_key; }
            loadStudio();
          }));
          acts.append(ext, ver, ed);
          row.append(m, acts);
        }
        ql.appendChild(row);
      });
      qCard.appendChild(ql);
    }
    wrap.appendChild(qCard);

    // Split-Screen Master-Detail
    const split = el('div', 'sc521-split');
    const left = el('div', 'sc521-card');

    // Unified Scope & Trash Bin Filter Pills
    const scopeBar = el('div', 'sc521-scope-bar');
    const scopeBtns = el('div', 'sc521-group');
    [
      ['all', `All Schemes (${d.kpis.totalSchemes})`],
      ['guides', `Verified Guides (${d.kpis.totalGuides ?? d.guides.length})`],
      ['catalog', `Directory Catalog (${d.kpis.totalCatalogRules ?? d.catalogRules.length})`],
      ['trash', `Trash Bin (${d.kpis.trashCount})`]
    ].forEach(([sk, slbl]) => {
      const isAct = (state.listScope === sk) || (sk === 'trash' && state.statusFilter === 'trash');
      const b = el('button', `sc521-btn sc521-btn--sm${isAct ? ' is-active' : ''}${sk === 'trash' && d.kpis.trashCount > 0 && !isAct ? ' sc521-btn--danger' : ''}`, slbl);
      b.type = 'button';
      b.addEventListener('click', () => {
        state.listScope = sk;
        state.statusFilter = sk === 'trash' ? 'trash' : (state.statusFilter === 'trash' ? 'all' : state.statusFilter);
        render();
      });
      scopeBtns.appendChild(b);
    });
    scopeBar.appendChild(scopeBtns);
    left.appendChild(scopeBar);

    const fGrid = el('div', 'sc521-filters');
    const domSel = el('select', 'sc521-input');
    [['all', 'All 8 Welfare Domains'], ...DOMAINS].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.domainFilter) o.selected = true;
      domSel.appendChild(o);
    });
    domSel.addEventListener('change', () => { state.domainFilter = domSel.value; render(); });

    const audSel = el('select', 'sc521-input');
    [['all', 'All Audiences'], ...AUDIENCES].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.audienceFilter) o.selected = true;
      audSel.appendChild(o);
    });
    audSel.addEventListener('change', () => { state.audienceFilter = audSel.value; render(); });

    const tierSel = el('select', 'sc521-input');
    [['all', 'All Tiers'], ['state', 'Odisha State'], ['central', 'Central Govt'], ['joint', 'Joint State+Central']].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.tierFilter) o.selected = true;
      tierSel.appendChild(o);
    });
    tierSel.addEventListener('change', () => { state.tierFilter = tierSel.value; render(); });

    const winSel = el('select', 'sc521-input');
    [['all', 'All Windows'], ...WINDOW_STATUSES].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.windowFilter) o.selected = true;
      winSel.appendChild(o);
    });
    winSel.addEventListener('change', () => { state.windowFilter = winSel.value; render(); });

    const stSel = el('select', 'sc521-input');
    [['all', 'All Status'], ['live', 'Live'], ['draft', 'Draft'], ['scheduled', 'Scheduled'], ['missing_or', 'Missing ଓଡ଼ିଆ'], ['trash', `Trash Bin (${d.kpis.trashCount})`]].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.statusFilter) o.selected = true;
      stSel.appendChild(o);
    });
    stSel.addEventListener('change', () => {
      state.statusFilter = stSel.value;
      if (stSel.value === 'trash') state.listScope = 'trash';
      else if (state.listScope === 'trash') state.listScope = 'all';
      render();
    });

    const qIn = el('input', 'sc521-input');
    qIn.type = 'search';
    qIn.placeholder = 'Search EN / ଓଡ଼ିଆ scheme, helpline...';
    qIn.value = state.search;
    qIn.addEventListener('input', () => { state.search = qIn.value.trim().toLowerCase(); render(); });

    fGrid.append(domSel, audSel, tierSel, winSel, stSel, qIn);
    left.appendChild(fGrid);

    const allCombined = [...(d.guides || []), ...(d.catalogRules || [])];

    if (state.checkedKeys.size > 0 && state.statusFilter !== 'trash' && state.listScope !== 'trash') {
      const bulk = el('div', 'sc521-group');
      const keys = Array.from(state.checkedKeys);
      [['publish', 'Publish'], ['draft', 'Draft'], ['mark_verified', 'Mark Verified Today'], ['pin_flagship', 'Pin to Flagship'], ['trash', 'Trash']].forEach(([op, lbl]) => {
        const b = el('button', `sc521-btn sc521-btn--sm${op === 'trash' ? ' sc521-btn--danger' : ''}`, `${lbl} (${keys.length})`);
        b.type = 'button';
        b.addEventListener('click', () => postStudio({ action: 'bulk_action', scheme_keys: keys, op }, `Applied bulk ${op}.`));
        bulk.appendChild(b);
      });
      const csvBtn = el('button', 'sc521-btn sc521-btn--sm', 'Export CSV');
      csvBtn.type = 'button';
      csvBtn.addEventListener('click', () => {
        const sel = allCombined.filter((x) => state.checkedKeys.has(x.scheme_key));
        downloadCsv('cso-schemes-export.csv', ['Key', 'Kind', 'Title EN', 'Title OR', 'Domain', 'Tier', 'Benefit', 'Deadline', 'Status', 'SEO %'], sel.map((x) => [x.scheme_key, x.item_kind, x.title_en, x.title_or, x.welfare_domain, x.govt_tier, x.benefit_headline, x.fresh_deadline, x.status, x.seoScore]));
      });
      bulk.appendChild(csvBtn);
      left.appendChild(bulk);
    }

    const list = el('div', 'sc521-list');
    if (state.statusFilter === 'trash' || state.listScope === 'trash') {
      renderTrashList(list, d);
    } else {
      const nowIso = new Date().toISOString();
      let pool = state.listScope === 'guides'
        ? (d.guides || [])
        : (state.listScope === 'catalog' ? (d.catalogRules || []) : allCombined);

      if (state.queueFilterActive && state.queueTab !== 'recentInstallments') {
        const qSet = new Set((d.queues[state.queueTab] || []).map((x) => x.scheme_key));
        pool = pool.filter((it) => qSet.has(it.scheme_key));
      }

      const filtered = pool.filter((it) => {
        if (state.domainFilter !== 'all' && it.welfare_domain !== state.domainFilter) return false;
        if (state.audienceFilter !== 'all' && !(it.audience_tags || []).includes(state.audienceFilter) && it.beneficiary_group !== state.audienceFilter) return false;
        if (state.tierFilter !== 'all' && it.govt_tier !== state.tierFilter) return false;
        if (state.windowFilter !== 'all' && it.window_status !== state.windowFilter) return false;
        if (state.statusFilter === 'live' && it.status !== 'published') return false;
        if (state.statusFilter === 'draft' && it.status === 'published') return false;
        if (state.statusFilter === 'scheduled' && !(it.publish_at && it.publish_at > nowIso)) return false;
        if (state.statusFilter === 'missing_or' && String(it.title_or || '').trim()) return false;
        if (state.search && !`${it.title_en} ${it.title_or} ${it.benefit_headline} ${it.helpline_number}`.toLowerCase().includes(state.search)) return false;
        return true;
      });

      if (!filtered.length) {
        if (state.listScope === 'guides' && !(d.guides || []).length && (d.catalogRules || []).length) {
          const callout = el('div', 'sc521-callout');
          callout.appendChild(el('span', '', `0 Verified Scheme Guides published yet — ${d.catalogRules.length} Odisha Directory Catalog schemes are ready to promote.`));
          const showAllBtn = el('button', 'sc521-btn sc521-btn--primary sc521-btn--sm', `Show All ${d.catalogRules.length} Directory Schemes`);
          showAllBtn.type = 'button';
          showAllBtn.addEventListener('click', () => { state.listScope = 'all'; render(); });
          callout.appendChild(showAllBtn);
          list.appendChild(callout);
        } else {
          list.appendChild(el('div', 'sc521-empty', 'No schemes match this filter.'));
        }
      } else {
        filtered.forEach((it) => {
          const isGuide = it.item_kind === 'guide';
          const isSelected = isGuide ? state.selectedKey === it.scheme_key : state.selectedRuleKey === it.scheme_key;
          const row = el('div', `sc521-row${isSelected ? ' is-selected' : ''}`);
          const chk = document.createElement('input');
          chk.type = 'checkbox';
          chk.checked = state.checkedKeys.has(it.scheme_key);
          chk.addEventListener('change', () => {
            if (chk.checked) state.checkedKeys.add(it.scheme_key);
            else state.checkedKeys.delete(it.scheme_key);
            render();
          });

          const main = el('div', 'sc521-row__main');
          main.appendChild(el('div', 'sc521-row__title', `${it.is_pinned ? '📌 ' : ''}${it.is_flagship ? '⭐ ' : ''}${it.title_en}`));
          if (it.title_or) main.appendChild(el('div', 'sc521-row__or', it.title_or));
          const meta = el('div', 'sc521-row__meta');
          meta.append(
            el('span', `sc521-pill ${isGuide ? 'sc521-pill--ok' : ''}`, isGuide ? 'Verified Guide' : 'Directory Catalog'),
            el('span', 'sc521-pill', DOMAIN_LABEL[it.welfare_domain] || it.welfare_domain),
            el('span', 'sc521-pill', String(it.govt_tier || 'state').toUpperCase()),
            el('span', 'sc521-pill', it.benefit_headline ? it.benefit_headline.slice(0, 32) : 'Welfare Benefit'),
            el('span', 'sc521-pill', it.fresh_deadline ? `Due ${it.fresh_deadline}` : 'Always Open'),
            el('span', `sc521-pill ${it.enOrParity ? 'sc521-pill--ok' : 'sc521-pill--warn'}`, it.enOrParity ? 'EN+ଓଡ଼ିଆ' : 'EN only'),
            el('span', `sc521-pill ${it.seoScore >= 70 ? 'sc521-pill--ok' : 'sc521-pill--warn'}`, `SEO ${it.seoScore}%`)
          );
          if (isGuide) {
            meta.appendChild(el('span', 'sc521-pill', `${it.views || 0}v · ${it.applyClicks || 0}a`));
          }
          const lb = makeLinkBadge(state.linkResults[it.scheme_key]);
          if (lb) meta.appendChild(lb);
          main.appendChild(meta);

          const acts = el('div', 'sc521-group');
          const onOff = el('button', `sc521-btn sc521-btn--sm${it.status === 'published' ? ' sc521-btn--primary' : ''}`, it.status === 'published' ? 'ON' : 'OFF');
          onOff.type = 'button';
          onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', scheme_key: it.scheme_key }, 'Toggled live visibility.'));

          if (isGuide) {
            const pin = el('button', 'sc521-btn sc521-btn--sm', it.is_pinned ? 'Unpin' : 'Pin');
            pin.type = 'button';
            pin.addEventListener('click', () => postStudio({ action: 'toggle_pin', scheme_key: it.scheme_key }, 'Toggled pin.'));
            const star = el('button', `sc521-btn sc521-btn--sm${it.is_flagship ? ' sc521-btn--primary' : ''}`, it.is_flagship ? '★ Flagship' : '☆ Flagship');
            star.type = 'button';
            star.addEventListener('click', () => postStudio({ action: 'toggle_flagship', scheme_key: it.scheme_key }, 'Toggled Homepage Flagship Schemes rail.'));
            const ed = el('button', 'sc521-btn sc521-btn--sm', 'Edit');
            ed.type = 'button';
            ed.addEventListener('click', () => guardDirty(() => { state.pendingExtracted = null; state.selectedKey = it.scheme_key; loadStudio(); }));
            const bc = el('button', 'sc521-btn sc521-btn--sm', 'Broadcast');
            bc.type = 'button';
            bc.addEventListener('click', () => copyBroadcast(it));
            const dup = el('button', 'sc521-btn sc521-btn--sm', 'Duplicate');
            dup.type = 'button';
            dup.addEventListener('click', () => postStudio({ action: 'duplicate_item', scheme_key: it.scheme_key }, 'Duplicated as draft.'));
            const tr = el('button', 'sc521-btn sc521-btn--sm sc521-btn--danger', 'Trash');
            tr.type = 'button';
            tr.addEventListener('click', () => postStudio({ action: 'trash_item', scheme_key: it.scheme_key }, 'Moved to Trash.'));
            acts.append(onOff, pin, star, ed, bc, dup, tr);
          } else {
            const prom = el('button', 'sc521-btn sc521-btn--sm sc521-btn--ok', it.hasVerifiedGuide ? '★ Re-Sync Guide' : '★ Promote to Guide');
            prom.type = 'button';
            prom.addEventListener('click', () => postStudio({ action: 'promote_to_verified_guide', scheme_key: it.scheme_key }));
            const ed = el('button', 'sc521-btn sc521-btn--sm', 'Edit Rule');
            ed.type = 'button';
            ed.addEventListener('click', () => guardDirty(() => { state.tab = 'catalog'; state.selectedRuleKey = it.scheme_key; loadStudio(); }));
            const tr = el('button', 'sc521-btn sc521-btn--sm sc521-btn--danger', 'Trash');
            tr.type = 'button';
            tr.addEventListener('click', () => postStudio({ action: 'trash_item', scheme_key: it.scheme_key }, 'Moved catalog entry to Trash.'));
            acts.append(onOff, prom, ed, tr);
          }

          row.append(chk, main, acts);
          list.appendChild(row);
        });
      }
    }
    left.appendChild(list);
    split.appendChild(left);

    // Right Pane: Sticky Scheme Composer + Single-Row Rich Live Mini-Preview
    const right = el('div', 'sc521-card sc521-sticky');
    const extractedSeed = state.selectedKey === '__new_guide__' ? state.pendingExtracted : null;
    const active = (state.selectedKey !== '__new_guide__' && d.guides.find((x) => x.scheme_key === state.selectedKey)) || {
      scheme_key: '', id: '', slug: '',
      title_en: extractedSeed?.title_en || '',
      title_or: extractedSeed?.title_or || '',
      summary_en: extractedSeed?.summary_en || '',
      summary_or: extractedSeed?.summary_or || '',
      article_body_en: extractedSeed?.article_body_en || '',
      article_body_or: extractedSeed?.article_body_or || '',
      welfare_domain: extractedSeed?.welfare_domain || 'women-welfare',
      govt_tier: extractedSeed?.govt_tier || 'state',
      audience_tags: ['all-citizens'],
      benefit_headline: extractedSeed?.benefit_headline || '',
      disbursement_mode: extractedSeed?.disbursement_mode || 'dbt_bank',
      academic_year: 'AY 2026–27',
      window_status: 'open',
      fresh_deadline: extractedSeed?.fresh_deadline || '',
      renewal_deadline: '',
      next_installment_label: '',
      last_verified_at: d.todayIst || new Date().toISOString().slice(0, 10),
      official_apply_url: extractedSeed?.official_apply_url || '',
      status_check_url: extractedSeed?.status_check_url || '',
      guideline_pdf_url: extractedSeed?.guideline_pdf_url || '',
      helpline_number: extractedSeed?.helpline_number || '',
      offline_touchpoints: extractedSeed?.offline_touchpoints || [],
      prerequisites: extractedSeed?.prerequisites || [],
      documents_en_or: extractedSeed?.documents_en_or || [],
      exclusions_en_or: extractedSeed?.exclusions_en_or || [],
      installment_logs: [],
      is_flagship: 0,
      is_pinned: 0,
      status: 'published',
      seoScore: 0
    };

    // v548: Single-Row Mini-Preview Header (Desktop / Mobile (390px) + EN / ଓଡ଼ିଆ + Light / Dark Mode)
    const pHead = el('div', 'sc521-prev-head');
    const pHeadTitle = el('div', 'sc521-prev-head__title');
    pHeadTitle.appendChild(el('strong', '', active.id ? 'Edit Verified Scheme Guide' : 'New Verified Scheme Guide'));
    pHeadTitle.appendChild(el('span', `sc521-pill ${(active.seoScore || 0) >= 70 ? 'sc521-pill--ok' : 'sc521-pill--warn'}`, `GovService SEO ${active.seoScore || 0}%`));

    const pControls = el('div', 'sc521-prev-controls');
    const vBtn = el('button', `sc521-btn${state.previewViewport === 'mobile' ? ' is-active' : ''}`, state.previewViewport === 'mobile' ? 'Mobile (390px)' : 'Desktop');
    vBtn.type = 'button';
    vBtn.title = 'Toggle Desktop / Mobile (390px) Mini-Preview';
    vBtn.addEventListener('click', () => { state.previewViewport = state.previewViewport === 'mobile' ? 'desktop' : 'mobile'; render(); });

    const lBtn = el('button', `sc521-btn${state.previewLang === 'or' ? ' is-active' : ''}`, state.previewLang === 'or' ? 'ଓଡ଼ିଆ' : 'EN');
    lBtn.type = 'button';
    lBtn.title = 'Toggle EN / ଓଡ଼ିଆ Preview Language';
    lBtn.addEventListener('click', () => { state.previewLang = state.previewLang === 'or' ? 'en' : 'or'; render(); });

    const tBtn = el('button', `sc521-btn${state.previewTheme === 'dark' ? ' is-active' : ''}`, state.previewTheme === 'dark' ? 'Dark Mode' : 'Light Mode');
    tBtn.type = 'button';
    tBtn.title = 'Toggle Light / Dark Mode Preview';
    tBtn.addEventListener('click', () => { state.previewTheme = state.previewTheme === 'dark' ? 'light' : 'dark'; render(); });

    pControls.append(vBtn, lBtn, tBtn);
    pHead.append(pHeadTitle, pControls);
    right.appendChild(pHead);

    // Responsive Rich Mini-Preview Card
    const prev = el('div', `sc521-preview${state.previewTheme === 'dark' ? ' is-dark' : ''}${state.previewViewport === 'mobile' ? ' is-mobile' : ''}`);
    const prevTop = el('div', 'sc521-row__meta');
    const prevTitle = el('div', 'sc521-row__title');
    const prevSum = el('div', 'sc521-row__or');
    const prevKv = el('div', 'sc521-preview__kv');
    const prevPrereq = el('div', 'sc521-row__meta');
    const prevMeta = el('div', 'sc521-row__meta');
    const prevBtns = el('div', 'sc521-group');
    prev.append(prevTop, prevTitle, prevSum, prevKv, prevPrereq, prevMeta, prevBtns);
    right.appendChild(prev);

    const form = el('form', 'sc521-form');
    form.setAttribute('data-cso-native-actions', '1');

    const fTitleEn = makeField('Scheme Title (EN) *', 'text', active.title_en, null, true);
    const fTitleOr = makeField('Scheme Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const fSumEn = makeField('Summary (EN)', 'textarea', active.summary_en, null, true);
    const fSumOr = makeField('Summary (ଓଡ଼ିଆ)', 'textarea', active.summary_or, null, true);
    const fDomain = makeField('8 Welfare Domains', 'select', active.welfare_domain || 'women-welfare', DOMAINS);
    const fTier = makeField('Govt Tier', 'select', active.govt_tier || 'state', [['state', 'Odisha State'], ['central', 'Central Govt'], ['joint', 'Joint State + Central']]);
    const fBenefit = makeField('Benefit Headline (e.g. ₹10,000/yr DBT)', 'text', active.benefit_headline, null, true);
    const fDisb = makeField('Disbursement Mode', 'select', active.disbursement_mode || 'dbt_bank', DISBURSEMENT_MODES);
    const fAcYear = makeField('Academic / Financial Year', 'text', active.academic_year || 'AY 2026–27');
    const fWin = makeField('Application Window Status', 'select', active.window_status || 'open', WINDOW_STATUSES);
    const fFresh = makeField('Fresh Application Deadline', 'date', active.fresh_deadline || '');
    const fRenew = makeField('Renewal Deadline', 'date', active.renewal_deadline || '');
    const fStatus = makeField('Publish Status', 'select', active.status || 'published', [['published', 'Published (Live)'], ['draft', 'Draft']]);
    const fApplyUrl = makeField('Official Apply Portal URL (.gov.in)', 'text', active.official_apply_url || '', null, true);
    const fStatusUrl = makeField('Status-Check / Beneficiary List URL', 'text', active.status_check_url || '', null, true);
    const fHelpline = makeField('Official Helpline (e.g. 14678, 155333)', 'text', active.helpline_number || '');
    const fVerified = makeField('Last Verified Date', 'date', active.last_verified_at || '');

    // v548: Odisha Official Helpline Quick-Preset Chips
    const helplinePresets = el('div', 'sc521-presets');
    ODISHA_HELPLINE_PRESETS.forEach(([num, lbl]) => {
      const chip = el('button', 'sc521-preset-chip', lbl);
      chip.type = 'button';
      chip.addEventListener('click', () => {
        fHelpline.inp.value = num;
        state.dirty = true;
        syncPreview();
      });
      helplinePresets.appendChild(chip);
    });
    fHelpline.f.appendChild(helplinePresets);

    // Direct R2 Guideline PDF Upload
    const fPdfWrap = el('div', 'sc521-field sc521-field--full');
    fPdfWrap.appendChild(el('label', '', 'Official Guideline / Gazette PDF URL (Cloudflare R2)'));
    const pdfRow = el('div', 'sc521-pdf-row');
    const pdfInp = el('input', 'sc521-input');
    pdfInp.type = 'text';
    pdfInp.placeholder = 'https://... or upload official PDF to R2 (/files/...)';
    pdfInp.value = active.guideline_pdf_url || '';
    const pdfFileInp = el('input', 'sc521-file-hidden');
    pdfFileInp.type = 'file';
    pdfFileInp.accept = 'application/pdf,.pdf';
    const pdfBtn = el('button', 'sc521-btn sc521-btn--primary', '⬆ Upload Official Guideline PDF to R2');
    pdfBtn.type = 'button';
    const pdfOpen = el('a', 'sc521-btn', 'Open PDF ↗');
    pdfOpen.target = '_blank';
    pdfOpen.rel = 'noopener noreferrer';
    const pdfStatus = el('div', 'sc521-pdf-status');

    function syncPdfOpen() {
      const u = pdfInp.value.trim();
      if (u) { pdfOpen.href = u; pdfOpen.classList.remove('is-hidden'); }
      else { pdfOpen.removeAttribute('href'); pdfOpen.classList.add('is-hidden'); }
      syncPreview();
    }
    pdfInp.addEventListener('input', () => { state.dirty = true; syncPdfOpen(); });
    pdfBtn.addEventListener('click', () => pdfFileInp.click());
    pdfFileInp.addEventListener('change', async () => {
      const file = pdfFileInp.files && pdfFileInp.files[0];
      pdfFileInp.value = '';
      if (!file) return;
      pdfBtn.disabled = true;
      pdfBtn.textContent = 'Uploading…';
      pdfStatus.className = 'sc521-pdf-status sc521-pill';
      pdfStatus.textContent = `Uploading "${file.name}" to Cloudflare R2…`;
      try {
        const fd = new FormData();
        fd.append('file', file);
        fd.append('folder', 'Schemes');
        const res = await fetch('/api/admin/files', {
          method: 'POST', credentials: 'same-origin', headers: { 'X-CSO-CSRF': '1' }, body: fd
        });
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.ok || !out.item) throw new Error((out && out.error) || `HTTP ${res.status}`);
        const cleanUrl = out.item.clean_url || (out.item.file_key ? `/files/${out.item.file_key}` : '');
        pdfInp.value = cleanUrl;
        state.dirty = true;
        syncPdfOpen();
        pdfStatus.className = 'sc521-pdf-status sc521-pill sc521-pill--ok';
        pdfStatus.textContent = `Uploaded to R2: ${cleanUrl}`;
      } catch (err) {
        pdfStatus.className = 'sc521-pdf-status sc521-pill sc521-pill--err';
        pdfStatus.textContent = err && err.message ? err.message : 'PDF upload failed.';
      } finally {
        pdfBtn.disabled = false;
        pdfBtn.textContent = '⬆ Upload Official Guideline PDF to R2';
      }
    });
    pdfRow.append(pdfInp, pdfFileInp, pdfBtn, pdfOpen);
    fPdfWrap.append(pdfRow, pdfStatus);

    // Multi-Select Chip Helpers (supports canonical keys & legacy strings)
    function makeChipGroup(title, choices, initialArr, onChange) {
      const set = new Set(Array.isArray(initialArr) ? initialArr : []);
      const box = el('div', 'sc521-field sc521-field--full');
      box.appendChild(el('label', '', title));
      const chips = el('div', 'sc521-chips');
      choices.forEach((c) => {
        const key = Array.isArray(c) ? c[0] : c;
        const lblTxt = Array.isArray(c) ? c[1] : c;
        const lbl = el('label', 'sc521-chip');
        const cb = document.createElement('input');
        cb.type = 'checkbox';
        cb.checked = set.has(key);
        cb.addEventListener('change', () => {
          if (cb.checked) set.add(key);
          else set.delete(key);
          state.dirty = true;
          if (onChange) onChange();
        });
        lbl.append(cb, document.createTextNode(lblTxt));
        chips.appendChild(lbl);
      });
      box.appendChild(chips);
      return { box, values: () => Array.from(set) };
    }

    const audGroup = makeChipGroup('Target Audience Tags', AUDIENCES, active.audience_tags || ['all-citizens'], () => syncPreview());
    const prereqGroup = makeChipGroup('Odisha Welfare Prerequisites (Visual Checklist)', PREREQUISITES, normalizePrereqList(active.prerequisites), () => syncPreview());
    const touchGroup = makeChipGroup('Offline Touchpoints (Where Citizens Can Apply)', TOUCHPOINTS, normalizeTouchpointList(active.offline_touchpoints), () => syncPreview());

    // Visual Bilingual Pair Builder (Documents + Exclusions) with 1-Click $0 AI Generator
    function makePairBuilder(title, initialPairs, enPh, orPh, aiBtnLabel, aiTarget) {
      const pairs = (Array.isArray(initialPairs) ? initialPairs : []).map((p) => ({ en: p.en || '', or: p.or || '' }));
      const box = el('div', 'sc521-field--full sc521-box');
      const head = el('div', 'sc521-box__head');
      head.appendChild(el('span', 'sc521-subhead', title));
      const headBtns = el('div', 'sc521-group');
      const genBtn = el('button', 'sc521-btn sc521-btn--info sc521-btn--sm', aiBtnLabel);
      genBtn.type = 'button';
      const addB = el('button', 'sc521-btn sc521-btn--primary sc521-btn--sm', '+ Add Row');
      addB.type = 'button';
      headBtns.append(genBtn, addB);
      head.appendChild(headBtns);
      const host = el('div', 'sc521-list');
      box.append(head, host);

      function draw() {
        host.replaceChildren();
        if (!pairs.length) {
          host.appendChild(el('div', 'sc521-empty', `No rows added yet. Click "${aiBtnLabel}" or "+ Add Row".`));
          return;
        }
        pairs.forEach((p, idx) => {
          const r = el('div', 'sc521-pair-row');
          const eI = el('input', 'sc521-input');
          eI.placeholder = enPh;
          eI.value = p.en;
          eI.addEventListener('input', () => { p.en = eI.value; state.dirty = true; });
          const oI = el('input', 'sc521-input');
          oI.placeholder = orPh;
          oI.value = p.or;
          oI.addEventListener('input', () => { p.or = oI.value; state.dirty = true; });
          const rm = el('button', 'sc521-btn sc521-btn--danger', '×');
          rm.type = 'button';
          rm.addEventListener('click', () => { pairs.splice(idx, 1); state.dirty = true; draw(); });
          r.append(eI, oI, rm);
          host.appendChild(r);
        });
      }

      genBtn.addEventListener('click', async () => {
        genBtn.disabled = true;
        genBtn.textContent = 'Generating…';
        const res = await postStudio({
          action: 'generate_docs_exclusions',
          target: aiTarget,
          title_en: fTitleEn.inp.value.trim() || active.title_en || 'Odisha Government Welfare Scheme',
          welfare_domain: fDomain.inp.value,
          benefit_headline: fBenefit.inp.value.trim()
        });
        genBtn.disabled = false;
        genBtn.textContent = aiBtnLabel;
        if (res && res.ok) {
          const incoming = aiTarget === 'documents' ? res.documents : res.exclusions;
          if (Array.isArray(incoming) && incoming.length) {
            pairs.splice(0, pairs.length, ...incoming.map((x) => ({ en: x.en || '', or: x.or || '' })));
            state.dirty = true;
            draw();
            state.toastKind = 'ok';
            state.toast = `✦ Populated ${pairs.length} bilingual (EN/ଓଡ଼ିଆ) ${aiTarget} via ${res.provider || '$0 AI'}. Click Save & Sync Live!`;
            const toastEl = state.mountEl && state.mountEl.querySelector('.sc521-toast');
            if (toastEl) {
              toastEl.className = 'sc521-pill sc521-pill--ok sc521-toast';
              toastEl.textContent = state.toast;
            }
          }
        }
      });

      addB.addEventListener('click', () => { pairs.push({ en: '', or: '' }); state.dirty = true; draw(); });
      draw();
      return { box, getPairs: () => pairs.filter((p) => p.en.trim() || p.or.trim()) };
    }

    const docsBuilder = makePairBuilder(
      'Documents Required (Bilingual EN + ଓଡ଼ିଆ)',
      active.documents_en_or,
      'Document (EN) e.g. Aadhaar Card',
      'ଦସ୍ତାବିଜ୍ (ଓଡ଼ିଆ) e.g. ଆଧାର କାର୍ଡ',
      '✦ Generate Documents (EN/ଓଡ଼ିଆ)',
      'documents'
    );
    const exclBuilder = makePairBuilder(
      'Who Is Excluded (Bilingual EN + ଓଡ଼ିଆ)',
      active.exclusions_en_or,
      'Exclusion rule (EN) e.g. Income Tax payers',
      'ଅଯୋଗ୍ୟତା ନିୟମ (ଓଡ଼ିଆ)',
      '✦ Generate Exclusions (EN/ଓଡ଼ିଆ)',
      'exclusions'
    );

    function syncPreview() {
      const isOr = state.previewLang === 'or';
      prevTop.replaceChildren(
        el('span', 'sc521-pill', DOMAIN_LABEL[fDomain.inp.value] || fDomain.inp.value),
        el('span', 'sc521-pill', String(fTier.inp.value || 'state').toUpperCase()),
        el('span', 'sc521-pill sc521-pill--ok', fBenefit.inp.value.trim() || 'Verified Benefit')
      );
      prevTitle.textContent = (isOr && fTitleOr.inp.value.trim()) ? fTitleOr.inp.value.trim() : (fTitleEn.inp.value.trim() || 'Untitled Welfare Scheme');
      prevSum.textContent = (isOr && fSumOr.inp.value.trim()) ? fSumOr.inp.value.trim() : (fSumEn.inp.value.trim() || 'Add bilingual summary to preview scheme card.');

      // Key-Value strip inside Mini-Preview: Disbursement Mode & Window Status
      const kvDisb = el('div', 'sc521-kv-item');
      kvDisb.append(
        el('span', 'sc521-kv-k', 'Disbursement Mode'),
        el('span', 'sc521-kv-v', DISB_LABEL[fDisb.inp.value] || fDisb.inp.value)
      );
      const kvWin = el('div', 'sc521-kv-item');
      const winLabel = WINDOW_LABEL[fWin.inp.value] || fWin.inp.value;
      const dueStr = fFresh.inp.value ? ` · Due ${fFresh.inp.value}` : '';
      kvWin.append(
        el('span', 'sc521-kv-k', 'Window Status'),
        el('span', 'sc521-kv-v', `${winLabel}${dueStr}`)
      );
      prevKv.replaceChildren(kvDisb, kvWin);

      prevPrereq.replaceChildren();
      const prVals = prereqGroup.values();
      if (prVals.length) {
        prVals.forEach((pr) => prevPrereq.appendChild(el('span', 'sc521-pill', `✓ ${PREREQ_LABEL[pr] || pr}`)));
      } else {
        prevPrereq.appendChild(el('span', 'sc521-pill', 'Prerequisites: Add Odisha DBT checks'));
      }

      prevMeta.replaceChildren();
      if (fHelpline.inp.value.trim()) prevMeta.appendChild(el('span', 'sc521-pill', `☎️ ${fHelpline.inp.value.trim()}`));
      const tpVals = touchGroup.values();
      if (tpVals.length) {
        tpVals.slice(0, 3).forEach((tp) => prevMeta.appendChild(el('span', 'sc521-pill', `📍 ${TOUCHPOINT_LABEL[tp] || tp}`)));
      } else {
        prevMeta.appendChild(el('span', 'sc521-pill', '📍 Offline Touchpoints: Mo Seva Kendra / CSC'));
      }
      if ((active.installment_logs || []).length) {
        prevMeta.appendChild(el('span', 'sc521-pill sc521-pill--ok', `Latest: ${active.installment_logs[0].cycle_label}`));
      }

      prevBtns.replaceChildren();
      if (fApplyUrl.inp.value.trim()) prevBtns.appendChild(el('span', 'sc521-btn sc521-btn--primary sc521-btn--sm', 'Apply Online (.gov.in) ↗'));
      if (fStatusUrl.inp.value.trim()) prevBtns.appendChild(el('span', 'sc521-btn sc521-btn--sm', 'Check Status ↗'));
      if (pdfInp.value.trim()) prevBtns.appendChild(el('span', 'sc521-btn sc521-btn--sm', '📄 Guideline PDF'));
    }

    [fTitleEn.inp, fTitleOr.inp, fSumEn.inp, fSumOr.inp, fDomain.inp, fTier.inp, fBenefit.inp, fDisb.inp, fWin.inp, fFresh.inp, fHelpline.inp, fApplyUrl.inp, fStatusUrl.inp].forEach((i) => {
      i.addEventListener('input', syncPreview);
      i.addEventListener('change', syncPreview);
    });
    syncPdfOpen();

    form.append(
      fTitleEn.f, fTitleOr.f, fSumEn.f, fSumOr.f, fDomain.f, fTier.f, fBenefit.f, fDisb.f, fAcYear.f, fWin.f,
      fFresh.f, fRenew.f, fStatus.f, fVerified.f, fHelpline.f, fApplyUrl.f, fStatusUrl.f, fPdfWrap,
      audGroup.box, prereqGroup.box, touchGroup.box, docsBuilder.box, exclBuilder.box
    );

    const buildPayload = (overrideStatus) => ({
      action: 'save_scheme',
      id: active.id || undefined,
      slug: active.slug || undefined,
      title_en: fTitleEn.inp.value.trim(),
      title_or: fTitleOr.inp.value.trim(),
      summary_en: fSumEn.inp.value.trim(),
      summary_or: fSumOr.inp.value.trim(),
      article_body_en: active.article_body_en || '',
      article_body_or: active.article_body_or || '',
      welfare_domain: fDomain.inp.value,
      govt_tier: fTier.inp.value,
      audience_tags: audGroup.values(),
      benefit_headline: fBenefit.inp.value.trim(),
      disbursement_mode: fDisb.inp.value,
      academic_year: fAcYear.inp.value.trim() || 'AY 2026–27',
      window_status: fWin.inp.value,
      fresh_deadline: fFresh.inp.value,
      renewal_deadline: fRenew.inp.value,
      last_verified_at: fVerified.inp.value,
      official_apply_url: fApplyUrl.inp.value.trim(),
      status_check_url: fStatusUrl.inp.value.trim(),
      guideline_pdf_url: pdfInp.value.trim(),
      helpline_number: fHelpline.inp.value.trim(),
      prerequisites: prereqGroup.values(),
      offline_touchpoints: touchGroup.values(),
      documents_en_or: docsBuilder.getPairs(),
      exclusions_en_or: exclBuilder.getPairs(),
      is_flagship: active.is_flagship ? 1 : 0,
      is_pinned: active.is_pinned ? 1 : 0,
      status: overrideStatus || fStatus.inp.value
    });

    const acts = el('div', 'sc521-actions sc521-field--full');
    const savePub = el('button', 'sc521-btn sc521-btn--primary', 'Save & Sync Live');
    savePub.type = 'submit';
    const saveDraft = el('button', 'sc521-btn', 'Save as Draft');
    saveDraft.type = 'button';
    saveDraft.addEventListener('click', () => postStudio(buildPayload('draft'), 'Saved scheme as draft.'));
    acts.append(savePub, saveDraft);
    if (active.scheme_key) {
      const enrBtn = el('button', 'sc521-btn sc521-btn--info', '✦ AI Enrich Missing Fields');
      enrBtn.type = 'button';
      enrBtn.addEventListener('click', () => postStudio({ action: 'enrich_scheme', scheme_key: active.scheme_key }));
      acts.appendChild(enrBtn);
    }
    if (active.slug) {
      const vl = el('a', 'sc521-btn', 'View Live Guide ↗');
      vl.href = `https://csodisha.com/schemes/${encodeURIComponent(active.slug)}`;
      vl.target = '_blank';
      vl.rel = 'noopener noreferrer';
      acts.appendChild(vl);
    }
    form.appendChild(acts);
    form.addEventListener('submit', (e) => { e.preventDefault(); postStudio(buildPayload('published'), 'Scheme guide synced live.'); });
    right.appendChild(form);
    if (state.mountEl) state.mountEl._sc521Form = form;

    // Installment & Disbursement History Logger
    if (active.scheme_key) {
      const instBox = el('div', 'sc521-revisions');
      instBox.appendChild(el('strong', 'sc521-subhead', 'Installment & Disbursement History Logger'));
      const iForm = el('form', 'sc521-form');
      iForm.setAttribute('data-cso-native-actions', '1');
      const iLbl = makeField('Cycle Label (e.g. 4th Installment — Rakhi 2026)', 'text', '', null, true);
      const iDate = makeField('Release Date', 'date', d.todayIst || new Date().toISOString().slice(0, 10));
      const iAmt = makeField('Amount Note (e.g. ₹5,000 DBT)', 'text', '');
      const iBen = makeField('Beneficiaries Note (e.g. 1.02 Cr Women)', 'text', '', null, true);
      const iBtn = el('button', 'sc521-btn sc521-btn--primary', '+ Log Installment');
      iBtn.type = 'submit';
      iForm.append(iLbl.f, iDate.f, iAmt.f, iBen.f, iBtn);
      iForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!iLbl.inp.value.trim()) return;
        postStudio({
          action: 'log_installment',
          scheme_key: active.scheme_key,
          cycle_label: iLbl.inp.value.trim(),
          release_date: iDate.inp.value,
          amount_note: iAmt.inp.value.trim(),
          beneficiaries_note: iBen.inp.value.trim()
        }, 'Logged disbursement cycle.');
      });
      instBox.appendChild(iForm);
      if ((active.installment_logs || []).length) {
        const il = el('div', 'sc521-list');
        active.installment_logs.slice(0, 5).forEach((lg) => {
          il.appendChild(el('div', 'sc521-row__meta', `✓ ${lg.cycle_label} · ${lg.release_date || ''} · ${lg.amount_note || ''}`));
        });
        instBox.appendChild(il);
      }
      right.appendChild(instBox);
    }

    // 5-Version Revision Rollback
    const revs = (d.revisions || []).filter((r) => String(r.scheme_key) === String(active.scheme_key)).slice(0, 5);
    if (revs.length) {
      const revBox = el('div', 'sc521-revisions');
      revBox.appendChild(el('strong', 'sc521-subhead', '5-Version Revision Rollback'));
      const revRow = el('div', 'sc521-group');
      const revSel = el('select', 'sc521-input sc521-revisions__sel');
      revs.forEach((rv) => {
        const o = document.createElement('option');
        o.value = rv.id;
        o.textContent = `${rv.label} · ${String(rv.created_at || '').slice(0, 16)}`;
        revSel.appendChild(o);
      });
      const rb = el('button', 'sc521-btn', 'Rollback Selected');
      rb.type = 'button';
      rb.addEventListener('click', () => postStudio({ action: 'rollback_revision', revision_id: revSel.value }, 'Rolled back scheme revision.'));
      revRow.append(revSel, rb);
      revBox.appendChild(revRow);
      right.appendChild(revBox);
    }

    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderCatalogTab(wrap, d) {
    // Built-in Live Citizen Eligibility Simulator
    const simCard = el('section', 'sc521-card');
    const simHead = el('div', 'sc521-box__head');
    simHead.appendChild(el('strong', '', '🧪 Built-In Live Citizen Eligibility Simulator'));
    const pBtns = el('div', 'sc521-group');
    const p1 = el('button', 'sc521-btn sc521-btn--sm', 'Preset: 25-yr Odisha Woman · NFSA · ₹1.8L');
    p1.type = 'button';
    p1.addEventListener('click', () => { state.simProfile = { age: 25, gender: 'female', income: 180000, category: 'SEBC', group: 'women', ration: 'NFSA', course: 'none' }; render(); });
    const p2 = el('button', 'sc521-btn sc521-btn--sm', 'Preset: +3 SC Student · ₹2.0L');
    p2.type = 'button';
    p2.addEventListener('click', () => { state.simProfile = { age: 19, gender: 'any', income: 200000, category: 'SC', group: 'students', ration: 'NFSA', course: 'ug' }; render(); });
    const p3 = el('button', 'sc521-btn sc521-btn--sm', 'Preset: Small Farmer · ₹1.5L');
    p3.type = 'button';
    p3.addEventListener('click', () => { state.simProfile = { age: 42, gender: 'male', income: 150000, category: 'OBC', group: 'farmers', ration: 'NFSA', course: 'none' }; render(); });
    pBtns.append(p1, p2, p3);
    simHead.appendChild(pBtns);
    simCard.appendChild(simHead);

    const sp = state.simProfile;
    const sGrid = el('div', 'sc521-sim-grid');
    const sAge = makeField('Citizen Age', 'number', String(sp.age));
    const sInc = makeField('Annual Family Income (₹)', 'number', String(sp.income));
    const sCat = makeField('Social Category', 'select', sp.category, [['SC', 'SC'], ['ST', 'ST'], ['SEBC', 'SEBC'], ['OBC', 'OBC'], ['EBC', 'EBC'], ['General', 'General']]);
    const sGrp = makeField('Profile / Occupation', 'select', sp.group, AUDIENCES);
    [sAge.inp, sInc.inp, sCat.inp, sGrp.inp].forEach((inp) => {
      inp.addEventListener('change', () => {
        state.simProfile = {
          ...state.simProfile,
          age: Number(sAge.inp.value || 25),
          income: Number(sInc.inp.value || 200000),
          category: sCat.inp.value,
          group: sGrp.inp.value
        };
        render();
      });
    });
    sGrid.append(sAge.f, sInc.f, sCat.f, sGrp.f);
    simCard.appendChild(sGrid);

    const matched = (d.catalogRules || []).filter((r) => {
      if (r.status !== 'published') return false;
      if (r.min_age != null && sp.age < Number(r.min_age)) return false;
      if (r.max_age != null && sp.age > Number(r.max_age)) return false;
      if (r.max_income_inr != null && sp.income > Number(r.max_income_inr)) return false;
      const cats = String(r.social_categories || 'all').toLowerCase();
      if (cats !== 'all' && !cats.includes(sp.category.toLowerCase())) return false;
      const bg = String(r.beneficiary_group || 'all-citizens').toLowerCase();
      if (bg !== 'all-citizens' && bg !== sp.group.toLowerCase()) return false;
      return true;
    });
    const simRes = el('div', 'sc521-list');
    simRes.appendChild(el('span', 'sc521-pill sc521-pill--ok', `Matched ${matched.length} live schemes/scholarships for this profile`));
    matched.slice(0, 6).forEach((m) => {
      simRes.appendChild(el('div', 'sc521-row__meta', `✓ ${m.title_en} (${m.finder_type === 'scholarship' ? 'Scholarship' : 'Welfare'} · ${m.benefit_en || m.benefit_headline || 'Eligible'})`));
    });
    simCard.appendChild(simRes);
    wrap.appendChild(simCard);

    // Split-Screen Catalog Rules Manager + Structured Eligibility Rule Builder
    const split = el('div', 'sc521-split');
    const left = el('div', 'sc521-card');
    const cHead = el('div', 'sc521-box__head');
    cHead.appendChild(el('strong', '', `Directory Catalog & Finder Rules (${(d.catalogRules || []).length})`));
    const batchBtn = el('button', 'sc521-btn sc521-btn--info sc521-btn--sm', state.batchEnriching ? 'Enriching…' : '✦ Auto-Enrich All Schemes');
    batchBtn.type = 'button';
    batchBtn.disabled = state.batchEnriching;
    batchBtn.addEventListener('click', () => {
      state.batchEnriching = true;
      render();
      postStudio({ action: 'batch_enrich_schemes' });
    });
    cHead.appendChild(batchBtn);
    left.appendChild(cHead);

    const catFilters = el('div', 'sc521-cat-filters');
    const catDom = el('select', 'sc521-input');
    [['all', 'All Domains'], ...DOMAINS].forEach(([v, l]) => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = l;
      if (v === state.catalogDomainFilter) o.selected = true;
      catDom.appendChild(o);
    });
    catDom.addEventListener('change', () => { state.catalogDomainFilter = catDom.value; render(); });
    const catQ = el('input', 'sc521-input');
    catQ.type = 'search';
    catQ.placeholder = 'Filter 15 directory schemes...';
    catQ.value = state.catalogSearch;
    catQ.addEventListener('input', () => { state.catalogSearch = catQ.value.trim().toLowerCase(); render(); });
    catFilters.append(catDom, catQ);
    left.appendChild(catFilters);

    const list = el('div', 'sc521-list');
    const filteredRules = (d.catalogRules || []).filter((it) => {
      if (state.catalogDomainFilter !== 'all' && it.welfare_domain !== state.catalogDomainFilter) return false;
      if (state.catalogSearch && !`${it.title_en} ${it.title_or} ${it.benefit_en}`.toLowerCase().includes(state.catalogSearch)) return false;
      return true;
    });
    filteredRules.forEach((it) => {
      const row = el('div', `sc521-row${state.selectedRuleKey === it.scheme_key ? ' is-selected' : ''}`);
      const main = el('div', 'sc521-row__main');
      main.appendChild(el('div', 'sc521-row__title', it.title_en));
      if (it.title_or) main.appendChild(el('div', 'sc521-row__or', it.title_or));
      const meta = el('div', 'sc521-row__meta');
      meta.append(
        el('span', 'sc521-pill', it.finder_type === 'scholarship' ? '🎓 Scholarship Finder' : '✅ Eligibility Checker'),
        el('span', 'sc521-pill', it.beneficiary_group),
        el('span', 'sc521-pill', it.max_income_inr ? `<= ₹${Number(it.max_income_inr).toLocaleString('en-IN')}` : 'No Income Cap'),
        el('span', `sc521-pill ${it.enOrParity ? 'sc521-pill--ok' : 'sc521-pill--warn'}`, it.enOrParity ? 'EN+ଓଡ଼ିଆ' : 'Missing ଓଡ଼ିଆ'),
        el('span', 'sc521-pill', it.academic_year || 'AY 2026–27')
      );
      const lb = makeLinkBadge(state.linkResults[it.scheme_key]);
      if (lb) meta.appendChild(lb);
      main.appendChild(meta);
      const acts = el('div', 'sc521-group');
      const onOff = el('button', `sc521-btn sc521-btn--sm${it.status === 'published' ? ' sc521-btn--primary' : ''}`, it.status === 'published' ? 'ON' : 'OFF');
      onOff.type = 'button';
      onOff.addEventListener('click', () => postStudio({ action: 'toggle_live', scheme_key: it.scheme_key }, 'Toggled catalog rule.'));
      const prom = el('button', 'sc521-btn sc521-btn--sm sc521-btn--ok', it.hasVerifiedGuide ? '★ Re-Sync Guide' : '★ Promote to Guide');
      prom.type = 'button';
      prom.addEventListener('click', () => postStudio({ action: 'promote_to_verified_guide', scheme_key: it.scheme_key }));
      const ed = el('button', 'sc521-btn sc521-btn--sm', 'Edit');
      ed.type = 'button';
      ed.addEventListener('click', () => { state.selectedRuleKey = it.scheme_key; loadStudio(); });
      const tr = el('button', 'sc521-btn sc521-btn--sm sc521-btn--danger', 'Trash');
      tr.type = 'button';
      tr.addEventListener('click', () => postStudio({ action: 'trash_item', scheme_key: it.scheme_key }, 'Moved catalog entry to Trash.'));
      acts.append(onOff, prom, ed, tr);
      row.append(main, acts);
      list.appendChild(row);
    });
    left.appendChild(list);
    split.appendChild(left);

    const right = el('div', 'sc521-card sc521-sticky');
    const active = (d.catalogRules || []).find((x) => x.scheme_key === state.selectedRuleKey) || {
      scheme_key: '', id: '', finder_type: 'eligibility', domain_key: 'women-welfare', govt_level: 'state',
      beneficiary_group: 'all-citizens', social_categories: 'all', course_levels: 'all', max_income_inr: '',
      min_age: '', max_age: '', title_en: '', title_or: '', benefit_en: '', eligibility_en: '',
      deadline_iso: '', official_url: '', academic_year: 'AY 2026–27', status: 'published'
    };
    const rHead = el('div', 'sc521-box__head');
    rHead.appendChild(el('strong', '', active.id ? 'Edit Catalog Rule & Eligibility Matrix' : 'New Catalog / Finder Entry'));
    if (active.scheme_key) {
      const pGuide = el('button', 'sc521-btn sc521-btn--ok sc521-btn--sm', '★ Promote to Verified Guide');
      pGuide.type = 'button';
      pGuide.addEventListener('click', () => postStudio({ action: 'promote_to_verified_guide', scheme_key: active.scheme_key }));
      rHead.appendChild(pGuide);
    }
    right.appendChild(rHead);

    const form = el('form', 'sc521-form');
    form.setAttribute('data-cso-native-actions', '1');
    const rTitleEn = makeField('Catalog Title (EN) *', 'text', active.title_en, null, true);
    const rTitleOr = makeField('Catalog Title (ଓଡ଼ିଆ)', 'text', active.title_or, null, true);
    const rFinder = makeField('Target Interactive Finder', 'select', active.finder_type, [['eligibility', 'Check Scheme Eligibility'], ['scholarship', 'Odisha Scholarship Finder (AY 2026–27)']]);
    const rDomain = makeField('Welfare Domain', 'select', active.domain_key || 'women-welfare', DOMAINS);
    const rBen = makeField('Beneficiary Group / Occupation', 'select', active.beneficiary_group || 'all-citizens', AUDIENCES);
    const rTier = makeField('Govt Tier', 'select', active.govt_level || 'state', [['state', 'Odisha State'], ['central', 'Central Govt'], ['joint', 'Joint']]);
    const rAgeMin = makeField('Age Min', 'number', active.min_age != null ? String(active.min_age) : '');
    const rAgeMax = makeField('Age Max', 'number', active.max_age != null ? String(active.max_age) : '');
    const rIncCap = makeField('Annual Income Cap (₹)', 'number', active.max_income_inr != null ? String(active.max_income_inr) : '');
    const rCats = makeField('Categories (all or SC,ST,OBC,SEBC,EBC,General)', 'text', active.social_categories || 'all');
    const rCourses = makeField('Education / Course Levels (all, 10th, +2, ug, pg, tech)', 'text', active.course_levels || 'all');
    const rAcYr = makeField('Academic Year', 'text', active.academic_year || 'AY 2026–27');
    const rBenTxt = makeField('Benefit Summary (EN)', 'text', active.benefit_en || active.benefit_headline || '', null, true);
    const rEligTxt = makeField('Eligibility Criteria Note (EN)', 'textarea', active.eligibility_en || '', null, true);
    const rDead = makeField('Deadline Date', 'date', active.deadline_iso || '');
    const rSt = makeField('Status', 'select', active.status || 'published', [['published', 'Published'], ['draft', 'Draft']]);
    const rUrl = makeField('Official Portal URL', 'text', active.official_url || '', null, true);
    const saveR = el('button', 'sc521-btn sc521-btn--primary', 'Save & Sync Finder Rule');
    saveR.type = 'submit';
    form.append(rTitleEn.f, rTitleOr.f, rFinder.f, rDomain.f, rBen.f, rTier.f, rAgeMin.f, rAgeMax.f, rIncCap.f, rCats.f, rCourses.f, rAcYr.f, rBenTxt.f, rEligTxt.f, rDead.f, rSt.f, rUrl.f, saveR);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_directory_item',
        id: active.id || undefined,
        title_en: rTitleEn.inp.value.trim(),
        title_or: rTitleOr.inp.value.trim(),
        finder_type: rFinder.inp.value,
        welfare_domain: rDomain.inp.value,
        beneficiary_group: rBen.inp.value,
        govt_tier: rTier.inp.value,
        benefit_headline: rBenTxt.inp.value.trim(),
        eligibility_en: rEligTxt.inp.value.trim(),
        fresh_deadline: rDead.inp.value,
        official_apply_url: rUrl.inp.value.trim(),
        academic_year: rAcYr.inp.value.trim() || 'AY 2026–27',
        status: rSt.inp.value,
        eligibility_rules: {
          age_min: rAgeMin.inp.value !== '' ? Number(rAgeMin.inp.value) : null,
          age_max: rAgeMax.inp.value !== '' ? Number(rAgeMax.inp.value) : null,
          max_income_inr: rIncCap.inp.value !== '' ? Number(rIncCap.inp.value) : null,
          social_categories: rCats.inp.value.split(',').map((s) => s.trim()).filter(Boolean),
          course_levels: rCourses.inp.value.split(',').map((s) => s.trim()).filter(Boolean)
        }
      }, 'Catalog rule synced live to Interactive Finders.');
    });
    right.appendChild(form);
    split.appendChild(right);
    wrap.appendChild(split);
  }

  function renderPortalTab(wrap, d) {
    const cfg = JSON.parse(JSON.stringify(d.portalConfig || {}));
    const card = el('section', 'sc521-card');
    card.appendChild(el('h2', '', '8 Welfare Domains, Interactive Finders & Homepage Flagship Sync'));

    const form = el('form', 'sc521-form');
    form.setAttribute('data-cso-native-actions', '1');
    const fYr = makeField('Active Scholarship Finder Academic Year Label', 'text', cfg.scholarship_academic_year || 'AY 2026–27');
    const fElig = makeField('Check Scheme Eligibility Finder', 'select', String(cfg.eligibility_finder_enabled !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const fSch = makeField('Odisha Scholarship Finder', 'select', String(cfg.scholarship_finder_enabled !== false), [['true', 'Enabled'], ['false', 'Hidden']]);
    const fFlag = makeField('Homepage Flagship Schemes Sync', 'select', String(cfg.sync_homepage_flagship !== false), [['true', 'Synced Live'], ['false', 'Paused']]);
    const fRib = makeField('Urgent Deadline Ribbon', 'select', String(cfg.show_urgent_deadline_ribbon !== false), [['true', 'Visible'], ['false', 'Hidden']]);
    const fTools = makeField('On-Device Tool Cross-Links (Age / PDF / Checklist)', 'select', String(cfg.show_tool_crosslinks !== false), [['true', 'Enabled'], ['false', 'Hidden']]);

    // 8 Welfare Domains Manager
    const domBox = el('div', 'sc521-field--full sc521-box');
    domBox.appendChild(el('span', 'sc521-subhead', '8 Exact Welfare Domains (Toggle, Rename EN/ଓଡ଼ିଆ & Reorder)'));
    const domArr = Array.isArray(cfg.welfare_domains) ? cfg.welfare_domains : [];
    const domHost = el('div', 'sc521-list');
    function drawDoms() {
      domHost.replaceChildren();
      domArr.forEach((dm, idx) => {
        const r = el('div', 'sc521-pair-row');
        const eI = el('input', 'sc521-input');
        eI.value = dm.label_en || '';
        eI.addEventListener('input', () => { dm.label_en = eI.value; });
        const oI = el('input', 'sc521-input');
        oI.value = dm.label_or || '';
        oI.addEventListener('input', () => { dm.label_or = oI.value; });
        const ctrl = el('div', 'sc521-group');
        const onB = el('button', `sc521-btn${dm.enabled !== false ? ' sc521-btn--primary' : ''}`, dm.enabled !== false ? 'ON' : 'OFF');
        onB.type = 'button';
        onB.addEventListener('click', () => { dm.enabled = dm.enabled === false; drawDoms(); });
        const up = el('button', 'sc521-btn', '↑');
        up.type = 'button';
        up.disabled = idx === 0;
        up.addEventListener('click', () => { const t = domArr[idx - 1]; domArr[idx - 1] = domArr[idx]; domArr[idx] = t; domArr.forEach((x, i) => { x.sort_order = i + 1; }); drawDoms(); });
        const dn = el('button', 'sc521-btn', '↓');
        dn.type = 'button';
        dn.disabled = idx === domArr.length - 1;
        dn.addEventListener('click', () => { const t = domArr[idx + 1]; domArr[idx + 1] = domArr[idx]; domArr[idx] = t; domArr.forEach((x, i) => { x.sort_order = i + 1; }); drawDoms(); });
        ctrl.append(onB, up, dn);
        r.append(eI, oI, ctrl);
        domHost.appendChild(r);
      });
    }
    drawDoms();
    domBox.appendChild(domHost);

    const acts = el('div', 'sc521-actions sc521-field--full');
    const saveBtn = el('button', 'sc521-btn sc521-btn--primary', 'Save & Sync Portal Controls');
    saveBtn.type = 'submit';
    const expBtn = el('button', 'sc521-btn', 'Export Config JSON');
    expBtn.type = 'button';
    expBtn.addEventListener('click', () => postStudio({ action: 'export_config' }));
    const impInp = el('input', 'sc521-file-hidden');
    impInp.type = 'file';
    impInp.accept = 'application/json';
    const impBtn = el('button', 'sc521-btn', 'Import Config JSON');
    impBtn.type = 'button';
    impBtn.addEventListener('click', () => impInp.click());
    impInp.addEventListener('change', async () => {
      const f = impInp.files && impInp.files[0];
      impInp.value = '';
      if (!f) return;
      try {
        postStudio({ action: 'import_config', config: JSON.parse(await f.text()) }, 'Imported portal configuration.');
      } catch {
        state.toastKind = 'err';
        state.toast = 'Invalid JSON file.';
        render();
      }
    });
    acts.append(saveBtn, expBtn, impInp, impBtn);

    form.append(fYr.f, fElig.f, fSch.f, fFlag.f, fRib.f, fTools.f, domBox, acts);
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      postStudio({
        action: 'save_portal_config',
        config: {
          ...cfg,
          scholarship_academic_year: fYr.inp.value.trim() || 'AY 2026–27',
          eligibility_finder_enabled: fElig.inp.value === 'true',
          scholarship_finder_enabled: fSch.inp.value === 'true',
          sync_homepage_flagship: fFlag.inp.value === 'true',
          show_urgent_deadline_ribbon: fRib.inp.value === 'true',
          show_tool_crosslinks: fTools.inp.value === 'true',
          welfare_domains: domArr
        }
      }, 'Portal & Finder settings synced live.');
    });
    card.appendChild(form);
    wrap.appendChild(card);
  }

  function renderSeoTab(wrap, d) {
    const card = el('section', 'sc521-card');
    card.appendChild(el('h2', '', 'Schema Readiness (GovernmentService + Article + HowTo + FAQPage + BreadcrumbList), Link Health & Indexing'));
    const all = [...(d.guides || []), ...(d.catalogRules || [])];
    const avg = all.length ? Math.round(all.reduce((s, x) => s + (x.seoScore || 0), 0) / all.length) : 0;
    card.appendChild(el('p', 'sc521-row__meta', `Average JSON-LD & Bilingual Readiness: ${avg}% across ${all.length} schemes & finder entries.`));

    const g = el('div', 'sc521-group');
    [['Sitemap XML', '/sitemap.xml'], ['RSS Feed', '/feed.xml'], ['Live Schemes API', '/api/public/schemes-live']].forEach(([lbl, href]) => {
      const a = el('a', 'sc521-btn', `${lbl} ↗`);
      a.href = href;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      g.appendChild(a);
    });
    const verBtn = el('button', 'sc521-btn', 'Verify .gov.in & R2 PDF Links');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));
    const pingBtn = el('button', 'sc521-btn sc521-btn--primary', 'Ping IndexNow for Active Schemes');
    pingBtn.type = 'button';
    pingBtn.addEventListener('click', () => postStudio({ action: 'ping_indexing' }));
    g.append(verBtn, pingBtn);
    card.appendChild(g);

    const tbl = el('table', 'sc521-table');
    const thead = document.createElement('thead');
    const hr = document.createElement('tr');
    ['Scheme / Rule', 'Kind', 'EN+ଓଡ଼ିଆ', 'SEO %', 'Official / PDF Link', 'HTTP Status'].forEach((h) => hr.appendChild(el('th', '', h)));
    thead.appendChild(hr);
    tbl.appendChild(thead);
    const tbody = document.createElement('tbody');
    all.slice(0, 40).forEach((it) => {
      const tr = document.createElement('tr');
      const lr = state.linkResults[it.scheme_key];
      const stCell = document.createElement('td');
      const badge = makeLinkBadge(lr);
      if (badge) stCell.appendChild(badge);
      else stCell.textContent = 'Not checked';
      tr.append(
        el('td', '', it.title_en),
        el('td', '', it.item_kind === 'guide' ? 'Guide' : 'Catalog Rule'),
        el('td', '', it.enOrParity ? 'Complete' : 'Missing ଓଡ଼ିଆ'),
        el('td', '', `${it.seoScore}%`),
        el('td', '', it.official_apply_url || it.guideline_pdf_url || '—'),
        stCell
      );
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    card.appendChild(tbl);
    wrap.appendChild(card);
  }

  function render() {
    const root = state.mountEl;
    if (!root) return;
    const wrap = el('div', 'sc521-wrap');
    const d = state.data;

    // Sticky Top Action Bar
    const bar = el('section', 'sc521-bar');
    const barL = el('div', 'sc521-group');
    const addG = el('button', 'sc521-btn sc521-btn--primary', '+ New Scheme Guide');
    addG.type = 'button';
    addG.addEventListener('click', () => guardDirty(() => { state.pendingExtracted = null; state.tab = 'guides'; state.selectedKey = '__new_guide__'; render(); }));

    const pdfToPostInp = el('input', 'sc521-file-hidden');
    pdfToPostInp.type = 'file';
    pdfToPostInp.accept = 'application/pdf,.pdf';
    pdfToPostInp.addEventListener('change', () => {
      const f = pdfToPostInp.files && pdfToPostInp.files[0];
      pdfToPostInp.value = '';
      if (f) uploadGuidelinePdfToPost(f);
    });
    const pdfToPostBtn = el('button', 'sc521-btn sc521-btn--info', state.pdfExtracting ? 'Extracting PDF…' : '📄 Upload Guideline PDF-to-Post');
    pdfToPostBtn.type = 'button';
    pdfToPostBtn.disabled = state.pdfExtracting;
    pdfToPostBtn.addEventListener('click', () => pdfToPostInp.click());

    const enrichAllBtn = el('button', 'sc521-btn sc521-btn--ok', state.batchEnriching ? '✦ Enriching Schemes…' : '✦ Auto-Enrich Empty Fields');
    enrichAllBtn.type = 'button';
    enrichAllBtn.disabled = state.batchEnriching;
    enrichAllBtn.addEventListener('click', () => {
      state.batchEnriching = true;
      render();
      postStudio({ action: 'batch_enrich_schemes' });
    });

    const addC = el('button', 'sc521-btn', '+ Add Catalog Entry');
    addC.type = 'button';
    addC.addEventListener('click', () => guardDirty(() => { state.tab = 'catalog'; state.selectedRuleKey = '__new_rule__'; render(); }));

    const verBtn = el('button', 'sc521-btn', 'Verify .gov.in & PDF Links');
    verBtn.type = 'button';
    verBtn.addEventListener('click', () => postStudio({ action: 'verify_links' }));

    const prevDraft = el('a', 'sc521-btn', 'Preview Draft Portal ↗');
    prevDraft.href = 'https://csodisha.com/schemes/?preview=draft';
    prevDraft.target = '_blank';
    prevDraft.rel = 'noopener noreferrer';

    const liveUrl = el('a', 'sc521-btn', 'Open Live Schemes ↗');
    liveUrl.href = 'https://csodisha.com/schemes/';
    liveUrl.target = '_blank';
    liveUrl.rel = 'noopener noreferrer';

    barL.append(addG, pdfToPostInp, pdfToPostBtn, enrichAllBtn, addC, verBtn, prevDraft, liveUrl);

    const barR = el('div', 'sc521-group');
    if (d && d.syncedAt) {
      const syncPill = el('span', 'sc521-pill', `Synced ${formatIstSync(d.syncedAt)}`);
      syncPill.title = `UTC: ${d.syncedAt}`;
      barR.appendChild(syncPill);
    }
    const refBtn = el('button', 'sc521-btn', '↻ Refresh');
    refBtn.type = 'button';
    refBtn.addEventListener('click', () => guardDirty(loadStudio));
    barR.appendChild(refBtn);
    bar.append(barL, barR);
    wrap.appendChild(bar);

    if (state.toast) {
      wrap.appendChild(el('div', `sc521-pill sc521-toast ${state.toastKind === 'err' ? 'sc521-pill--err' : 'sc521-pill--ok'}`, state.toast));
    }

    if (!d) {
      const box = el('div', 'sc521-empty', state.error || 'Loading Schemes & Benefits Studio from D1...');
      if (state.error) {
        const retry = el('button', 'sc521-btn sc521-btn--primary', '↻ Retry');
        retry.type = 'button';
        retry.addEventListener('click', loadStudio);
        box.append(document.createElement('br'), retry);
      }
      wrap.appendChild(box);
      root.replaceChildren(wrap);
      return;
    }

    // 6-Card Clickable Real KPI Strip (Total Schemes = Verified Guides + Directory Catalog)
    const kpis = el('section', 'sc521-kpis');
    [
      ['Total Schemes', d.kpis.totalSchemes, () => { state.tab = 'guides'; state.listScope = 'all'; state.statusFilter = 'all'; state.queueFilterActive = false; }],
      ['Active Windows', d.kpis.activeWindows, () => { state.tab = 'guides'; state.listScope = 'all'; state.windowFilter = 'open'; }],
      [`Scholarships (${d.portalConfig?.scholarship_academic_year || 'AY 2026–27'})`, d.kpis.scholarshipsCount, () => { state.tab = 'guides'; state.listScope = 'all'; state.domainFilter = 'education-scholarships'; }],
      ['Draft / Scheduled', d.kpis.draftScheduled, () => { state.tab = 'guides'; state.listScope = 'all'; state.statusFilter = 'draft'; }],
      ['Missing ଓଡ଼ିଆ', d.kpis.missingOdia, () => { state.tab = 'guides'; state.listScope = 'all'; state.statusFilter = 'missing_or'; }],
      ['Engagement (Views/Apply)', d.kpis.totalEngagement, () => { state.tab = 'seo'; }]
    ].forEach(([lbl, val, fn]) => {
      const k = el('button', 'sc521-kpi');
      k.type = 'button';
      k.append(el('div', 'sc521-kpi__lbl', lbl), el('div', 'sc521-kpi__val', String(val)));
      k.addEventListener('click', () => guardDirty(() => { fn(); render(); }));
      kpis.appendChild(k);
    });
    wrap.appendChild(kpis);

    // 4-Tab Workspace Navigation
    const tabs = el('div', 'sc521-tabs');
    [
      ['guides', `All Schemes & Verified Guides (${d.kpis.totalSchemes})`],
      ['catalog', `Directory Catalog & Interactive Finders (${d.kpis.totalCatalogRules})`],
      ['portal', '8 Welfare Domains & Portal Sync'],
      ['seo', 'SEO, Link Health & Indexing']
    ].forEach(([k, lbl]) => {
      const b = el('button', `sc521-btn${state.tab === k ? ' is-active' : ''}`, lbl);
      b.type = 'button';
      b.addEventListener('click', () => guardDirty(() => { state.tab = k; state.checkedKeys.clear(); render(); }));
      tabs.appendChild(b);
    });
    wrap.appendChild(tabs);

    if (state.tab === 'guides') renderGuidesTab(wrap, d);
    else if (state.tab === 'catalog') renderCatalogTab(wrap, d);
    else if (state.tab === 'portal') renderPortalTab(wrap, d);
    else renderSeoTab(wrap, d);

    root.replaceChildren(wrap);
  }

  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      if (state.mountEl && state.mountEl._sc521Form && document.body.contains(state.mountEl._sc521Form)) {
        e.preventDefault();
        state.mountEl._sc521Form.requestSubmit();
      }
    }
  });

  window.CSOSchemesStudioV521 = {
    render(container, _headerActions, extraId) {
      state.mountEl = container;
      if (extraId === 'new') {
        state.tab = 'guides';
        state.selectedKey = '__new_guide__';
      }
      loadStudio();
    }
  };
})();
