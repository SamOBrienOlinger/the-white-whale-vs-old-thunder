import { ROLE_COPY } from './role-copy.js';
import { paintScene, paintImpact, planStrike } from './chase-scenes.js';

// A paused or reduced-motion turn still shows the outcome of that turn.
const impression = { wake: .63, ram: .76, 'harpoon-miss': .69, 'harpoon-hit': 1.06, sink: 1.75, dive: 2.12 };

// One timeline owns the engraving, square impact and result callback.
// Replacing a shot or leaving the board discards the old callback as well.
export function createChaseEffects(stage) {
  const frame = stage.querySelector('.chase-window');
  const picture = frame.querySelector('.chase-view');
  const c = picture.querySelector('canvas').getContext('2d');
  const toggle = frame.querySelector('button');
  const caption = picture.querySelector('.strike-caption');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const burst = document.createElement('canvas');
  burst.className = 'square-spray';
  burst.setAttribute('aria-hidden', 'true');
  burst.width = burst.height = 288;
  const water = burst.getContext('2d');
  const available = c && water && typeof Path2D !== 'undefined';
  frame.hidden = !available;
  let role, day, damage, shot, still, raf;
  let visible = false, paused = false, lastPaint = -Infinity;
  const motion = () => available && !reduced.matches && !paused;

  function describe(label, text) {
    caption.querySelector('strong').textContent = label;
    caption.querySelector('span').textContent = text;
  }

  // A losing attempt can be followed by the other side's answer. Give
  // that scene its own heading, separate from the square just played.
  function describeReply(action) {
    const whaleActs = action === 'ram' || action === 'sink';
    const actor = whaleActs ? 'moby' : 'ahab';
    const ending = {
      sink: 'The Pequod sinks', dive: 'The whale dives',
      ram: 'The hull is struck', 'harpoon-hit': 'The harpoon strikes'
    };
    describe(actor === role ? 'Your victory' : ROLE_COPY[actor].name, ending[action]);
  }

  function stopShot() {
    shot = null;
    burst.remove();
    delete stage.dataset.action;
    picture.classList.remove('floating');
  }

  function stop() {
    cancelAnimationFrame(raf);
    stopShot();
    delete stage.dataset.player;
    role = null;
    still = null;
  }

  // A lower row can be in view while the illustration is above the screen.
  // Float just the current shot in that case, clear of the selected square.
  function positionPicture() {
    if (!shot) return;
    const rect = frame.getBoundingClientRect();
    const float = rect.top < -rect.height * .12 || rect.bottom > innerHeight + 8;
    picture.classList.toggle('floating', float);
    if (!float) return;
    const width = Math.min(rect.width, innerHeight * .95);
    const cell = shot.cell.getBoundingClientRect();
    picture.style.setProperty('--shot-width', width + 'px');
    picture.style.setProperty('--shot-left', rect.left + (rect.width - width) / 2 + 'px');
    const height = width * .375;
    const above = cell.top > height + 24 || cell.top > innerHeight / 2;
    picture.style.setProperty('--shot-top', (above ? 8 : innerHeight - height - 8) + 'px');
  }

  function paint(now, scene) {
    if (!available || !role) return;
    c.setTransform(2, 0, 0, 2, 0, 0);
    paintScene(c, { role, day, time: scene && !motion() ? scene.t : now / 1000, damage, ...scene });
    lastPaint = now;
  }

  function finish(now, scene) {
    const done = shot.done;
    stopShot();
    if (scene && (!motion() || ['sink', 'dive'].includes(scene.action))) {
      still = scene;
      toggle.hidden = reduced.matches || Boolean(done);
    }
    paint(now, still);
    done?.();
  }

  function tick(now) {
    if (!role || document.hidden) return;
    if (shot) {
      let t = (now - shot.start) / 1000;
      let scene = shot.scenes[0];
      if (t >= scene.duration) {
        if (shot.scenes.length === 1) {
          finish(now, { action: scene.action, t: scene.duration });
          schedule();
          return;
        }
        shot.scenes.shift();
        scene = shot.scenes[0];
        shot.start = now;
        t = 0;
        burst.remove();
        describeReply(scene.action);
      }
      stage.dataset.action = scene.action;
      if (burst.isConnected) {
        paintImpact(water, role, shot.hit, t, shot.size);
        if (t > 1.33) burst.remove();
      }
      if (now - lastPaint >= 1000 / 60 - 1) paint(now, { action: scene.action, t });
    } else if (now - lastPaint >= 65) {
      paint(now, still);
    }
    schedule();
  }

  function schedule() {
    cancelAnimationFrame(raf);
    if (role && motion() && !document.hidden && (shot || (visible && !still))) {
      raf = requestAnimationFrame(tick);
    }
  }

  function updateMotion() {
    if (motion() && still && !['sink', 'dive'].includes(still.action)) still = null;
    toggle.hidden = reduced.matches || Boolean(still && ['sink', 'dive'].includes(still.action));
    toggle.setAttribute('aria-label', paused ? 'Play sea animations' : 'Pause sea animations');
    toggle.title = toggle.getAttribute('aria-label');
    toggle.classList.toggle('paused', paused);
    if (!motion() && shot) {
      const current = shot.scenes[0].action;
      finish(performance.now(), { action: current, t: impression[current] });
    }
    schedule();
  }

  function start(side, weather = 0) {
    stop();
    role = side;
    stage.dataset.player = role;
    describe(ROLE_COPY[role].name, ROLE_COPY[role].aim);
    day = weather;
    damage = 0;
    paint(performance.now());
    updateMotion();
  }

  function play(cell, event, done) {
    stopShot();
    damage = event.damage;
    still = null;
    const copy = ROLE_COPY[role];
    describe(event.coordinate + (event.hit ? ' · Hit' : ' · Miss'),
      event.hit ? copy.hitCaption : copy.missCaption);
    const scenes = planStrike({ role, ...event });
    if (!motion()) {
      const { action } = scenes[0];
      still = { action, t: impression[action] };
      paint(performance.now(), still);
      done?.();
      return;
    }
    const size = Math.min(cell.clientWidth, cell.clientHeight);
    shot = { cell, size, scenes, done, start: performance.now(), hit: event.hit };
    stage.dataset.action = scenes[0].action;
    paintImpact(water, role, shot.hit, 0, size);
    cell.append(burst);
    positionPicture();
    paint(shot.start, { action: scenes[0].action, t: 0 });
    schedule();
  }

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  }).observe(frame);
  // Time spent in another tab or app must not consume the closing scene.
  document.addEventListener('visibilitychange', () => {
    if (shot) {
      const now = performance.now();
      if (document.hidden) shot.hiddenAt = now;
      else if (shot.hiddenAt != null) {
        shot.start += now - shot.hiddenAt;
        delete shot.hiddenAt;
        positionPicture();
      }
    }
    schedule();
  });
  window.addEventListener('resize', positionPicture, { passive: true });
  window.addEventListener('scroll', positionPicture, { passive: true });
  reduced.addEventListener('change', updateMotion);
  toggle.addEventListener('click', () => {
    paused = !paused;
    updateMotion();
  });
  return { start, play, stop };
}
