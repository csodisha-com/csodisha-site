#!/usr/bin/env node
/**
 * v458 Regression Test Suite — Job Detail View DOM Ordering
 * Verifies that on individual job detail pages (/jobs/<slug> and /jobs/?slug=):
 *  1. Full job post (breadcrumb, header, action CTAs, highlight tiles, body,
 *     structured tables, readiness checklist & quiz) renders FIRST at the top of <main>.
 *  2. '🧰 CANDIDATE UTILITY WORKSPACE' (#cso-jobs-workspace-tabs) renders cleanly
 *     BELOW the job post content and ABOVE Related Notices / Footer.
 *  3. All 4 tabs, active-job QR poster pre-fill, sticky jump-bar adaptation,
 *     language toggle preservation, and permanent 'Ask CSOdisha' bar stay intact.
 *  4. /jobs/ index listing view remains unchanged (hero -> profile chip -> filters -> cards -> workspace).
 *  5. Strict CSP compliance, 4-theme var(--cso-*) tokens (zero hex), and v458 cache sync.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

console.log('=== v458 Job Detail Workspace Ordering & QR Pre-fill Audit ===');

const jobsHtml = read('jobs/index.html');
const indexHtml = read('index.html');
const workerJs = read('_worker.js');
const jobsHubJs = read('assets/js/jobs-hub.js');
const jobsPortalJs = read('assets/js/jobs-portal.js');
const tabsJs = read('assets/js/jobs-workspace-tabs.js');
const qfgJs = read('assets/js/qr-flyer-generator.js');
const mpeJs = read('assets/js/multi-post-eligibility-matrix.js');
const styleCss = read('assets/style.css');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

// 1. Static HTML DOM order & permanent Ask CSOdisha preservation
const idxHub = jobsHtml.indexOf('id="cso-jobs-hub-root"');
const idxLiveFeed = jobsHtml.indexOf('id="cso-jh-grid"');
const idxPortal = jobsHtml.indexOf('id="cso-jobs-portal-root"');
const idxWorkspace = jobsHtml.indexOf('id="cso-jobs-workspace-tabs"');
assert.ok(idxHub > 0 && idxLiveFeed > idxHub, 'jobs/index.html must contain #cso-jobs-hub-root with live feed');
assert.ok(idxPortal > idxLiveFeed, 'jobs/index.html must keep #cso-jobs-hub-root before #cso-jobs-portal-root');
assert.ok(idxWorkspace > idxPortal, 'jobs/index.html must place #cso-jobs-portal-root BEFORE #cso-jobs-workspace-tabs');
assert.ok(jobsHtml.includes('/assets/js/semantic-search.js?v=20261129v475'), 'jobs/index.html must preserve permanent Ask CSOdisha bar');
assert.ok(indexHtml.includes('Ask CSOdisha') && indexHtml.includes('id="cso-ask-input"'), 'index.html must preserve permanent Ask CSOdisha bar');

// 2. Worker SSR marks detail mode & unhides #cso-jobs-portal-root on byte 0
assert.ok(workerJs.includes('data-cso-job-detail="1"'), '_worker.js must set data-cso-job-detail="1" on /jobs/<slug> SSR HTML');
assert.ok(workerJs.includes('id="cso-jobs-hub-root" class="cso-jobs-hub-root" aria-label="Live Jobs and Recruitment Hub" hidden'), '_worker.js must hide #cso-jobs-hub-root on /jobs/<slug> SSR');
assert.ok(workerJs.includes('id="cso-jobs-portal-root" class="cso-jobs-portal-root" aria-label="Live Jobs Publishing Portal"'), '_worker.js must unhide #cso-jobs-portal-root on /jobs/<slug> SSR');

// 3. Strict CSP checks
assert.ok(!/\sstyle\s*=\s*["']/i.test(jobsHtml), 'jobs/index.html: zero inline style attributes');
assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(jobsHtml), 'jobs/index.html: zero inline on* attributes');
for (const [name, src] of [
  ['assets/js/jobs-hub.js', jobsHubJs],
  ['assets/js/jobs-portal.js', jobsPortalJs],
  ['assets/js/jobs-workspace-tabs.js', tabsJs],
  ['assets/js/qr-flyer-generator.js', qfgJs],
  ['assets/js/multi-post-eligibility-matrix.js', mpeJs]
]) {
  assert.ok(!/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(src), `${name}: zero unsafe HTML sinks`);
  assert.ok(!/\.style\.[a-zA-Z]/.test(src), `${name}: zero .style.* mutations`);
  assert.ok(!/\bon(click|change|input|submit|keydown)\s*=/.test(src), `${name}: zero inline on* handlers`);
}

// 4. Live VM DOM Helper for simulating listing vs detail views
function createMiniDom() {
  const byId = new Map();
  function mkEl(tag, id = '') {
    const cls = new Set();
    const node = {
      tagName: String(tag).toUpperCase(),
      id: id || '',
      className: '',
      textContent: '',
      hidden: false,
      attrs: {},
      children: [],
      parentNode: null,
      listeners: {},
      get firstChild() { return this.children[0] || null; },
      get nextSibling() {
        if (!this.parentNode) return null;
        const i = this.parentNode.children.indexOf(this);
        return i >= 0 ? (this.parentNode.children[i + 1] || null) : null;
      },
      classList: {
        add(...cs) { cs.forEach((c) => cls.add(c)); node.className = Array.from(cls).join(' '); },
        remove(...cs) { cs.forEach((c) => cls.delete(c)); node.className = Array.from(cls).join(' '); },
        contains(c) { return cls.has(c) || node.className.split(/\s+/).includes(c); },
        toggle(c, f) { const on = typeof f === 'boolean' ? f : !cls.has(c); if (on) cls.add(c); else cls.delete(c); node.className = Array.from(cls).join(' '); return on; }
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'id') { this.id = String(v); byId.set(this.id, this); }
        if (k === 'class') { cls.clear(); String(v).split(/\s+/).filter(Boolean).forEach((c) => cls.add(c)); this.className = String(v); }
      },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      removeAttribute(k) { delete this.attrs[k]; },
      appendChild(child) {
        if (!child) return child;
        if (child.parentNode && child.parentNode.removeChild) child.parentNode.removeChild(child);
        if (child.tagName === '#FRAGMENT') {
          child.children.slice().forEach((c) => this.appendChild(c));
          return child;
        }
        child.parentNode = this;
        this.children.push(child);
        if (child.id) byId.set(child.id, child);
        return child;
      },
      insertBefore(child, ref) {
        if (!child) return child;
        if (child.parentNode && child.parentNode.removeChild) child.parentNode.removeChild(child);
        child.parentNode = this;
        const idx = ref ? this.children.indexOf(ref) : -1;
        if (idx === -1) this.children.push(child);
        else this.children.splice(idx, 0, child);
        if (child.id) byId.set(child.id, child);
        return child;
      },
      removeChild(child) {
        const idx = this.children.indexOf(child);
        if (idx !== -1) this.children.splice(idx, 1);
        child.parentNode = null;
        return child;
      },
      remove() { if (this.parentNode) this.parentNode.removeChild(this); },
      replaceChildren(...nodes) {
        this.children.forEach((c) => { c.parentNode = null; });
        this.children = [];
        nodes.forEach((n) => this.appendChild(n));
      },
      contains(target) {
        if (target === this) return true;
        return this.children.some((c) => typeof c.contains === 'function' && c.contains(target));
      },
      addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
      dispatch(t, ev = {}) { (this.listeners[t] || []).forEach((fn) => fn(ev)); },
      focus() {},
      scrollIntoView() {},
      querySelectorAll(sel) {
        const out = [];
        const walk = (n) => {
          for (const c of n.children || []) {
            const match =
              (sel === '[role="tab"][data-jobs-tab]' && c.attrs.role === 'tab' && c.attrs['data-jobs-tab']) ||
              (sel === '[role="tabpanel"][data-jobs-panel]' && c.attrs.role === 'tabpanel' && c.attrs['data-jobs-panel']) ||
              (sel === '[data-en]' && c.attrs['data-en']) ||
              (sel === '.cso-jwt-jump-link' && c.classList.contains('cso-jwt-jump-link')) ||
              (sel === '[data-jobs-expand-all]' && c.attrs['data-jobs-expand-all']) ||
              (sel === '.cso-portal-skeleton' && c.classList.contains('cso-portal-skeleton')) ||
              (sel === 'h1.jp-article-h1' && c.tagName === 'H1' && c.classList.contains('jp-article-h1')) ||
              (sel === '.jp-related-card' && c.classList.contains('jp-related-card'));
            if (match) out.push(c);
            walk(c);
          }
        };
        walk(this);
        return out;
      },
      querySelector(sel) { return this.querySelectorAll(sel)[0] || null; }
    };
    if (id) { node.attrs.id = id; byId.set(id, node); }
    return node;
  }

  const head = mkEl('head');
  const body = mkEl('body');
  const main = mkEl('main', 'main-content');
  body.appendChild(main);

  const doc = {
    readyState: 'complete',
    title: '',
    head,
    body,
    documentElement: { getAttribute: () => 'en' },
    createElement: (t) => mkEl(t),
    createElementNS: (_ns, t) => mkEl(t),
    createTextNode: (txt) => ({ tagName: '#TEXT', textContent: String(txt), parentNode: null, children: [] }),
    createDocumentFragment: () => mkEl('#FRAGMENT'),
    getElementById: (id) => {
      if (byId.has(id)) {
        const found = byId.get(id);
        return found;
      }
      const walk = (n) => {
        if (n.id === id) return n;
        for (const c of n.children || []) {
          const hit = walk(c);
          if (hit) return hit;
        }
        return null;
      };
      return walk(body) || walk(head);
    },
    addEventListener() {}
  };

  function flatten(node, acc = []) {
    acc.push(node);
    for (const c of node.children || []) flatten(c, acc);
    return acc;
  }

  return { doc, main, body, mkEl, flatten };
}

// 5. Test jobs-hub.js synchronous & init route detection for /jobs/<slug>, /jobs/?slug=, and /jobs/ listing
for (const scenario of [
  { pathname: '/jobs/sb-womens-college-cuttack-itep-guest-faculty-2027-28', search: '', expectDetail: true },
  { pathname: '/jobs/', search: '?slug=sb-womens-college-cuttack-itep-guest-faculty-2027-28', expectDetail: true },
  { pathname: '/jobs/', search: '?preview_token=abc123', expectDetail: true },
  { pathname: '/jobs/', search: '', expectDetail: false }
]) {
  const { doc, main, body, mkEl } = createMiniDom();
  const hub = mkEl('section', 'cso-jobs-hub-root');
  const portal = mkEl('section', 'cso-jobs-portal-root');
  portal.hidden = true;
  main.appendChild(hub);
  main.appendChild(portal);

  // Verify synchronous detection runs immediately even when readyState === 'loading'
  doc.readyState = 'loading';
  const win = {
    location: { pathname: scenario.pathname, search: scenario.search, origin: 'https://csodisha.com', href: 'https://csodisha.com' + scenario.pathname + scenario.search },
    addEventListener() {},
    localStorage: { getItem: () => null, setItem() {} }
  };
  const sb = {
    window: win,
    globalThis: win,
    document: doc,
    URLSearchParams,
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true, items: [], summary: {} }) }),
    console
  };
  vm.runInNewContext(jobsHubJs, sb, { filename: 'assets/js/jobs-hub.js' });
  assert.equal(body.getAttribute('data-cso-job-detail') === '1', scenario.expectDetail, `Synchronous body[data-cso-job-detail] mismatch before DOMContentLoaded for ${scenario.pathname}${scenario.search}`);

  // Also run with readyState === 'complete' to verify init()
  doc.readyState = 'complete';
  vm.runInNewContext(jobsHubJs, sb, { filename: 'assets/js/jobs-hub.js' });
  assert.equal(hub.hidden, scenario.expectDetail, `jobs-hub.js hub.hidden mismatch for ${scenario.pathname}${scenario.search}`);
  assert.equal(portal.hidden, !scenario.expectDetail, `jobs-hub.js portal.hidden mismatch for ${scenario.pathname}${scenario.search}`);
  assert.equal(body.getAttribute('data-cso-job-detail') === '1', scenario.expectDetail, `body[data-cso-job-detail] mismatch for ${scenario.pathname}${scenario.search}`);
}

// 6. Full VM integration test: jobs-portal.js renderArticleView + jobs-workspace-tabs.js + QR pre-fill
{
  const { doc, main, body, mkEl, flatten } = createMiniDom();
  const hub = mkEl('section', 'cso-jobs-hub-root');
  const portal = mkEl('section', 'cso-jobs-portal-root');
  portal.hidden = true;
  const ws = mkEl('section', 'cso-jobs-workspace-tabs');
  const jumpLink = mkEl('a');
  jumpLink.classList.add('cso-jwt-jump-link');
  jumpLink.setAttribute('href', '#cso-jobs-live-feed');
  jumpLink.setAttribute('data-en', '💼 Live Jobs ↑');
  jumpLink.setAttribute('data-or', '💼 ଲାଇଭ୍ ଚାକିରି ↑');
  jumpLink.textContent = '💼 Live Jobs ↑';
  ws.appendChild(jumpLink);
  const expandBtn = mkEl('button');
  expandBtn.setAttribute('data-jobs-expand-all', '1');
  ws.appendChild(expandBtn);
  ['eligibility', 'roster', 'applications', 'qr'].forEach((k, i) => {
    const t = mkEl('button', `cso-jobs-tab-${k}`);
    t.setAttribute('role', 'tab');
    t.setAttribute('data-jobs-tab', k);
    t.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
    const p = mkEl('div', `cso-jobs-panel-${k}`);
    p.setAttribute('role', 'tabpanel');
    p.setAttribute('data-jobs-panel', k);
    p.hidden = i !== 0;
    ws.appendChild(t);
    ws.appendChild(p);
  });

  main.appendChild(hub);
  main.appendChild(portal);
  main.appendChild(ws);

  const listeners = {};
  const dispatched = [];
  const store = {};
  const win = {
    location: {
      pathname: '/jobs/sb-womens-college-cuttack-itep-guest-faculty-2027-28',
      search: '',
      hash: '',
      origin: 'https://csodisha.com',
      href: 'https://csodisha.com/jobs/sb-womens-college-cuttack-itep-guest-faculty-2027-28'
    },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    addEventListener(t, fn) { (listeners[t] = listeners[t] || []).push(fn); },
    dispatchEvent(ev) {
      dispatched.push(ev);
      (listeners[ev.type] || []).forEach((fn) => fn(ev));
    },
    CustomEvent: class { constructor(type, init) { this.type = type; this.detail = init && init.detail; } },
    history: { replaceState() {} },
    print() {}
  };

  const sb = {
    window: win,
    globalThis: win,
    document: doc,
    URLSearchParams,
    localStorage: win.localStorage,
    setTimeout,
    clearTimeout,
    fetch: () => Promise.resolve({ ok: false, json: () => Promise.resolve({}) }),
    console
  };

  // Mount workspace tabs first (as on /jobs/index.html)
  vm.runInNewContext(tabsJs, sb, { filename: 'assets/js/jobs-workspace-tabs.js' });
  // Verify listing-mode jump link before detail render
  assert.equal(jumpLink.getAttribute('href'), '#cso-jobs-live-feed', 'Listing mode jump link points to #cso-jobs-live-feed');

  // Load jobs-portal.js and render an article detail view
  vm.runInNewContext(jobsPortalJs, sb, { filename: 'assets/js/jobs-portal.js' });
  const samplePayload = {
    article: {
      id: 'job-sb-itep-2027',
      slug: 'sb-womens-college-cuttack-itep-guest-faculty-2027-28',
      title_en: "Shailabala Women's (Autonomous) College Cuttack ITEP Guest Faculty Recruitment 2027-28",
      title_or: 'ଶୈଳବାଳା ମହିଳା ମହାବିଦ୍ୟାଳୟ କଟକ ITEP ଅତିଥି ଅଧ୍ୟାପକ ନିଯୁକ୍ତି ୨୦୨୭-୨୮',
      organisation_en: "Shailabala Women's (Autonomous) College, Cuttack",
      summary_en: '10 Guest Faculty vacancies across ITEP departments.',
      article_body_en: '## Eligibility & Selection\n- UGC NET / Ph.D preferred\n- Walk-in interview at Cuttack campus',
      total_vacancies: 10,
      qualification_summary: 'PG with 55% + NET/Ph.D',
      last_date: '2027-01-15',
      location_district: 'Cuttack',
      official_apply_url: 'https://sbwomenscollege.ac.in/',
      vacancy_breakdown: [{ post_name: 'Guest Faculty (ITEP)', vacancies: '10', qualification: 'PG + NET', pay_level: 'As per Govt norms' }],
      important_dates: [{ event: 'Last Date', date: '2027-01-15', note: 'Submit application' }],
      fee_structure: [{ category: 'All Categories', amount: '₹0 (No Fee)', payment_mode: 'Offline / Walk-in' }]
    },
    related_jobs: [
      { slug: 'opsc-oas-2026', title_en: 'OPSC OAS Combined Competitive Exam 2026', organisation_en: 'OPSC', status_badge: 'Active' }
    ]
  };

  win.CSOJobsPortal.renderArticleView(portal, samplePayload);

  assert.equal(hub.hidden, true, 'Detail render must hide #cso-jobs-hub-root');
  assert.equal(portal.hidden, false, 'Detail render must show #cso-jobs-portal-root');
  assert.equal(body.getAttribute('data-cso-job-detail'), '1', 'Detail render must set body[data-cso-job-detail="1"]');
  assert.equal(body.getAttribute('data-cso-detail-ready'), '1', 'Detail render must set body[data-cso-detail-ready="1"] after mounting post and workspace');

  const flat = flatten(main);
  const idxH1 = flat.findIndex((n) => n.tagName === 'H1' && n.classList && n.classList.contains('jp-article-h1'));
  const idxReadiness = flat.findIndex((n) => n.id === 'cso-job-readiness-root');
  const idxQuiz = flat.findIndex((n) => n.id === 'cso-article-quiz-root');
  const idxWs = flat.indexOf(ws);
  const idxRelated = flat.findIndex((n) => n.classList && n.classList.contains('jp-related-card'));

  assert.ok(idxH1 > 0, 'Job post H1 header must render inside <main>');
  assert.ok(idxReadiness > idxH1, 'Job readiness checklist must render after job header');
  assert.ok(idxQuiz > idxReadiness, 'Job quiz must render after readiness checklist');
  assert.ok(idxWs > idxQuiz, 'Candidate Utility Workspace (#cso-jobs-workspace-tabs) MUST render AFTER job post content in DOM order');
  assert.ok(idxRelated > idxWs, 'Candidate Utility Workspace MUST render ABOVE Related Notices (.jp-related-card)');

  // Verify sticky jump-bar updated to Back to Job Post
  assert.equal(jumpLink.getAttribute('href'), '#cso-job-detail-article', 'Detail view sticky jump link must target #cso-job-detail-article');
  assert.ok(jumpLink.textContent.includes('Back to Job Post'), 'Detail view jump link label must read Back to Job Post ↑');

  // Verify active job QR poster pre-fill dispatched
  const qrEvents = dispatched.filter((e) => e.type === 'cso:qr-flyer-load');
  assert.ok(qrEvents.length >= 1, 'renderArticleView must dispatch cso:qr-flyer-load for active job post');
  assert.equal(qrEvents[qrEvents.length - 1].detail.titleEn, samplePayload.article.title_en, 'QR pre-fill must match active job title');
  assert.ok(qrEvents[qrEvents.length - 1].detail.url.includes(samplePayload.article.slug), 'QR pre-fill URL must include active job slug');
  assert.equal(win.__csoPendingQrFlyerDetail.titleEn, samplePayload.article.title_en, 'Pending QR detail must be cached for late mounts');

  // Verify workspace survives language toggle / re-render of renderArticleView
  win.CSOJobsPortal.renderArticleView(portal, samplePayload);
  const flatAfter = flatten(main);
  assert.ok(flatAfter.indexOf(ws) > flatAfter.findIndex((n) => n.tagName === 'H1'), 'Workspace must remain intact below job post after re-render');
}

// 7. CSS semantic tokens & v459 zero-flash gate (zero hardcoded hex in v458/v459 block)
const v458Idx = styleCss.indexOf('v458 — Job Detail Page Ordering');
assert.ok(v458Idx > 0, 'assets/style.css must include v458 detail ordering CSS block');
const v458Css = styleCss.slice(v458Idx);
assert.ok(v458Css.includes('body[data-cso-job-detail="1"]:not([data-cso-detail-ready="1"]) #cso-jobs-workspace-tabs'), 'assets/style.css must hide #cso-jobs-workspace-tabs on detail pages until data-cso-detail-ready="1"');
assert.ok(jobsPortalJs.includes("document.body.setAttribute('data-cso-detail-ready', '1')"), 'jobs-portal.js must set data-cso-detail-ready="1" on render and error fallback');
assert.ok(v458Css.includes('var(--cso-'), 'v458 CSS must use var(--cso-*) semantic tokens');
assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(v458Css), 'v458 CSS must contain zero hardcoded hex colors');

// 8. SW & Ops-Sentinel v459 version synchronization
assert.ok(swJs.includes("const CACHE_NAME = 'cso-candidate-cache-v475'"), 'sw.js CACHE_NAME must be cso-candidate-cache-v475');
assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v475'"), 'ops-sentinel.js ACTIVE_SW_CACHE_VERSION must be cso-candidate-cache-v475');
assert.ok(jobsHtml.includes('cso-candidate-cache-v475') && jobsHtml.includes('?v=20261129v475'), 'jobs/index.html must reference v459 cache & assets');

console.log('PASS: v458/v459 Job Detail Workspace Ordering, Zero-Flash Gate, Active-Job QR Pre-fill, Jump-Bar & Ask CSOdisha verified.');
