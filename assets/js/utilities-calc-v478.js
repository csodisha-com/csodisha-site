/**
 * v550 Utilities Group 3 — Age, Marks, CGPA & Pay Calculators
 * Powers: age-calculator (Active-Job Presets + Deep Links), negative-marking-calculator,
 * cgpa-percentage-converter (BSE A1-F / CHSE / CBSE / BPUT / Utkal / Sambalpur / Ravenshaw),
 * odisha-salary-calculator (63% DA + July-Oct 2026 4-Month Arrears + City HRA + NPS/GPF/PT + 8th CPC Disclaimer),
 * pet-physical-checker, odia-typing-counter, electricity-solar-calculator (PM Surya Ghar + Payback Period).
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
    ctrl.id = id; f.append(l, ctrl); return f;
  }
  function kpi(k, v, cls) {
    var d = el('div', 'ut-kpi' + (cls ? ' ' + cls : ''));
    d.append(el('span', 'ut-kpi-k', k), el('span', 'ut-kpi-v', v));
    return d;
  }

  function mountAge(host) {
    var PRESETS = [
      { key: 'custom', label: 'Custom Advertisement / Manual Cutoff', cutoff: '2026-01-01', min: 21, max: 38 },
      { key: 'opsc-oas', label: 'OPSC OAS / OCS 2026 (21–38 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 21, max: 38 },
      { key: 'ossc-cgl', label: 'OSSC CGL / Combined Tech 2026 (21–38 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 21, max: 38 },
      { key: 'osssc-ri', label: 'OSSSC RI / ARI / Amin / ICDS 2026 (20–38 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 20, max: 38 },
      { key: 'oprb-constable', label: 'Odisha Police Constable (18–23 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 18, max: 23 },
      { key: 'oprb-si', label: 'Odisha Police SI / Excise SI (21–25 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 21, max: 25 },
      { key: 'oavs-ssb', label: 'OAVS / SSB / LTR Teacher (21–38 yrs · Cutoff 01-Jan-2026)', cutoff: '2026-01-01', min: 21, max: 38 }
    ];

    var grid = el('div', 'ut-form-grid');
    var jobPreset = el('select', '');
    PRESETS.forEach(function (p) { jobPreset.appendChild(new Option(p.label, p.key)); });

    var dob = el('input', ''); dob.type = 'date'; dob.value = '1998-05-15';
    var cut = el('input', ''); cut.type = 'date'; cut.value = '2026-01-01';
    var minA = el('input', ''); minA.type = 'number'; minA.value = '21';
    var maxA = el('input', ''); maxA.type = 'number'; maxA.value = '38';
    var cat = el('select', '');
    [
      ['ur', 'UR / General (+0 yrs)', 0],
      ['sebc-3', 'Odisha SEBC (+3 yrs — Standard / Central OBC)', 3],
      ['sebc-5', 'Odisha SEBC / State Recruitment (+5 yrs)', 5],
      ['sc-st', 'Odisha SC / ST (+5 yrs)', 5],
      ['women', 'Odisha Women (All Categories, +5 yrs)', 5],
      ['pwbd-ur', 'PwD / PwBD (General, +10 yrs)', 10],
      ['pwbd-sebc', 'PwD + SEBC (+13 yrs)', 13],
      ['pwbd-scst', 'PwD + SC / ST / Women (+15 yrs)', 15],
      ['exsm', 'Ex-Servicemen (+5 yrs + Service)', 5]
    ].forEach(function (c) { var o = new Option(c[1], c[0]); o.setAttribute('data-relax', String(c[2])); cat.appendChild(o); });

    // Deep-link query params (?cutoff=YYYY-MM-DD&dob=YYYY-MM-DD&min=...&max=...&cat=...)
    try {
      var qp = new URLSearchParams(window.location.search || '');
      if (qp.get('dob') && /^\d{4}-\d{2}-\d{2}$/.test(qp.get('dob'))) dob.value = qp.get('dob');
      if (qp.get('cutoff') && /^\d{4}-\d{2}-\d{2}$/.test(qp.get('cutoff'))) cut.value = qp.get('cutoff');
      if (qp.get('min')) minA.value = String(Number(qp.get('min')) || 21);
      if (qp.get('max')) maxA.value = String(Number(qp.get('max')) || 38);
      if (qp.get('cat')) cat.value = qp.get('cat');
    } catch (_) {}

    grid.append(
      mkField('agPreset', 'Active Odisha Exam / Job Preset', jobPreset, true),
      mkField('agDob', 'Date of Birth', dob),
      mkField('agCut', 'Advertisement Cutoff Date', cut),
      mkField('agCat', 'Odisha Reservation Category', cat),
      mkField('agMin', 'Min Age (yrs)', minA),
      mkField('agMax', 'UR Max Age (yrs)', maxA)
    );
    var out = el('div', 'ut-kpi-grid');
    var st = el('div', 'ut-status', '');
    var copyRow = el('div', 'ut-btn-row');
    var shareBtn = el('button', 'jv-btn', '🔗 Copy Shareable Cutoff Link'); shareBtn.type = 'button';
    copyRow.appendChild(shareBtn);
    host.append(grid, st, out, copyRow);

    var livePresetsByKey = {};
    PRESETS.forEach(function (p) { livePresetsByKey[p.key] = p; });

    jobPreset.addEventListener('change', function () {
      var p = livePresetsByKey[jobPreset.value];
      if (p && p.key !== 'custom') {
        cut.value = p.cutoff || '2026-01-01';
        minA.value = String(p.min || 21);
        maxA.value = String(p.max || 38);
        calc();
      }
    });

    function calc() {
      var d1 = new Date(dob.value + 'T00:00:00');
      var d2 = new Date(cut.value + 'T00:00:00');
      out.replaceChildren();
      if (isNaN(d1.getTime()) || isNaN(d2.getTime()) || d1 > d2) {
        st.className = 'ut-status ut-status--warn';
        st.textContent = 'Please select a Date of Birth earlier than the Cutoff Date.';
        return;
      }
      var y = d2.getFullYear() - d1.getFullYear();
      var m = d2.getMonth() - d1.getMonth();
      var d = d2.getDate() - d1.getDate();
      if (d < 0) { m -= 1; d += new Date(d2.getFullYear(), d2.getMonth(), 0).getDate(); }
      if (m < 0) { y -= 1; m += 12; }
      var opt = cat.options[cat.selectedIndex] || cat.options[0];
      var relax = Number(opt ? opt.getAttribute('data-relax') : 0) || 0;
      var allowedMax = (Number(maxA.value) || 38) + relax;
      var minReq = Number(minA.value) || 18;
      var ok = y >= minReq && (y < allowedMax || (y === allowedMax && m === 0 && d === 0));
      st.className = 'ut-status ' + (ok ? 'ut-status--ok' : 'ut-status--warn');
      st.textContent = ok
        ? '✓ Eligible on Cutoff Date (within ' + minReq + '–' + allowedMax + ' years after Odisha relaxation).'
        : '✕ Outside age window (' + minReq + '–' + allowedMax + ' years allowed for selected category).';
      out.append(
        kpi('Exact Age on Cutoff', y + ' Y · ' + m + ' M · ' + d + ' D', ok ? 'ut-kpi--ok' : 'ut-kpi--warn'),
        kpi('Category Relaxation', '+' + relax + ' Years'),
        kpi('Effective Upper Limit', allowedMax + ' Years'),
        kpi('Eligibility Status', ok ? 'ELIGIBLE' : 'NOT ELIGIBLE', ok ? 'ut-kpi--ok' : 'ut-kpi--warn')
      );
    }

    shareBtn.addEventListener('click', function () {
      var u = window.location.origin + window.location.pathname + '?cutoff=' + encodeURIComponent(cut.value) + '&dob=' + encodeURIComponent(dob.value) + '&min=' + encodeURIComponent(minA.value) + '&max=' + encodeURIComponent(maxA.value) + '&cat=' + encodeURIComponent(cat.value);
      if (navigator.clipboard) navigator.clipboard.writeText(u).catch(function () {});
      shareBtn.textContent = '✓ Copied Deep-Link URL';
    });

    [dob, cut, minA, maxA, cat].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    calc();

    // Non-blocking hydration of live active jobs from /api/public/jobs-live for instant cutoff presets
    fetch('/api/public/jobs-live', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .catch(function () { return null; })
      .then(function (jd) {
        var list = (jd && Array.isArray(jd.jobs)) ? jd.jobs : ((jd && Array.isArray(jd.items)) ? jd.items : []);
        list.slice(0, 8).forEach(function (job) {
          var key = 'live-' + String(job.slug || job.id || '');
          if (!job.title_en || livePresetsByKey[key]) return;
          var cDate = String(job.age_cutoff_date || job.last_date || '2026-01-01').slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(cDate)) cDate = '2026-01-01';
          livePresetsByKey[key] = { key: key, label: 'Live Job: ' + job.title_en.slice(0, 56), cutoff: cDate, min: Number(job.min_age || 21), max: Number(job.max_age || 38) };
          jobPreset.appendChild(new Option('🔴 ' + livePresetsByKey[key].label + ' (Cutoff ' + cDate + ')', key));
        });
      });
  }

  function mountNegativeMarking(host) {
    var grid = el('div', 'ut-form-grid');
    var tot = el('input', ''); tot.type = 'number'; tot.value = '100';
    var cor = el('input', ''); cor.type = 'number'; cor.value = '72';
    var wrg = el('input', ''); wrg.type = 'number'; wrg.value = '16';
    var mpc = el('input', ''); mpc.type = 'number'; mpc.step = '0.5'; mpc.value = '1';
    var pen = el('select', '');
    [['0.25', '-0.25 (1/4th — OSSC / OSSSC / IBPS)'], ['0.333333', '-0.33 (1/3rd — OPSC OAS / UPSC / RRB)'], ['0.50', '-0.50 (1/2nd — SSC / Special)'], ['0', '0 (No Negative Marking — OTET / OSSTET / CTET)']].forEach(function (p) { pen.appendChild(new Option(p[1], p[0])); });
    grid.append(mkField('nmTot', 'Total Questions', tot), mkField('nmCor', 'Correct Answers', cor), mkField('nmWrg', 'Wrong Answers', wrg), mkField('nmMpc', 'Marks per Correct', mpc), mkField('nmPen', 'Negative Penalty Factor', pen));
    var out = el('div', 'ut-kpi-grid');
    host.append(grid, out);

    function calc() {
      var T = Math.max(1, Number(tot.value) || 0);
      var C = Math.max(0, Number(cor.value) || 0);
      var W = Math.max(0, Number(wrg.value) || 0);
      var M = Math.max(0.25, Number(mpc.value) || 1);
      var P = Number(pen.value) || 0;
      var pos = C * M;
      var neg = W * M * P;
      var net = pos - neg;
      var maxMarks = T * M;
      var pct = (net / maxMarks) * 100;
      var acc = (C + W) > 0 ? (C / (C + W)) * 100 : 0;
      out.replaceChildren(
        kpi('Net Score', net.toFixed(2) + ' / ' + maxMarks, 'ut-kpi--ok'),
        kpi('Percentage', pct.toFixed(2) + '%'),
        kpi('Penalty Deducted', '-' + neg.toFixed(2), neg > 0 ? 'ut-kpi--warn' : ''),
        kpi('Accuracy', acc.toFixed(1) + '% (' + Math.max(0, T - C - W) + ' Unattempted)')
      );
    }
    [tot, cor, wrg, mpc, pen].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    calc();
  }

  function mountCgpa(host) {
    var BSE_GRADES = {
      A1: { range: '90% – 100%', mid: 95, desc: 'Outstanding (A1 — 540–600 / 600)' },
      A2: { range: '80% – 89%', mid: 84.5, desc: 'Excellent (A2 — 480–539 / 600)' },
      B1: { range: '70% – 79%', mid: 74.5, desc: 'Very Good (B1 — 420–479 / 600)' },
      B2: { range: '60% – 69%', mid: 64.5, desc: 'Good / 1st Div (B2 — 360–419 / 600)' },
      C: { range: '50% – 59%', mid: 54.5, desc: 'Above Average / 2nd Div (C — 300–359 / 600)' },
      D: { range: '40% – 49%', mid: 44.5, desc: 'Average / 3rd Div (D — 240–299 / 600)' },
      E: { range: '33% – 39%', mid: 36, desc: 'Fair / Pass (E — 198–239 / 600)' },
      F: { range: 'Below 33%', mid: 25, desc: 'Fail / Needs Compartment (F — <198 / 600)' }
    };

    var grid = el('div', 'ut-form-grid');
    var board = el('select', '');
    [
      ['bput', 'BPUT Odisha — (CGPA − 0.5) × 10'],
      ['utkal-cbcs', 'Utkal / Sambalpur / Ravenshaw / Berhampur CBCS — (CGPA − 0.5) × 10'],
      ['utkal-10x', 'Utkal / Ravenshaw / Sambalpur (Direct 10× Gazette) — CGPA × 10'],
      ['cbse', 'CBSE / NCERT 10-Point — CGPA × 9.5'],
      ['chse', 'CHSE Odisha (+2 Council) — Marks / CGPA × 10'],
      ['bse', 'BSE Odisha HSC (Class 10 Official A1–F Grade Scale)']
    ].forEach(function (b) { board.appendChild(new Option(b[1], b[0])); });

    var inp = el('input', ''); inp.type = 'number'; inp.step = '0.01'; inp.min = '0'; inp.max = '10'; inp.value = '8.25';
    var bseSel = el('select', '');
    Object.keys(BSE_GRADES).forEach(function (g) { bseSel.appendChild(new Option('Grade ' + g + ' (' + BSE_GRADES[g].range + ')', g)); });

    var valField = mkField('cgVal', 'Enter CGPA / SGPA (0 – 10)', inp);
    var bseField = mkField('cgBseGrade', 'Select BSE Odisha Grade (A1–F)', bseSel);
    grid.append(mkField('cgBoard', 'Official Odisha / National Board Formula', board, true), valField, bseField);
    var out = el('div', 'ut-kpi-grid');
    host.append(grid, out);

    function calc() {
      var b = board.value;
      var isBse = b === 'bse';
      bseField.hidden = !isBse;
      valField.hidden = isBse;

      if (isBse) {
        var g = BSE_GRADES[bseSel.value] || BSE_GRADES.A1;
        out.replaceChildren(
          kpi('BSE Odisha Marks Range', g.range, bseSel.value === 'F' ? 'ut-kpi--warn' : 'ut-kpi--ok'),
          kpi('Representative Mid %', g.mid.toFixed(1) + '%'),
          kpi('Official Classification', g.desc)
        );
        return;
      }

      var c = Math.max(0, Math.min(10, parseFloat(inp.value) || 0));
      var pct = 0; var formula = '';
      if (b === 'bput' || b === 'utkal-cbcs') { pct = Math.max(0, (c - 0.5) * 10); formula = '(CGPA − 0.5) × 10'; }
      else if (b === 'cbse') { pct = Math.min(100, c * 9.5); formula = 'CGPA × 9.5'; }
      else if (b === 'chse') { pct = Math.min(100, c * 10); formula = 'CHSE Odisha (× 10)'; }
      else { pct = Math.min(100, c * 10); formula = 'CGPA × 10 (Direct CBCS)'; }
      var divn = pct >= 75 ? 'First Class with Distinction' : (pct >= 60 ? 'First Class / Division' : (pct >= 50 ? 'Second Class / Division' : (pct >= 33 ? 'Pass / Third Division' : 'Below Pass')));
      out.replaceChildren(
        kpi('Equivalent Percentage', pct.toFixed(2) + '%', 'ut-kpi--ok'),
        kpi('Division / Class', divn),
        kpi('Applied Official Formula', formula)
      );
    }
    board.addEventListener('change', calc); inp.addEventListener('input', calc); bseSel.addEventListener('change', calc); calc();
  }

  function mountSalary(host) {
    var LEVELS = [
      [1, 16600], [2, 17200], [3, 18000], [4, 19900], [5, 21700], [6, 23600],
      [7, 25500], [8, 29200], [9, 35400], [10, 44900], [11, 47600], [12, 56100],
      [13, 67700], [14, 78800], [15, 118500], [16, 123100], [17, 131100]
    ];
    var grid = el('div', 'ut-form-grid');
    var selLvl = el('select', '');
    LEVELS.forEach(function (l) { selLvl.appendChild(new Option('ORSP 2017 Level ' + l[0] + ' (Entry Basic ₹' + l[1].toLocaleString('en-IN') + ')', String(l[1]))); });
    selLvl.value = '35400';
    var basic = el('input', ''); basic.type = 'number'; basic.value = '35400';
    // v550: Default 63% Odisha & Central DA (effective July 1, 2026)
    var da = el('input', ''); da.type = 'number'; da.step = '0.5'; da.value = '63';
    var hra = el('select', '');
    [
      ['16', '16% — Bhubaneswar / Cuttack / Rourkela / Berhampur / Sambalpur / Puri'],
      ['12', '12% — Other District HQ Towns'],
      ['8', '8% — Sub-Divisional / NAC Areas'],
      ['4', '4% — Rural / Block Posting']
    ].forEach(function (h) { hra.appendChild(new Option(h[1], h[0])); });
    var pfMode = el('select', '');
    [['nps', 'NPS (10% Employee + 14% Govt Contribution)'], ['gpf', 'GPF (Old Pension — 6% Min Employee)']].forEach(function (p) { pfMode.appendChild(new Option(p[1], p[0])); });
    var ptGis = el('input', ''); ptGis.type = 'number'; ptGis.value = '200';
    var fitment = el('select', '');
    [['1.92', '1.92× Illustrative Fitment'], ['2.28', '2.28× Illustrative Fitment'], ['2.57', '2.57× Illustrative Fitment']].forEach(function (f) { fitment.appendChild(new Option(f[1], f[0])); });

    grid.append(
      mkField('salLvl', 'ORSP 2017 / Central Pay Level (1–17)', selLvl),
      mkField('salBasic', 'Current Basic Pay (₹)', basic),
      mkField('salDa', 'Odisha / Central DA (%) — Default 63% (w.e.f. July 1, 2026)', da),
      mkField('salHra', 'Odisha City / District HRA Slab', hra),
      mkField('salPf', 'Pension Deduction Mode (NPS / GPF)', pfMode),
      mkField('salGis', 'Prof. Tax + GIS Deduction (₹)', ptGis),
      mkField('salCpc', '8th CPC Illustrative Fitment Factor', fitment)
    );
    var out = el('div', 'ut-kpi-grid');
    var cpcNote = el('div', 'ut-status ut-status--warn', '⚠️ 8th CPC Illustrative Projection Disclaimer: The 8th CPC estimated Basic Pay shown above is strictly an illustrative mathematical projection and NOT an official Government of Odisha or Central Government notification.');
    host.append(grid, out, cpcNote);

    selLvl.addEventListener('change', function () { basic.value = selLvl.value; calc(); });
    function calc() {
      var B = Math.max(0, Number(basic.value) || 0);
      var daPct = Math.max(0, Number(da.value) || 0);
      var hraPct = Math.max(0, Number(hra.value) || 0);
      var daAmt = Math.round(B * (daPct / 100));
      var hraAmt = Math.round(B * (hraPct / 100));
      var gross = B + daAmt + hraAmt;
      var isGpf = pfMode.value === 'gpf';
      var pfEmp = isGpf ? Math.round(B * 0.06) : Math.round((B + daAmt) * 0.10);
      var npsGov = isGpf ? 0 : Math.round((B + daAmt) * 0.14);
      var ded = pfEmp + (Number(ptGis.value) || 0);
      var net = Math.max(0, gross - ded);

      // July–Oct 2026 4-Month DA Arrears (60% -> 63% hike = +3% of Basic × 4 months)
      var diffPct = Math.max(0, daPct - 60);
      var monthlyHike = Math.round(B * (diffPct / 100));
      var arrears4m = monthlyHike * 4;
      var est8thBasic = Math.round(B * (parseFloat(fitment.value) || 1.92));

      out.replaceChildren(
        kpi('Gross Monthly Salary', '₹' + gross.toLocaleString('en-IN'), 'ut-kpi--ok'),
        kpi('In-Hand Net Take-Home', '₹' + net.toLocaleString('en-IN'), 'ut-kpi--ok'),
        kpi('DA (' + daPct + '%) + HRA (' + hraPct + '%)', '₹' + daAmt.toLocaleString('en-IN') + ' + ₹' + hraAmt.toLocaleString('en-IN')),
        kpi('July–Oct 2026 DA Arrears (4 Months, 60%→' + daPct + '%)', '₹' + arrears4m.toLocaleString('en-IN') + ' (₹' + monthlyHike.toLocaleString('en-IN') + '/mo)', 'ut-kpi--ok'),
        kpi(isGpf ? 'GPF (6%) + PT/GIS' : 'NPS (10%) / Govt (14%)', isGpf ? ('₹' + ded.toLocaleString('en-IN')) : ('₹' + pfEmp.toLocaleString('en-IN') + ' / ₹' + npsGov.toLocaleString('en-IN'))),
        kpi('8th CPC Illustrative Basic (' + fitment.value + '×)', '₹' + est8thBasic.toLocaleString('en-IN') + ' (Illustrative)', 'ut-kpi--warn')
      );
    }
    [basic, da, hra, pfMode, ptGis, fitment].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    calc();
  }

  function mountPet(host) {
    var grid = el('div', 'ut-form-grid');
    var force = el('select', '');
    [['police-constable', 'Odisha Police Constable / SI'], ['forest-guard', 'OSSSC Forest Guard / Forester'], ['excise', 'Odisha Excise Constable']].forEach(function (f) { force.appendChild(new Option(f[1], f[0])); });
    var gen = el('select', ''); gen.append(new Option('Male', 'male'), new Option('Female', 'female'));
    var cat = el('select', ''); cat.append(new Option('UR / SEBC', 'ur'), new Option('SC / ST', 'scst'));
    var ht = el('input', ''); ht.type = 'number'; ht.value = '170';
    var wt = el('input', ''); wt.type = 'number'; wt.value = '62';
    var ch = el('input', ''); ch.type = 'number'; ch.value = '82';
    grid.append(mkField('ptForce', 'Recruitment Cadre', force), mkField('ptGen', 'Gender', gen), mkField('ptCat', 'Category', cat), mkField('ptHt', 'Height (cm)', ht), mkField('ptWt', 'Weight (kg)', wt), mkField('ptCh', 'Unexpanded Chest (cm, Male)', ch));
    var st = el('div', 'ut-status', '');
    var out = el('div', 'ut-kpi-grid');
    host.append(grid, st, out);

    function calc() {
      var isM = gen.value === 'male';
      var isSc = cat.value === 'scst';
      var minHt = isM ? (isSc ? 163 : 168) : (isSc ? 150 : 155);
      var minWt = isM ? (isSc ? 50 : 55) : (isSc ? 45 : 47.5);
      var minCh = isM ? (isSc ? 76 : 79) : 0;
      var hOk = Number(ht.value) >= minHt;
      var wOk = Number(wt.value) >= minWt;
      var cOk = !isM || Number(ch.value) >= minCh;
      var allOk = hOk && wOk && cOk;
      var runSpec = force.value === 'forest-guard'
        ? (isM ? '25 km Walk in 4 Hours' : '16 km Walk in 4 Hours')
        : (isM ? '1.6 km Run in 7 Min' : '1.6 km Run in 9 Min');
      st.className = 'ut-status ' + (allOk ? 'ut-status--ok' : 'ut-status--warn');
      st.textContent = allOk ? '✓ Meets Odisha PMT Physical Standard Benchmarks!' : '✕ Below one or more standard PMT cutoffs — review detailed cells below.';
      out.replaceChildren(
        kpi('Height Required', minHt + ' cm (You: ' + ht.value + ' cm)', hOk ? 'ut-kpi--ok' : 'ut-kpi--warn'),
        kpi('Weight Required', minWt + ' kg (You: ' + wt.value + ' kg)', wOk ? 'ut-kpi--ok' : 'ut-kpi--warn'),
        kpi('Chest (Male)', isM ? (minCh + ' cm (+5 exp)') : 'Not Applicable', cOk ? 'ut-kpi--ok' : 'ut-kpi--warn'),
        kpi('PET Endurance Event', runSpec)
      );
    }
    [force, gen, cat, ht, wt, ch].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    calc();
  }

  function mountOdiaTyping(host) {
    var PHONETIC = [
      ['odisha', 'ଓଡ଼ିଶା'], ['namaskar', 'ନମସ୍କାର'], ['bharat', 'ଭାରତ'], ['sarkar', 'ସରକାର'], ['yojana', 'ଯୋଜନା'],
      ['pariksha', 'ପରୀକ୍ଷା'], ['chakiri', 'ଚାକିରି'], ['vidyalaya', 'ବିଦ୍ୟାଳୟ'], ['chhatra', 'ଛାତ୍ର'], ['shikhya', 'ଶିକ୍ଷା'],
      ['cuttack', 'କଟକ'], ['puri', 'ପୁରୀ'], ['bhubaneswar', 'ଭୁବନେଶ୍ୱର'], ['sambalpur', 'ସମ୍ବଲପୁର'], ['odia', 'ଓଡ଼ିଆ']
    ];
    var grid = el('div', 'ut-form-grid');
    var ta = el('textarea', ''); ta.placeholder = 'Type English phonetic words (e.g. namaskar odisha sarkar yojana) or paste Odia/English essay…';
    grid.appendChild(mkField('otTa', 'Odia Phonetic Pad & Essay Counter', ta, true));
    var acts = el('div', 'ut-btn-row');
    var btnConv = el('button', 'jv-btn jv-btn--primary', 'Convert Common Odisha Words → ଓଡ଼ିଆ'); btnConv.type = 'button';
    var btnCopy = el('button', 'jv-btn', '📋 Copy Text'); btnCopy.type = 'button';
    acts.append(btnConv, btnCopy);
    var out = el('div', 'ut-kpi-grid');
    host.append(grid, acts, out);

    function updateStats() {
      var s = ta.value || '';
      var words = s.trim() ? s.trim().split(/\s+/).length : 0;
      var chars = s.length;
      var odiaChars = (s.match(/[\u0B00-\u0B7F]/g) || []).length;
      var readMin = Math.max(1, Math.ceil(words / 180));
      out.replaceChildren(
        kpi('Words', String(words), 'ut-kpi--ok'),
        kpi('Characters (with spaces)', String(chars)),
        kpi('Odia Unicode Chars', String(odiaChars)),
        kpi('Est. Reading Time', readMin + ' min')
      );
    }
    btnConv.addEventListener('click', function () {
      var s = ta.value;
      PHONETIC.forEach(function (p) { s = s.replace(new RegExp('\\b' + p[0] + '\\b', 'gi'), p[1]); });
      ta.value = s; updateStats();
    });
    btnCopy.addEventListener('click', function () {
      if (navigator.clipboard) navigator.clipboard.writeText(ta.value || '').catch(function () {});
    });
    ta.addEventListener('input', updateStats);
    updateStats();
  }

  function mountElectricitySolar(host) {
    var grid = el('div', 'ut-form-grid');
    var discom = el('select', '');
    ['TPCODL (Central Odisha)', 'TPNODL (Northern Odisha)', 'TPSODL (Southern Odisha)', 'TPWODL (Western Odisha)'].forEach(function (d) { discom.appendChild(new Option(d, d)); });
    var units = el('input', ''); units.type = 'number'; units.value = '260';
    var kw = el('select', '');
    [
      ['1', '1 kW Rooftop Solar (₹30,000 Central Subsidy)'],
      ['2', '2 kW Rooftop Solar (₹60,000 Central Subsidy)'],
      ['3', '3 kW+ Rooftop Solar (₹78,000 Max Central Subsidy)'],
      ['5', '5 kW Rooftop Solar (₹78,000 Capped Subsidy)']
    ].forEach(function (k) { kw.appendChild(new Option(k[1], k[0])); });
    kw.value = '3';
    grid.append(mkField('elDis', 'Odisha DISCOM', discom), mkField('elUnits', 'Monthly Consumption (Units / kWh)', units), mkField('elKw', 'PM Surya Ghar Solar Plant Size', kw));
    var out = el('div', 'ut-kpi-grid');
    host.append(grid, out);

    function calcBill(u) {
      var energy = 0;
      if (u <= 50) energy = u * 3.0;
      else if (u <= 200) energy = 50 * 3.0 + (u - 50) * 4.8;
      else if (u <= 400) energy = 50 * 3.0 + 150 * 4.8 + (u - 200) * 5.8;
      else energy = 50 * 3.0 + 150 * 4.8 + 200 * 5.8 + (u - 400) * 6.2;
      return Math.round(energy + 40 + (energy * 0.04));
    }

    function calc() {
      var u = Math.max(0, Number(units.value) || 0);
      var totalBill = calcBill(u);
      var plant = Number(kw.value) || 3;
      var subsidy = plant === 1 ? 30000 : (plant === 2 ? 60000 : 78000);
      var grossCost = plant === 1 ? 65000 : (plant === 2 ? 125000 : (plant === 3 ? 175000 : 275000));
      var netCost = Math.max(0, grossCost - subsidy);
      var monthlyGen = plant * 120;
      var netUnitsAfterSolar = Math.max(0, u - monthlyGen);
      var postSolarBill = netUnitsAfterSolar > 0 ? calcBill(netUnitsAfterSolar) : 40;
      var monthlySavings = Math.max(0, totalBill - postSolarBill);
      var annualSavings = monthlySavings * 12;
      var paybackYrs = annualSavings > 0 ? (netCost / annualSavings).toFixed(1) + ' Years' : '—';

      out.replaceChildren(
        kpi('Est. Monthly ' + discom.value.split(' ')[0] + ' Bill', '₹' + totalBill.toLocaleString('en-IN'), 'ut-kpi--ok'),
        kpi('PM Surya Ghar Central Subsidy', '₹' + subsidy.toLocaleString('en-IN'), 'ut-kpi--ok'),
        kpi('Est. Monthly / Annual Savings', '₹' + monthlySavings.toLocaleString('en-IN') + '/mo · ₹' + annualSavings.toLocaleString('en-IN') + '/yr', 'ut-kpi--ok'),
        kpi('Est. Solar Payback Period', paybackYrs + ' (Net ~₹' + netCost.toLocaleString('en-IN') + ' after subsidy)'),
        kpi('Est. Solar Generation', '~' + monthlyGen + ' Units / month (' + plant + ' kW)')
      );
    }
    [discom, units, kw].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    calc();
  }

  function boot() {
    var host = document.getElementById('cso-util-tool-host');
    if (!host) return;
    var tool = host.getAttribute('data-util-tool');
    if (tool === 'age-calculator') mountAge(host);
    else if (tool === 'negative-marking-calculator') mountNegativeMarking(host);
    else if (tool === 'cgpa-percentage-converter') mountCgpa(host);
    else if (tool === 'odisha-salary-calculator') mountSalary(host);
    else if (tool === 'pet-physical-checker') mountPet(host);
    else if (tool === 'odia-typing-counter') mountOdiaTyping(host);
    else if (tool === 'electricity-solar-calculator') mountElectricitySolar(host);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  if (root) root.CSOUtilCalcV478 = { boot: boot };
})(typeof window !== 'undefined' ? window : null);
