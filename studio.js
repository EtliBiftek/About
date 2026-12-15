import * as T from './vendor/three/three.module.min.js';

// One shared light tent. Long strips appear in the brushed aluminium and bevels.
export function studio() {
  const image = document.createElement('canvas');
  image.width = 1024;
  image.height = 512;
  const ctx = image.getContext('2d');
  ctx.fillStyle = '#09090b';
  ctx.fillRect(0, 0, 1024, 512);
  for (const [x, y, w, h, color] of [
    [30, 65, 310, 90, '#fff6e7'],
    [360, 112, 24, 170, '#fff3da'],
    [540, 25, 405, 40, '#eedfd2'],
    [690, 148, 204, 64, '#eee9e5'],
    [70, 268, 230, 12, '#c4b9ab'],
    [949, 152, 42, 168, '#fbefdf'],
  ]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  const env = new T.CanvasTexture(image);
  env.colorSpace = T.SRGBColorSpace;
  env.mapping = T.EquirectangularReflectionMapping;
  return env;
}

export function lightProduct(scene, env) {
  scene.environment = env;
  scene.environmentIntensity = 1.35;
  const softbox = new T.DirectionalLight(0xffebd2, 2.65);
  softbox.position.set(-5, 6, 1);
  const edge = new T.DirectionalLight(0xfff3e2, 3.4);
  edge.position.set(1, 2, -5);
  scene.add(softbox, edge, new T.HemisphereLight(0xf1ede6, 0x514a46, 0.32));
}

// Woven fibres, with separate variation along the warp and the weft.
export function fabric() {
  const tile = document.createElement('canvas');
  tile.width = tile.height = 512;
  const ctx = tile.getContext('2d');
  const pixels = ctx.createImageData(512, 512);
  const threads = Array.from({ length: 512 }, () => Math.random() * 32);
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const u = ((x + y * 2) * Math.PI) / 4;
      const v = ((y - x * 2) * Math.PI) / 5.12;
      const weave = Math.cos(u) * Math.sin(v);
      const value = 70 + 42 * weave + threads[x] + threads[y] + Math.random() * 90;
      pixels.data.set([value, value, value, 255], (y * 512 + x) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  document.documentElement.style.setProperty(
    '--fabric',
    'url(' + tile.toDataURL('image/webp', 0.91) + ')',
  );
}
