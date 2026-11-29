#!/usr/bin/env node
/**
 * Common Sense Odisha — Admin Panel UI, Layout, CSS Grid & Structural Overhaul Suite (v463)
 * Verifies:
 *  1. Full-width fluid Admin shell CSS Grid (260px minmax(0, 1fr)), collapsible sidebar,
 *     min-width: 0 on grid/flex children, and max-width: 1600px centered workspace.
 *  2. Balanced KPI strip (repeat(auto-fit, minmax(200px, 1fr)) + 3x2 / 6x1 desktop tracks)
 *     and System Health status pill moved to topbar header (#csoTopbarHealthPill).
 *  3. Strict single-active-view containment (.adm-view-panel[hidden]): #cso-weekly-digest-composer-root
 *     and #cso-qr-flyer-generator-root strictly gated inside hidden #cso-broadcast-studio-root
 *     (zero unstyled bottom widget dump on Overview).
 *  4. Consolidated 3-group left sidebar rail (Command Center [3], Website Content [8 folders with
 *     live D1 counts], Publishing & Utilities [3]) + collapsible 10-folder Advanced Studios drawer.
 *  5. Streamlined topbar controls & proper .adm-card styling with >=44px targets and tabular-nums.
 *  6. Strict CSP (zero inline style, on* handlers, .innerHTML, or .style.*) and 100% var(--cso-*) 4-theme tokens
 *     (zero hardcoded hex colors in v463 stylesheets).
 *  7. SW & ops-sentinel synced to cso-candidate-cache-v469 + Ask CSOdisha bar preserved.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const read = (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8');

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    console.error(`  ✗ ${name}`);
    throw err;
  }
}

console.log('Running v463 Admin Panel UI, Grid & Structural Overhaul Suite...');

const adminHtml = read('admin/index.html');
const shellCss = read('admin/admin-shell-v463.css');
const syncCss = read('admin/full-site-sync-studio.css');
const syncJs = read('admin/full-site-sync-studio.js');
const cmdJs = read('admin/command-suite.js');
const adminJs = read('admin/admin.js');
const swJs = read('sw.js');
const opsJs = read('functions/_lib/ops-sentinel.js');

// 1. Fluid CSS Grid Shell & Zero Right-Column Clipping
test('1. Full-width fluid Admin shell grid (260px minmax(0, 1fr)), collapsible sidebar & max-width: 1600px', () => {
  assert.match(adminHtml, /\/admin\/admin-shell-v463\.css\?v=20261129v469/, 'admin/index.html must load admin-shell-v463.css?v=20261129v469');
  assert.match(shellCss, /\.cso-shell\s*\{[^}]*display:\s*grid\s*!important;[^}]*grid-template-columns:\s*260px\s+minmax\(0,\s*1fr\);/s);
  assert.match(shellCss, /\.cso-shell\.cso-sidebar-collapsed\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\);/s);
  assert.match(shellCss, /#main-content\.cso-main\s*\{[^}]*min-width:\s*0;[^}]*overflow-x:\s*clip;/s);
  assert.match(shellCss, /max-width:\s*1600px;/);
  assert.match(shellCss, /min-width:\s*0;/);
});

// 2. Balanced KPI Strip & Topbar System Health Pill
test('2. Balanced KPI strip (repeat(auto-fit, minmax(200px, 1fr)) + 3x2/6x1) & topbar System Health pill', () => {
  assert.match(shellCss, /\.cs-kpis\s*\{[^}]*grid-template-columns:\s*repeat\(auto-fit,\s*minmax\(200px,\s*1fr\)\);/s);
  assert.match(shellCss, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\);/);
  assert.match(shellCss, /grid-template-columns:\s*repeat\(6,\s*minmax\(0,\s*1fr\)\);/);
  assert.match(adminHtml, /id="csoTopbarHealthPill"/, 'admin/index.html must mount topbar #csoTopbarHealthPill');
  assert.match(adminHtml, /id="csoTopbarHealthText"/, 'admin/index.html must mount #csoTopbarHealthText');
  assert.match(cmdJs, /function updateTopbarHealthPill\(/, 'command-suite.js must update topbar System Health pill');
  assert.match(cmdJs, /R2 Media & PDFs/, 'command-suite.js KPI strip replaces orphaned Ops Sentinel tile with R2 Media & PDFs');
});

// 3. Single-Active-View Containment (Zero Bottom Widget Dump on Overview)
test('3. Strict single-active-view containment: Weekly Digest & QR Flyer strictly gated inside hidden #cso-broadcast-studio-root', () => {
  assert.match(adminHtml, /<section id="cso-full-site-sync-root" class="cso-fss-root adm-view-panel"[^>]*hidden>/);
  assert.match(adminHtml, /<div id="workspaceRoot" class="cso-workspace adm-view-panel is-active">/);
  assert.match(adminHtml, /<section id="cso-broadcast-studio-root" class="cso-broadcast-studio adm-view-panel"[^>]*hidden>/);

  const bcStart = adminHtml.indexOf('id="cso-broadcast-studio-root"');
  const bcEnd = adminHtml.indexOf('</main>');
  const wdcIdx = adminHtml.indexOf('id="cso-weekly-digest-composer-root"');
  const qfgIdx = adminHtml.indexOf('id="cso-qr-flyer-generator-root"');
  assert.ok(bcStart > 0 && wdcIdx > bcStart && qfgIdx > bcStart && qfgIdx < bcEnd, 'Weekly Digest & QR Flyer roots must live strictly inside #cso-broadcast-studio-root');
  assert.match(shellCss, /\.adm-view-panel\[hidden\][\s\S]*?display:\s*none\s*!important;/);
  assert.match(shellCss, /\.cso-broadcast-studio \.cso-wdc-pre[\s\S]*?white-space:\s*pre-wrap;/);
});

// 4. Clean Streamlined Topbar & Proper .adm-card Tool Styling
test('4. Clean topbar controls, .adm-card containers, >=44px touch targets & tabular-nums', () => {
  for (const id of ['sidebarToggleBtn', 'csoTopbarHealthPill', 'btnCreateNewMenu', 'btnOpenPdfToPost', 'btnSyncWebsiteContent', 'btnTopbarLivePortal', 'btnSignOut']) {
    assert.ok(adminHtml.includes(`id="${id}"`), `Topbar missing #${id}`);
  }
  assert.ok(!adminHtml.includes('Live Site ↗'), 'Topbar must not reintroduce duplicate Live Site ↗ pill');
  assert.match(shellCss, /\.adm-card\s*\{[^}]*font-variant-numeric:\s*tabular-nums;/s);
  assert.match(shellCss, /min-height:\s*44px;/);
  assert.match(syncCss, /min-height:\s*44px;/);
  assert.match(syncCss, /font-variant-numeric:\s*tabular-nums;/);
  assert.match(syncJs, /adm-card cso-ptp-card/);
  assert.match(syncJs, /adm-card cso-fss-health-card/);
  assert.match(syncJs, /adm-card cso-fss-hero/);
});

// 5. Interactive VM Test: Consolidated 3-Group Sidebar & Single-Active-View Routing
test('5. Consolidated 3-group sidebar (Command Center + 8 Content Folders + Publishing Tools) & strict single-active-view switching', () => {
  const nodesById = new Map();
  function mkEl(tag, id = '') {
    const cls = new Set();
    const n = {
      tagName: String(tag).toUpperCase(),
      id: id || '',
      className: '',
      textContent: '',
      hidden: false,
      disabled: false,
      value: '',
      href: '',
      attrs: {},
      children: [],
      listeners: {},
      get firstChild() { return this.children[0] || null; },
      classList: {
        add(...cs) { cs.forEach((c) => cls.add(c)); n.className = Array.from(cls).join(' '); },
        remove(...cs) { cs.forEach((c) => cls.delete(c)); n.className = Array.from(cls).join(' '); },
        contains(c) { return cls.has(c); }
      },
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'id') { this.id = String(v); nodesById.set(this.id, this); }
      },
      getAttribute(k) { return k in this.attrs ? this.attrs[k] : null; },
      appendChild(c) { this.children.push(c); if (c.id) nodesById.set(c.id, c); return c; },
      removeChild(c) { const i = this.children.indexOf(c); if (i !== -1) this.children.splice(i, 1); return c; },
      addEventListener(t, fn) { (this.listeners[t] = this.listeners[t] || []).push(fn); },
      click() { (this.listeners.click || []).forEach((fn) => fn({})); }
    };
    if (id) nodesById.set(id, n);
    return n;
  }

  function findAll(root, pred, acc = []) {
    if (pred(root)) acc.push(root);
    for (const c of root.children || []) findAll(c, pred, acc);
    return acc;
  }

  const wsRoot = mkEl('div', 'workspaceRoot');
  const fssRoot = mkEl('section', 'cso-full-site-sync-root');
  fssRoot.hidden = true;
  const bcRoot = mkEl('section', 'cso-broadcast-studio-root');
  bcRoot.hidden = true;
  const navRoot = mkEl('div', 'csoUnifiedContentFoldersNav');
  const syncBtn = mkEl('button', 'btnSyncWebsiteContent');
  const pdfBtn = mkEl('button', 'btnOpenPdfToPost');
  const backBc = mkEl('button', 'btnBroadcastBackOverview');
  const titleEl = mkEl('span', 'activeModuleTitleText');

  const docMock = {
    readyState: 'complete',
    createElement: (t) => mkEl(t),
    getElementById: (id) => nodesById.get(id) || null,
    querySelectorAll: () => [],
    addEventListener() {}
  };
  let lastCmdTab = 'overview';
  const winMock = {
    innerWidth: 1440,
    location: { hash: '' },
    CSOCommandSuite: { setTab: (t) => { lastCmdTab = t; } },
    fetch: () => Promise.resolve({ ok: true, json: () => Promise.resolve({ ok: true }) })
  };
  const sb = { window: winMock, globalThis: winMock, document: docMock, Promise, Object, Array, Number, String, Boolean, console };
  vm.runInNewContext(syncJs, sb, { filename: 'admin/full-site-sync-studio.js' });

  const groups = findAll(navRoot, (n) => n.attrs['data-rail-group']);
  assert.deepEqual(groups.map((g) => g.attrs['data-rail-group']), ['command-center', 'website-content', 'publishing-utilities'], 'Sidebar must render exact 3 consolidated groups');

  const cmdBtns = findAll(groups[0], (n) => n.attrs['data-adm-view']);
  assert.deepEqual(cmdBtns.map((b) => b.attrs['data-adm-view']), ['overview', 'analytics', 'system-health'], 'Command Center group must have Overview, Analytics & System Health');

  const folderBtns = findAll(groups[1], (n) => n.attrs['data-content-folder']);
  assert.equal(folderBtns.length, 8, 'Website Content group must render all 8 synced content folders');

  const utilBtns = findAll(groups[2], (n) => n.attrs['data-adm-view']);
  assert.deepEqual(utilBtns.map((b) => b.attrs['data-adm-view']), ['pdf-to-post', 'broadcast', 'full-site-sync'], 'Publishing & Utilities group must have PDF-to-Post, QR & Alert Studio, and Full-Site Sync');

  const visiblePanels = () => [wsRoot, fssRoot, bcRoot].filter((p) => !p.hidden).map((p) => p.id);
  assert.deepEqual(visiblePanels(), ['workspaceRoot'], 'Initial boot displays ONLY #workspaceRoot');

  // Click Analytics & Traffic
  cmdBtns[1].click();
  assert.equal(lastCmdTab, 'analytics');
  assert.deepEqual(visiblePanels(), ['workspaceRoot']);

  // Click System Health & Audit
  cmdBtns[2].click();
  assert.equal(lastCmdTab, 'system');
  assert.deepEqual(visiblePanels(), ['workspaceRoot']);

  // Click Jobs content folder
  folderBtns[1].click();
  assert.deepEqual(visiblePanels(), ['cso-full-site-sync-root']);
  assert.equal(titleEl.textContent, 'Jobs');

  // Click PDF-to-Post topbar button
  pdfBtn.click();
  assert.deepEqual(visiblePanels(), ['cso-full-site-sync-root']);
  assert.equal(titleEl.textContent, 'PDF-to-Post Generator');

  // Click QR & Alert Studio
  utilBtns[1].click();
  assert.deepEqual(visiblePanels(), ['cso-broadcast-studio-root']);
  assert.equal(titleEl.textContent, 'QR & Alert Studio');

  // Click Back to Overview inside Broadcast Studio
  backBc.click();
  assert.deepEqual(visiblePanels(), ['workspaceRoot']);
  assert.equal(lastCmdTab, 'overview');

  // Click Full-Site Sync button in topbar
  syncBtn.click();
  assert.deepEqual(visiblePanels(), ['cso-full-site-sync-root']);
  assert.equal(titleEl.textContent, 'Full-Site Sync & Edge Cache');
});

// 6. Strict CSP & 100% var(--cso-*) 4-Theme Semantic Tokens (Zero Hex)
test('6. Strict CSP (zero inline style/on*/.innerHTML/.style.*) & 100% var(--cso-*) tokens (zero hex)', () => {
  assert.doesNotMatch(adminHtml, /\sstyle\s*=/i, 'admin/index.html must have zero inline style attributes');
  assert.doesNotMatch(adminHtml, /\son[a-z]+\s*=/i, 'admin/index.html must have zero inline on* attributes');

  for (const [name, src] of [
    ['admin/full-site-sync-studio.js', syncJs],
    ['admin/command-suite.js', cmdJs],
    ['admin/admin.js', adminJs]
  ]) {
    const clean = src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
    assert.doesNotMatch(clean, /\.innerHTML\b|\.outerHTML\b|insertAdjacentHTML\b/, `${name}: zero unsafe HTML sinks`);
    assert.doesNotMatch(clean, /\.style\.[a-zA-Z]|\.style\s*=|setAttribute\(\s*['"]style/, `${name}: zero .style.* mutations`);
  }

  for (const [name, css] of [
    ['admin/admin-shell-v463.css', shellCss],
    ['admin/full-site-sync-studio.css', syncCss]
  ]) {
    const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    assert.ok(noComments.includes('var(--cso-'), `${name} must use var(--cso-*) semantic tokens`);
    assert.doesNotMatch(noComments, /#[0-9a-fA-F]{3,8}\b/, `${name} must contain zero hardcoded hex colors`);
  }
});

// 7. Service Worker v463 Cache Parity & Permanent Ask CSOdisha Bar Preservation
test('7. Service Worker & ops-sentinel synced to cso-candidate-cache-v469 + Ask CSOdisha bar preserved', () => {
  assert.match(swJs, /const CACHE_NAME = 'cso-candidate-cache-v469';/);
  assert.match(opsJs, /export const ACTIVE_SW_CACHE_VERSION = 'cso-candidate-cache-v469';/);

  for (const rel of ['index.html', 'jobs/index.html', 'schemes/index.html', 'study-library/exams-results/index.html', 'utilities/index.html', 'study-library/index.html']) {
    const html = read(rel);
    assert.match(html, /semantic-search\.js/, `${rel} must preserve Ask CSOdisha semantic-search.js`);
  }
});

console.log(`\nALL ${passed} v463 ADMIN PANEL OVERHAUL CHECKS PASSED.`);
