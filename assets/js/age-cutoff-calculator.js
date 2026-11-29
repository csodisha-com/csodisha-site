/**
 * v466 Age-on-Cutoff Calculator — 100% on-device, CSP-safe (no innerHTML / inline styles).
 * Mounts into #cso-age-cutoff-root. Computes exact age (Y/M/D) on a recruitment cutoff date
 * and checks it against the notified upper age limit with category relaxation.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.CSOAgeCutoff = api;
  if (root && root.document) {
    var boot = function () { var el = root.document.getElementById('cso-age-cutoff-root'); if (el) api.mount(el); };
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', boot); else boot();
  }
})(typeof window !== 'undefined' ? window : null, function () {
  'use strict';

  var CATEGORIES = [
    { key: 'ur', en: 'General / UR', or: 'ସାଧାରଣ / UR', years: 0 },
    { key: 'sebc', en: 'SEBC (Odisha)', or: 'SEBC (ଓଡ଼ିଶା)', years: 3 },
    { key: 'sc', en: 'SC (Odisha)', or: 'SC (ଓଡ଼ିଶା)', years: 5 },
    { key: 'st', en: 'ST (Odisha)', or: 'ST (ଓଡ଼ିଶା)', years: 5 },
    { key: 'women', en: 'Women (Odisha State posts)', or: 'ମହିଳା (ରାଜ୍ୟ ପଦ)', years: 5 },
    { key: 'pwd', en: 'PwBD / Divyang', or: 'ଦିବ୍ୟାଙ୍ଗ', years: 10 },
    { key: 'exs', en: 'Ex-Serviceman (service + 3 yrs)', or: 'ପୂର୍ବତନ ସୈନିକ', years: 3 }
  ];

  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function parseISO(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s || ''));
    if (!m) return null;
    var d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
    return d;
  }

  function daysInMonthUTC(y, m) { return new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); }

  /** Exact calendar age between dob and cutoff (both UTC dates). */
  function exactAge(dob, cutoff) {
    if (!dob || !cutoff || cutoff < dob) return null;
    var y = cutoff.getUTCFullYear() - dob.getUTCFullYear();
    var m = cutoff.getUTCMonth() - dob.getUTCMonth();
    var d = cutoff.getUTCDate() - dob.getUTCDate();
    if (d < 0) {
      m -= 1;
      var pm = cutoff.getUTCMonth() - 1;
      var py = cutoff.getUTCFullYear();
      if (pm < 0) { pm = 11; py -= 1; }
      d += daysInMonthUTC(py, pm);
    }
    if (m < 0) { y -= 1; m += 12; }
    return { years: y, months: m, days: d };
  }

  function evaluate(input) {
    var dob = parseISO(input.dob);
    var cutoff = parseISO(input.cutoff);
    var maxAge = Number(input.maxAge);
    var cat = CATEGORIES.filter(function (c) { return c.key === input.category; })[0] || CATEGORIES[0];
    var minAge = Number(input.minAge || 0);
    if (!dob || !cutoff) return { ok: false, error: 'dates' };
    var age = exactAge(dob, cutoff);
    if (!age) return { ok: false, error: 'order' };
    if (!isFinite(maxAge) || maxAge <= 0) return { ok: false, error: 'max' };
    var extra = cat.years + (cat.key === 'exs' ? Math.max(0, Number(input.serviceYears || 0)) : 0);
    var allowed = maxAge + extra;
    // Eligible when age is strictly below (allowed + 1) years, i.e. has not completed allowed+1 years on cutoff.
    var eligibleMax = age.years < allowed || (age.years === allowed && age.months === 0 && age.days === 0);
    var eligibleMin = !minAge || age.years >= minAge;
    return { ok: true, age: age, allowed: allowed, relaxation: extra, category: cat, eligible: eligibleMax && eligibleMin, tooYoung: !eligibleMin, tooOld: !eligibleMax };
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }

  function field(labelText, control, id) {
    var wrap = el('label', 'cso-ac-field');
    wrap.setAttribute('for', id);
    wrap.appendChild(el('span', 'cso-ac-label', labelText));
    control.id = id;
    wrap.appendChild(control);
    return wrap;
  }

  function mount(rootEl) {
    var isOr = document.documentElement.getAttribute('lang') === 'or';
    var t = function (en, or) { return isOr ? or : en; };
    var card = el('div', 'cso-ac-card');
    card.appendChild(el('h3', 'cso-ac-title', t('Age-on-Cutoff Calculator', 'କଟ୍-ଅଫ୍ ତାରିଖରେ ବୟସ ଗଣକ')));
    card.appendChild(el('p', 'cso-ac-sub', t('Check your exact age on the notified cutoff date, with Odisha category relaxation.', 'ବିଜ୍ଞପ୍ତିତ କଟ୍-ଅଫ୍ ତାରିଖରେ ଆପଣଙ୍କ ସଠିକ୍ ବୟସ ଓ ଶ୍ରେଣୀ ଛାଡ଼ ଯାଞ୍ଚ କରନ୍ତୁ।')));

    var grid = el('div', 'cso-ac-grid');
    var dob = el('input'); dob.type = 'date';
    var cutoff = el('input'); cutoff.type = 'date';
    var maxAge = el('input'); maxAge.type = 'number'; maxAge.min = '16'; maxAge.max = '60'; maxAge.value = '32'; maxAge.inputMode = 'numeric';
    var minAge = el('input'); minAge.type = 'number'; minAge.min = '0'; minAge.max = '40'; minAge.value = '18'; minAge.inputMode = 'numeric';
    var cat = el('select');
    CATEGORIES.forEach(function (c) { var o = el('option', '', isOr ? c.or : c.en); o.value = c.key; cat.appendChild(o); });
    var svc = el('input'); svc.type = 'number'; svc.min = '0'; svc.max = '40'; svc.value = '0'; svc.inputMode = 'numeric';

    grid.appendChild(field(t('Date of birth', 'ଜନ୍ମ ତାରିଖ'), dob, 'cso-ac-dob'));
    grid.appendChild(field(t('Cutoff date (as per advertisement)', 'କଟ୍-ଅଫ୍ ତାରିଖ'), cutoff, 'cso-ac-cutoff'));
    grid.appendChild(field(t('Minimum age', 'ସର୍ବନିମ୍ନ ବୟସ'), minAge, 'cso-ac-min'));
    grid.appendChild(field(t('Upper age limit (UR)', 'ଉଚ୍ଚତମ ବୟସ (UR)'), maxAge, 'cso-ac-max'));
    grid.appendChild(field(t('Category', 'ଶ୍ରେଣୀ'), cat, 'cso-ac-cat'));
    grid.appendChild(field(t('Ex-Serviceman: years served', 'ପୂର୍ବତନ ସୈନିକ: ସେବା ବର୍ଷ'), svc, 'cso-ac-svc'));
    card.appendChild(grid);

    var out = el('div', 'cso-ac-result');
    out.setAttribute('role', 'status');
    out.setAttribute('aria-live', 'polite');
    card.appendChild(out);
    card.appendChild(el('p', 'cso-ac-note', t('Always confirm relaxation rules in the official advertisement; this tool is a convenience estimate.', 'ସର୍ବଦା ସରକାରୀ ବିଜ୍ଞାପନରେ ଛାଡ଼ ନିୟମ ଯାଞ୍ଚ କରନ୍ତୁ; ଏହା କେବଳ ଏକ ଆନୁମାନିକ ସହାୟକ।')));

    function render() {
      out.replaceChildren();
      out.className = 'cso-ac-result';
      var r = evaluate({ dob: dob.value, cutoff: cutoff.value, maxAge: maxAge.value, minAge: minAge.value, category: cat.value, serviceYears: svc.value });
      if (!r.ok) {
        out.appendChild(el('p', 'cso-ac-hint', r.error === 'dates' ? t('Enter your date of birth and the cutoff date.', 'ଜନ୍ମ ତାରିଖ ଓ କଟ୍-ଅଫ୍ ତାରିଖ ଦିଅନ୍ତୁ।') : r.error === 'order' ? t('Cutoff date must be after date of birth.', 'କଟ୍-ଅଫ୍ ତାରିଖ ଜନ୍ମ ତାରିଖ ପରେ ହେବା ଉଚିତ।') : t('Enter a valid upper age limit.', 'ବୈଧ ଉଚ୍ଚତମ ବୟସ ଦିଅନ୍ତୁ।')));
        return;
      }
      out.className = 'cso-ac-result ' + (r.eligible ? 'is-ok' : 'is-no');
      out.appendChild(el('p', 'cso-ac-age', r.age.years + t(' yrs ', ' ବର୍ଷ ') + r.age.months + t(' months ', ' ମାସ ') + r.age.days + t(' days', ' ଦିନ')));
      var verdict = r.eligible ? t('Within age limit', 'ବୟସ ସୀମା ମଧ୍ୟରେ') : (r.tooYoung ? t('Below minimum age', 'ସର୍ବନିମ୍ନ ବୟସରୁ କମ୍') : t('Above age limit', 'ବୟସ ସୀମା ଅତିକ୍ରମ'));
      out.appendChild(el('p', 'cso-ac-verdict', (r.eligible ? '✔ ' : '✖ ') + verdict));
      out.appendChild(el('p', 'cso-ac-detail', t('Effective upper limit for ', 'ପ୍ରଭାବୀ ଉଚ୍ଚତମ ସୀମା — ') + (isOr ? r.category.or : r.category.en) + ': ' + r.allowed + t(' yrs (+' + r.relaxation + ' relaxation)', ' ବର୍ଷ (+' + r.relaxation + ' ଛାଡ଼)')));
    }

    [dob, cutoff, maxAge, minAge, cat, svc].forEach(function (c) { c.addEventListener('input', render); c.addEventListener('change', render); });
    rootEl.replaceChildren(card);
    render();
    return { render: render };
  }

  return { mount: mount, exactAge: exactAge, evaluate: evaluate, CATEGORIES: CATEGORIES, parseISO: parseISO };
});
