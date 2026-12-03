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
