#!/usr/bin/env node
/* v479: sync the canonical #cso-main-navbar (Utilities in slot 3, Exam Updates in slot 7) from scripts/templates/v466-chrome-header.part into every public HTML file. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const tpl = fs.readFileSync(path.join(ROOT, 'scripts/templates/v466-chrome-header.part'), 'utf8');
const NAV_RE = /<nav\b[^>]*id=["']cso-main-navbar["'][^>]*>[\s\S]*?<\/nav>/i;
const m = tpl.match(NAV_RE);
if (!m) throw new Error('Canonical #cso-main-navbar not found in scripts/templates/v466-chrome-header.part');
const freshNav = m[0];

const SKIP = new Set(['node_modules', '.git', 'backups', 'admin', 'docs', 'scripts', '.wrangler', 'functions', 'migrations', 'src']);
function walk(dir, out = []) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p, out);
    else if (ent.name.endsWith('.html')) out.push(p);
  }
  return out;
}

let updated = 0;
for (const f of walk(ROOT)) {
  const s = fs.readFileSync(f, 'utf8');
  if (!NAV_RE.test(s)) continue;
  const next = s.replace(NAV_RE, () => freshNav);
  if (next !== s) {
    fs.writeFileSync(f, next);
    updated += 1;
  }
}
console.log('v479 canonical #cso-main-navbar synced in', updated, 'HTML files');
