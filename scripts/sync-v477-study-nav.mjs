#!/usr/bin/env node
/* v477: inject the two-section Study Library dropdown from the chrome-header template into every static page + SSR shell. */
import fs from 'node:fs';
import path from 'node:path';
const ROOT = process.cwd();
const tpl = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-header.part'), 'utf8');
const re = /(data-nav-key="study-library".*?<div class="cso-v466-menu)[^"]*(" role="menu">.*?)(<\/div><\/div><div class="cso-v466-item" data-nav-key="utilities")/s;
const src = tpl.match(re);
if (!src) throw new Error('study-library block not found in template');
const fresh = src[0];
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (['node_modules', '.git', 'backups', 'docs', '.wrangler', 'migrations'].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (/\.(html|js)$/.test(ent.name) && !p.includes('/admin/')) out.push(p);
  }
  return out;
}
let n = 0;
for (const f of walk(ROOT)) {
  const s = fs.readFileSync(f, 'utf8');
  if (!s.includes('data-nav-key="study-library"')) continue;
  const t = s.replace(re, () => fresh);
  if (t !== s) { fs.writeFileSync(f, t); n++; }
}
console.log('study-library nav synced in', n, 'files');
