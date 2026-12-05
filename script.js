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

// ---------------------------------------------------------------------
// EDIT MODE
// Add ?edit to the end of any page address (for example about.html?edit)
// to open a panel for adjusting corners, spacing, size, and colors.
// Changes show only on your screen until you copy them into style.css.
// Add ?edit=off to leave edit mode.
// ---------------------------------------------------------------------
(function () {
  var ON_KEY = 'dewEditMode';
  var VAL_KEY = 'dewEditValues';
  var params = new URLSearchParams(window.location.search);

  var store = {
    get: function (k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { window.localStorage.setItem(k, v); } catch (e) {} },
    del: function (k) { try { window.localStorage.removeItem(k); } catch (e) {} }
  };

  if (params.get('edit') === 'off') { store.del(ON_KEY); store.del(VAL_KEY); return; }
  if (params.has('edit')) store.set(ON_KEY, '1');
  if (!params.has('edit') && store.get(ON_KEY) !== '1') return;

  var root = document.documentElement;
  var MAX_ROUND = 40; // slider position that means "fully round" (999px)

  var GROUPS = [
    { title: 'Corners', items: [
      { v: '--radius-button', label: 'Donate button corners', kind: 'round' },
      { v: '--radius-pill',   label: 'Menu tab and bio button corners', kind: 'round' },
      { v: '--radius-card',   label: 'Photo, box, and slideshow corners', kind: 'round' },
      { v: '--radius-popup',  label: 'Bio pop-up corners', kind: 'round' }
    ]},
    { title: 'Spacing and size', items: [
      { v: '--space-section', label: 'Space between sections', kind: 'px', min: 10, max: 120, step: 2 },
      { v: '--content-width', label: 'Page width', kind: 'px', min: 760, max: 1400, step: 20 },
      { v: '--photo-size',    label: 'Headshot size', kind: 'px', min: 120, max: 320, step: 10 }
    ]},
    { title: 'Colors', items: [
      { v: '--navy',      label: 'Main blue', kind: 'color' },
      { v: '--navy-dark', label: 'Menu bar blue', kind: 'color' },
      { v: '--gold',      label: 'Gold', kind: 'color' },
      { v: '--cream',     label: 'Page background', kind: 'color' },
      { v: '--tint',      label: 'Alternating sections', kind: 'color' },
      { v: '--card',      label: 'Boxes and pop-up', kind: 'color' }
    ]}
  ];

  // Remember what the site looks like before any edits (the real values in style.css).
  var defaults = {};
  var cs = window.getComputedStyle(root);
  GROUPS.forEach(function (g) { g.items.forEach(function (it) {
    defaults[it.v] = cs.getPropertyValue(it.v).trim();
  }); });

  var current = {};
  try { current = JSON.parse(store.get(VAL_KEY) || '{}') || {}; } catch (e) { current = {}; }

  function apply(name, value) { root.style.setProperty(name, value); }
  function save() { store.set(VAL_KEY, JSON.stringify(current)); }
  function valueOf(name) { return current[name] !== undefined ? current[name] : defaults[name]; }

  Object.keys(current).forEach(function (k) { apply(k, current[k]); });

  // ----- build the panel -----
  var panel = document.createElement('div');
  panel.className = 'edit-panel';
  panel.setAttribute('role', 'region');
  panel.setAttribute('aria-label', 'Edit mode');

  var head = document.createElement('div');
  head.className = 'edit-head';
  head.innerHTML = '<strong>Edit mode</strong>';
  var toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.textContent = 'Hide';
  head.appendChild(toggle);
  panel.appendChild(head);

  var body = document.createElement('div');
  body.className = 'edit-body';
  body.innerHTML = '<p class="edit-note">Changes show only on your screen. When you like the result, choose <b>Copy settings</b> and paste them over the matching lines at the top of <b>style.css</b> (or send them to Claude).</p>';
  panel.appendChild(body);

  var controls = {}; // name -> { input, out, item }

  function labelFor(it, raw) {
    if (it.kind === 'round') return parseFloat(raw) >= MAX_ROUND ? 'fully round' : parseFloat(raw) + 'px';
    if (it.kind === 'px') return parseFloat(raw) + 'px';
    return String(raw).toUpperCase();
  }
  function cssFor(it, input) {
    if (it.kind === 'round') return parseFloat(input.value) >= MAX_ROUND ? '999px' : input.value + 'px';
    if (it.kind === 'px') return input.value + 'px';
    return input.value;
  }
  function setInput(it, input, cssValue) {
    if (it.kind === 'round') input.value = Math.min(MAX_ROUND, parseFloat(cssValue));
    else if (it.kind === 'px') input.value = parseFloat(cssValue);
    else input.value = cssValue;
  }

  GROUPS.forEach(function (g) {
    var title = document.createElement('div');
    title.className = 'edit-group';
    title.textContent = g.title;
    body.appendChild(title);

    g.items.forEach(function (it) {
      var row = document.createElement('div');
      row.className = 'edit-row';
      var id = 'edit' + it.v.replace(/[^a-z]/g, '');
      var label = document.createElement('label');
      label.setAttribute('for', id);
      label.textContent = it.label;
      var out = document.createElement('output');
      var input = document.createElement('input');
      input.id = id;
      if (it.kind === 'color') {
        input.type = 'color';
      } else {
        input.type = 'range';
        input.min = it.kind === 'round' ? 0 : it.min;
        input.max = it.kind === 'round' ? MAX_ROUND : it.max;
        input.step = it.step || 1;
      }
      setInput(it, input, valueOf(it.v));
      out.textContent = labelFor(it, input.value);
      input.addEventListener('input', function () {
        var css = cssFor(it, input);
        current[it.v] = css;
        apply(it.v, css);
        out.textContent = labelFor(it, input.value);
        save();
      });
      row.appendChild(label);
      if (it.kind === 'color') { row.appendChild(input); } else { row.appendChild(out); row.appendChild(input); }
      body.appendChild(row);
      controls[it.v] = { input: input, out: out, item: it };
    });
  });

  // ----- buttons -----
  var actions = document.createElement('div');
  actions.className = 'edit-actions';
  var copyBtn = document.createElement('button');
  copyBtn.type = 'button'; copyBtn.className = 'primary'; copyBtn.textContent = 'Copy settings';
  var resetBtn = document.createElement('button');
  resetBtn.type = 'button'; resetBtn.textContent = 'Reset';
  var exitBtn = document.createElement('button');
  exitBtn.type = 'button'; exitBtn.textContent = 'Exit edit mode';
  actions.appendChild(copyBtn); actions.appendChild(resetBtn); actions.appendChild(exitBtn);
  body.appendChild(actions);

  var status = document.createElement('p');
  status.className = 'edit-status';
  status.setAttribute('aria-live', 'polite');
  body.appendChild(status);

  var code = document.createElement('textarea');
  code.className = 'edit-code';
  code.readOnly = true;
  code.hidden = true;
  body.appendChild(code);

  function settingsText() {
    var lines = [':root {'];
    GROUPS.forEach(function (g) { g.items.forEach(function (it) {
      lines.push('  ' + it.v + ': ' + valueOf(it.v) + ';');
    }); });
    lines.push('}');
    return lines.join('\n');
  }

  copyBtn.addEventListener('click', function () {
    var text = settingsText();
    code.value = text;
    function showText(msg) { status.textContent = msg; code.hidden = false; code.focus(); code.select(); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { status.textContent = 'Copied. Paste it into style.css or send it to Claude.'; code.hidden = false; },
        function () { showText('Select the text below and copy it.'); }
      );
    } else {
      showText('Select the text below and copy it.');
    }
  });

  resetBtn.addEventListener('click', function () {
    Object.keys(current).forEach(function (k) { root.style.removeProperty(k); });
    current = {};
    store.del(VAL_KEY);
    Object.keys(controls).forEach(function (k) {
      var c = controls[k];
      setInput(c.item, c.input, defaults[k]);
      c.out.textContent = labelFor(c.item, c.input.value);
    });
    status.textContent = 'Back to the settings in style.css.';
  });

  exitBtn.addEventListener('click', function () {
    store.del(ON_KEY); store.del(VAL_KEY);
    Object.keys(current).forEach(function (k) { root.style.removeProperty(k); });
    panel.remove();
  });

  toggle.addEventListener('click', function () {
    var collapsed = panel.classList.toggle('collapsed');
    toggle.textContent = collapsed ? 'Show' : 'Hide';
  });

  document.body.appendChild(panel);
})();
