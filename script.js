// Simple slideshow for the home page.
(function () {
  var show = document.querySelector('.slideshow');
  if (!show) return;

  var slides = show.querySelectorAll('.slide');
  var dotsBox = show.querySelector('.dots');
  var current = 0;
  var timer = null;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Build one dot per slide
  slides.forEach(function (_, i) {
    var d = document.createElement('button');
    d.className = 'dot';
    d.setAttribute('aria-label', 'Go to photo ' + (i + 1));
    d.addEventListener('click', function () { go(i); restart(); });
    dotsBox.appendChild(d);
  });
  var dots = dotsBox.querySelectorAll('.dot');

  function go(n) {
    slides[current].classList.remove('active');
    dots[current].classList.remove('active');
    current = (n + slides.length) % slides.length;
    slides[current].classList.add('active');
    dots[current].classList.add('active');
  }

  function start() {
    if (reduceMotion || slides.length < 2) return;
    timer = setInterval(function () { go(current + 1); }, 5000);
  }
  function stop() { clearInterval(timer); }
  function restart() { stop(); start(); }

  show.querySelector('.prev').addEventListener('click', function () { go(current - 1); restart(); });
  show.querySelector('.next').addEventListener('click', function () { go(current + 1); restart(); });
  show.addEventListener('mouseenter', stop);
  show.addEventListener('mouseleave', start);

  go(0);
  start();
})();

// Home page photo slideshow. Photos in images/slideshow appear automatically.
(function () {
  var hero = document.querySelector('.hero-show');
  if (!hero) return;
  var box = hero.querySelector('.hero-slides');
  var folder = hero.getAttribute('data-folder') || 'images/slideshow';
  var seconds = parseFloat(hero.getAttribute('data-seconds')) || 5;
  var REPO = 'mayaalterpsy/dewlabatberkeley.edu'; // the GitHub repository that holds this site
  var IMG = /\.(jpe?g|png|webp|gif|avif)$/i;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function clean(names) {
    return names.filter(function (n) { return IMG.test(n); }).sort(function (a, b) {
      return a.localeCompare(b, undefined, { numeric: true });
    });
  }
  // 1) Ask GitHub what is in the folder (so new uploads appear on their own).
  function fromGitHub() {
    var cached = null;
    try { cached = JSON.parse(sessionStorage.getItem('dewHeroList2') || 'null'); } catch (e) {}
    if (cached && Date.now() - cached.t < 60000) return Promise.resolve(cached.names);
    return fetch('https://api.github.com/repos/' + REPO + '/contents/' + folder + '?ref=main')
      .then(function (r) { if (!r.ok) throw new Error('api'); return r.json(); })
      .then(function (items) {
        var names = clean(items.filter(function (i) { return i.type === 'file'; }).map(function (i) { return i.name; }));
        try { sessionStorage.setItem('dewHeroList2', JSON.stringify({ t: Date.now(), names: names })); } catch (e) {}
        return names;
      });
  }
  // 2) If GitHub cannot be reached, use the list saved in images/slideshow/slides.json.
  function fromList() {
    return fetch(folder + '/slides.json?v=' + Date.now()).then(function (r) { return r.json(); }).then(clean);
  }

  function slides() { return Array.prototype.slice.call(box.querySelectorAll('img')); }
  function go(d) {
    var s = slides();
    if (s.length < 2) return;
    var a = -1;
    s.forEach(function (x, i) { if (x.classList.contains('active')) a = i; });
    var n = (a + d + s.length) % s.length;
    if (a >= 0) s[a].classList.remove('active');
    s[n].classList.add('active');
  }

  // Adds the photos. A photo that cannot load is skipped. If none load, onAllFailed runs.
  function build(names, onAllFailed) {
    var failed = 0;
    names.forEach(function (n) {
      var img = document.createElement('img');
      img.alt = '';
      img.addEventListener('load', function () {
        if (!box.querySelector('img.active')) img.classList.add('active');
      });
      img.addEventListener('error', function () {
        img.remove();
        failed++;
        if (failed === names.length && onAllFailed) onAllFailed();
      });
      img.src = folder + '/' + encodeURIComponent(n);
      box.appendChild(img);
    });
  }

  var timer = null;
  function start() { if (!reduce) timer = setInterval(function () { go(1); }, seconds * 1000); }
  function step(d) { go(d); clearInterval(timer); start(); }
  function setup() {
    var prev = hero.querySelector('.hero-arrow.prev'), next = hero.querySelector('.hero-arrow.next');
    if (prev) prev.addEventListener('click', function () { step(-1); });
    if (next) next.addEventListener('click', function () { step(1); });
    // Swipe left or right on a phone or tablet.
    var sx = 0, sy = 0;
    hero.addEventListener('touchstart', function (e) { sx = e.changedTouches[0].clientX; sy = e.changedTouches[0].clientY; }, { passive: true });
    hero.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) step(dx < 0 ? 1 : -1);
    }, { passive: true });
    // Left and right arrow keys move through the photos (ignored while typing or in a pop-up).
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      var t = e.target;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      if (document.querySelector('dialog[open]')) return;
      step(e.key === 'ArrowLeft' ? -1 : 1);
    });
    start();
  }

  fromGitHub()
    .then(function (names) { if (!names.length) throw new Error('empty'); return names; })
    .catch(fromList)
    .then(function (names) {
      if (!names || !names.length) return;
      build(names, function () {
        fromList().then(function (again) { if (again.length) build(again); }).catch(function () {});
      });
      setup();
    })
    .catch(function () {});
})();

