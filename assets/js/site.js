(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- boot / loading ---- */
  function ready() {
    var boot = document.getElementById('boot');
    if (boot) boot.classList.add('done');
    root.classList.remove('booting');
    root.classList.add('is-ready');
  }
  if (document.readyState === 'complete') setTimeout(ready, 180);
  else window.addEventListener('load', function () { setTimeout(ready, 220); });
  setTimeout(ready, 1400);

  /* ---- nav ---- */
  var nav = document.querySelector('.nav');
  var last = 0;
  function onScroll() {
    var y = window.scrollY || window.pageYOffset;
    if (nav) nav.classList.toggle('scrolled', y > 12);
    last = y;
    parallax();
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  var toggle = document.querySelector('.nav-toggle');
  if (toggle) toggle.addEventListener('click', function () {
    var open = document.body.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.querySelectorAll('.nav-links a').forEach(function (a) {
    a.addEventListener('click', function () { document.body.classList.remove('menu-open'); });
  });

  /* ---- scroll reveal ---- */
  var items = document.querySelectorAll('.reveal');
  if (!('IntersectionObserver' in window) || reduce) {
    items.forEach(function (el) { el.classList.add('in'); });
  } else {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
      });
    }, { rootMargin: '0px 0px -6% 0px', threshold: 0.06 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---- parallax ---- */
  var px = [].slice.call(document.querySelectorAll('[data-parallax]'));
  var ticking = false;
  function parallax() {
    if (reduce || !px.length || ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      var vh = window.innerHeight;
      px.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var speed = parseFloat(el.getAttribute('data-parallax')) || 0.06;
        var mid = r.top + r.height / 2 - vh / 2;
        el.style.transform = 'translate3d(0,' + (-mid * speed).toFixed(2) + 'px,0)';
      });
      ticking = false;
    });
  }
  parallax();

  /* ---- card spotlight ---- */
  document.querySelectorAll('.card, .work-card').forEach(function (card) {
    card.addEventListener('mousemove', function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
      card.style.setProperty('--my', (e.clientY - r.top) + 'px');
    });
  });

  /* ---- filters ---- */
  var filterBar = document.querySelector('.filters');
  if (filterBar) {
    filterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-filter]');
      if (!btn) return;
      var f = btn.getAttribute('data-filter');
      filterBar.querySelectorAll('button').forEach(function (b) {
        b.classList.toggle('on', b === btn);
        b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
      });
      document.querySelectorAll('[data-cat]').forEach(function (el) {
        var show = f === 'all' || el.getAttribute('data-cat').indexOf(f) > -1;
        el.style.display = show ? '' : 'none';
      });
    });
  }

  /* ---- page transitions ---- */
  if (!reduce) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a');
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (a.target === '_blank' || a.hasAttribute('download') || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) return;
      if (a.origin && a.origin !== location.origin) return;
      e.preventDefault();
      root.classList.add('leaving');
      setTimeout(function () { location.href = href; }, 260);
    });
  }
  window.addEventListener('pageshow', function () { root.classList.remove('leaving'); });


  /* ---- 3D tilt on cards ---- */
  if (window.matchMedia('(hover:hover) and (pointer:fine)').matches && !reduce) {
    document.querySelectorAll('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transform = 'perspective(1100px) rotateY(' + (px * 5).toFixed(2) + 'deg) rotateX(' + (-py * 5).toFixed(2) + 'deg) translateY(-4px)';
      });
      el.addEventListener('pointerleave', function () { el.style.transform = ''; });
    });
  }

  /* ---- theme switch (dev / preview) ---- */
  window.setTheme = function (t) {
    document.documentElement.dataset.theme = t;
    try { localStorage.setItem('ra-theme', t); } catch (e) {}
    window.dispatchEvent(new Event('themechange'));
  };

  /* ---- year ---- */
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
})();

/* CV version picker: one control, swaps the download target. */
(function(){
  var sel = document.getElementById('cv-version');
  var btn = document.getElementById('cv-download');
  if(!sel || !btn) return;
  sel.addEventListener('change', function(){
    var f = sel.value;
    btn.setAttribute('href', f);
    btn.setAttribute('download', f.split('/').pop());
  });
})();

/* Home projects: cream panel, pill filters */
(function(){
  var bar = document.querySelector('[data-projfilters]');
  if(!bar) return;
  var cards = document.querySelectorAll('.cream .work-grid .work-card');
  bar.addEventListener('click', function(e){
    var b = e.target.closest('.chip'); if(!b) return;
    var f = b.dataset.filter;
    bar.querySelectorAll('.chip').forEach(function(c){ c.setAttribute('aria-pressed', String(c === b)); });
    cards.forEach(function(card){
      var show = f === 'all' || card.dataset.cat === f;
      card.style.display = show ? '' : 'none';
    });
  });
})();
