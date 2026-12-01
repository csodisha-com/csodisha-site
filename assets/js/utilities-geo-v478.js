/**
 * v550 Utilities Group 1 — Odisha Geography, 30-District Atlas (PIN / City / RTO OD-01..OD-35) & 8-Unit Land Converter
 * Powers: /utilities/odisha-atlas, /utilities/pincode-finder, /utilities/odisha-land-converter
 * Live D1 /api/public/utilities/districts + ?district= / ?pin= / ?rto= deep links.
 * Strict CSP: zero innerHTML, zero .style.*
 */
(function (root) {
  'use strict';

  var ODISHA_RTO_MAP = {
    'angul': ['OD-19 (Angul)', 'OD-35 (Talcher)'],
    'balangir': ['OD-03 (Balangir)'],
    'balasore': ['OD-01 (Balasore)'],
    'bargarh': ['OD-17 (Bargarh)'],
    'bhadrak': ['OD-22 (Bhadrak)'],
    'boudh': ['OD-27 (Boudh)'],
    'cuttack': ['OD-05 (Cuttack)'],
    'deogarh': ['OD-28 (Deogarh)'],
    'dhenkanal': ['OD-06 (Dhenkanal)'],
    'gajapati': ['OD-20 (Gajapati / Paralakhemundi)'],
    'ganjam': ['OD-07 (Ganjam / Chatrapur)', 'OD-32 (Bhanjanagar)'],
    'jagatsinghpur': ['OD-21 (Jagatsinghpur)'],
    'jajpur': ['OD-04 (Chandikhole)', 'OD-34 (Jajpur)'],
    'jharsuguda': ['OD-23 (Jharsuguda)'],
    'kalahandi': ['OD-08 (Kalahandi / Bhawanipatna)'],
    'kandhamal': ['OD-12 (Phulbani / Kandhamal)'],
    'kendrapara': ['OD-29 (Kendrapara)'],
    'kendujhar': ['OD-09 (Keonjhar / Kendujhar)'],
    'keonjhar': ['OD-09 (Keonjhar / Kendujhar)'],
    'khordha': ['OD-02 (Bhubaneswar-I)', 'OD-33 (Bhubaneswar-II)'],
    'koraput': ['OD-10 (Koraput)'],
    'malkangiri': ['OD-30 (Malkangiri)'],
    'mayurbhanj': ['OD-11 (Mayurbhanj / Baripada)', 'OD-36 (Rairangpur)'],
    'nabarangpur': ['OD-24 (Nabarangpur)'],
    'nayagarh': ['OD-25 (Nayagarh)'],
    'nuapada': ['OD-26 (Nuapada)'],
    'puri': ['OD-13 (Puri)'],
    'rayagada': ['OD-18 (Rayagada)'],
    'sambalpur': ['OD-15 (Sambalpur)'],
    'subarnapur': ['OD-31 (Subarnapur / Sonepur)'],
    'sundargarh': ['OD-14 (Rourkela)', 'OD-16 (Sundargarh)']
  };

  var CITY_ALIASES = {
    'bhubaneswar': 'khordha',
    'bbsr': 'khordha',
    'jatni': 'khordha',
    'rourkela': 'sundargarh',
    'rkl': 'sundargarh',
    'berhampur': 'ganjam',
    'brahmapur': 'ganjam',
    'chatrapur': 'ganjam',
    'chhatrapur': 'ganjam',
    'bhanjanagar': 'ganjam',
    'baripada': 'mayurbhanj',
    'rairangpur': 'mayurbhanj',
    'paradeep': 'jagatsinghpur',
    'paradip': 'jagatsinghpur',
    'talcher': 'angul',
    'jeypore': 'koraput',
    'sunabeda': 'koraput',
    'phulbani': 'kandhamal',
    'sonepur': 'subarnapur',
    'sonpur': 'subarnapur',
    'chandikhole': 'jajpur',
    'vyasanagar': 'jajpur',
    'bhawanipatna': 'kalahandi',
    'paralakhemundi': 'gajapati',
    'barbil': 'keonjhar',
    'joda': 'keonjhar',
    'keonjhar': 'kendujhar',
    'burla': 'sambalpur',
    'hirakud': 'sambalpur',
    'ctc': 'cuttack',
    'baleswar': 'balasore',
    'balangir': 'balangir',
    'bolangir': 'balangir'
  };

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

  function getRtoList(district) {
    var slug = String((district && district.slug) || '').toLowerCase();
    var name = String((district && district.name_en) || '').toLowerCase();
    return ODISHA_RTO_MAP[slug] || ODISHA_RTO_MAP[name] || [];
  }

  function matchesPinRange(pinStr, district) {
    if (!/^7[5-7]\d{4}$/.test(pinStr) || !district || !district.pin_prefixes) return false;
    var num = Number(pinStr);
    var ranges = String(district.pin_prefixes).split(/[,;/]+/);
    for (var i = 0; i < ranges.length; i++) {
      var parts = ranges[i].trim().split('-').map(function (x) { return Number(x.trim()); });
      if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1]) && num >= parts[0] && num <= parts[1]) return true;
      if (parts.length === 1 && !isNaN(parts[0]) && String(pinStr).indexOf(String(parts[0])) === 0) return true;
    }
    return false;
  }

  function normalizeRtoToken(raw) {
    var m = String(raw || '').trim().toUpperCase().match(/^OD[-\s]?0?(\d{1,2})$/);
    if (!m) return '';
    var num = Number(m[1]);
    return 'OD-' + (num < 10 ? '0' + num : String(num));
  }

  function mountAtlas(host) {
    var state = { division: 'all', slug: '', q: '', districts: [] };
    try {
      var qp = new URLSearchParams(window.location.search || '');
      if (qp.get('district')) state.slug = qp.get('district').toLowerCase();
      if (qp.get('division')) state.division = qp.get('division');
      if (qp.get('pin')) state.q = qp.get('pin').trim();
      if (qp.get('rto')) state.q = qp.get('rto').trim();
      if (qp.get('q')) state.q = qp.get('q').trim();
    } catch (_) {}

    var controls = el('div', 'ut-form-grid');
    var selDiv = el('select', '');
    [['all', 'All 3 Revenue Divisions (30 Districts)'], ['Central', 'Central Division (Cuttack HQ — 10 Districts)'], ['Northern', 'Northern Division (Sambalpur HQ — 10 Districts)'], ['Southern', 'Southern Division (Berhampur HQ — 10 Districts)']].forEach(function (d) { selDiv.appendChild(new Option(d[1], d[0])); });
    selDiv.value = state.division;

    var selDist = el('select', '');
    var inBlock = el('input', '');
    inBlock.type = 'search';
    inBlock.value = state.q;
    inBlock.placeholder = 'Search PIN (751001), RTO (OD-02 / OD-14), City (Bhubaneswar / Rourkela / Berhampur), Block, River or GI Tag…';
    controls.append(
      mkField('uaDiv', '1. Revenue Division', selDiv),
      mkField('uaDist', '2. Select District', selDist),
      mkField('uaQ', '3. Instant PIN / RTO (OD-01..OD-35) / City / Block Lookup', inBlock)
    );

    var quickRow = el('div', 'ut-btn-row');
    [
      ['751001 · Bhubaneswar', '751001'],
      ['OD-02 / OD-33 (BBSR)', 'OD-02'],
      ['OD-05 (Cuttack)', 'OD-05'],
      ['Rourkela (OD-14)', 'Rourkela'],
      ['Berhampur (OD-07)', 'Berhampur'],
      ['Sambalpur (OD-15)', 'OD-15'],
      ['Clear Search', '']
    ].forEach(function (item) {
      var b = el('button', 'jv-cat', item[0]);
      b.type = 'button';
      b.addEventListener('click', function () {
        state.q = item[1];
        inBlock.value = item[1];
        state.slug = '';
        state.division = 'all';
        selDiv.value = 'all';
        syncDistOptions();
        render();
      });
      quickRow.appendChild(b);
    });

    var out = el('div', '');
    host.append(controls, quickRow, out);

    function syncDistOptions() {
      selDist.replaceChildren();
      selDist.appendChild(new Option('All Districts in Division', ''));
      state.districts.filter(function (d) { return state.division === 'all' || d.division === state.division; }).forEach(function (d) {
        var rtos = getRtoList(d);
        var rtoTag = rtos.length ? ' [' + rtos.map(function (r) { return r.split(' ')[0]; }).join('/') + ']' : '';
        selDist.appendChild(new Option(d.name_en + (d.name_or ? ' (' + d.name_or + ')' : '') + rtoTag + ' — ' + (d.blocks || []).length + ' Blocks', d.slug));
      });
      selDist.value = state.slug;
    }

    function render() {
      out.replaceChildren();
      var rawQ = state.q.trim();
      var q = rawQ.toLowerCase();
      var isPin = /^7[5-7]\d{4}$/.test(rawQ);
      var rtoNorm = normalizeRtoToken(rawQ);
      var aliasTarget = CITY_ALIASES[q] || '';

      var list = state.districts.filter(function (d) {
        if (state.division !== 'all' && d.division !== state.division) return false;
        if (state.slug && d.slug !== state.slug) return false;
        if (q) {
          if (isPin && matchesPinRange(rawQ, d)) return true;
          var rtoText = getRtoList(d).join(' ');
          if (rtoNorm && rtoText.toUpperCase().indexOf(rtoNorm) !== -1) return true;
          if (aliasTarget && (String(d.slug || '').toLowerCase() === aliasTarget || String(d.name_en || '').toLowerCase() === aliasTarget)) return true;
          var hay = (d.name_en + ' ' + d.name_or + ' ' + d.hq_en + ' ' + (d.blocks || []).join(' ') + ' ' + d.rivers_en + ' ' + d.gi_tags_en + ' ' + d.pin_prefixes + ' ' + rtoText).toLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
        return true;
      });

      if (rawQ) {
        var hintMsg = '';
        if (isPin) {
          hintMsg = '📮 PIN ' + rawQ + ' matched ' + list.length + ' Odisha district zone(s).';
        } else if (rtoNorm) {
          hintMsg = '🚗 RTO Code ' + rtoNorm + ' matched ' + list.length + ' Odisha district(s).';
        } else if (aliasTarget) {
          hintMsg = '📍 City alias "' + rawQ + '" resolved to ' + aliasTarget.charAt(0).toUpperCase() + aliasTarget.slice(1) + ' district.';
        }
        if (hintMsg) {
          out.appendChild(el('div', 'ut-status ' + (list.length ? 'ut-status--ok' : 'ut-status--warn'), hintMsg));
        }
      }

      var totalBlocks = list.reduce(function (acc, d) { return acc + (d.blocks || []).length; }, 0);
      var kpis = el('div', 'ut-kpi-grid');
      [
        ['Districts Shown', String(list.length) + ' / 30'],
        ['Total CD Blocks', String(totalBlocks)],
        ['Odisha RTO Series', 'OD-01 to OD-35'],
        ['Revenue Divisions', state.division === 'all' ? '3 (Central · Northern · Southern)' : state.division]
      ].forEach(function (k) {
        var box = el('div', 'ut-kpi'); box.append(el('span', 'ut-kpi-k', k[0]), el('span', 'ut-kpi-v', k[1])); kpis.appendChild(box);
      });
      out.appendChild(kpis);

      var grid = el('div', 'ut-list-grid');
      list.forEach(function (d) {
        var rtos = getRtoList(d);
        var c = el('article', 'ut-item-card');
        var chipRow = el('div', 'ut-chips');
        chipRow.appendChild(el('span', 'jv-chip jv-chip--cat', d.division + ' Division'));
        rtos.forEach(function (rto) {
          chipRow.appendChild(el('span', 'jv-chip', '🚗 ' + rto));
        });
        c.appendChild(chipRow);
        c.appendChild(el('strong', '', d.name_en + (d.name_or ? ' · ' + d.name_or : '')));
        c.appendChild(el('div', 'ut-hub-sub', 'HQ: ' + d.hq_en + ' · Area: ' + d.area_sqkm + ' sq km · PIN: ' + d.pin_prefixes));
        c.appendChild(el('div', 'ut-hub-sub', 'Sub-Divisions (' + (d.subdivisions || []).length + '): ' + (d.subdivisions || []).join(', ')));
        c.appendChild(el('div', 'ut-hub-sub', 'Blocks (' + (d.blocks || []).length + '): ' + (d.blocks || []).join(', ')));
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
      if (!list.length) {
        out.appendChild(el('div', 'ut-status ut-status--warn', 'No Odisha district matched "' + rawQ + '". Try a 6-digit Odisha PIN (751001–770076), RTO code (OD-01 to OD-35), city alias (Bhubaneswar, Rourkela, Berhampur), or block name.'));
      }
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
    var inPin = el('input', ''); inPin.type = 'search'; inPin.placeholder = 'Enter 6-digit Odisha PIN (751001, 753001, 768001), City (Bhubaneswar, Rourkela, Berhampur), RTO (OD-02) or Block…';
    inPin.value = initialPin;
    grid.appendChild(mkField('upPin', 'Search Odisha PIN Code (751xxx – 770xxx), City Alias or RTO Code', inPin, true));
    var out = el('div', '');
    host.append(grid, out);
    var districts = [];

    function render() {
      out.replaceChildren();
      var q = inPin.value.trim();
      var qLow = q.toLowerCase();
      var is6 = /^7[5-7]\d{4}$/.test(q);
      var rtoNorm = normalizeRtoToken(q);
      var aliasTarget = CITY_ALIASES[qLow] || '';
      var matches = districts.filter(function (d) {
        if (!q) return true;
        if (is6 && matchesPinRange(q, d)) return true;
        var rtoText = getRtoList(d).join(' ');
        if (rtoNorm && rtoText.toUpperCase().indexOf(rtoNorm) !== -1) return true;
        if (aliasTarget && (String(d.slug || '').toLowerCase() === aliasTarget || String(d.name_en || '').toLowerCase() === aliasTarget)) return true;
        return (d.name_en + ' ' + d.name_or + ' ' + d.hq_en + ' ' + d.pin_prefixes + ' ' + rtoText + ' ' + (d.blocks || []).join(' ')).toLowerCase().indexOf(qLow) !== -1;
      });
      if (is6) {
        out.appendChild(el('div', 'ut-status ut-status--ok', 'PIN ' + q + ' matches ' + matches.length + ' Odisha postal district zone(s).'));
      } else if (rtoNorm) {
        out.appendChild(el('div', 'ut-status ut-status--ok', 'RTO ' + rtoNorm + ' matches ' + matches.length + ' Odisha district(s).'));
      } else if (aliasTarget) {
        out.appendChild(el('div', 'ut-status ut-status--ok', 'City "' + q + '" belongs to ' + aliasTarget.charAt(0).toUpperCase() + aliasTarget.slice(1) + ' district.'));
      }
      var list = el('div', 'ut-list-grid');
      matches.forEach(function (d) {
        var rtos = getRtoList(d);
        var c = el('article', 'ut-item-card');
        c.appendChild(el('strong', '', d.name_en + ' (' + d.pin_prefixes + ')'));
        c.appendChild(el('div', 'ut-hub-sub', d.division + ' Postal Division · HQ: ' + d.hq_en + (rtos.length ? ' · RTO: ' + rtos.join(', ') : '') + (d.name_or ? ' · ' + d.name_or : '')));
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
    // v550: 8-unit two-way Odisha Land Converter — Standard (1 Acre = 100 Decimal = 40 Guntha = 4 Mana) + Khordha Settlement toggle
    var mode = 'standard';
    var bar = el('div', 'ut-btn-row');
    var bStd = el('button', 'jv-cat is-active', 'Standard Odisha (1 Acre = 100 Decimal = 40 Guntha = 4 Mana)'); bStd.type = 'button';
    var bKhd = el('button', 'jv-cat', 'Khordha / Bhubaneswar Settlement (1 Acre = 1,000 Decimal = 55 Guntha)'); bKhd.type = 'button';
    bar.append(bStd, bKhd);

    var grid = el('div', 'ut-form-grid');
    var inVal = el('input', ''); inVal.type = 'number'; inVal.step = 'any'; inVal.value = '1';
    var selUnit = el('select', '');
    [
      ['decimal', 'Decimal (ଡିସିମିଲ — 435.6 Sq. Ft)'],
      ['acre', 'Acre (ଏକର — 100 Decimals)'],
      ['guntha', 'Guntha (ଗୁଣ୍ଠ — 40 / Acre)'],
      ['mana', 'Mana (ମାଣ — 4 / Acre · 25 Decimals)'],
      ['bigha', 'Bigha (ବିଘା — 14,400 Sq. Ft · 33.06 Dec)'],
      ['hectare', 'Hectare (ହେକ୍ଟର — 2.471 Acres)'],
      ['sqft', 'Sq. Ft (435.6 / Decimal)'],
      ['sqm', 'Sq. Meter (Sq. m)']
    ].forEach(function (u) { selUnit.appendChild(new Option(u[1], u[0])); });
    selUnit.value = 'acre';
    grid.append(mkField('ulVal', 'Enter Land Area Value', inVal), mkField('ulUnit', 'Select Input Unit (Two-Way Across All 8 Units)', selUnit));
    var out = el('div', 'ut-kpi-grid');
    var note = el('div', 'ut-status ut-status--ok', '');
    host.append(bar, grid, note, out);

    function calc() {
      var v = parseFloat(inVal.value);
      if (isNaN(v) || v < 0) v = 0;
      var decPerAcre = mode === 'khordha' ? 1000 : 100;
      var gunPerAcre = mode === 'khordha' ? 55 : 40;
      var MANA_PER_ACRE = 4;
      var SQFT_PER_ACRE = 43560;
      var SQFT_PER_BIGHA = 14400; // Standard Odisha/Eastern India 20-Katha Bigha (~33.06 Decimals, 3.025 Bigha = 1 Acre)
      var BIGHA_PER_ACRE = SQFT_PER_ACRE / SQFT_PER_BIGHA;
      var SQM_PER_ACRE = 4046.8564224;
      var ACRES_PER_HECTARE = 2.47105381;

      var acres = 0;
      var u = selUnit.value;
      if (u === 'acre') acres = v;
      else if (u === 'decimal') acres = v / decPerAcre;
      else if (u === 'guntha') acres = v / gunPerAcre;
      else if (u === 'mana') acres = v / MANA_PER_ACRE;
      else if (u === 'bigha') acres = v / BIGHA_PER_ACRE;
      else if (u === 'hectare') acres = v * ACRES_PER_HECTARE;
      else if (u === 'sqft') acres = v / SQFT_PER_ACRE;
      else if (u === 'sqm') acres = v / SQM_PER_ACRE;

      note.textContent = mode === 'khordha'
        ? 'Active Scale: Khordha / Bhubaneswar Regional Settlement — 1 Acre = 1,000 Decimals = 55 Guntha = 4 Mana (1 Settlement Decimal = 43.56 Sq. Ft).'
        : 'Active Scale: Standard Odisha Revenue (Bhulekh ROR) — 1 Acre = 100 Decimals = 40 Guntha = 4 Mana (1 Decimal = 435.60 Sq. Ft · 1 Guntha = 1,089 Sq. Ft · 1 Mana = 25 Decimals).';

      out.replaceChildren();
      [
        ['Decimal (ଡିସିମିଲ)', (acres * decPerAcre).toLocaleString('en-IN', { maximumFractionDigits: 4 })],
        ['Acre (ଏକର)', acres.toFixed(4)],
        ['Guntha (ଗୁଣ୍ଠ — ' + gunPerAcre + '/Acre)', (acres * gunPerAcre).toLocaleString('en-IN', { maximumFractionDigits: 3 })],
        ['Mana (ମାଣ — 4/Acre)', (acres * MANA_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 4 })],
        ['Bigha (ବିଘା — 14,400 Sq. Ft)', (acres * BIGHA_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 4 })],
        ['Hectare (ହେକ୍ଟର)', (acres / ACRES_PER_HECTARE).toFixed(4)],
        ['Sq. Ft (435.6/Decimal)', (acres * SQFT_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 2 })],
        ['Sq. Meter (Sq. m)', (acres * SQM_PER_ACRE).toLocaleString('en-IN', { maximumFractionDigits: 2 })]
      ].forEach(function (row) {
        var k = el('div', 'ut-kpi ut-kpi--ok');
        k.append(el('span', 'ut-kpi-k', row[0]), el('span', 'ut-kpi-v', row[1]));
        out.appendChild(k);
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
  if (root) root.CSOUtilGeoV478 = { boot: boot, ODISHA_RTO_MAP: ODISHA_RTO_MAP, CITY_ALIASES: CITY_ALIASES };
})(typeof window !== 'undefined' ? window : null);
