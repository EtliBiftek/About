import * as THREE from './vendor/three/three.module.min.js';

export function createFerry() {
  const ship = new THREE.Group();
  const enamel = new THREE.MeshStandardMaterial({ color: 0xede2c7, roughness: .72 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x22242a });
  const red = new THREE.MeshStandardMaterial({ color: 0xa33326 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd19f54 });
  const light = new THREE.MeshBasicMaterial({ color: 0xffdfa2 });
  const dim = new THREE.MeshBasicMaterial({ color: 0xb98a5f });
  const signal = new THREE.MeshBasicMaterial({ color: 0xff432c });
  const boxes = new Map();

  function box(material, x, y, z, width, height, depth, angle = 0) {
    const part = new THREE.Object3D();
    part.position.set(x, y, z);
    part.scale.set(width, height, depth);
    part.rotation.z = angle;
    part.updateMatrix();
    if (!boxes.has(material)) boxes.set(material, []);
    boxes.get(material).push(part.matrix);
  }

  // Cross sections narrow towards the prow and flare out at the waterline.
  function deck(material, bottom, top, length, width, taper = 1) {
    const outline = new THREE.Shape();
    outline.moveTo(-length, 0);
    outline.bezierCurveTo(-length, width, -length * .89, width, -length * .66, width);
    outline.lineTo(length * .55, width);
    outline.quadraticCurveTo(length * .83, width, length, 0);
    outline.quadraticCurveTo(length * .83, -width, length * .55, -width);
    outline.lineTo(-length * .66, -width);
    outline.bezierCurveTo(-length * .89, -width, -length, -width, -length, 0);
    const geometry = new THREE.ExtrudeGeometry(outline, { depth: top - bottom, bevelEnabled: false });
    geometry.rotateX(-Math.PI / 2);
    const positions = geometry.attributes.position;
    for (let i = 0; i < positions.count; i++) {
      if (positions.getY(i) < .001) {
        positions.setX(i, positions.getX(i) * taper);
        positions.setZ(i, positions.getZ(i) * taper);
      }
    }
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.y = bottom;
    ship.add(mesh);
  }

  deck(red, -.24, .13, 4.85, .95, .92);
  deck(dark, .13, .65, 5, 1, .97);
  deck(enamel, .65, .83, 5.02, 1.01);
  deck(dark, .83, .88, 5.04, 1.025);
  deck(enamel, 1.43, 1.51, 4.78, .98);
  box(enamel, -.23, 1.14, 0, 7.8, .57, 1.56);
  box(enamel, -.33, 1.8, 0, 6.6, .61, 1.45);
  box(dark, -.33, 2.13, 0, 6.95, .09, 1.83);
  box(enamel, 2.1, 2.37, 0, 1.32, .43, 1.28);
  box(dark, 2.1, 2.62, 0, 1.55, .07, 1.49);
  box(light, 2.77, 2.43, 0, .02, .18, 1.14);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 23; i++) {
      const x = -3.89 + i * .33;
      box(i % 5 === 0 ? dim : light, x, 1.18, side * .786, .22, .27, .02);
      box(dark, x, 1.74, side * .92, .024, .47, .024);
      if (i < 19) box(i % 4 === 0 ? dim : light, x + .58, 1.83, side * .73, .27, .3, .02);
    }
    for (const height of [1.63, 1.78]) box(enamel, -.27, height, side * .92, 7.34, .024, .024);
    for (let i = 0; i < 4; i++) box(light, 1.66 + i * .3, 2.43, side * .65, .25, .18, .025);
    for (const x of [-2.8, -.55, 1.65]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(.134, .036, 8, 24), red);
      ring.position.set(x, 1.73, side * .96);
      ship.add(ring);
    }
    for (let i = 0; i < 13; i++) box(dim, -3.24 + .49 * i, .49, side * 1.002, .09, .09, .015);
  }
  for (const [y, height, material] of [[2.61, .9, brass], [3.06, .14, red], [3.25, .25, dark]]) {
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(.31, .32, height, 32), material);
    stack.position.set(-.44, y, 0);
    ship.add(stack);
  }
  for (const x of [-2.65, 2.95]) {
    box(brass, x, 2.94, 0, .047, 1.8, .047);
    box(dark, x, 3.46, 0, .76, .035, .035);
    box(light, x, 3.87, 0, .07, .09, .07);
    box(dark, x + (x < 0 ? -.72 : .72), 2.67, 0, .014, 2.52, .014, x < 0 ? -.6 : .6);
  }
  const flag = document.createElement('canvas');
  flag.width = 192;
  flag.height = 128;
  const ctx = flag.getContext('2d');
  ctx.fillStyle = '#ba3026';
  ctx.fillRect(0, 0, 192, 128);
  function disc(x, radius, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, 64, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  disc(72, 32, '#fff5df');
  disc(80, 26, '#ba3026');
  ctx.fillStyle = '#fff5df';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = i * Math.PI / 5 + Math.PI;
    const radius = i % 2 ? 6 : 16;
    ctx.lineTo(112 + radius * Math.cos(angle), 64 + radius * Math.sin(angle));
  }
  ctx.fill();
  const texture = new THREE.CanvasTexture(flag);
  texture.colorSpace = THREE.SRGBColorSpace;
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(.57, .38),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  banner.position.set(-2.95, 3.62, .04);
  banner.rotation.y = .42;
  ship.add(banner);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      box(light, side > 0 ? 2.98 : -3.64, 1.82, (i - 1.5) * .33, .025, .25, .23);
      box(dim, side > 0 ? 3.68 : -4.14, 1.17, (i - 1.5) * .33, .025, .24, .2);
    }
    box(enamel, -.58, 2.23, side * .61, 2.65, .13, .22);
  }
  box(signal, 2.1, 2.69, .66, .09, .09, .09);
  const cube = new THREE.BoxGeometry();
  for (const [material, matrices] of boxes) {
    const batch = new THREE.InstancedMesh(cube, material, matrices.length);
    matrices.forEach((matrix, i) => batch.setMatrixAt(i, matrix));
    ship.add(batch);
  }
  return ship;
}