// The big title fades out where it is as you scroll, while "DEW Lab" fades in at the top left.
(function () {
  var band = document.querySelector('.title-band');
  var inner = band && band.querySelector('.title-inner');
  if (!inner) return;
  document.body.classList.add('fade-title');
  var ticking = false;
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  function update() {
    ticking = false;
    var p = clamp(window.scrollY / (band.offsetHeight * 0.75));
    inner.style.opacity = String(1 - p);
    var noScroll = document.documentElement.scrollHeight <= window.innerHeight + 1;
    document.documentElement.style.setProperty('--logo-o', String(noScroll ? 1 : p));
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; window.requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('resize', update);
  update();
})();

// Lab Alumni row: show arrow buttons only when there are more people than fit.
(function () {
  var row = document.getElementById('alumni-row');
  if (!row) return;
  var wrap = row.parentNode;
  var prev = wrap.querySelector('.alum-arrow.prev');
  var next = wrap.querySelector('.alum-arrow.next');
  function update() {
    var max = row.scrollWidth - row.clientWidth;
    prev.hidden = row.scrollLeft <= 10;
    next.hidden = max <= 2 || row.scrollLeft >= max - 2;
  }
  function slide(dir) { row.scrollBy({ left: dir * Math.max(row.clientWidth * 0.8, 200) }); }
  prev.addEventListener('click', function () { slide(-1); });
  next.addEventListener('click', function () { slide(1); });
  row.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  window.addEventListener('load', update);
  update();
})();

// Side pictures: find the uploaded image (jpg, jpeg, png, or webp) or hide the space if there is none.
(function () {
  document.querySelectorAll('.side-art img[data-base]').forEach(function (img) {
    var base = img.getAttribute('data-base').replace(/\.(jpe?g|png|webp)$/i, ''), exts = ['jpg', 'jpeg', 'png', 'webp'], i = 0;
    img.addEventListener('error', function () {
      i++;
      if (i < exts.length) img.src = base + '.' + exts[i];
      else img.parentNode.hidden = true;
    });
    img.src = base + '.' + exts[0];
  });
})();

// Floating bios on the About Us page.
(function () {
  var dialog = document.getElementById('bio-dialog');
  var cards = document.querySelectorAll('.person-card');
  if (!dialog || !cards.length) return;

  // Very old browsers can't open the pop-up, so just show the bios in the page instead.
  if (typeof dialog.showModal !== 'function') {
    document.querySelectorAll('.bio').forEach(function (b) { b.hidden = false; });
    return;
  }

  var photoBox = document.getElementById('bio-photo');
  var nameBox = document.getElementById('bio-name');
  var titleBox = document.getElementById('bio-title');
  var bodyBox = document.getElementById('bio-body');

  cards.forEach(function (card) {
    card.addEventListener('click', function () {
      var person = card.closest('.person');
      var bio = person.querySelector('.bio');

      photoBox.innerHTML = card.querySelector('.photo').innerHTML;
      nameBox.textContent = card.querySelector('.p-name').textContent;
      titleBox.textContent = card.querySelector('.p-title').textContent;
      bodyBox.innerHTML = bio ? bio.innerHTML : '';

      document.body.classList.add('modal-open');
      dialog.showModal();
      dialog.querySelector('.bio-inner').scrollTop = 0;
    });
  });

  dialog.querySelector('.bio-close').addEventListener('click', function () { dialog.close(); });

  // Clicking the dimmed area outside the box closes it. Esc also closes it.
  dialog.addEventListener('click', function (e) {
    if (e.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', function () {
    document.body.classList.remove('modal-open');
  });
})();

// Gallery: choose a group to open its pictures in a pop-up (like the headshot pop-ups), then click through with the arrows.
(function () {
  var cats = document.querySelectorAll('.g-cat');
  if (!cats.length || typeof HTMLDialogElement === 'undefined') return;
  var dlg = document.createElement('dialog');
  dlg.className = 'g-lightbox';
  dlg.setAttribute('aria-labelledby', 'g-lb-title');
  dlg.innerHTML = '<div class="g-lb-inner">' +
    '<button type="button" class="g-lb-close" aria-label="Close">&times;</button>' +
    '<h3 class="g-lb-title" id="g-lb-title"></h3>' +
    '<div class="g-lb-stage">' +
    '<button type="button" class="g-lb-nav prev" aria-label="Previous picture">&#8249;</button>' +
    '<button type="button" class="g-lb-nav next" aria-label="Next picture">&#8250;</button>' +
    '<div class="g-lb-img"><img alt=""></div></div>' +
    '<p class="g-lb-desc"></p></div>';
  document.body.appendChild(dlg);
  var title = dlg.querySelector('.g-lb-title'), img = dlg.querySelector('.g-lb-img img'), desc = dlg.querySelector('.g-lb-desc');
  var items = [], cur = 0, name = '';
  function show(n) {
    cur = (n + items.length) % items.length;
    var f = items[cur], pic = f.querySelector('img'), cap = f.querySelector('figcaption');
    img.src = pic.getAttribute('src'); img.alt = pic.alt;
    desc.textContent = cap ? cap.textContent.trim() : '';
    title.innerHTML = '';
    title.appendChild(document.createTextNode(name));
    var c = document.createElement('span'); c.className = 'g-lb-count'; c.textContent = (cur + 1) + ' of ' + items.length;
    title.appendChild(c);
    dlg.querySelector('.prev').hidden = dlg.querySelector('.next').hidden = items.length < 2;
  }
  cats.forEach(function (cat) {
    function open() {
      items = Array.prototype.slice.call(cat.querySelectorAll('.g-data figure'));
      if (!items.length) return;
      name = cat.querySelector('h3').textContent;
      show(0); dlg.showModal(); document.body.classList.add('modal-open');
    }
    cat.querySelector('.g-cat-img').addEventListener('click', open);
    cat.querySelector('.g-open').addEventListener('click', open);
  });
  dlg.querySelector('.g-lb-close').addEventListener('click', function () { dlg.close(); });
  dlg.querySelector('.prev').addEventListener('click', function () { show(cur - 1); });
  dlg.querySelector('.next').addEventListener('click', function () { show(cur + 1); });
  dlg.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') show(cur - 1);
    if (e.key === 'ArrowRight') show(cur + 1);
  });
  dlg.addEventListener('click', function (e) { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', function () { document.body.classList.remove('modal-open'); });
})();

// ---------------------------------------------------------------------
// EDIT MODE
// Add ?edit to the end of any page address (for example about.html?edit)
// to open the edit panel: sliders for corners, spacing, sizes, text and
// fonts, color pickers, click-to-edit text, and move/hide/shade controls
// for page sections. Changes show only on your screen until you copy them
// into style.css or send them to Claude. Add ?edit=off to leave edit mode.
// ---------------------------------------------------------------------
(function () {
  var KEY = { on: 'dewEditMode', vals: 'dewEditValues', text: 'dewEditText', lay: 'dewEditLayout' };
  var params = new URLSearchParams(window.location.search);

  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} },
    json: function (k) { try { return JSON.parse(window.localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } }
  };

  if (params.get('edit') === 'off') { Object.keys(KEY).forEach(function (k) { store.del(KEY[k]); }); return; }
  if (params.has('edit')) store.set(KEY.on, '1');
  if (!params.has('edit') && store.get(KEY.on) !== '1') return;

  var root = document.documentElement;
  var MAX_ROUND = 40; // slider position that means "fully round" (999px)
  var page = window.location.pathname.split('/').pop() || 'index.html';

  var FONTS = [
    { label: 'Clean sans-serif (current)', css: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif' },
    { label: 'Georgia (serif)', css: 'Georgia, "Times New Roman", serif' },
    { label: 'Palatino (book style)', css: '"Palatino Linotype", Palatino, "Book Antiqua", serif' },
    { label: 'Arial', css: 'Arial, Helvetica, sans-serif' },
    { label: 'Trebuchet', css: '"Trebuchet MS", Helvetica, sans-serif' },
    { label: 'Verdana (wide)', css: 'Verdana, Geneva, sans-serif' },
    { label: 'Typewriter', css: '"Courier New", Courier, monospace' }
  ];
  function fontOpts(v) {
    return FONTS.map(function (f) { var o = { label: f.label, vars: {} }; o.vars[v] = f.css; return o; });
  }
  function opt(label, vars) { return { label: label, vars: vars }; }

  var GROUPS = [
    { title: 'Corners', open: true, items: [
      { v: '--radius-button', label: 'Donate button corners', kind: 'round' },
      { v: '--radius-pill',   label: 'Menu tab and bio button corners', kind: 'round' },
      { v: '--radius-card',   label: 'Box, slideshow, and video corners', kind: 'round' },
      { v: '--photo-radius',  label: 'Headshot corners (all the way right = circle)', kind: 'round' },
      { v: '--radius-popup',  label: 'Bio pop-up corners', kind: 'round' }
    ]},
    { title: 'Spacing and size', items: [
      { v: '--space-section', label: 'Space between sections', kind: 'num', unit: 'px', min: 10, max: 120, step: 2 },
      { v: '--content-width', label: 'Page width', kind: 'num', unit: 'px', min: 760, max: 1400, step: 20 },
      { v: '--hero-pad',      label: 'Height of the title banner', kind: 'num', unit: 'px', min: 16, max: 120, step: 2 },
      { v: '--menu-pad',      label: 'Height of the menu bar', kind: 'num', unit: 'px', min: 4, max: 32, step: 1 },
      { v: '--people-gap',    label: 'Space between headshots', kind: 'num', unit: 'px', min: 8, max: 60, step: 2 },
      { v: '--card-pad',      label: 'Space inside boxes', kind: 'num', unit: 'px', min: 8, max: 56, step: 2 },
      { v: '--rule-width',    label: 'Gold underline length', kind: 'num', unit: 'px', min: 0, max: 200, step: 4 },
      { v: '--rule-height',   label: 'Gold underline thickness', kind: 'num', unit: 'px', min: 0, max: 12, step: 1 },
      { v: '--quote-bar',     label: 'Gold bar beside mission statement', kind: 'num', unit: 'px', min: 0, max: 14, step: 1 },
      { v: '--card-border',   label: 'Box outline thickness', kind: 'num', unit: 'px', min: 0, max: 5, step: 1 },
      { v: '--shadow-strength', label: 'Shadow under boxes', kind: 'num', unit: '', min: 0, max: 0.4, step: 0.02 },
      { v: '--bio-vw',        label: 'Bio pop-up size (% of screen width)', kind: 'num', unit: '', min: 30, max: 90, step: 1 },
      { v: '--bio-photo',     label: 'Headshot size in the bio pop-up', kind: 'num', unit: 'em', min: 6, max: 24, step: 0.5 }
    ]},
    { title: 'Photos', items: [
      { v: '--photo-size',    label: 'Headshot size', kind: 'num', unit: 'px', min: 120, max: 320, step: 10 },
      { v: '--photo-ratio',   label: 'Headshot shape', kind: 'choice', options: [
          opt('Square', { '--photo-ratio': '1 / 1' }), opt('Portrait (4:5)', { '--photo-ratio': '4 / 5' }),
          opt('Tall (3:4)', { '--photo-ratio': '3 / 4' }), opt('Wide (4:3)', { '--photo-ratio': '4 / 3' })] },
      { v: '--photo-focus',   label: 'Headshot crop (0% = top of photo, 100% = bottom)', kind: 'num', unit: '%', min: 0, max: 100, step: 5 },
      { v: '--hover-lift',    label: 'Headshot lift when pointed at', kind: 'num', unit: 'px', min: 0, max: 14, step: 1 },
      { v: '--side-wash',     label: 'Side pictures: white fade over them', kind: 'num', unit: '', min: 0, max: 0.9, step: 0.05 },
      { v: '--side-gap',      label: 'Side pictures: space from the content', kind: 'num', unit: 'px', min: 0, max: 120, step: 4 },
      { v: '--side-focus-x',  label: 'Side pictures: slide the photo left/right', kind: 'num', unit: '%', min: 0, max: 100, step: 5 },
      { v: '--side-focus-y',  label: 'Side pictures: slide the photo up/down', kind: 'num', unit: '%', min: 0, max: 100, step: 5 },
      { v: '--hero-height',   label: 'Home page slideshow height', kind: 'num', unit: 'px', min: 240, max: 800, step: 20 },
      { v: '--hero-dim',      label: 'Optional darkening over slideshow photos', kind: 'num', unit: '', min: 0, max: 0.8, step: 0.05 },
      { v: '--menu-icon-size', label: 'Menu icon size', kind: 'num', unit: 'px', min: 16, max: 48, step: 2 },
      { v: '--slide-ratio',   label: 'Slideshow shape', kind: 'choice', options: [
          opt('Wide (16:9)', { '--slide-ratio': '16 / 9' }), opt('Standard (4:3)', { '--slide-ratio': '4 / 3' }),
          opt('Photo (3:2)', { '--slide-ratio': '3 / 2' }), opt('Cinema (21:9)', { '--slide-ratio': '21 / 9' }),
          opt('Square', { '--slide-ratio': '1 / 1' })] }
    ]},
    { title: 'Text and fonts', items: [
      { v: '--font',          label: 'Body font', kind: 'choice', options: fontOpts('--font') },
      { v: '--heading-font',  label: 'Heading font', kind: 'choice', options: fontOpts('--heading-font') },
      { v: '--heading-weight', label: 'Heading boldness', kind: 'choice', options: [
          opt('Normal', { '--heading-weight': '400' }), opt('Medium', { '--heading-weight': '600' }),
          opt('Bold', { '--heading-weight': '700' }), opt('Extra bold', { '--heading-weight': '800' })] },
      { v: '--font-size',     label: 'Text size (whole site)', kind: 'num', unit: 'px', min: 13, max: 22, step: 1 },
      { v: '--line-height',   label: 'Space between lines', kind: 'num', unit: '', min: 1.2, max: 2.2, step: 0.05 },
      { v: '--title-base',    label: 'Home title: white text size', kind: 'num', unit: '', min: 0.8, max: 2.2, step: 0.05 },
      { v: '--title-accent-scale', label: 'Home title: gold letters, bigger than white (1 = same)', kind: 'num', unit: '', min: 1, max: 2.2, step: 0.05 },
      { v: '--h1-size',       label: 'Page title size', kind: 'num', unit: 'rem', min: 1.4, max: 3.8, step: 0.1 },
      { v: '--h2-size',       label: 'Section heading size', kind: 'num', unit: 'rem', min: 1.1, max: 2.8, step: 0.1 },
      { v: '--menu-size',     label: 'Menu text size', kind: 'num', unit: 'rem', min: 0.8, max: 1.4, step: 0.05 },
      { v: '--mission-size',  label: 'Mission statement size', kind: 'num', unit: 'rem', min: 1, max: 2.4, step: 0.05 }
    ]},
    { title: 'Layout', items: [
      { v: '--menu-hover-grow', label: 'Menu growth (icon and text) when pointed at (1 = none)', kind: 'num', unit: '', min: 1, max: 1.8, step: 0.02 },
      { v: '--menu-pos', label: 'Menu bar while scrolling', kind: 'choice', options: [
          opt('Stays at the top', { '--menu-pos': 'sticky' }), opt('Scrolls away', { '--menu-pos': 'static' })] },
      { v: '--head-align', label: 'Page title alignment', kind: 'choice', options: [
          opt('Left', { '--head-align': 'left', '--head-items': 'flex-start' }),
          opt('Centered', { '--head-align': 'center', '--head-items': 'center' })] }
    ]},
    { title: 'Colors', items: [
      { v: '--navy',       label: 'Main blue (buttons, links, article icons)', kind: 'color' },
      { v: '--navy-dark',  label: 'Menu bar and heading blue', kind: 'color' },
      { v: '--hero-bg',    label: 'Page title banner', kind: 'color' },
      { v: '--band-bg',    label: 'Donate section', kind: 'color' },
      { v: '--gold',       label: 'Gold', kind: 'color' },
      { v: '--btn-text',   label: 'Text on gold buttons and tab', kind: 'color' },
      { v: '--menu-text',  label: 'Menu link text', kind: 'color' },
      { v: '--cream',      label: 'Page background', kind: 'color' },
      { v: '--tint',       label: 'Alternating sections', kind: 'color' },
      { v: '--card',       label: 'Boxes and pop-up', kind: 'color' },
      { v: '--line',       label: 'Divider lines and box outlines', kind: 'color' },
      { v: '--ink',        label: 'Main text', kind: 'color' },
      { v: '--muted',      label: 'Softer gray text', kind: 'color' },
      { v: '--photo-bg',   label: 'Behind headshots (placeholder)', kind: 'color' },
      { v: '--title-accent', label: 'Highlighted letters in the home title', kind: 'color' },
      { v: '--footer-bg',  label: 'Footer background', kind: 'color' },
      { v: '--footer-text', label: 'Footer text', kind: 'color' }
    ]}
  ];

  // ----- remember the original page before any edits -----
  var defaults = {};
  var cs = window.getComputedStyle(root);
  GROUPS.forEach(function (g) { g.items.forEach(function (it) {
    defaults[it.v] = cs.getPropertyValue(it.v).trim();
    if (it.kind === 'choice') Object.keys(it.options[0].vars).forEach(function (k) { defaults[k] = cs.getPropertyValue(k).trim(); });
  }); });

  var textEls = Array.prototype.slice.call(document.querySelectorAll(
    'h1,h2,h3,h4,p,li,blockquote,figcaption,.logo,.menu a,.btn,footer .wrap'
  )).filter(function (e) {
    return e.children.length === 0 && e.textContent.trim() && !e.closest('button,.edit-panel,dialog,.bio');
  });
  var textOrig = textEls.map(function (e) { return e.textContent; });

  var sections = Array.prototype.slice.call(document.querySelectorAll('section'));
  var secNames = sections.map(function (s) {
    var h = s.querySelector('h2');
    return (h ? h.textContent : s.id || 'Section').trim();
  });
  var tintOrig = sections.map(function (s) { return s.classList.contains('tint'); });
  var secParent = sections.length ? sections[0].parentNode : null;
  var secAnchor = sections.length ? sections[sections.length - 1].nextSibling : null;

  // ----- saved edits -----
  var current = store.json(KEY.vals);
  var texts = store.json(KEY.text);   // { page: { index: {o: original, n: new} } }
  var lays = store.json(KEY.lay);     // { page: { names, order, hidden, tint } }
  texts[page] = texts[page] || {};
  var lay = lays[page];
  if (!lay || !lay.order || lay.order.length !== sections.length) {
    lay = lays[page] = { names: secNames, order: sections.map(function (_, i) { return i; }), hidden: [], tint: tintOrig.slice() };
  }
  lay.names = secNames;

  function saveVals() { store.set(KEY.vals, JSON.stringify(current)); }
  function saveText() { store.set(KEY.text, JSON.stringify(texts)); }
  function saveLay() { store.set(KEY.lay, JSON.stringify(lays)); }

  function apply(name, value) { root.style.setProperty(name, value); }
  Object.keys(current).forEach(function (k) { apply(k, current[k]); });

  Object.keys(texts[page]).forEach(function (i) {
    var rec = texts[page][i], el = textEls[i];
    if (el && rec && el.textContent.trim() === String(rec.o).trim()) el.textContent = rec.n;
  });

  function applyLayout() {
    order_reinsert();
    sections.forEach(function (s, i) {
      s.classList.toggle('edit-hidden', lay.hidden.indexOf(i) !== -1);
      s.classList.toggle('tint', !!lay.tint[i]);
    });
  }
  function order_reinsert() {
    if (!secParent) return;
    lay.order.forEach(function (idx) { secParent.insertBefore(sections[idx], secAnchor); });
  }
  applyLayout();

  // ----- panel -----
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function norm(s) { return String(s).replace(/["'\s]/g, '').toLowerCase(); }

  var panel = el('div', 'edit-panel');
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Edit mode');
  var head = el('div', 'edit-head');
  head.appendChild(el('strong', '', 'Edit mode'));
  var toggle = el('button', '', 'Hide'); toggle.type = 'button';
  head.appendChild(toggle);
  panel.appendChild(head);

  var body = el('div', 'edit-body');
  var note = el('p', 'edit-note');
  note.innerHTML = 'Changes show only on your screen. When you like the result, press <b>Copy style settings</b>, then in <b>style.css</b> paste it over the block between the START and END MY SETTINGS lines at the bottom. Text and section changes go to Claude with the other copy button.';
  body.appendChild(note);
  panel.appendChild(body);

  // This-page tools
  var tools = el('div', 'edit-tools');
  var textBtn = el('button', '', 'Edit text on this page'); textBtn.type = 'button';
  var secBtn = el('button', '', 'Move, hide, or shade sections'); secBtn.type = 'button';
  tools.appendChild(textBtn); tools.appendChild(secBtn);
  body.appendChild(el('div', 'edit-group', 'This page'));
  body.appendChild(tools);
  var toolNote = el('p', 'edit-note', 'Text editing covers headings, paragraphs, list items, buttons, and the footer. Names, titles, and bios in the About pop-ups are edited in about.html.');
  body.appendChild(toolNote);

  var controls = {};
  function labelFor(it, raw) {
    if (it.kind === 'round') return parseFloat(raw) >= MAX_ROUND ? 'fully round' : parseFloat(raw) + 'px';
    if (it.kind === 'num') return parseFloat(raw) + it.unit;
    return String(raw).toUpperCase();
  }
  function cssFor(it, input) {
    if (it.kind === 'round') return parseFloat(input.value) >= MAX_ROUND ? '999px' : input.value + 'px';
    if (it.kind === 'num') return input.value + it.unit;
    return input.value;
  }
  function setInput(it, input, cssValue) {
    if (it.kind === 'round') input.value = Math.min(MAX_ROUND, parseFloat(cssValue));
    else if (it.kind === 'num') input.value = parseFloat(cssValue);
    else if (it.kind === 'choice') {
      var found = '';
      it.options.forEach(function (o, i) { if (norm(o.vars[it.v]) === norm(cssValue)) found = String(i); });
      if (found === '') {
        if (!input.querySelector('option[value="x"]')) {
          var extra = document.createElement('option'); extra.value = 'x'; extra.textContent = 'Current setting';
          input.insertBefore(extra, input.firstChild);
        }
        found = 'x';
      }
      input.value = found;
    } else {
      var hex = /^#[0-9a-f]{6}$/i.test(cssValue) ? cssValue : '#000000';
      input.value = hex;
    }
  }
  function valueOf(it) { return current[it.v] !== undefined ? current[it.v] : defaults[it.v]; }

  GROUPS.forEach(function (g) {
    var det = el('details', 'edit-details');
    if (g.open) det.open = true;
    det.appendChild(el('summary', '', g.title));
    g.items.forEach(function (it) {
      var row = el('div', 'edit-row');
      var id = 'edit' + it.v.replace(/[^a-z0-9]/gi, '');
      var label = el('label', '', it.label); label.setAttribute('for', id);
      var out = el('output');
      var input;
      if (it.kind === 'color') {
        input = el('input'); input.type = 'color';
      } else if (it.kind === 'choice') {
        input = el('select');
        it.options.forEach(function (o, i) { var op = document.createElement('option'); op.value = String(i); op.textContent = o.label; input.appendChild(op); });
      } else {
        input = el('input'); input.type = 'range';
        input.min = it.kind === 'round' ? 0 : it.min;
        input.max = it.kind === 'round' ? MAX_ROUND : it.max;
        input.step = it.step || 1;
      }
      input.id = id;
      setInput(it, input, valueOf(it));
      out.textContent = it.kind === 'choice' ? '' : labelFor(it, input.value);
      input.addEventListener('input', function () {
        if (it.kind === 'choice') {
          if (input.value === 'x') return;
          var o = it.options[+input.value];
          Object.keys(o.vars).forEach(function (k) { current[k] = o.vars[k]; apply(k, o.vars[k]); });
        } else {
          var css = cssFor(it, input);
          current[it.v] = css; apply(it.v, css);
          out.textContent = labelFor(it, input.value);
        }
        saveVals();
      });
      row.appendChild(label);
      if (it.kind === 'color') { row.appendChild(input); }
      else if (it.kind === 'choice') { input.className = 'edit-select'; row.appendChild(input); }
      else { row.appendChild(out); row.appendChild(input); }
      det.appendChild(row);
      controls[it.v] = { input: input, out: out, item: it };
    });
    body.appendChild(det);
  });

  // ----- buttons -----
  var actions = el('div', 'edit-actions');
  var copyBtn = el('button', 'primary', 'Copy style settings'); copyBtn.type = 'button';
  var copyNotesBtn = el('button', '', 'Copy text and section changes'); copyNotesBtn.type = 'button';
  var resetBtn = el('button', '', 'Reset everything'); resetBtn.type = 'button';
  var exitBtn = el('button', '', 'Exit edit mode'); exitBtn.type = 'button';
  actions.appendChild(copyBtn); actions.appendChild(copyNotesBtn); actions.appendChild(resetBtn); actions.appendChild(exitBtn);
  body.appendChild(actions);
  var status = el('p', 'edit-status'); status.setAttribute('aria-live', 'polite');
  body.appendChild(status);
  var code = el('textarea', 'edit-code'); code.readOnly = true; code.hidden = true;
  body.appendChild(code);

  // ----- click-to-edit text -----
  var textOn = false;
  function onTextInput(e) {
    var i = textEls.indexOf(e.target);
    if (i < 0) return;
    var now = e.target.textContent;
    if (now.trim() === textOrig[i].trim()) delete texts[page][i];
    else texts[page][i] = { o: textOrig[i], n: now };
    saveText();
  }
  function onTextKey(e) { if (e.key === 'Enter' && textEls.indexOf(e.target) >= 0) { e.preventDefault(); e.target.blur(); } }
  function onTextClick(e) { if (e.target.closest && e.target.closest('a') && !e.target.closest('.edit-panel')) e.preventDefault(); }
  function setTextMode(on) {
    textOn = on;
    document.body.classList.toggle('edit-text', on);
    textBtn.classList.toggle('active', on);
    textBtn.textContent = on ? 'Done editing text' : 'Edit text on this page';
    textEls.forEach(function (e) {
      if (on) { try { e.contentEditable = 'plaintext-only'; } catch (x) {} if (e.contentEditable !== 'plaintext-only') e.contentEditable = 'true'; e.spellcheck = true; }
      else e.removeAttribute('contenteditable');
    });
    var m = on ? 'addEventListener' : 'removeEventListener';
    document[m]('input', onTextInput); document[m]('keydown', onTextKey); document[m]('click', onTextClick, true);
    status.textContent = on ? 'Click any text on the page and type. Press Enter when done with a line.' : '';
  }
  textBtn.addEventListener('click', function () { setTextMode(!textOn); });

  // ----- section controls -----
  var secOn = false, bars = [];
  function renderBars() {
    bars.forEach(function (b) { b.remove(); }); bars = [];
    if (!secOn) return;
    sections.forEach(function (s, idx) {
      var bar = el('div', 'edit-sectionbar');
      bar.appendChild(el('span', '', secNames[idx]));
      function b(txt, title, fn) { var x = el('button', '', txt); x.type = 'button'; x.title = title; x.addEventListener('click', fn); bar.appendChild(x); }
      b('↑', 'Move up', function () { move(idx, -1); });
      b('↓', 'Move down', function () { move(idx, 1); });
      b('Shade', 'Switch the background shade', function () { lay.tint[idx] = !lay.tint[idx]; saveLay(); applyLayout(); });
      b(lay.hidden.indexOf(idx) === -1 ? 'Hide' : 'Show', 'Hide or show this section', function () {
        var k = lay.hidden.indexOf(idx);
        if (k === -1) lay.hidden.push(idx); else lay.hidden.splice(k, 1);
        saveLay(); applyLayout(); renderBars();
      });
      s.insertBefore(bar, s.firstChild);
      bars.push(bar);
    });
  }
  function move(idx, d) {
    var k = lay.order.indexOf(idx), j = k + d;
    if (j < 0 || j >= lay.order.length) return;
    var t = lay.order[k]; lay.order[k] = lay.order[j]; lay.order[j] = t;
    saveLay(); applyLayout();
    sections[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function setSecMode(on) {
    secOn = on;
    document.body.classList.toggle('edit-sections', on);
    secBtn.classList.toggle('active', on);
    secBtn.textContent = on ? 'Done with sections' : 'Move, hide, or shade sections';
    renderBars();
  }
  secBtn.addEventListener('click', function () {
    if (!sections.length) { status.textContent = 'This page has no sections to move.'; return; }
    setSecMode(!secOn);
  });

  // ----- copy / reset / exit -----
  // The complete list of every setting, ready to paste into style.css between its START and END lines.
  var FOLLOW = { '--hero-bg': '--navy', '--band-bg': '--navy' }; // these follow the main blue unless set to something different
  function liveVal(k) { return current[k] !== undefined ? current[k] : defaults[k]; }
  function styleBlock() {
    var lines = [], seen = {};
    GROUPS.forEach(function (g) { g.items.forEach(function (it) {
      var ks = [it.v];
      if (it.kind === 'choice') Object.keys(it.options[0].vars).forEach(function (k) { if (ks.indexOf(k) < 0) ks.push(k); });
      ks.forEach(function (k) {
        if (seen[k]) return; seen[k] = 1;
        var v = liveVal(k);
        if (v === undefined || v === '') return;
        // Unedited colors that matched the main blue when the page loaded keep following it.
        if (FOLLOW[k] && current[k] === undefined && norm(defaults[k]) === norm(defaults[FOLLOW[k]])) return;
        lines.push('  ' + k + ': ' + v + ';');
      });
    }); });
    return '/* START MY SETTINGS */\n:root {\n' + lines.join('\n') + '\n}\n/* END MY SETTINGS */';
  }
  function allChanges() {
    var out = [];
    Object.keys(texts).forEach(function (p) {
      var ids = Object.keys(texts[p]);
      if (!ids.length) return;
      out.push('TEXT CHANGES on ' + p + '\n' + ids.map(function (i, n) {
        return (n + 1) + '. "' + String(texts[p][i].o).trim() + '"  ->  "' + String(texts[p][i].n).trim() + '"';
      }).join('\n'));
    });
    Object.keys(lays).forEach(function (p) {
      var L = lays[p], ch = [];
      if (!L || !L.order || !L.names) return;
      var moved = L.order.some(function (v, i) { return v !== i; });
      if (moved) ch.push('Order top to bottom: ' + L.order.map(function (i) { return L.names[i]; }).join(' > '));
      if (L.hidden.length) ch.push('Hide: ' + L.hidden.map(function (i) { return L.names[i]; }).join(', '));
      var orig = p === page ? tintOrig : null;
      if (orig) {
        var sh = [];
        L.tint.forEach(function (t, i) { if (!!t !== !!orig[i]) sh.push(L.names[i] + (t ? ' (shaded)' : ' (not shaded)')); });
        if (sh.length) ch.push('Background shade changed: ' + sh.join(', '));
      }
      if (ch.length) out.push('SECTION LAYOUT on ' + p + '\n' + ch.join('\n'));
    });
    return out.length ? out.join('\n\n') : 'No text or section changes yet.';
  }
  function copyOut(text, okMsg) {
    code.value = text; code.hidden = false;
    function showText(msg) { status.textContent = msg; code.focus(); code.select(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { status.textContent = okMsg; },
        function () { showText('Select the text below and copy it.'); });
    } else { showText('Select the text below and copy it.'); }
  }
  copyBtn.addEventListener('click', function () {
    copyOut(styleBlock(), 'Copied. In style.css, select from the START MY SETTINGS line to the END MY SETTINGS line and paste over it.');
  });
  copyNotesBtn.addEventListener('click', function () {
    copyOut(allChanges(), 'Copied. Paste this to Claude to apply the text and section changes.');
  });
  resetBtn.addEventListener('click', function () {
    if (!window.confirm('Undo every edit-mode change on all pages (settings, text, and sections)?')) return;
    store.del(KEY.vals); store.del(KEY.text); store.del(KEY.lay);
    window.location.reload();
  });
  exitBtn.addEventListener('click', function () {
    window.location.href = window.location.pathname + '?edit=off';
  });
  toggle.addEventListener('click', function () {
    var collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? 'Show' : 'Hide';
  });

  document.body.appendChild(panel);
})();
