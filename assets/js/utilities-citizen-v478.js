/**
 * v478 Utilities Groups 4, 5 & 6 — Govt Portals & DBT, Odisha 2026-27 Calendar, Helplines & OTR Checklists
 * Powers: govt-portals, edistrict-certificate-helper, dbt-ifsc-lookup, apaar-abc-id-helper,
 *         calendar, helplines, otr-document-checklist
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

  function mountGovtPortals(host) {
    var warn = el('div', 'ut-status ut-status--warn', '🛡 Anti-Scam Safety: Official Odisha & Central portals ALWAYS end in .gov.in or .nic.in. Never share Aadhaar OTP on third-party .com/.in lookalike sites.');
    var grid = el('div', 'ut-form-grid');
    var qIn = el('input', ''); qIn.type = 'search'; qIn.placeholder = 'Search Bhulekh, e-District, SAMS, Subhadra, OSSP, DigiLocker…';
    var catSel = el('select', '');
    [['all', 'All Verified Portals'], ['citizen-services', 'Citizen Services'], ['certificates', 'Certificates & DigiLocker'], ['land-revenue', 'Land & Bhulekh'], ['education', 'Education & Scholarships'], ['welfare-dbt', 'Welfare & DBT'], ['transport', 'Transport & RTO']].forEach(function (c) { catSel.appendChild(new Option(c[1], c[0])); });
    grid.append(mkField('gpQ', 'Search Verified Portal', qIn), mkField('gpCat', 'Portal Category', catSel));
    var out = el('div', 'ut-list-grid');
    host.append(warn, grid, out);
    var items = [];

    function render() {
      out.replaceChildren();
      var q = qIn.value.trim().toLowerCase();
      var cat = catSel.value;
      items.filter(function (p) {
        if (cat !== 'all' && p.category !== cat) return false;
        if (q && !(p.title_en + ' ' + p.title_or + ' ' + p.summary_en + ' ' + p.official_url).toLowerCase().includes(q)) return false;
        return true;
      }).forEach(function (p) {
        var c = el('article', 'ut-item-card');
        var top = el('div', 'ut-chips');
        top.appendChild(el('span', 'jv-chip jv-chip--cat', '✓ Verified ' + (p.domain_badge || '.gov.in')));
        if (p.helpline) top.appendChild(el('span', 'jv-chip', '☎ ' + p.helpline));
        c.append(top, el('strong', '', p.title_en));
        if (p.title_or) c.appendChild(el('div', 'ut-hub-sub', p.title_or));
        c.appendChild(el('div', 'ut-hub-sub', p.summary_en));
        var a = el('a', 'jv-btn jv-btn--primary', 'Open Official Portal ↗');
        a.href = p.official_url; a.target = '_blank'; a.rel = 'noopener noreferrer';
        c.appendChild(a);
        out.appendChild(c);
      });
    }
    qIn.addEventListener('input', render); catSel.addEventListener('change', render);
    fetch('/api/public/utilities/portals', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (d) { items = (d && d.items) || []; render(); });
  }

  function mountEdistrict(host) {
    var CERTS = {
      resident: { title: 'Resident / Domicile Certificate (Odisha)', validity: 'Permanent (until address changes)', fee: '₹30 (Mo Seba Kendra) / Free Online', docs: ['Aadhaar Card / Voter ID', 'ROR (Patta) / Holding Tax Receipt / Electricity Bill', 'Self-Declaration Form', 'Passport Photograph'] },
      income: { title: 'Annual Family Income Certificate', validity: '1 Financial Year (valid up to 31 March)', fee: '₹30 (Mo Seba Kendra)', docs: ['Aadhaar Card', 'Salary Slip / Form-16 / Land Record (ROR)', 'Ration Card (if NFSA/SFSS)', 'Self-Declaration of Annual Income'] },
      caste: { title: 'Caste Certificate (SC / ST / OBC / SEBC)', validity: 'Permanent (Non-Creamy Layer SEBC/OBC requires renewal every 3 yrs)', fee: '₹30 (Mo Seba Kendra)', docs: ['Aadhaar Card', 'ROR (Patta) showing Caste/Sub-Caste of Father/Grandfather', 'School Leaving Certificate (SLC) / HSC Certificate', 'Father/Paternal Relative Caste Certificate (if available)'] },
      legalheir: { title: 'Legal Heir Certificate (ଉତ୍ତରାଧିକାରୀ ପ୍ରମାଣପତ୍ର)', validity: 'Permanent for stated purpose', fee: '₹30 (Mo Seba Kendra)', docs: ['Death Certificate of Deceased', 'Aadhaar Cards of All Legal Heirs', 'Affidavit / Self-Declaration listing all Class-I Heirs', 'RI Field Enquiry Verification'] }
    };
    var sel = el('select', '');
    Object.keys(CERTS).forEach(function (k) { sel.appendChild(new Option(CERTS[k].title, k)); });
    var out = el('div', '');
    host.append(mkField('edCert', 'Select e-District Odisha Certificate', sel, true), out);

    function render() {
      var c = CERTS[sel.value];
      out.replaceChildren();
      var kpis = el('div', 'ut-kpi-grid');
      [['Official Validity', c.validity], ['Citizen Fee', c.fee], ['Official Portal', 'edistrict.odisha.gov.in']].forEach(function (k) {
        var d = el('div', 'ut-kpi ut-kpi--ok'); d.append(el('span', 'ut-kpi-k', k[0]), el('span', 'ut-kpi-v', k[1])); kpis.appendChild(d);
      });
      var ul = el('ul', 'ut-check-list');
      c.docs.forEach(function (docTxt) {
        var li = el('li', 'ut-check-item');
        var lbl = el('label', 'ut-check-lbl');
        var cb = el('input', ''); cb.type = 'checkbox';
        cb.addEventListener('change', function () { li.classList.toggle('is-checked', cb.checked); });
        lbl.append(cb, el('span', '', docTxt)); li.appendChild(lbl); ul.appendChild(li);
      });
      var go = el('a', 'jv-btn jv-btn--primary', 'Apply on e-District Odisha ↗');
      go.href = 'https://edistrict.odisha.gov.in/'; go.target = '_blank'; go.rel = 'noopener noreferrer';
      var row = el('div', 'ut-btn-row'); row.appendChild(go);
      out.append(kpis, ul, row);
    }
    sel.addEventListener('change', render); render();
  }

  function mountDbtIfsc(host) {
    var BANKS = [
      { ifsc: 'SBIN0000041', bank: 'State Bank of India (SBI)', branch: 'Bhubaneswar Main Branch', district: 'Khordha', micr: '751002002' },
      { ifsc: 'SBIN0000059', bank: 'State Bank of India (SBI)', branch: 'Cuttack Main Branch', district: 'Cuttack', micr: '753002002' },
      { ifsc: 'SBIN0000171', bank: 'State Bank of India (SBI)', branch: 'Sambalpur Main Branch', district: 'Sambalpur', micr: '768002002' },
      { ifsc: 'SBIN0000033', bank: 'State Bank of India (SBI)', branch: 'Berhampur Main Branch', district: 'Ganjam', micr: '760002002' },
      { ifsc: 'SBIN0000158', bank: 'State Bank of India (SBI)', branch: 'Puri Main Branch', district: 'Puri', micr: '752002002' },
      { ifsc: 'SBIN0000167', bank: 'State Bank of India (SBI)', branch: 'Rourkela Township', district: 'Sundargarh', micr: '769002002' },
      { ifsc: 'UCBA0000060', bank: 'UCO Bank (SLBC Lead Bank Odisha)', branch: 'Bhubaneswar Main', district: 'Khordha', micr: '751028002' },
      { ifsc: 'PUNB0010500', bank: 'Punjab National Bank (PNB)', branch: 'Bapuji Nagar Bhubaneswar', district: 'Khordha', micr: '751024002' },
      { ifsc: 'CBIN0280259', bank: 'Central Bank of India', branch: 'Cuttack Buxi Bazar', district: 'Cuttack', micr: '753016002' },
      { ifsc: 'OdishaGramya', bank: 'Odisha Gramya Bank (OGB)', branch: 'IFSC Prefix: IOBA0ROGB01', district: 'All Odisha', micr: 'Statewide' },
      { ifsc: 'UtkalGrameen', bank: 'Utkal Grameen Bank (UGB)', branch: 'IFSC Prefix: SBIN0RRUTGB', district: 'Western & Southern Odisha', micr: 'Statewide' }
    ];
    var qIn = el('input', ''); qIn.type = 'search'; qIn.placeholder = 'Search Odisha Bank, IFSC (e.g. SBIN0000041), Branch, or District…';
    var out = el('div', 'ut-list-grid');
    var guide = el('div', 'ut-status ut-status--ok', 'Aadhaar–NPCI DBT Seeding Check (Subhadra / CM-KISAN / OSSP): Visit your bank branch with Aadhaar + Passbook and submit the NPCI Aadhaar Mapper Consent Form, or verify status on myaadhaar.uidai.gov.in -> Bank Seeding Status.');
    host.append(mkField('ifscQ', 'Search Odisha Bank IFSC / MICR', qIn, true), guide, out);

    function render() {
      out.replaceChildren();
      var q = qIn.value.trim().toLowerCase();
      BANKS.filter(function (b) { return !q || (b.ifsc + ' ' + b.bank + ' ' + b.branch + ' ' + b.district).toLowerCase().includes(q); }).forEach(function (b) {
        var c = el('article', 'ut-item-card');
        c.append(el('strong', '', b.bank + ' — ' + b.ifsc), el('div', 'ut-hub-sub', b.branch + ' · ' + b.district + ' · MICR: ' + b.micr));
        out.appendChild(c);
      });
    }
    qIn.addEventListener('input', render); render();
  }

  function mountApaar(host) {
    var grid = el('div', 'ut-form-grid');
    var aadhaarName = el('input', ''); aadhaarName.type = 'text'; aadhaarName.placeholder = 'Exact Name on Aadhaar Card';
    var udiseName = el('input', ''); udiseName.type = 'text'; udiseName.placeholder = 'Exact Name on School UDISE+ / BSE Certificate';
    var aadhaarDob = el('input', ''); aadhaarDob.type = 'date';
    var udiseDob = el('input', ''); udiseDob.type = 'date';
    grid.append(mkField('apAN', 'Name on Aadhaar', aadhaarName), mkField('apUN', 'Name on UDISE+ / BSE / CHSE', udiseName), mkField('apAD', 'DOB on Aadhaar', aadhaarDob), mkField('apUD', 'DOB on School Record', udiseDob));
    var st = el('div', 'ut-status', 'Enter your Aadhaar and School/College record details to verify APAAR / ABC ID demographic match before applying.');
    var acts = el('div', 'ut-btn-row');
    var abcA = el('a', 'jv-btn jv-btn--primary', 'Open ABC / APAAR Portal (abc.gov.in) ↗'); abcA.href = 'https://www.abc.gov.in/'; abcA.target = '_blank'; abcA.rel = 'noopener noreferrer';
    var dlA = el('a', 'jv-btn', 'Open DigiLocker ↗'); dlA.href = 'https://www.digilocker.gov.in/'; dlA.target = '_blank'; dlA.rel = 'noopener noreferrer';
    acts.append(abcA, dlA);
    host.append(grid, st, acts);

    function check() {
      var n1 = aadhaarName.value.trim().toLowerCase().replace(/\s+/g, ' ');
      var n2 = udiseName.value.trim().toLowerCase().replace(/\s+/g, ' ');
      if (!n1 || !n2) return;
      var nameMatch = n1 === n2;
      var dobMatch = !aadhaarDob.value || !udiseDob.value || aadhaarDob.value === udiseDob.value;
      st.className = 'ut-status ' + (nameMatch && dobMatch ? 'ut-status--ok' : 'ut-status--warn');
      st.textContent = (nameMatch && dobMatch)
        ? '✓ Exact Demographic Match! Your Aadhaar & UDISE+ PEN / College record are ready for instant 12-digit APAAR / ABC ID generation.'
        : '⚠ Mismatch Detected (' + (!nameMatch ? 'Name spelling differs' : '') + (!nameMatch && !dobMatch ? ' & ' : '') + (!dobMatch ? 'DOB differs' : '') + '). Update UDISE+ via your School Headmaster or Aadhaar via Seva Kendra first.';
    }
    [aadhaarName, udiseName, aadhaarDob, udiseDob].forEach(function (x) { x.addEventListener('input', check); x.addEventListener('change', check); });
  }

  function mountCalendar(host) {
    var grid = el('div', 'ut-form-grid');
    var yr = el('select', ''); yr.append(new Option('All Years (2026–27)', 'all'), new Option('2026', '2026'), new Option('2027', '2027'));
    var tp = el('select', '');
    [['all', 'All Types'], ['gazetted', 'Odisha Govt Gazetted'], ['optional', 'Optional Holidays'], ['bank', 'Bank Holidays'], ['exam-window', 'Major Exam Windows']].forEach(function (t) { tp.appendChild(new Option(t[1], t[0])); });
    grid.append(mkField('calYr', 'Year', yr), mkField('calTp', 'Holiday / Calendar Type', tp));
    var acts = el('div', 'ut-btn-row');
    var expBtn = el('button', 'jv-btn jv-btn--primary', '📅 Export Matching Calendar (.ics)'); expBtn.type = 'button';
    acts.appendChild(expBtn);
    var out = el('div', 'ut-list-grid');
    host.append(grid, acts, out);
    var items = [];

    function filtered() {
      return items.filter(function (h) {
        if (yr.value !== 'all' && String(h.year_num) !== yr.value) return false;
        if (tp.value !== 'all' && h.holiday_type !== tp.value) return false;
        return true;
      });
    }
    function render() {
      out.replaceChildren();
      filtered().forEach(function (h) {
        var c = el('article', 'ut-item-card');
        var top = el('div', 'ut-chips');
        top.append(el('span', 'jv-chip jv-chip--cat', h.holiday_date), el('span', 'jv-chip', h.holiday_type));
        c.append(top, el('strong', '', h.title_en));
        if (h.title_or) c.appendChild(el('div', 'ut-hub-sub', h.title_or));
        if (h.notes_en) c.appendChild(el('div', 'ut-hub-sub', h.notes_en));
        out.appendChild(c);
      });
    }
    expBtn.addEventListener('click', function () {
      var list = filtered().map(function (h) { return { date: h.holiday_date, title: h.title_en, notes: h.notes_en }; });
      if (list.length && root.CSOUtilHandoff) root.CSOUtilHandoff.downloadIcs('odisha-calendar-2026-27.ics', list);
    });
    yr.addEventListener('change', render); tp.addEventListener('change', render);
    fetch('/api/public/utilities/holidays', { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : { items: [] }; })
      .then(function (d) { items = (d && d.items) || []; render(); });
  }

  function mountHelplines(host) {
    var HELPLINES = [
      { num: '112', cat: 'Emergency', name: 'Odisha Emergency Response (Police / Fire / Ambulance)', or: 'ଜରୁରୀକାଳୀନ ସହାୟତା (ପୋଲିସ୍ / ଅଗ୍ନିଶମ / ଆମ୍ବୁଲାନ୍ସ)' },
      { num: '1930', cat: 'Cyber & Fraud', name: 'National Cyber Crime & UPI / Online Job Fraud Helpline', or: 'ସାଇବର୍ ଅପରାଧ ଓ UPI ଠକେଇ ହେଲ୍ପଲାଇନ୍' },
      { num: '14545', cat: 'Citizen & Welfare', name: 'Odisha CM-KISAN / Krushi Samrudhi & Farmer Helpline', or: 'ଓଡ଼ିଶା କୃଷକ ଓ CM-KISAN ହେଲ୍ପଲାଇନ୍' },
      { num: '155333', cat: 'Citizen & Welfare', name: 'Odisha State Grievance, Janasunani & Citizen Helpline', or: 'ଓଡ଼ିଶା ଜନଶୁଣାଣି ଓ ନାଗରିକ ଅଭିଯୋଗ ହେଲ୍ପଲାଇନ୍' },
      { num: '104', cat: 'Health', name: 'Odisha 24×7 Health & Medical Helpline (GJAY / BSKY)', or: 'ଓଡ଼ିଶା ୨୪×୭ ସ୍ୱାସ୍ଥ୍ୟ ଓ ଚିକିତ୍ସା ହେଲ୍ପଲାଇନ୍' },
      { num: '108', cat: 'Health', name: 'Odisha 108 Free Emergency Ambulance Service', or: 'ଓଡ଼ିଶା ୧୦୮ ମାଗଣା ଜରୁରୀକାଳୀନ ଆମ୍ବୁଲାନ୍ସ ସେବା' },
      { num: '181', cat: 'Women & Child', name: 'Women Helpline Odisha (24×7 Support)', or: 'ମହିଳା ହେଲ୍ପଲାଇନ୍ ଓଡ଼ିଶା (୨୪×୭)' },
      { num: '1800-345-6770', cat: 'Citizen & Welfare', name: 'Odisha State Toll-Free Citizen & Vigilance Support Desk', or: 'ଓଡ଼ିଶା ରାଜ୍ୟ ଟୋଲ୍-ଫ୍ରି ନାଗରିକ ଓ ସତର୍କତା ହେଲ୍ପଲାଇନ୍' },
      { num: '155335', cat: 'Education & SAMS', name: 'Odisha SAMS Admissions, OSSP Scholarship & Mo Seba Helpline', or: 'SAMS, ଛାତ୍ରବୃତ୍ତି ଓ ମୋ ସେବା ହେଲ୍ପଲାଇନ୍' },
      { num: '1800-121-8242', cat: 'Land & Revenue', name: 'Odisha Revenue, Bhulekh & Land Record Helpline', or: 'ରାଜସ୍ୱ ଓ ଭୂଲେଖ ହେଲ୍ପଲାଇନ୍' },
      { num: '14678', cat: 'Citizen & Welfare', name: 'SUBHADRA Yojana Official Toll-Free Helpline', or: 'ସୁଭଦ୍ରା ଯୋଜନା ଅଫିସିଆଲ୍ ହେଲ୍ପଲାଇନ୍' },
      { num: '1098', cat: 'Women & Child', name: 'Childline India (24×7 Child Protection)', or: 'ଚାଇଲ୍ଡଲାଇନ୍ ସୁରକ୍ଷା (୨୪×୭)' }
    ];
    var qIn = el('input', '');
    qIn.type = 'search';
    qIn.placeholder = 'Filter helplines by number (112, 1930, 14545, 155333, 104, 108, 181, 1800-345-6770) or service…';
    var out = el('div', 'ut-list-grid');
    host.append(mkField('hlQ', 'Search Verified Odisha Emergency & Citizen Helplines', qIn, true), out);

    function render() {
      out.replaceChildren();
      var q = qIn.value.trim().toLowerCase();
      HELPLINES.filter(function (h) {
        return !q || (h.num + ' ' + h.cat + ' ' + h.name + ' ' + h.or).toLowerCase().indexOf(q) !== -1;
      }).forEach(function (h) {
        var c = el('article', 'ut-item-card');
        var top = el('div', 'ut-chips');
        top.append(el('span', 'jv-chip jv-chip--cat', '✓ Verified Official'), el('span', 'jv-chip', h.cat));
        c.append(top, el('strong', '', '☎ ' + h.num + ' — ' + h.name), el('div', 'ut-hub-sub', h.or));
        var row = el('div', 'ut-btn-row');
        var dial = el('a', 'jv-btn jv-btn--primary', '📞 Call ' + h.num);
        dial.href = 'tel:' + h.num.replace(/[^0-9+]/g, '');
        var copy = el('button', 'jv-btn', '📋 Copy Number');
        copy.type = 'button';
        copy.addEventListener('click', function () {
          if (navigator.clipboard) navigator.clipboard.writeText(h.num).catch(function () {});
          copy.textContent = '✓ Copied ' + h.num;
        });
        row.append(dial, copy);
        c.appendChild(row);
        out.appendChild(c);
      });
    }
    qIn.addEventListener('input', render);
    render();
  }

  function mountOtrChecklist(host) {
    var KEY = 'cso_otr_checklist_v478';
    var ITEMS = [
      'Passport Photo (200×230 px, 20–100 KB JPG, light background)',
      'Clear Signature on White Paper (140×60 px, 10–20 KB JPG)',
      '10th / HSC Certificate & Marksheet (BSE Odisha / CBSE / ICSE) for DOB & Odia Pass Proof',
      '+2 / Graduation / PG Marksheets & Provisional / Original Degree Certificate',
      'Active Odisha e-District Resident / Domicile Certificate (QR-Verified)',
      'Valid Caste / SEBC Certificate (Non-Creamy Layer within 3 years for SEBC/OBC)',
      'Aadhaar Card linked with Active Mobile Number & Email ID for OTR OTP',
      'Employment Exchange Registration / Special Category (PwBD / Ex-Servicemen / Sports) Certificate if applicable'
    ];
    var saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (_) {}
    var prog = el('div', 'ut-status ut-status--ok', '');
    var ul = el('ul', 'ut-check-list');
    var boxes = [];
    function update() {
      var done = 0;
      boxes.forEach(function (cb, idx) {
        if (cb.checked) done += 1;
        saved[idx] = cb.checked ? 1 : 0;
        var li = cb.closest('.ut-check-item');
        if (li) li.classList.toggle('is-checked', cb.checked);
      });
      prog.textContent = 'OPSC / OSSC / OSSSC OTR Document Readiness: ' + done + ' / ' + ITEMS.length + ' Ready (saved locally on your device).';
      try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (_) {}
    }
    ITEMS.forEach(function (txt, idx) {
      var li = el('li', 'ut-check-item');
      var lbl = el('label', 'ut-check-lbl');
      var cb = el('input', ''); cb.type = 'checkbox'; if (saved[idx]) cb.checked = true;
      cb.addEventListener('change', update);
      boxes.push(cb);
      lbl.append(cb, el('span', '', txt)); li.appendChild(lbl); ul.appendChild(li);
    });
    host.append(prog, ul);
    update();
  }

  function boot() {
    var host = document.getElementById('cso-util-tool-host');
    if (!host) return;
    var t = host.getAttribute('data-util-tool');
    if (t === 'govt-portals') mountGovtPortals(host);
    else if (t === 'edistrict-certificate-helper') mountEdistrict(host);
    else if (t === 'dbt-ifsc-lookup') mountDbtIfsc(host);
    else if (t === 'apaar-abc-id-helper') mountApaar(host);
    else if (t === 'calendar') mountCalendar(host);
    else if (t === 'helplines') mountHelplines(host);
    else if (t === 'otr-document-checklist') mountOtrChecklist(host);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  if (root) root.CSOUtilCitizenV478 = { boot: boot };
})(typeof window !== 'undefined' ? window : null);
