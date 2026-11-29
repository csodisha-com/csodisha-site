/**
 * v478 Utilities Group 1 — Odisha Geography, Blocks & PIN
 * Powers: /utilities/odisha-atlas, /utilities/pincode-finder, /utilities/odisha-land-converter
 * Live D1 /api/public/utilities/districts + ?district= / ?pin= deep links.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function (root) {
  'use strict';

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function mkField(id, lbl, ctrl, full) {
    var f = el('div', 'ut-field' + (full ? ' ut-field--full' : ''));
    var l = el('label', '', lbl); l.setAttribute('for', id);
    ctrl.id = id;
    f.append(l, ctrl);
    return f;
  }

  function mountAtlas(host) {
    var state = { division: 'all', slug: '', q: '', districts: [] };
    try {
      var qp = new URLSearchParams(window.location.search || '');
      if (qp.get('district')) state.slug = qp.get('district').toLowerCase();
      if (qp.get('division')) state.division = qp.get('division');
    } catch (_) {}

    var controls = el('div', 'ut-form-grid');
    var selDiv = el('select', '');
    [['all', 'All 3 Revenue Divisions (30 Districts)'], ['Central', 'Central Division (Cuttack HQ — 10 Districts)'], ['Northern', 'Northern Division (Sambalpur HQ — 10 Districts)'], ['Southern', 'Southern Division (Berhampur HQ — 10 Districts)']].forEach(function (d) { selDiv.appendChild(new Option(d[1], d[0])); });
    selDiv.value = state.division;

    var selDist = el('select', '');
    var inBlock = el('input', ''); inBlock.type = 'search'; inBlock.placeholder = 'Search any of 314 blocks, tehsils, rivers, or GI tags…';
    controls.append(mkField('uaDiv', '1. Revenue Division', selDiv), mkField('uaDist', '2. Select District', selDist), mkField('uaQ', '3. Search Block / River / GI Tag', inBlock));
    var out = el('div', '');
    host.append(controls, out);

    function syncDistOptions() {
      selDist.replaceChildren();
      selDist.appendChild(new Option('All Districts in Division', ''));
      state.districts.filter(function (d) { return state.division === 'all' || d.division === state.division; }).forEach(function (d) {
        selDist.appendChild(new Option(d.name_en + (d.name_or ? ' (' + d.name_or + ')' : '') + ' — ' + d.blocks.length + ' Blocks', d.slug));
      });
      selDist.value = state.slug;
    }

    function render() {
      out.replaceChildren();
      var q = state.q.toLowerCase();
      var list = state.districts.filter(function (d) {
        if (state.division !== 'all' && d.division !== state.division) return false;
        if (state.slug && d.slug !== state.slug) return false;
        if (q) {
          var hay = (d.name_en + ' ' + d.name_or + ' ' + d.hq_en + ' ' + (d.blocks || []).join(' ') + ' ' + d.rivers_en + ' ' + d.gi_tags_en + ' ' + d.pin_prefixes).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });
      var totalBlocks = list.reduce(function (acc, d) { return acc + (d.blocks || []).length; }, 0);
      var kpis = el('div', 'ut-kpi-grid');
      [['Districts Shown', String(list.length)], ['Total CD Blocks', String(totalBlocks)], ['Revenue Divisions', state.division === 'all' ? '3 (Central · Northern · Southern)' : state.division]].forEach(function (k) {
        var box = el('div', 'ut-kpi'); box.append(el('span', 'ut-kpi-k', k[0]), el('span', 'ut-kpi-v', k[1])); kpis.appendChild(box);
      });
      out.appendChild(kpis);

      var grid = el('div', 'ut-list-grid');
      list.forEach(function (d) {
        var c = el('article', 'ut-item-card');
        c.appendChild(el('strong', '', d.name_en + (d.name_or ? ' · ' + d.name_or : '')));
        c.appendChild(el('div', 'ut-hub-sub', d.division + ' Division · HQ: ' + d.hq_en + ' · Area: ' + d.area_sqkm + ' sq km · PIN: ' + d.pin_prefixes));
        c.appendChild(el('div', 'ut-hub-sub', 'Sub-Divisions (' + d.subdivisions.length + '): ' + d.subdivisions.join(', ')));
        c.appendChild(el('div', 'ut-hub-sub', 'Blocks (' + d.blocks.length + '): ' + d.blocks.join(', ')));
        if (d.rivers_en) c.appendChild(el('div', 'ut-hub-sub', 'Rivers: ' + d.rivers_en));
        if (d.gi_tags_en) c.appendChild(el('div', 'ut-hub-sub', 'GI Tags & Heritage: ' + d.gi_tags_en));
        var acts = el('div', 'ut-btn-row');
        var jA = el('a', 'jv-btn jv-btn--primary', 'District Jobs →'); jA.href = '/jobs/district-walkin/?q=' + encodeURIComponent(d.name_en);
        var gkA = el('a', 'jv-btn', 'Odisha GK →'); gkA.href = '/study-library/gk/?q=' + encodeURIComponent(d.name_en);
        acts.append(jA, gkA);
        if (d.collectorate_url) {
          var colA = el('a', 'jv-btn', 'Collectorate ↗'); colA.href = d.collectorate_url; colA.target = '_blank'; colA.rel = 'noopener noreferrer';
          acts.appendChild(colA);
        }
        c.appendChild(acts);
        grid.appendChild(c);
      });
      out.appendChild(grid);
    }

    selDiv.addEventListener('change', function () { state.division = selDiv.value; state.slug = ''; syncDistOptions(); render(); });
    selDist.addEventListener('change', function () {
      state.slug = selDist.value;
      try { window.history.replaceState(null, '', state.slug ? ('?district=' + encodeURIComponent(state.slug)) : window.location.pathname); } catch (_) {}
      render();
    });
    inBlock.addEventListener('input', function () { state.q = inBlock.value.trim(); render(); });

    fetch('/api/public/utilities/districts', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .catch(function () { return { items: [] }; })
      .then(function (d) {
        state.districts = (d && Array.isArray(d.items)) ? d.items : [];
        syncDistOptions();
        render();
      });
  }

  function mountPincode(host) {
    var initialPin = '';
    try { initialPin = (new URLSearchParams(window.location.search || '')).get('pin') || ''; } catch (_) {}
    var grid = el('div', 'ut-form-grid');
    var inPin = el('input', ''); inPin.type = 'search'; inPin.placeholder = 'Enter 6-digit Odisha PIN (e.g. 751001, 753001, 768001) or District / Block name…';
    inPin.value = initialPin;
    grid.appendChild(mkField('upPin', 'Search Odisha PIN Code (751xxx – 770xxx) or District', inPin, true));
    var out = el('div', '');
    host.append(grid, out);
    var districts = [];

    function render() {
      out.replaceChildren();
      var q = inPin.value.trim();
      var is6 = /^7[5-7]\d{4}$/.test(q);
      var num = is6 ? Number(q) : 0;
      var matches = districts.filter(function (d) {
        if (!q) return true;
        if (is6 && d.pin_prefixes) {
          var parts = d.pin_prefixes.split('-').map(function (x) { return Number(x.trim()); });
          if (parts.length === 2 && num >= parts[0] && num <= parts[1]) return true;
        }
        return (d.name_en + ' ' + d.name_or + ' ' + d.hq_en + ' ' + d.pin_prefixes + ' ' + (d.blocks || []).join(' ')).toLowerCase().indexOf(q.toLowerCase()) !== -1;
      });
      if (is6) {
        var st = el('div', 'ut-status ut-status--ok', 'PIN ' + q + ' matches ' + matches.length + ' Odisha postal district zone(s).');
        out.appendChild(st);
      }
      var list = el('div', 'ut-list-grid');
      matches.forEach(function (d) {
        var c = el('article', 'ut-item-card');
        c.appendChild(el('strong', '', d.name_en + ' (' + d.pin_prefixes + ')'));
        c.appendChild(el('div', 'ut-hub-sub', d.division + ' Postal Division · HQ: ' + d.hq_en + (d.name_or ? ' · ' + d.name_or : '')));
        c.appendChild(el('div', 'ut-hub-sub', 'Blocks covered: ' + (d.blocks || []).slice(0, 8).join(', ') + ((d.blocks || []).length > 8 ? '…' : '')));
        var a = el('a', 'jv-btn', 'View Full District Atlas →'); a.href = '/utilities/odisha-atlas?district=' + encodeURIComponent(d.slug);
        c.appendChild(a);
        list.appendChild(c);
      });
      out.appendChild(list);
    }

    inPin.addEventListener('input', function () {
      var v = inPin.value.trim();
      try { window.history.replaceState(null, '', /^\d{6}$/.test(v) ? ('?pin=' + v) : window.location.pathname); } catch (_) {}
      render();
    });
    fetch('/api/public/utilities/districts', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (d) { districts = (d && d.items) || []; render(); });
  }

  function mountLandConverter(host) {
    var mode = 'standard'; // 'standard' (1 Acre = 100 Decimals = 25 Guntha) vs 'khordha' (1 Acre = 1000 Decimals = 55 Guntha)
    var bar = el('div', 'ut-btn-row');
    var bStd = el('button', 'jv-cat is-active', 'Standard Odisha (1 Acre = 100 Decimals = 25 Guntha)'); bStd.type = 'button';
    var bKhd = el('button', 'jv-cat', 'Khordha / Bhubaneswar (1 Acre = 1000 Decimals = 55 Guntha)'); bKhd.type = 'button';
    bar.append(bStd, bKhd);

    var grid = el('div', 'ut-form-grid');
    var inVal = el('input', ''); inVal.type = 'number'; inVal.step = 'any'; inVal.value = '1';
    var selUnit = el('select', '');
    [['acre', 'Acre (ଏକର)'], ['decimal', 'Decimal (ଡିସିମିଲ୍)'], ['guntha', 'Guntha (ଗୁଣ୍ଠ)'], ['sqft', 'Square Feet (Sq. Ft)'], ['sqm', 'Square Meter (Sq. m)'], ['hectare', 'Hectare (ହେକ୍ଟର)']].forEach(function (u) { selUnit.appendChild(new Option(u[1], u[0])); });
    grid.append(mkField('ulVal', 'Enter Land Area Value', inVal), mkField('ulUnit', 'Select Input Unit', selUnit));
    var out = el('div', 'ut-kpi-grid');
    var note = el('div', 'ut-status', '');
    host.append(bar, grid, note, out);

    function calc() {
      var v = parseFloat(inVal.value);
      if (isNaN(v) || v < 0) v = 0;
      var decPerAcre = mode === 'khordha' ? 1000 : 100;
      var gunPerAcre = mode === 'khordha' ? 55 : 25;
      var SQFT_PER_ACRE = 43560;
      var SQM_PER_ACRE = 4046.8564224;
      var acres = 0;
      var u = selUnit.value;
      if (u === 'acre') acres = v;
      else if (u === 'decimal') acres = v / decPerAcre;
      else if (u === 'guntha') acres = v / gunPerAcre;
      else if (u === 'sqft') acres = v / SQFT_PER_ACRE;
      else if (u === 'sqm') acres = v / SQM_PER_ACRE;
      else if (u === 'hectare') acres = v * 2.47105381;

      note.textContent = mode === 'khordha'
        ? 'Active Mode: Khordha / Bhubaneswar Regional Settlement Scale — 1 Acre = 1,000 Decimals = 55 Guntha (1 Decimal = 43.56 sq ft).'
        : 'Active Mode: Standard Odisha Revenue Scale (Bhulekh ROR) — 1 Acre = 100 Decimals = 25 Guntha (1 Decimal = 435.60 sq ft).';

      out.replaceChildren();
      [
        ['Acres (ଏକର)', acres.toFixed(4)],
        ['Decimals (ଡିସିମିଲ୍)', (acres * decPerAcre).toFixed(2)],
        ['Guntha (ଗୁଣ୍ଠ)', (acres * gunPerAcre).toFixed(2)],
        ['Square Feet (Sq. Ft)', (acres * SQFT_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 2 })],
        ['Square Meter (Sq. m)', (acres * SQM_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 2 })],
        ['Hectares (ହେକ୍ଟର)', (acres / 2.47105381).toFixed(4)]
      ].forEach(function (row) {
        var k = el('div', 'ut-kpi ut-kpi--ok'); k.append(el('span', 'ut-kpi-k', row[0]), el('span', 'ut-kpi-v', row[1])); out.appendChild(k);
      });
    }

    bStd.addEventListener('click', function () { mode = 'standard'; bStd.classList.add('is-active'); bKhd.classList.remove('is-active'); calc(); });
    bKhd.addEventListener('click', function () { mode = 'khordha'; bKhd.classList.add('is-active'); bStd.classList.remove('is-active'); calc(); });
    inVal.addEventListener('input', calc);
    selUnit.addEventListener('change', calc);
    calc();
  }

  function boot() {
    var host = document.getElementById('cso-util-tool-host');
    if (!host) return;
    var tool = host.getAttribute('data-util-tool');
    if (tool === 'odisha-atlas') mountAtlas(host);
    else if (tool === 'pincode-finder') mountPincode(host);
    else if (tool === 'odisha-land-converter') mountLandConverter(host);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  if (root) root.CSOUtilGeoV478 = { boot: boot };
})(typeof window !== 'undefined' ? window : null);
