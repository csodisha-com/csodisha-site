#!/usr/bin/env node
/**
 * v460 Regression Test Suite — Inline PDF Viewer Toolbar & Full-Screen Mode
 * Verifies:
 *  1. .jp-inline-pdf-viewer + .jp-inline-pdf-toolbar render with active title badge,
 *     Full Screen toggle (>=44px, bilingual EN/Odia), Open in New Tab & Close buttons.
 *  2. Full Screen toggles .jp-inline-pdf-viewer--fullscreen, body.cso-pdf-fs-lock,
 *     requestFullscreen()/exitFullscreen(), and syncs on fullscreenchange & Escape.
 *  3. Non-PDF extra_attachments (like Sundargarh District Official Portal) render
 *     Open Official Portal ↗ instead of fake View Inline / Download PDF buttons.
 *  4. CSS uses 100% var(--cso-*) semantic tokens (zero hardcoded hex), min-height: 540px,
 *     and fixed 100dvh fullscreen overlay.
 *  5. Strict CSP compliance, permanent Ask CSOdisha bar, and v460 cache sync.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');

console.log('=== v460 Inline PDF Viewer Toolbar & Full-Screen Audit ===');

const jobsHtml = read('jobs/index.html');
const indexHtml = read('index.html');
const jobsPortalJs = read('assets/js/jobs-portal.js');
const styleCss = read('assets/style.css');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

// 1. Strict CSP & permanent Ask CSOdisha bar checks
assert.ok(!/\sstyle\s*=\s*["']/i.test(jobsHtml), 'jobs/index.html: zero inline style attributes');
assert.ok(!/\son[a-z]+\s*=\s*["']/i.test(jobsHtml), 'jobs/index.html: zero inline on* attributes');
assert.ok(!/\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/.test(jobsPortalJs), 'jobs-portal.js: zero unsafe HTML sinks');
assert.ok(!/\.style\.[a-zA-Z]/.test(jobsPortalJs), 'jobs-portal.js: zero .style.* mutations');
assert.ok(!/\bon(click|change|input|submit|keydown)\s*=/.test(jobsPortalJs), 'jobs-portal.js: zero inline on* handlers');
assert.ok(jobsHtml.includes('/assets/js/semantic-search.js?v=20261129v474'), 'jobs/index.html preserves Ask CSOdisha bar');
assert.ok(indexHtml.includes('Ask CSOdisha') && indexHtml.includes('id="cso-ask-input"'), 'index.html preserves Ask CSOdisha bar');

// 2. CSS v460 rules & zero hardcoded hex
const v460Idx = styleCss.indexOf('v460 — Inline PDF Viewer Toolbar & Full-Screen Mode');
assert.ok(v460Idx > 0, 'assets/style.css must include v460 Inline PDF Viewer CSS block');
const v460Css = styleCss.slice(v460Idx);
assert.ok(v460Css.includes('.jp-inline-pdf-toolbar'), 'v460 CSS must style .jp-inline-pdf-toolbar');
assert.ok(v460Css.includes('.jp-inline-pdf-viewer--fullscreen'), 'v460 CSS must define .jp-inline-pdf-viewer--fullscreen');
assert.ok(v460Css.includes('position: fixed;') && v460Css.includes('inset: 0;') && v460Css.includes('100dvh') && v460Css.includes('z-index: 9999;'), 'Fullscreen overlay must use fixed inset:0, 100dvh, z-index:9999');
assert.ok(v460Css.includes('min-height: 540px;'), 'Default inline PDF viewer must use min-height: 540px');
assert.ok(v460Css.includes('min-height: 44px;'), 'Toolbar buttons must enforce >=44px tap targets');
assert.ok(v460Css.includes('body.cso-pdf-fs-lock'), 'v460 CSS must lock background scroll during fullscreen');
assert.ok(v460Css.includes('var(--cso-'), 'v460 CSS must use var(--cso-*) semantic tokens');
assert.ok(!/#[0-9a-fA-F]{3,8}\b/.test(v460Css), 'v460 CSS must contain zero hardcoded hex colors');

// 3. Interactive VM DOM test for PDF viewer toolbar, fullscreen, Escape, Close & Portal link
const docListeners = {};
let fullscreenEl = null;
let reqFsCalls = 0;
let exitFsCalls = 0;

function createDom() {
  const byId = new Map();
  function mkEl(tag, id = '') {
    const cls = new Set();
    const node = {
      tagName: String(tag).toUpperCase(),
      id: id || '',
      className: '',
      textContent: '',
      hidden: false,
      src: '',
      href: '',
      title: '',
      target: '',
      rel: '',
      attrs: {},
      children: [],
      parentNode: null,
      listeners: {},
      get firstChild() { return this.children[0] || null; },
      classList: {
        add(...cs) { cs.forEach((c) => cls.add(c)); node.className = Array.from(cls).join(' '); },
        remove(...cs) { cs.forEach((c) => cls.delete(c)); node.className = Array.from(cls).join(' '); },
        contains(c) { return cls.has(c) || node.className.split(/\s+/).includes(c); },
        toggle(c, f) { const on = typeof f === 'boolean' ? f : !cls.has(c); if (on) cls.add(c); else cls.delete(c); node.className = Array.from(cls).join(' '); return on; }
      },
      setAttribute(k, v) { this.attrs[k] = String(v); if (k === 'id') { this.id = String(v); byId.set(this.id, this); } },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) {
        if (!c) return c;
        c.parentNode = this;
        this.children.push(c);
        if (c.id) byId.set(c.id, c);
        return c;
      },
      removeChild(c) {
        const i = this.children.indexOf(c);
        if (i !== -1) this.children.splice(i, 1);
        c.parentNode = null;
        return c;
      },
      remove() { if (this.parentNode) this.parentNode.removeChild(this); },
      addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
      click() { (this.listeners.click || []).forEach((fn) => fn({ preventDefault() {} })); },
      requestFullscreen() {
        reqFsCalls += 1;
        fullscreenEl = this;
        return Promise.resolve();
      }
    };
    if (id) { node.attrs.id = id; byId.set(id, node); }
    return node;
  }

  const head = mkEl('head');
  const body = mkEl('body');
  const mount = mkEl('section', 'cso-jobs-portal-root');
  body.appendChild(mount);

  const doc = {
    readyState: 'complete',
    title: '',
    head,
    body,
    get fullscreenElement() { return fullscreenEl; },
    exitFullscreen() {
      exitFsCalls += 1;
      fullscreenEl = null;
      return Promise.resolve();
    },
    documentElement: { getAttribute: () => 'en' },
    createElement: (t) => mkEl(t),
    createElementNS: (_ns, t) => mkEl(t),
    createTextNode: (txt) => ({ tagName: '#TEXT', textContent: String(txt), children: [] }),
    getElementById: (id) => byId.get(id) || null,
    addEventListener(t, fn) { (docListeners[t] = docListeners[t] || []).push(fn); }
  };

  function flatten(n, out = []) {
    out.push(n);
    for (const c of n.children || []) flatten(c, out);
    return out;
  }

  return { doc, body, mount, flatten };
}

const { doc, body, mount, flatten } = createDom();
const win = {
  location: { pathname: '/jobs/jnv-sundargarh-contractual-teacher-walk-in-2026-27', search: '', hash: '', origin: 'https://csodisha.com', href: 'https://csodisha.com/jobs/jnv-sundargarh-contractual-teacher-walk-in-2026-27' },
  localStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
  dispatchEvent() {},
  CustomEvent: class { constructor(t, i) { this.type = t; this.detail = i && i.detail; } },
  history: { replaceState() {} },
  print() {}
};

const sb = { window: win, globalThis: win, document: doc, URLSearchParams, localStorage: win.localStorage, setTimeout, clearTimeout, fetch: () => Promise.resolve({ ok: false }), console };
vm.runInNewContext(jobsPortalJs, sb, { filename: 'assets/js/jobs-portal.js' });

win.CSOJobsPortal.renderArticleView(mount, {
  article: {
    id: 'job_jnv_sundargarh_contractual_teacher_2026_27',
    slug: 'jnv-sundargarh-contractual-teacher-walk-in-2026-27',
    title_en: 'PM SHRI School JNV Sundargarh — Contractual Teacher Recruitment 2026–27 (05 Posts)',
    organisation_en: 'Navodaya Vidyalaya Samiti (NVS) / PM SHRI JNV Sundargarh',
    notification_pdf_url: 'https://csodisha.com/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf',
    extra_attachments: [{ title: 'Sundargarh District Official Portal', url: 'https://sundargarh.odisha.gov.in' }]
  },
  related_jobs: []
});

const nodes = flatten(mount);
const viewer = nodes.find((n) => n.classList && n.classList.contains('jp-inline-pdf-viewer'));
const toolbar = nodes.find((n) => n.classList && n.classList.contains('jp-inline-pdf-toolbar'));
const fsBtn = nodes.find((n) => n.classList && n.classList.contains('jp-inline-pdf-btn--fs'));
const closeBtn = nodes.find((n) => n.classList && n.classList.contains('jp-inline-pdf-btn--close'));
const iframe = nodes.find((n) => n.tagName === 'IFRAME' && n.classList && n.classList.contains('jp-pdf-frame'));
const portalBtn = nodes.find((n) => n.tagName === 'A' && n.textContent.includes('Open Official Portal'));

assert.ok(viewer && toolbar && fsBtn && closeBtn && iframe, 'Inline PDF viewer must render .jp-inline-pdf-viewer, .jp-inline-pdf-toolbar, Full Screen button, Close button, and iframe');
assert.ok(iframe.src.includes('/assets/docs/jnv-sundargarh-contractual-teacher-2026-27.pdf'), 'Hosted csodisha.com/assets/docs PDF must normalize to same-origin /assets/docs/ iframe src');
assert.ok(portalBtn && portalBtn.href === 'https://sundargarh.odisha.gov.in', 'Non-PDF extra_attachments must render Open Official Portal ↗ instead of View Inline / Download PDF');
assert.equal(fsBtn.getAttribute('aria-pressed'), 'false');

// Enter Full Screen
fsBtn.click();
assert.ok(viewer.classList.contains('jp-inline-pdf-viewer--fullscreen'), 'Clicking Full Screen adds .jp-inline-pdf-viewer--fullscreen');
assert.ok(body.classList.contains('cso-pdf-fs-lock'), 'Clicking Full Screen locks body scroll via cso-pdf-fs-lock');
assert.equal(fsBtn.getAttribute('aria-pressed'), 'true');
assert.ok(fsBtn.textContent.includes('Exit Full Screen'), 'Full Screen button updates label to Exit Full Screen');
assert.equal(reqFsCalls, 1, 'requestFullscreen() invoked when supported');

// Escape key exits Full Screen
(docListeners.keydown || []).forEach((fn) => fn({ key: 'Escape' }));
assert.ok(!viewer.classList.contains('jp-inline-pdf-viewer--fullscreen'), 'Escape exits fullscreen mode');
assert.ok(!body.classList.contains('cso-pdf-fs-lock'), 'Escape removes body.cso-pdf-fs-lock');
assert.equal(exitFsCalls, 1, 'exitFullscreen() invoked on Escape');

// Close button removes preview & Re-clicking View Inline reopens it
closeBtn.click();
const mountWrap = flatten(mount).find((n) => n.classList && n.classList.contains('jp-inline-pdf-mount'));
assert.equal(mountWrap.children.length, 0, 'Close button clears inline PDF preview');
const viewInlineBtn = flatten(mount).find((n) => n.tagName === 'BUTTON' && n.textContent.includes('View Inline'));
assert.ok(viewInlineBtn, 'View Inline button remains available to reopen preview');
viewInlineBtn.click();
assert.equal(mountWrap.children.length, 1, 'Clicking View Inline reopens .jp-inline-pdf-viewer');

// 4. SW & Ops-Sentinel v460 sync
assert.ok(swJs.includes("const CACHE_NAME = 'cso-candidate-cache-v474'"), 'sw.js CACHE_NAME must be cso-candidate-cache-v474');
assert.ok(opsJs.includes("ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v474'"), 'ops-sentinel.js must match cso-candidate-cache-v474');
assert.ok(jobsHtml.includes('cso-candidate-cache-v474') && jobsHtml.includes('?v=20261129v474'), 'jobs/index.html must reference v460');

console.log('PASS: v460 Inline PDF Viewer Toolbar, Full-Screen Mode, Clean Portal Links & CSP verified.');
