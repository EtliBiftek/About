const motion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');

if (!motion.matches && canvas.getContext('webgl2', { alpha: true, antialias: true })) {
  const THREE = await import('./vendor/three/three.module.min.js');
  const { createVoyage } = await import('./voyage.js');
  const drawVoyage = createVoyage();
  const route = document.getElementById('vapur');
  const container = document.querySelector('.landscape');
  const photo = container.querySelector('img');
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 28);
  const target = new THREE.Vector2();
  container.append(canvas);

  function resize() {
    const { clientWidth, clientHeight } = container;
    camera.aspect = clientWidth / clientHeight;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.setSize(clientWidth, clientHeight, false);
  }
  resize();
  new ResizeObserver(resize).observe(container);
  addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    target.set(event.clientX / innerWidth - .5, .5 - event.clientY / innerHeight);
  });

  // Parallel streaks at different distances move at the same world speed.
  const positions = new Float32Array(1200 * 6);
  for (let i = 0; i < positions.length; i += 6) {
    const x = Math.random() * 42 - 21;
    const y = Math.random() * 22 - 11;
    const z = -4 - Math.random() * 17;
    positions.set([x, y, z, x + .016, y + .075, z], i);
  }
  const geometry = new THREE.BufferGeometry();
  const vertices = new THREE.BufferAttribute(positions, 3);
  geometry.setAttribute('position', vertices);
  const rain = new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({
    color: 0xfaf5eb, transparent: true, opacity: .19
  }));
  scene.add(rain);

  let previous = 0;
  let elapsed = 0;
  const cover = document.querySelector('.cover');
  const clamp = value => Math.min(1, Math.max(0, value));
  function render(now) {
    if (now - previous < 1000 / 32) return;
    const dt = Math.min((now - previous) / 1000, .06);
    previous = now;
    elapsed += dt;
    const scroll = window.scrollY / cover.offsetHeight;
    const blend = clamp((scroll - .52) / .48);
    const progress = clamp((window.scrollY - cover.offsetHeight * .52) /
      Math.max(1, document.documentElement.scrollHeight - innerHeight - cover.offsetHeight * .52));
    container.style.setProperty('--photo', 1 - blend * .68);
    container.style.setProperty('--shade', 1 - blend * .68);
    // Fade between the rain-only pass and the harbour without a hard cut.
    canvas.style.opacity = blend > 0 ? blend : clamp(1 - scroll / .52);
    if (blend > 0) {
      renderer.autoClear = true;
      drawVoyage(renderer, progress, elapsed, camera.aspect);
      renderer.autoClear = false;
      renderer.clearDepth();
    } else {
      renderer.autoClear = true;
    }
    const ease = 1 - Math.exp(-4 * dt);
    camera.position.x += (target.x - camera.position.x) * ease;
    camera.position.y += (target.y - camera.position.y) * ease;
    photo.style.transform = `scale(1.025) translate(${-camera.position.x}%, ${camera.position.y}%)`;
    for (let i = 0; i < positions.length; i += 6) {
      let x = positions[i] - 1.2 * dt;
      let y = positions[i + 1] - 5.625 * dt;
      if (y < -11) {
        y += 22;
        x = Math.random() * 42 - 19;
      }
      positions[i] = x;
      positions[i + 1] = y;
      positions[i + 3] = x + .016;
      positions[i + 4] = y + .075;
    }
    vertices.needsUpdate = true;
    renderer.render(scene, camera);
  }

  function syncMotion() {
    route.hidden = motion.matches;
    document.body.classList.toggle('sailing', !motion.matches);
    canvas.hidden = motion.matches;
    if (motion.matches) container.removeAttribute('style');
    if (motion.matches) photo.style.transform = '';
    const paused = document.hidden || motion.matches || document.querySelector('dialog').open;
    renderer.setAnimationLoop(paused ? null : render);
  }
  motion.addEventListener('change', syncMotion);
  document.addEventListener('visibilitychange', syncMotion);
  new MutationObserver(syncMotion).observe(document.querySelector('dialog'), { attributeFilter: ['open'] });
  syncMotion();
}
