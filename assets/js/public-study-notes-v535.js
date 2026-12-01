/**
 * Common Sense Odisha — Public Study Library Category, Sub-Category & Note Reader (v535)
 * Features:
 *  - Interactive format filter tabs & live search on Category / Sub-Category pages
 *  - Tap-to-zoom Photo Lightbox (Esc / ArrowLeft / ArrowRight + bilingual captions)
 *  - Low-Data Lite Reader Modal (/api/public/media-lite?key=... for PDF, PPTX, DOCX, XLSX, CSV)
 *  - Report Broken Link (POST /api/public/media-report) with toast feedback
 *  - EN | ଓଡ଼ିଆ bilingual toggle & TOC IntersectionObserver scroll-spy
 * Strict CSP: 100% safe DOM APIs only (createElement / textContent / replaceChildren, zero unsafe HTML injection or inline styles).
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

  function appendSearchableTable(parent, tableRows) {
    var cleanRows = tableRows.filter(function (cells) {
      return !cells.every(function (c) { return /^[-:]+$/.test(c); });
    });
    if (!cleanRows.length) return;
    var block = el('div', 'sn-lite-table-block');
    var searchInp = el('input', 'sn-search-input sn-lite-table-search');
    searchInp.type = 'search';
    searchInp.placeholder = 'Search table rows (' + Math.max(0, cleanRows.length - 1) + ' rows)…';
    var wrap = el('div', 'sn-table-wrap');
    var tbl = el('table', 'sn-table');
    var thead = document.createElement('thead');
    var hr = document.createElement('tr');
    cleanRows[0].forEach(function (c) { hr.appendChild(el('th', '', c)); });
    thead.appendChild(hr);
    tbl.appendChild(thead);

    var tbody = document.createElement('tbody');
    var trNodes = [];
    cleanRows.slice(1).forEach(function (row) {
      var tr = document.createElement('tr');
      row.forEach(function (c) { tr.appendChild(el('td', '', c)); });
      tr.setAttribute('data-sn-row-hay', row.join(' ').toLowerCase());
      trNodes.push(tr);
      tbody.appendChild(tr);
    });
    tbl.appendChild(tbody);
    wrap.appendChild(tbl);

    searchInp.addEventListener('input', function () {
      var q = searchInp.value.trim().toLowerCase();
      trNodes.forEach(function (tr) {
        var hay = tr.getAttribute('data-sn-row-hay') || '';
        tr.classList.toggle('sn-is-hidden', Boolean(q) && hay.indexOf(q) === -1);
      });
    });

    if (cleanRows.length > 2) block.appendChild(searchInp);
    block.appendChild(wrap);
    parent.appendChild(block);
  }

  function renderLiteMarkdown(container, mdText, formatHint) {
    container.replaceChildren();
    var text = String(mdText || '');
    var lines = text.split(/\r?\n/);

    // v538: Detect PPT / PPTX slides and render numbered Slide Cards
    var hasSlideHeaders = /^#{1,3}\s*slide\s*\d+/im.test(text) || /^slide\s*\d+[:.\-]/im.test(text);
    if (formatHint === 'ppt' || hasSlideHeaders) {
      var slides = [];
      var curSlide = null;
      lines.forEach(function (raw) {
        var line = raw.trim();
        if (!line) return;
        var sm = line.match(/^(?:#{1,3}\s*)?(slide\s*\d+.*)$/i) || (formatHint === 'ppt' && line.match(/^#{1,3}\s+(.+)$/));
        if (sm) {
          curSlide = { title: sm[1].trim(), bullets: [] };
          slides.push(curSlide);
        } else {
          if (!curSlide) {
            curSlide = { title: 'Slide 1', bullets: [] };
            slides.push(curSlide);
          }
          curSlide.bullets.push(line.replace(/^[-*•]\s+/, ''));
        }
      });
      if (slides.length) {
        var grid = el('div', 'sn-slide-grid');
        slides.forEach(function (sl, idx) {
          var card = el('article', 'sn-slide-card');
          var badge = el('span', 'sn-slide-badge', 'Slide ' + String(idx + 1).padStart(2, '0'));
          card.append(badge, el('h4', 'sn-note-title', sl.title));
          if (sl.bullets.length) {
            var ul = el('ul', 'sn-prose-list');
            sl.bullets.forEach(function (b) { ul.appendChild(el('li', '', b)); });
            card.appendChild(ul);
          }
          grid.appendChild(card);
        });
        container.appendChild(grid);
        return;
      }
    }

    var ul = null;
    var tableRows = [];
    function flushTable() {
      if (!tableRows.length) return;
      appendSearchableTable(container, tableRows);
      tableRows = [];
    }

    lines.forEach(function (raw) {
      var line = raw.trim();
      if (!line) {
        ul = null;
        flushTable();
        return;
      }
      if (/^\|.+\|$/.test(line)) {
        ul = null;
        var cells = line.slice(1, -1).split('|').map(function (c) { return c.trim(); });
        if (cells.length >= 2) {
          tableRows.push(cells);
          return;
        }
      } else {
        flushTable();
      }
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
    flushTable();
  }

  function initLiteReaderAndReports() {
    document.addEventListener('click', function (ev) {
      var liteBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sn-lite-key]') : null;
      if (liteBtn) {
        var key = liteBtn.getAttribute('data-sn-lite-key') || '';
        var title = liteBtn.getAttribute('data-sn-lite-title') || 'Lite Reader';
        var formatHint = liteBtn.getAttribute('data-sn-lite-format') || '';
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
            renderLiteMarkdown(body, data.markdown_text, formatHint);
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

  function initMcqSelfTest() {
    var root = document.querySelector('[data-sn-quiz-root]');
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-sn-mcq-card]'));
    if (!cards.length) return;
    var scoreBadge = root ? root.querySelector('[data-sn-quiz-score]') : null;
    var summaryBox = root ? root.querySelector('[data-sn-quiz-summary]') : null;
    var retryWrongBtn = root ? root.querySelector('[data-sn-retry-wrong]') : null;
    var resetBtn = root ? root.querySelector('[data-sn-quiz-reset]') : null;
    var cardStates = cards.map(function () { return { answered: false, correct: false }; });

    if (!scoreBadge) {
      var section = cards[0].closest('.sn-drills-section');
      if (section) {
        var title = section.querySelector('.sn-sec-title');
        if (title) {
          scoreBadge = el('span', 'sn-mcq-score', 'Score: 0 / ' + cards.length);
          title.appendChild(document.createTextNode(' '));
          title.appendChild(scoreBadge);
        }
      }
    }

    function refreshQuizSummary() {
      var total = cards.length;
      var answered = 0;
      var correct = 0;
      var wrong = 0;
      cardStates.forEach(function (st) {
        if (st.answered) {
          answered += 1;
          if (st.correct) correct += 1;
          else wrong += 1;
        }
      });
      var pct = total ? Math.round((correct / total) * 100) : 0;
      if (scoreBadge) {
        scoreBadge.textContent = 'Score: ' + correct + ' / ' + total + (answered === total ? (' (' + pct + '% ✓)') : '');
      }
      if (retryWrongBtn) retryWrongBtn.classList.toggle('sn-is-hidden', wrong === 0);
      if (resetBtn) resetBtn.classList.toggle('sn-is-hidden', answered === 0);
      if (summaryBox) {
        if (answered === total && total > 0) {
          summaryBox.classList.remove('sn-is-hidden');
          summaryBox.textContent = wrong === 0
            ? ('🏆 Perfect Score! You answered all ' + total + ' / ' + total + ' questions correctly (100%).')
            : ('Practice Summary: ' + correct + ' / ' + total + ' correct (' + pct + '%) · ' + wrong + ' missed. Click "↺ Retry Incorrect Only" to master your mistakes.');
        } else {
          summaryBox.classList.add('sn-is-hidden');
        }
      }
    }

    function resetCard(idx) {
      var card = cards[idx];
      var opts = Array.prototype.slice.call(card.querySelectorAll('[data-sn-mcq-opt]'));
      var exp = card.querySelector('[data-sn-mcq-exp]');
      cardStates[idx] = { answered: false, correct: false };
      card.classList.remove('sn-is-hidden');
      opts.forEach(function (b) {
        b.disabled = false;
        b.classList.remove('is-correct', 'is-wrong');
      });
      if (exp) exp.classList.add('sn-is-hidden');
    }

    cards.forEach(function (card, cardIdx) {
      var ansIdx = Number(card.getAttribute('data-sn-answer') || 0);
      var opts = Array.prototype.slice.call(card.querySelectorAll('[data-sn-mcq-opt]'));
      var exp = card.querySelector('[data-sn-mcq-exp]');

      opts.forEach(function (optBtn) {
        optBtn.addEventListener('click', function () {
          if (cardStates[cardIdx].answered) return;
          var chosen = Number(optBtn.getAttribute('data-sn-mcq-opt') || -1);
          var isRight = chosen === ansIdx;
          cardStates[cardIdx] = { answered: true, correct: isRight };
          opts.forEach(function (b) {
            var idx = Number(b.getAttribute('data-sn-mcq-opt') || -1);
            b.disabled = true;
            if (idx === ansIdx) b.classList.add('is-correct');
            else if (idx === chosen) b.classList.add('is-wrong');
          });
          if (exp) exp.classList.remove('sn-is-hidden');
          refreshQuizSummary();
        });
      });
    });

    if (retryWrongBtn) {
      retryWrongBtn.addEventListener('click', function () {
        cards.forEach(function (card, idx) {
          if (cardStates[idx].answered && !cardStates[idx].correct) {
            resetCard(idx);
          } else if (cardStates[idx].correct) {
            card.classList.add('sn-is-hidden');
          }
        });
        refreshQuizSummary();
        showToast('Showing only missed questions — retry until 100% mastered!');
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        cards.forEach(function (_card, idx) { resetCard(idx); });
        refreshQuizSummary();
        showToast('Practice quiz reset.');
      });
    }
  }

  function initFlashcards() {
    var root = document.querySelector('[data-sn-flash-root]');
    var cards = Array.prototype.slice.call(document.querySelectorAll('[data-sn-flip-card]'));
    if (!cards.length) return;
    var slug = (root && root.getAttribute('data-sn-note-slug')) || window.location.pathname;
    var storageKey = 'cso_sn_flash_v549:' + slug;
    var mastery = {};
    try { mastery = JSON.parse(localStorage.getItem(storageKey) || '{}') || {}; } catch (_) { mastery = {}; }

    var progBadge = root ? root.querySelector('[data-sn-flash-progress]') : null;
    var filterBtn = root ? root.querySelector('[data-sn-flash-filter]') : null;
    var resetBtn = root ? root.querySelector('[data-sn-flash-reset]') : null;
    var items = Array.prototype.slice.call(document.querySelectorAll('[data-sn-flash-item]'));
    var reviewOnly = false;

    function syncDeck() {
      var known = 0;
      var review = 0;
      items.forEach(function (item) {
        var idx = item.getAttribute('data-sn-flash-item') || '';
        var st = mastery[idx] || '';
        if (st === 'known') known += 1;
        if (st === 'review') review += 1;
        item.classList.toggle('is-known', st === 'known');
        item.classList.toggle('is-review', st === 'review');
        item.classList.toggle('sn-is-hidden', reviewOnly && st !== 'review');
      });
      if (progBadge) {
        progBadge.textContent = 'Mastered ' + known + ' / ' + cards.length + (review ? (' · Review Again: ' + review) : '');
      }
      if (filterBtn) {
        filterBtn.classList.toggle('is-active', reviewOnly);
        filterBtn.textContent = reviewOnly ? 'Show All Cards' : ('Review Again Only (' + review + ')');
      }
      try { localStorage.setItem(storageKey, JSON.stringify(mastery)); } catch (_) {}
    }

    cards.forEach(function (card) {
      card.addEventListener('click', function () {
        var next = !card.classList.contains('is-flipped');
        card.classList.toggle('is-flipped', next);
        card.setAttribute('aria-pressed', next ? 'true' : 'false');
      });
    });

    document.querySelectorAll('[data-sn-flash-mark]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var idx = btn.getAttribute('data-sn-flash-idx') || '';
        var mark = btn.getAttribute('data-sn-flash-mark') || '';
        if (!idx) return;
        mastery[idx] = mastery[idx] === mark ? '' : mark;
        syncDeck();
      });
    });

    if (filterBtn) {
      filterBtn.addEventListener('click', function () {
        reviewOnly = !reviewOnly;
        syncDeck();
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        mastery = {};
        reviewOnly = false;
        cards.forEach(function (c) {
          c.classList.remove('is-flipped');
          c.setAttribute('aria-pressed', 'false');
        });
        syncDeck();
        showToast('Flashcard deck progress reset.');
      });
    }

    syncDeck();
  }

  function initOfflineAndPrint() {
    var OFFLINE_BUCKET = 'cso-study-offline-v536';
    var saveBtn = document.querySelector('[data-sn-save-offline]');
    var printBtn = document.querySelector('[data-sn-print-note]');

    if (printBtn) {
      printBtn.addEventListener('click', function () {
        window.print();
      });
    }

    if (saveBtn) {
      // Check if current note is already saved offline
      if (typeof caches !== 'undefined' && caches && typeof caches.open === 'function') {
        caches.open(OFFLINE_BUCKET).then(function (cache) {
          return cache.match(window.location.pathname, { ignoreSearch: true });
        }).then(function (hit) {
          if (hit) {
            saveBtn.textContent = '✓ Saved Offline';
            saveBtn.classList.add('is-saved');
          }
        }).catch(function () {});
      }

      saveBtn.addEventListener('click', async function () {
        var rawAttr = saveBtn.getAttribute('data-sn-offline-urls') || '[]';
        var urls = [];
        try {
          var parsed = JSON.parse(rawAttr);
          if (Array.isArray(parsed)) urls = parsed;
        } catch (_) {}
        if (!urls.length) urls = [window.location.pathname];
        // Strictly allow same-origin public note & asset URLs only (never /admin or /api)
        var safeUrls = urls.filter(function (u) {
          return typeof u === 'string' && u.charAt(0) === '/' && u.indexOf('/admin') !== 0 && u.indexOf('/api') !== 0;
        });

        saveBtn.disabled = true;
        saveBtn.textContent = '⏳ Saving Offline…';
        try {
          if (typeof caches === 'undefined' || !caches || typeof caches.open !== 'function') {
            throw new Error('Offline Cache Storage is unavailable in this browser.');
          }
          var cache = await caches.open(OFFLINE_BUCKET);
          var saved = 0;
          await Promise.all(safeUrls.map(async function (u) {
            try {
              var resp = await fetch(u, { credentials: 'same-origin' });
              if (resp && resp.ok) {
                await cache.put(u, resp.clone());
                saved += 1;
              }
            } catch (_) {}
          }));
          if (navigator.serviceWorker && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: 'CSO_SAVE_OFFLINE_NOTE',
              urls: safeUrls
            });
          }
          saveBtn.textContent = '✓ Saved Offline (' + saved + ' assets)';
          saveBtn.classList.add('is-saved');
          showToast('Saved for zero-data offline revision (' + saved + ' files cached).');
        } catch (err) {
          saveBtn.disabled = false;
          saveBtn.textContent = '📥 Save Note Offline';
          showToast(err && err.message ? err.message : 'Could not save note offline.');
        }
      });
    }
  }

  function initFeedbackAndView() {
    var noteShell = document.querySelector('[data-sn-view="note"][data-sn-note-slug]');
    var noteSlug = noteShell ? (noteShell.getAttribute('data-sn-note-slug') || '') : '';

    // 1. Non-blocking view count increment (once per session per slug)
    if (noteSlug) {
      var vKey = 'cso_sn_viewed::' + noteSlug;
      var already = false;
      try { already = sessionStorage.getItem(vKey) === '1'; } catch (_) {}
      if (!already) {
        try { sessionStorage.setItem(vKey, '1'); } catch (_) {}
        fetch('/api/public/study-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'view', slug: noteSlug })
        }).catch(function () {});
      }
    }

    // 2. Helpfulness 👍 / 👎 & Topic Request Widget
    var root = document.querySelector('[data-sn-feedback-root]');
    if (!root) return;
    var fbSlug = root.getAttribute('data-sn-note-slug') || noteSlug;
    var fbCat = root.getAttribute('data-sn-cat-slug') || '';
    var voteBtns = Array.prototype.slice.call(root.querySelectorAll('[data-sn-helpful]'));
    var votedKey = 'cso_sn_voted::' + fbSlug;

    var hasVoted = false;
    try { hasVoted = Boolean(localStorage.getItem(votedKey)); } catch (_) {}
    if (hasVoted) {
      voteBtns.forEach(function (b) { b.disabled = true; });
    }

    voteBtns.forEach(function (vBtn) {
      vBtn.addEventListener('click', function () {
        var vote = vBtn.getAttribute('data-sn-helpful');
        if (!vote || !fbSlug) return;
        voteBtns.forEach(function (b) { b.disabled = true; });
        fetch('/api/public/study-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'helpful', slug: fbSlug, vote: vote })
        })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (d) {
            if (d && d.ok) {
              try { localStorage.setItem(votedKey, vote); } catch (_) {}
              voteBtns.forEach(function (b) {
                var k = b.getAttribute('data-sn-helpful');
                if (k === 'yes') b.textContent = '👍 Yes (' + Number(d.helpful_yes || 0) + ')';
                if (k === 'no') b.textContent = '👎 Needs Improvement (' + Number(d.helpful_no || 0) + ')';
              });
              showToast('Thank you for your feedback!');
            } else {
              voteBtns.forEach(function (b) { b.disabled = false; });
              showToast((d && d.error) || 'Could not record feedback right now.');
            }
          })
          .catch(function () {
            voteBtns.forEach(function (b) { b.disabled = false; });
            showToast('Network error submitting feedback.');
          });
      });
    });

    var topicForm = root.querySelector('[data-sn-topic-form]');
    if (topicForm) {
      topicForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var inp = topicForm.querySelector('input');
        var submitBtn = topicForm.querySelector('button[type="submit"]');
        var text = inp ? inp.value.trim() : '';
        if (text.length < 3) {
          showToast('Please enter at least 3 characters for your topic request.');
          return;
        }
        if (submitBtn) submitBtn.disabled = true;
        fetch('/api/public/study-feedback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'request_topic',
            slug: fbSlug,
            category_slug: fbCat,
            topic_text: text
          })
        })
          .then(function (r) { return r.json().catch(function () { return {}; }); })
          .then(function (d) {
            if (d && d.ok) {
              if (inp) inp.value = '';
              showToast(d.message || 'Topic request submitted to CSOdisha Editorial Studio!');
            } else {
              showToast((d && d.error) || 'Could not submit topic request.');
            }
          })
          .catch(function () {
            showToast('Network error submitting topic request.');
          })
          .finally(function () {
            if (submitBtn) submitBtn.disabled = false;
          });
      });
    }
  }

  function initReaderControls() {
    var shell = document.querySelector('.sn-shell[data-sn-view="note"]');
    var prose = document.querySelector('.sn-prose');

    // 1. Font Size A- / A / A+ (strict CSP: CSS class toggles only)
    var FONT_CLASSES = ['sn-font-sm', 'sn-font-md', 'sn-font-lg', 'sn-font-xl'];
    var fontIdx = 1;
    try {
      var savedF = Number(localStorage.getItem('cso_sn_font_idx'));
      if (!isNaN(savedF) && savedF >= 0 && savedF < FONT_CLASSES.length) fontIdx = savedF;
    } catch (_) {}

    function applyFontIdx(next) {
      fontIdx = Math.max(0, Math.min(FONT_CLASSES.length - 1, next));
      if (prose) {
        FONT_CLASSES.forEach(function (cls, idx) {
          prose.classList.toggle(cls, idx === fontIdx);
        });
      }
      try { localStorage.setItem('cso_sn_font_idx', String(fontIdx)); } catch (_) {}
    }
    applyFontIdx(fontIdx);

    document.querySelectorAll('[data-sn-font-step]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var step = Number(btn.getAttribute('data-sn-font-step') || 0);
        if (step === 0) applyFontIdx(1);
        else applyFontIdx(fontIdx + step);
      });
    });

    // 2. Sepia Paper Reading Tint Toggle
    var sepiaBtn = document.querySelector('[data-sn-sepia-toggle]');
    var isSepia = false;
    try { isSepia = localStorage.getItem('cso_sn_sepia') === '1'; } catch (_) {}
    function applySepia(on) {
      isSepia = Boolean(on);
      if (shell) shell.classList.toggle('sn-sepia-paper', isSepia);
      if (sepiaBtn) {
        sepiaBtn.classList.toggle('is-active', isSepia);
        sepiaBtn.setAttribute('aria-pressed', isSepia ? 'true' : 'false');
      }
      try { localStorage.setItem('cso_sn_sepia', isSepia ? '1' : '0'); } catch (_) {}
    }
    applySepia(isSepia);
    if (sepiaBtn) {
      sepiaBtn.addEventListener('click', function () { applySepia(!isSepia); });
    }

    // 3. Browser Web Speech Listen (TTS) with en-IN / or-IN fallback + Play / Pause / Stop
    var playBtn = document.querySelector('[data-sn-tts="play"]');
    var pauseBtn = document.querySelector('[data-sn-tts="pause"]');
    var stopBtn = document.querySelector('[data-sn-tts="stop"]');
    if (playBtn) {
      if (typeof window.speechSynthesis === 'undefined') {
        playBtn.disabled = true;
        playBtn.textContent = '🔇 TTS Unavailable';
      } else {
        function resetTtsUi() {
          playBtn.classList.remove('sn-is-hidden');
          playBtn.textContent = '🔊 Listen (TTS)';
          if (pauseBtn) { pauseBtn.classList.add('sn-is-hidden'); pauseBtn.textContent = '⏸ Pause'; }
          if (stopBtn) stopBtn.classList.add('sn-is-hidden');
        }
        playBtn.addEventListener('click', function () {
          var isOr = document.body.getAttribute('data-sn-lang') === 'or';
          var langBlock = prose ? prose.querySelector(isOr ? '.sn-lang-or' : '.sn-lang-en') : null;
          var textToRead = (langBlock ? langBlock.textContent : (prose ? prose.textContent : '')).replace(/\s+/g, ' ').trim();
          if (!textToRead) {
            showToast('No text available to read aloud.');
            return;
          }
          window.speechSynthesis.cancel();
          var utt = new SpeechSynthesisUtterance(textToRead.slice(0, 6000));
          utt.lang = isOr ? 'or-IN' : 'en-IN';
          var voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
          var matched = voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf(isOr ? 'or' : 'en-in') === 0; })
            || voices.find(function (v) { return v.lang && v.lang.toLowerCase().indexOf('en-in') === 0; });
          if (matched) utt.voice = matched;
          utt.rate = 0.96;
          utt.onend = resetTtsUi;
          utt.onerror = resetTtsUi;
          window.speechSynthesis.speak(utt);
          playBtn.classList.add('sn-is-hidden');
          if (pauseBtn) pauseBtn.classList.remove('sn-is-hidden');
          if (stopBtn) stopBtn.classList.remove('sn-is-hidden');
        });
        if (pauseBtn) {
          pauseBtn.addEventListener('click', function () {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
              pauseBtn.textContent = '⏸ Pause';
            } else if (window.speechSynthesis.speaking) {
              window.speechSynthesis.pause();
              pauseBtn.textContent = '▶ Resume';
            }
          });
        }
        if (stopBtn) {
          stopBtn.addEventListener('click', function () {
            window.speechSynthesis.cancel();
            resetTtsUi();
          });
        }
        window.addEventListener('beforeunload', function () {
          try { window.speechSynthesis.cancel(); } catch (_) {}
        });
      }
    }

    // 4. '#' Heading Anchor Copy Links
    document.addEventListener('click', function (ev) {
      var aBtn = ev.target && ev.target.closest ? ev.target.closest('[data-sn-copy-anchor]') : null;
      if (!aBtn) return;
      var secId = aBtn.getAttribute('data-sn-copy-anchor') || '';
      if (!secId) return;
      var url = window.location.origin + window.location.pathname + '#' + secId;
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(url).then(function () {
          showToast('✓ Section link copied!');
        }).catch(function () {
          showToast('Section anchor: #' + secId);
        });
      } else {
        showToast('Section anchor: #' + secId);
      }
    });
  }

  function openVidyaDaanDonateModal() {
    var prev = document.getElementById('csoVidyaDaanModal');
    if (prev) prev.remove();
    var overlay = document.createElement('div');
    overlay.id = 'csoVidyaDaanModal';
    overlay.className = 'cso-vd-modal-backdrop';
    var card = document.createElement('div');
    card.className = 'cso-vd-modal-card';

    var h = document.createElement('div');
    h.className = 'cso-vd-modal-head';
    var title = document.createElement('h2');
    title.textContent = '🎁 Donate Notes (CSO Vidya Daan)';
    var clsBtn = document.createElement('button');
    clsBtn.type = 'button';
    clsBtn.className = 'cso-vd-btn';
    clsBtn.textContent = 'Close';
    clsBtn.addEventListener('click', function () { overlay.remove(); });
    h.append(title, clsBtn);
    card.appendChild(h);

    var form = document.createElement('form');
    form.className = 'cso-vd-form';
    function mkIn(ph, name, req, type) {
      var i = document.createElement('input');
      i.type = type || 'text';
      i.name = name;
      i.placeholder = ph;
      if (req) i.required = true;
      i.className = 'cso-vd-input';
      return i;
    }
    var inName = mkIn('Your Full Name *', 'donorName', true);
    var inEmail = mkIn('Email Address (optional)', 'donorEmail', false, 'email');
    var inTitle = mkIn('Note / PYQ Title * (e.g., Odisha Geography Handwritten Notes)', 'title', true);
    var inTrack = mkIn('Exam Track (OPSC / OSSC / OSSSC / OTET)', 'examTrack', false);
    inTrack.value = 'OSSC / OSSSC';
    var inSubj = mkIn('Subject (Odisha GK / Odia / Polity / Math)', 'subject', false);
    inSubj.value = 'Odisha GK';
    var taNotes = document.createElement('textarea');
    taNotes.name = 'notes';
    taNotes.rows = 3;
    taNotes.placeholder = 'Brief summary or key takeaways (do not include personal phone/Aadhaar numbers)…';
    taNotes.className = 'cso-vd-input';
    var inFile = document.createElement('input');
    inFile.type = 'file';
    inFile.name = 'file';
    inFile.accept = '.pdf,.pptx,.docx,.jpg,.jpeg,.png';
    inFile.className = 'cso-vd-input';

    function mkChk(name, labelText) {
      var lbl = document.createElement('label');
      lbl.className = 'cso-vd-check';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.name = name;
      cb.required = true;
      var sp = document.createElement('span');
      sp.textContent = labelText;
      lbl.append(cb, sp);
      return { lbl: lbl, cb: cb };
    }
    var c1 = mkChk('dpdpConsent', 'DPDP Rule 3 Consent: I consent to CSOdisha processing this donation for free student access (Grievance: grievance@csodisha.com).');
    var c2 = mkChk('copyrightDeclared', 'Copyright Declaration: These notes are my original work or public domain; zero pirated coaching books.');
    var c3 = mkChk('antiSgiAttested', 'Anti-SGI Attestation: Free of deceptive synthetic/deepfake media or fabricated exam notices.');

    var statusEl = document.createElement('div');
    statusEl.className = 'cso-vd-status';
    var subBtn = document.createElement('button');
    subBtn.type = 'submit';
    subBtn.className = 'cso-vd-btn cso-vd-btn--primary';
    subBtn.textContent = 'Submit to CSO Vidya Daan (<= 15 MB)';

    form.append(inName, inEmail, inTitle, inTrack, inSubj, taNotes, inFile, c1.lbl, c2.lbl, c3.lbl, subBtn, statusEl);
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      subBtn.disabled = true;
      statusEl.textContent = 'Uploading & verifying file magic bytes…';
      var fd = new FormData();
      fd.append('donorName', inName.value.trim());
      fd.append('donorEmail', inEmail.value.trim());
      fd.append('title', inTitle.value.trim());
      fd.append('examTrack', inTrack.value.trim() || 'OSSC / OSSSC');
      fd.append('subject', inSubj.value.trim() || 'Odisha GK');
      fd.append('notes', taNotes.value.trim());
      fd.append('dpdpConsent', String(c1.cb.checked));
      fd.append('copyrightDeclared', String(c2.cb.checked));
      fd.append('antiSgiAttested', String(c3.cb.checked));
      if (inFile.files && inFile.files[0]) fd.append('file', inFile.files[0]);

      fetch('/api/public/vidya-daan/submit', { method: 'POST', body: fd })
        .then(function (r) { return r.json().catch(function () { return { ok: false, error: 'HTTP ' + r.status }; }); })
        .then(function (d) {
          subBtn.disabled = false;
          if (d && d.ok) {
            statusEl.textContent = '✓ ' + (d.message || ('Submitted! Tracking ID: ' + d.trackingId));
            form.reset();
          } else {
            statusEl.textContent = '✕ ' + ((d && d.error) || 'Submission failed.');
          }
        }).catch(function () {
          subBtn.disabled = false;
          statusEl.textContent = '✕ Network error submitting donation.';
        });
    });
    card.appendChild(form);
    overlay.appendChild(card);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  function initVidyaDaanTrigger() {
    var main = document.querySelector('main');
    if (!main || document.getElementById('csoStudyVidyaDaanTrigger')) return;
    var bar = document.createElement('div');
    bar.id = 'csoStudyVidyaDaanTrigger';
    bar.className = 'cso-vd-cta-bar';
    var txt = document.createElement('span');
    txt.textContent = 'Have handwritten Odisha GK, PYQ or OPSC/OSSC/OSSSC notes? Share free with aspirants!';
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'cso-vd-btn cso-vd-btn--primary';
    b.textContent = '🎁 Donate Notes (CSO Vidya Daan)';
    b.addEventListener('click', openVidyaDaanDonateModal);
    bar.append(txt, b);
    main.insertBefore(bar, main.firstChild);
  }

  function boot() {
    initLangToggle();
    initCollectionFilters();
    initLightbox();
    initLiteReaderAndReports();
    initTocScrollSpy();
    initReaderControls();
    initMcqSelfTest();
    initFlashcards();
    initOfflineAndPrint();
    initFeedbackAndView();
    initVidyaDaanTrigger();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
