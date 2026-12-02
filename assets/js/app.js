(function () {
  'use strict';

  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tabbar [role="tab"]'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  var ids = tabs.map(function (t) { return t.dataset.tab; });

  function activate(id, opts) {
    opts = opts || {};
    if (ids.indexOf(id) === -1) id = ids[0];
    tabs.forEach(function (t) {
      var on = t.dataset.tab === id;
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on) t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    });
    panels.forEach(function (p) { p.hidden = p.id !== 'p-' + id; });
    if (opts.push !== false && location.hash !== '#' + id) {
      history.replaceState(null, '', '#' + id);
    }
    if (opts.scroll !== false) {
      var bar = document.querySelector('.tabbar-wrap');
      var top = bar.getBoundingClientRect().top + window.pageYOffset;
      if (window.pageYOffset > top) window.scrollTo({ top: top });
    }
    if (opts.focus) {
      var cur = tabs[ids.indexOf(id)];
      if (cur) cur.focus();
    }
  }

  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { activate(t.dataset.tab); });
    t.addEventListener('keydown', function (ev) {
      var n = null;
      if (ev.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (ev.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (ev.key === 'Home') n = 0;
      if (ev.key === 'End') n = tabs.length - 1;
      if (n !== null) { ev.preventDefault(); activate(tabs[n].dataset.tab, { focus: true }); }
    });
  });

  document.querySelectorAll('[data-goto]').forEach(function (a) {
    a.addEventListener('click', function (ev) { ev.preventDefault(); activate(a.dataset.goto); });
  });

  /* Sub tabs in section 8 */
  var subTabs = Array.prototype.slice.call(document.querySelectorAll('.subtabs [role="tab"]'));
  function activateSub(key) {
    subTabs.forEach(function (b) {
      var on = b.dataset.sub === key;
      b.setAttribute('aria-selected', on ? 'true' : 'false');
      b.tabIndex = on ? 0 : -1;
    });
    document.querySelectorAll('.subpanel').forEach(function (p) { p.hidden = p.id !== 'sp-' + key; });
    observeFeatures();
  }
  subTabs.forEach(function (b, i) {
    b.addEventListener('click', function () { activateSub(b.dataset.sub); });
    b.addEventListener('keydown', function (ev) {
      if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') {
        ev.preventDefault();
        var nb = subTabs[(i + (ev.key === 'ArrowRight' ? 1 : -1) + subTabs.length) % subTabs.length];
        activateSub(nb.dataset.sub); nb.focus();
      }
    });
  });

  /* Feature nav: smooth scroll + scroll-spy */
  document.querySelectorAll('.fnav').forEach(function (a) {
    a.addEventListener('click', function (ev) {
      ev.preventDefault();
      var el = document.getElementById(a.dataset.target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });
  var io = null;
  function observeFeatures() {
    if (!('IntersectionObserver' in window)) return;
    if (io) io.disconnect();
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        var nav = en.target.closest('.feature-layout').querySelectorAll('.fnav');
        nav.forEach(function (a) {
          var on = a.dataset.target === id;
          a.classList.toggle('active', on);
          /* 手機／平板：橫向捲動的功能列自動把目前項目捲進可視範圍 */
          var box = a.closest('.feature-nav');
          if (on && box && box.scrollWidth > box.clientWidth + 2) {
            box.scrollTo({ left: Math.max(0, a.offsetLeft - 24), behavior: 'smooth' });
          }
        });
      });
    }, { rootMargin: '-90px 0px -60% 0px' });
    document.querySelectorAll('.subpanel:not([hidden]) .feature').forEach(function (f) { io.observe(f); });
  }

  /* Copy buttons */
  document.querySelectorAll('.copy').forEach(function (b) {
    b.addEventListener('click', function () {
      var text = b.dataset.copy;
      var done = function () {
        b.textContent = '已複製'; b.classList.add('done');
        setTimeout(function () { b.textContent = '複製'; b.classList.remove('done'); }, 1500);
      };
      if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else { fallback(); }
      function fallback() {
        var ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); done(); } catch (e) { /* ignore */ }
        document.body.removeChild(ta);
      }
    });
  });

  /* Lightbox */
  var lb = document.getElementById('lightbox');
  var lbImg = lb.querySelector('img');
  var lastFocus = null;
  function openLb(src, alt) {
    lastFocus = document.activeElement;
    lbImg.src = src; lbImg.alt = alt || '';
    lb.hidden = false;
    lb.querySelector('.lb-scroll').scrollTop = 0;
    document.body.style.overflow = 'hidden';
    lb.querySelector('.lb-close').focus();
  }
  function closeLb() {
    lb.hidden = true; lbImg.src = '';
    document.body.style.overflow = '';
    if (lastFocus) lastFocus.focus();
  }
  document.querySelectorAll('.shot-btn').forEach(function (b) {
    b.addEventListener('click', function () { openLb(b.dataset.full, b.querySelector('img').alt); });
  });
  lb.querySelector('.lb-close').addEventListener('click', closeLb);
  lb.addEventListener('click', function (ev) { if (ev.target === lb || ev.target.classList.contains('lb-scroll')) closeLb(); });
  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape' && !lb.hidden) closeLb(); });

  /* 響應式：記錄頂部分頁列高度，讓手機的功能列與錨點不被遮住 */
  var tabWrap = document.querySelector('.tabbar-wrap');
  function syncTabbarH() {
    if (tabWrap) document.documentElement.style.setProperty('--tabbar-h', tabWrap.offsetHeight + 'px');
  }
  syncTabbarH();
  window.addEventListener('resize', syncTabbarH);

  /* Init from hash */
  function fromHash() {
    var h = location.hash.replace('#', '');
    if (/^(stu|adm)-/.test(h)) {
      activate('s8', { push: false, scroll: false });
      activateSub(h.slice(0, 3));
      var el = document.getElementById(h);
      if (el) setTimeout(function () { el.scrollIntoView(); }, 50);
      return;
    }
    activate(h || ids[0], { push: false, scroll: false });
  }
  window.addEventListener('hashchange', fromHash);
  fromHash();
  observeFeatures();
})();
