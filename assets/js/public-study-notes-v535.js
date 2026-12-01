/**
 * Common Sense Odisha — Public Study Library Category, Sub-Category & Note Reader (v535)
 * Features:
 *  - Interactive format filter tabs & live search on Category / Sub-Category pages
 *  - Tap-to-zoom Photo Lightbox (Esc / ArrowLeft / ArrowRight + bilingual captions)
 *  - Low-Data Lite Reader Modal (/api/public/media-lite?key=... for PDF, PPTX, DOCX, XLSX, CSV)
 *  - Report Broken Link (POST /api/public/media-report) with toast feedback
 *  - EN | ଓଡ଼ିଆ bilingual toggle & TOC IntersectionObserver scroll-spy
 * Strict CSP: 100% safe DOM APIs (zero .innerHTML, zero .outerHTML, zero insertAdjacentHTML, zero .style.*).
 */
(function () {
  'use strict';

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function showToast(msg) {
    var old = document.getElementById('snToastV535');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var t = el('div', 'sn-toast', msg);
    t.id = 'snToastV535';
    t.setAttribute('role', 'status');
    document.body.appendChild(t);
    window.setTimeout(function () {
      if (t.parentNode) t.parentNode.removeChild(t);
    }, 3600);
  }

  function initLangToggle() {
    var saved = '';
    try { saved = localStorage.getItem('cso_sn_lang') || ''; } catch (_) {}
    var cur = saved === 'or' ? 'or' : 'en';
    function apply(lang) {
      cur = lang === 'or' ? 'or' : 'en';
      document.body.setAttribute('data-sn-lang', cur);
      try { localStorage.setItem('cso_sn_lang', cur); } catch (_) {}
      document.querySelectorAll('[data-sn-set-lang]').forEach(function (btn) {
        btn.classList.toggle('is-active', btn.getAttribute('data-sn-set-lang') === cur);
      });
    }
    apply(cur);
    document.addEventListener('click', function (ev) {
      var btn = ev.target && ev.target.closest ? ev.target.closest('[data-sn-set-lang]') : null;
      if (!btn) return;
      apply(btn.getAttribute('data-sn-set-lang'));
    });
  }

  function initCollectionFilters() {
    var activeFilter = 'all';
    var searchQuery = '';
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-sn-format]'));
    var pills = Array.prototype.slice.call(document.querySelectorAll('[data-sn-filter]'));
    var searchInp = document.querySelector('[data-sn-search-input]');
    if (!cards.length && !pills.length) return;

    function applyFilters() {
      var q = searchQuery.trim().toLowerCase();
      cards.forEach(function (card) {
        var fmt = card.getAttribute('data-sn-format') || '';
        var hay = card.getAttribute('data-sn-search') || '';
        var okFmt = activeFilter === 'all' || fmt === activeFilter;
        var okQ = !q || hay.indexOf(q) !== -1;
        card.classList.toggle('sn-is-hidden', !(okFmt && okQ));
      });
    }

    pills.forEach(function (pill) {
      pill.addEventListener('click', function () {
        activeFilter = pill.getAttribute('data-sn-filter') || 'all';
        pills.forEach(function (p) { p.classList.toggle('is-active', p === pill); });
        applyFilters();
      });
    });

    if (searchInp) {
      searchInp.addEventListener('input', function () {
        searchQuery = searchInp.value || '';
        applyFilters();
      });
    }
  }

  function initLightbox() {
    var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-sn-lightbox-idx]'));
    if (!triggers.length) return;

    var items = triggers.map(function (btn) {
      return {
        src: btn.getAttribute('data-sn-src') || '',
        capEn: btn.getAttribute('data-sn-cap-en') || '',
        capOr: btn.getAttribute('data-sn-cap-or') || ''
      };
    });

    var currentIdx = -1;
    var backdrop = null;
    var imgNode = null;
    var capNode = null;
    var countNode = null;

    function closeModal() {
      if (backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      backdrop = null;
      currentIdx = -1;
    }

    function renderSlide(idx) {
      if (!items.length) return;
      currentIdx = (idx + items.length) % items.length;
      var it = items[currentIdx];
      var isOr = document.body.getAttribute('data-sn-lang') === 'or';
      if (imgNode) {
        imgNode.src = it.src;
        imgNode.alt = it.capEn || 'Study photo';
      }
      if (capNode) {
        capNode.textContent = (isOr && it.capOr) ? it.capOr : (it.capEn || it.capOr || '');
      }
      if (countNode) {
        countNode.textContent = (currentIdx + 1) + ' / ' + items.length;
      }
    }

    function openAt(idx) {
      closeModal();
      backdrop = el('div', 'sn-modal-backdrop');
      backdrop.setAttribute('role', 'dialog');
      backdrop.setAttribute('aria-modal', 'true');
      backdrop.setAttribute('aria-label', 'Study Photo Lightbox');

      var card = el('div', 'sn-modal-card');
      var head = el('div', 'sn-modal-head');
      countNode = el('h3', 'sn-modal-title', '');
      var closeBtn = el('button', 'sn-btn', '✕ Close');
      closeBtn.type = 'button';
      closeBtn.addEventListener('click', closeModal);
      head.append(countNode, closeBtn);

      imgNode = el('img', 'sn-lightbox-img');
      capNode = el('p', 'sn-note-sum', '');

      var nav = el('div', 'sn-lightbox-nav');
      var prevBtn = el('button', 'sn-btn', '← Previous');
      prevBtn.type = 'button';
      prevBtn.addEventListener('click', function () { renderSlide(currentIdx - 1); });
      var nextBtn = el('button', 'sn-btn', 'Next →');
      nextBtn.type = 'button';
      nextBtn.addEventListener('click', function () { renderSlide(currentIdx + 1); });
      nav.append(prevBtn, nextBtn);

      card.append(head, imgNode, capNode, nav);
      backdrop.appendChild(card);
      backdrop.addEventListener('click', function (ev) {
        if (ev.target === backdrop) closeModal();
      });
      document.body.appendChild(backdrop);
      renderSlide(idx);
    }

    triggers.forEach(function (btn, idx) {
      btn.addEventListener('click', function () { openAt(idx); });
    });

    document.addEventListener('keydown', function (ev) {
      if (!backdrop) return;
      if (ev.key === 'Escape') closeModal();
      else if (ev.key === 'ArrowLeft') renderSlide(currentIdx - 1);
      else if (ev.key === 'ArrowRight') renderSlide(currentIdx + 1);
    });
  }

  function renderLiteMarkdown(container, mdText) {
    container.replaceChildren();
    var lines = String(mdText || '').split(/\r?\n/);
    var ul = null;
    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) { ul = null; return; }
      if (line.indexOf('### ') === 0) {
        ul = null;
        container.appendChild(el('h4', '', line.slice(4)));
      } else if (line.indexOf('## ') === 0) {
        ul = null;
        container.appendChild(el('h3', '', line.slice(3)));
      } else if (line.indexOf('# ') === 0) {
        ul = null;
        container.appendChild(el('h2', '', line.slice(2)));
      } else if (line.indexOf('- ') === 0 || line.indexOf('* ') === 0) {
        if (!ul) {
          ul = el('ul', 'sn-prose-list');
          container.appendChild(ul);
        }
        ul.appendChild(el('li', '', line.slice(2)));
      } else {
        ul = null;
        container.appendChild(el('p', '', line));
      }
    });
  }

  function initLiteReaderAndReports() {
    document.addEventListener('click', function (ev) {
      var liteBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sn-lite-key]') : null;
      if (liteBtn) {
        var key = liteBtn.getAttribute('data-sn-lite-key') || '';
        var title = liteBtn.getAttribute('data-sn-lite-title') || 'Lite Reader';
        if (!key) return;
        var backdrop = el('div', 'sn-modal-backdrop');
        backdrop.setAttribute('role', 'dialog');
        backdrop.setAttribute('aria-modal', 'true');
        var card = el('div', 'sn-modal-card');
        var head = el('div', 'sn-modal-head');
        head.appendChild(el('h3', 'sn-modal-title', '📖 Lite Reader — ' + title));
        var closeBtn = el('button', 'sn-btn', '✕ Close');
        closeBtn.type = 'button';
        closeBtn.addEventListener('click', function () {
          if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        });
        head.appendChild(closeBtn);
        var body = el('div', 'sn-lite-body');
        body.appendChild(el('p', 'sn-note-sum', 'Loading low-data text preview (<= 25 KB)…'));
        card.append(head, body);
        backdrop.appendChild(card);
        backdrop.addEventListener('click', function (e) {
          if (e.target === backdrop && backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
        });
        document.body.appendChild(backdrop);

        fetch('/api/public/media-lite?key=' + encodeURIComponent(key))
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (data) {
            if (!data || !data.ok || !data.markdown_text) {
              body.replaceChildren(el('p', 'sn-note-sum', data && data.error ? data.error : 'Lite Reader preview not extracted yet. Use Open / Download instead.'));
              return;
            }
            renderLiteMarkdown(body, data.markdown_text);
            if (data.authenticity_note) {
              body.appendChild(el('p', 'sn-meta-pill', data.authenticity_note));
            }
          })
          .catch(function () {
            body.replaceChildren(el('p', 'sn-note-sum', 'Unable to load Lite Reader preview right now.'));
          });
        return;
      }

      var repBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sn-report-url]') : null;
      if (repBtn) {
        var assetUrl = repBtn.getAttribute('data-sn-report-url') || '';
        var cloudSlug = repBtn.getAttribute('data-sn-report-slug') || '';
        var pagePath = repBtn.getAttribute('data-sn-report-page') || window.location.pathname;
        repBtn.disabled = true;
        fetch('/api/public/media-report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            url: assetUrl,
            slug: cloudSlug,
            page_path: pagePath,
            reason: 'Reader reported broken or inaccessible study attachment'
          })
        })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (data) {
            if (data && data.ok) {
              repBtn.textContent = '✓ Reported';
              showToast(data.message || 'Broken link flagged for verification.');
            } else {
              repBtn.disabled = false;
              showToast((data && data.error) || 'Could not report link right now.');
            }
          })
          .catch(function () {
            repBtn.disabled = false;
            showToast('Network error while submitting report.');
          });
      }
    });
  }

  function initTocScrollSpy() {
    var links = Array.prototype.slice.call(document.querySelectorAll('[data-sn-toc-link]'));
    if (!links.length || typeof IntersectionObserver !== 'function') return;
    var byId = new Map();
    links.forEach(function (a) { byId.set(a.getAttribute('data-sn-toc-link'), a); });

    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var id = entry.target.id;
        links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('data-sn-toc-link') === id); });
      });
    }, { rootMargin: '-10% 0px -70% 0px', threshold: 0.1 });

    byId.forEach(function (_, id) {
      var h = document.getElementById(id);
      if (h) obs.observe(h);
    });
  }

  function boot() {
    initLangToggle();
    initCollectionFilters();
    initLightbox();
    initLiteReaderAndReports();
    initTocScrollSpy();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
