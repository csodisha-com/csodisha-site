/**
 * v474 Study Library evergreen sections: /study-library/{syllabus,pyq,notes}/.
 * Renders live D1 content only; honest bilingual empty states. CSP-safe DOM APIs.
 */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined && text !== null) n.textContent = String(text); return n; }
  function isOr() { return document.documentElement.getAttribute('lang') === 'or'; }
  function t(en, or) { return isOr() ? or : en; }

  function empty(host, en, or) {
    var box = el('section', 'ss-empty');
    box.setAttribute('aria-label', 'Study Section Status');
    box.appendChild(el('p', 'ss-empty-title', en));
    box.appendChild(el('p', 'ss-empty-sub', or));
    box.appendChild(el('p', 'ss-empty-sub', 'Verified material appears here as soon as it is published. / ଯାଞ୍ଚିତ ସାମଗ୍ରୀ ପ୍ରକାଶିତ ହେବା ମାତ୍ରେ ଏଠାରେ ଦେଖାଯିବ।'));
    var a = el('a', 'ss-btn ss-btn--primary', t('Browse All Study Sections →', 'ସମସ୍ତ ଅଧ୍ୟୟନ ବିଭାଗ ଦେଖନ୍ତୁ →'));
    a.href = '/study-library/';
    box.appendChild(a);
    host.replaceChildren(box);
  }

  function card(title, sub, href, badges, external) {
    var c = el('article', 'ss-card');
    var h = el('h3', 'ss-card-title'); var a = el('a', '', title); a.href = href;
    if (external) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    h.appendChild(a); c.appendChild(h);
    if (sub) c.appendChild(el('p', 'ss-card-sub', sub));
    var foot = el('div', 'ss-card-foot');
    (badges || []).forEach(function (b) { if (b) foot.appendChild(el('span', 'ss-chip', b)); });
    var open = el('a', 'ss-btn ss-btn--primary', t('Open →', 'ଖୋଲନ୍ତୁ →')); open.href = href;
    if (external) { open.target = '_blank'; open.rel = 'noopener noreferrer'; }
    foot.appendChild(open);
    c.appendChild(foot);
    return c;
  }

  function get(url) { return fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }

  function studyItems(kind, host) {
    get('/api/public/study-library/list').then(function (d) {
      var items = (d && Array.isArray(d.items)) ? d.items : [];
      var out = [];
      items.forEach(function (it) {
        var href = '/study-library/item/' + encodeURIComponent(it.slug) + '/';
        var title = isOr() && it.title_or ? it.title_or : it.title_en;
        if (kind === 'syllabus') {
          var topics = it.syllabus_topics;
          var has = it.syllabus_pdf_url || (Array.isArray(topics) ? topics.length : topics);
          if (has) out.push(card(title, it.summary_en, href, [it.exam_board_tag, it.paper_code]));
        } else if (kind === 'pyq') {
          if (it.pyq_pdf_url || it.pyq_year || it.pyq_analysis) out.push(card(title, it.summary_en, it.pyq_pdf_url || href, [it.pyq_year ? 'PYQ ' + it.pyq_year : 'PYQ', it.exam_board_tag], !!it.pyq_pdf_url));
        } else if (kind === 'notes') {
          out.push(card(title, it.summary_en, it.notes_pdf_url || href, [it.resource_type_badge || 'Notes', it.estimated_read_mins ? it.estimated_read_mins + ' min' : '', it.exam_board_tag], !!it.notes_pdf_url));
        }
      });
      if (!out.length) { empty(host, 'Nothing published in this section yet.', 'ଏହି ବିଭାଗରେ ବର୍ତ୍ତମାନ କିଛି ପ୍ରକାଶିତ ହୋଇନାହିଁ।'); return; }
      host.replaceChildren.apply(host, out);
    });
  }

  function boot() {
    var host = document.getElementById('cso-study-section-grid');
    if (!host) return;
    var kind = host.getAttribute('data-section');
    studyItems(kind, host);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
