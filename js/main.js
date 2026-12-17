// Orbiting skill cards around the portrait in the hero.
// Cards travel on a flattened ellipse: the ones at the back sit higher, smaller
// and fainter, the ones at the front sit lower and bigger.

(function () {
  const wrap = document.getElementById('stageWrap');
  const stage = document.getElementById('stage');
  if (!wrap || !stage) return;

  const cards = Array.from(stage.querySelectorAll('.skill'));

  const STAGE_HEIGHT = 620;
  const RADIUS_Y = 105;     // how much the ellipse is flattened
  const CENTER_Y = 395;     // roughly under the chin
  const SPEED = 0.13;       // radians per second
  const WIDE_RADIUS = 330;
  const NARROW_RADIUS = 190;

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let radiusX = WIDE_RADIUS;
  let angle = 0.5;
  let lastTime = performance.now();

  // scale the whole stage down when the screen is narrower than the layout
  function fit() {
    radiusX = wrap.clientWidth < 700 ? NARROW_RADIUS : WIDE_RADIUS;
    const scale = Math.min(1, wrap.clientWidth / (radiusX * 2 + 250));
    stage.style.transform = 'translateX(-50%) scale(' + scale + ')';
    wrap.style.height = STAGE_HEIGHT * scale + 'px';
  }

  function place() {
    const step = (Math.PI * 2) / cards.length;

    cards.forEach(function (card, i) {
      const theta = i * step + angle;
      const sin = Math.sin(theta);
      const cos = Math.cos(theta);
      const depth = (cos + 1) / 2;          // 0 = back, 1 = front

      const x = radiusX * sin;
      const y = CENTER_Y + RADIUS_Y * cos;
      const scale = 0.74 + 0.3 * depth;

      card.style.transform =
        'translate(' + x + 'px,' + y + 'px) translate(-50%,-50%) ' +
        'rotateY(' + (-sin * 26) + 'deg) scale(' + scale + ')';

      // the portrait sits at z-index 20: back cards go behind it, front cards over it
      card.style.zIndex = cos > 0.02 ? 30 : 10;
      card.style.opacity = (0.62 + 0.14 * depth).toFixed(2);
      card.style.filter = 'blur(' + ((1 - depth) * 1.4).toFixed(2) + 'px)';
    });
  }

  function tick(now) {
    angle += ((now - lastTime) / 1000) * SPEED;
    lastTime = now;
    place();
    requestAnimationFrame(tick);
  }

  fit();
  place();

  window.addEventListener('resize', function () {
    fit();
    place();
  });

  if (!prefersReducedMotion) requestAnimationFrame(tick);
})();
