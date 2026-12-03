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
