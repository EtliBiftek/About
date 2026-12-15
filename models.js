import * as T from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';

function material(color, metalness = 0.25, roughness = 0.46) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
const black = material(0x19181a);
const silver = material(0xb8b3a9, 0.74, 0.32);
const gold = material(0xc89152, 0.65);
const board = material(0x222522);
const red = material(0x76241b);
const shell = material(0x373534, 0.08, 0.6);
const cube = new T.BoxGeometry();
const rubber = material(0x060506, 0.02, 0.86);
const graphite = material(0x1c1b1c, 0.61, 0.39);
const steel = material(0x77736e, 0.84, 0.28);
const plastic = material(0x222021, 0.04, 0.61);

function finishTexture(brushed) {
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    const row = brushed ? Math.random() * 62 : 0;
    for (let x = 0; x < n; x++) {
      const tone = 158 + row + Math.random() * (brushed ? 32 : 95);
      data.set([tone, tone, tone, 255], 4 * (y * n + x));
    }
  }
  const map = new T.DataTexture(data, n, n);
  map.wrapS = map.wrapT = T.RepeatWrapping;
  map.magFilter = T.LinearFilter;
  map.minFilter = T.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}
const stipple = finishTexture(false);
const brushed = finishTexture(true);
for (const finish of [plastic, shell, black, red, rubber, graphite, silver, steel]) {
  finish.map = finish === silver || finish === steel ? brushed : stipple;
  finish.bumpMap = finish.map;
  finish.bumpScale = 0.009;
  // Keep the fine grain attached to the surface during scroll and rotation.
  finish.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 cell = floor(vMapUv * vec2(980., 870.));
      vec3 hash = fract(cell.xyx * .1031);
      hash += dot(hash,hash.yzx+33.33);
      float speck = fract((hash.x+hash.y)*hash.z);
      diffuseColor.rgb *= .68 + speck*.64;
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (speck-.5)*.185,.18,.96);
    `,
      );
  };
}

function batch(parent, geometry, finish, count, position) {
  const objects = new T.InstancedMesh(geometry, finish, count);
  for (let i = 0; i < count; i++) {
    const part = new T.Object3D();
    position(part, i);
    part.updateMatrix();
    objects.setMatrixAt(i, part.matrix);
  }
  parent.add(objects);
  return objects;
}

function grid(parent, finish, columns, rows, sample) {
  const positions = [],
    uvs = [],
    indices = [];
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns,
        v = j / rows;
      positions.push(...sample(u, v));
      uvs.push(u, v);
      if (!i || !j) continue;
      const n = positions.length / 3 - 1;
      indices.push(n - columns - 2, n - 1, n, n - columns - 2, n, n - columns - 1);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  finish.side = T.DoubleSide;
  return mesh(parent, geometry, finish, 0, 0, 0);
}

function contact(parent, w, d, opacity = 1) {
  const finish = shadowMaterial();
  finish.opacity = opacity;
  const shade = mesh(parent, new T.PlaneGeometry(w, d), finish, 0, 0.002, 0);
  shade.rotation.x = -Math.PI / 2;
  return shade;
}
function mesh(parent, geometry, finish, x, y, z) {
  const object = new T.Mesh(geometry, finish);
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}
function box(parent, finish, x, y, z, w, h, d, radius = 0) {
  const shape = radius ? new RoundedBoxGeometry(w, h, d, 3, radius) : cube;
  const object = mesh(parent, shape, finish, x, y, z);
  if (!radius) object.scale.set(w, h, d);
  return object;
}
function group(parent) {
  const part = new T.Group();
  parent.add(part);
  return part;
}

export function mouse(root) {
  const body = group(root);
  const seam = -0.095;
  const profile = (t) => Math.pow(Math.max(0, 1 - Math.abs(t) ** 4), 0.28);
  function panel(start, end, side, base = false) {
    grid(body, base ? rubber : plastic, 80, 84, (u, v) => {
      const t = Math.sin(T.MathUtils.lerp(Math.asin(start), Math.asin(end), v));
      const z = t * 2.82;
      const width = 1.44 * profile(t) * (1 - 0.112 * Math.cos(4.75 * (t + 0.18)));
      const crown = 1.61 * Math.pow(Math.max(0, 1 - t * t), 0.34) * (1 + 0.31 * t);
      const slot = Math.sqrt(Math.max(0, 1 - ((z + 1.28) / 0.69) ** 6));
      const gap = 0.025 + 0.227 * slot;
      const cut = Math.asin(Math.min(1, gap / Math.max(0.01, width)));
      const edge = 1.56 - 0.26 * Math.exp(-((t + 0.22) ** 2) / 0.23);
      let angle = (u * 2 - 1) * edge;
      if (side) angle = side * T.MathUtils.lerp(cut, edge, u);
      if (base) angle = Math.PI * (u * 2 - 1);
      const x = width * Math.sin(angle);
      const arc = Math.cos(angle);
      const groove = side ? 0.139 * Math.sin(Math.PI * u) ** 2 * profile(t) : 0;
      const bevel =
        0.04 * Math.exp(-Math.min(u, 1 - u) * 100) + 0.023 * Math.exp(-Math.min(v, 1 - v) * 130);
      const top = crown * Math.max(0, arc) ** 0.54;
      const y = arc < 0 ? 0.37 + 0.33 * arc : 0.37 + top;
      return [x * (base ? 0.986 : 1), y - (base ? 0.22 * Math.max(0, arc) : groove + bevel), z];
    });
  }
  panel(-1, 1, 0, true);
  panel(seam, 1, 0);
  panel(-1, seam - 0.022, -1);
  panel(-1, seam - 0.022, 1);

  // Inset joint under the two separate button shells.
  const joint = new T.MeshBasicMaterial({ color: 0x090808, side: T.DoubleSide });
  grid(body, joint, 72, 2, (u, v) => {
    const t = seam - 0.022 * v;
    const a = (u * 2 - 1) * 1.29;
    const width = 1.44 * profile(t) * (1 - 0.112 * Math.cos(4.75 * (t + 0.18)));
    const height = 1.61 * (1 - t * t) ** 0.34 * (1 + 0.31 * t);
    return [width * Math.sin(a), 0.334 + height * Math.cos(a) ** 0.54, t * 2.82];
  });
  const wheel = group(body);
  wheel.position.set(0, 1.49, -1.28);
  wheel.rotation.z = Math.PI / 2;
  for (const [radius, width, finish] of [
    [0.475, 0.31, rubber],
    [0.404, 0.34, steel],
    [0.36, 0.354, black],
  ]) {
    mesh(wheel, new T.CylinderGeometry(radius, radius, width, 80), finish, 0, 0, 0);
  }
  batch(wheel, new RoundedBoxGeometry(0.041, 0.089, 0.032, 1, 0.009), black, 144, (part, i) => {
    const angle = (Math.floor(i / 3) * Math.PI) / 24;
    part.position.set(0.477 * Math.sin(angle), ((i % 3) - 1) * 0.097, 0.477 * Math.cos(angle));
    part.rotation.y = angle;
  });
  for (const z of [-0.91, -0.075]) {
    const button = group(body);
    button.position.set(-1.293, 0.89, z);
    button.rotation.y = z < -0.5 ? 0.11 : -0.055;
    button.rotation.x = -0.095;
    box(button, rubber, 0, 0, 0, 0.128, 0.32, 0.84, 0.064);
    box(button, graphite, -0.068, 0.008, 0, 0.111, 0.248, 0.783, 0.055);
  }
  const shade = contact(root, 5.2, 8.7);
  const soft = contact(root, 7, 10, 0.76);
  return (p, x) => {
    body.rotation.y = 0.73 + 0.46 * p + x * 0.15;
    body.position.x = (p - 0.5) * 1.32;
    shade.position.x = body.position.x;
    soft.position.x = body.position.x + 0.38;
    soft.position.z = 0.52;
    shade.rotation.z = soft.rotation.z = body.rotation.y;
    wheel.rotation.y = p * 3;
  };
}
function shadowMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64, 64, 15, 64, 64, 64);
  gradient.addColorStop(0, '#000');
  gradient.addColorStop(0.55, '#000b');
  gradient.addColorStop(1, '#0000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas),
    transparent: true,
    depthWrite: false,
  });
}

function keycap(parent, finish) {
  // Rounded cross-sections form the flared skirt, rollover and dished top.
  const rings = [
    [0.89, 0],
    [0.928, 0.036],
    [0.935, 0.09],
    [0.804, 0.93],
    [0.798, 0.967],
    [0.782, 1.005],
    [0.752, 1.033],
    [0.71, 1.048],
    [0.65, 1.05],
  ];
  for (let i = 1; i <= 20; i++) rings.push([0.65 * (1 - i / 20), 1.05]);
  grid(parent, finish, 96, rings.length - 1, (u, v) => {
    const [r, h] = rings[Math.round(v * (rings.length - 1))];
    const quarter = Math.min(3, Math.floor(u * 4));
    const phase = (u * 4 - quarter) * 2;
    const a = (Math.min(1, phase) * Math.PI) / 2;
    const angle = (quarter * Math.PI) / 2;
    const radius = r * 0.21;
    const x = phase > 1 ? (r - radius) * (3 - 2 * phase) : r - radius + radius * Math.cos(a);
    const z = r - radius + radius * Math.sin(a);
    const px = x * Math.cos(angle) - z * Math.sin(angle);
    const pz = z * Math.cos(angle) + x * Math.sin(angle);
    const dip = 0.095 * Math.max(0, 1 - (px / 0.8) ** 2) * Math.min(1, h);
    return [px, h - dip - pz * 0.042 * h, pz];
  });
}

export function keyboard(root) {
  const tray = group(root);
  box(tray, graphite, 0, -0.365, 0, 10.72, 0.68, 2.64, 0.17);
  box(tray, steel, 0, -0.13, 0, 10.705, 0.163, 2.614, 0.079);
  box(tray, black, 0, -0.09, 0, 10.62, 0.155, 2.53, 0.076);
  box(tray, rubber, 0, -0.022, 0, 10.25, 0.05, 2.13, 0.024);
  for (const x of [-5.16, 5.16]) {
    for (const z of [-1.08, 1.08]) {
      mesh(tray, new T.CylinderGeometry(0.059, 0.059, 0.02, 16), steel, x, 0.002, z);
      mesh(tray, new T.CylinderGeometry(0.031, 0.031, 0.022, 6), black, x, 0.004, z);
    }
  }
  const shade = contact(tray, 14, 4.7, 0.96);
  shade.position.set(0.25, -0.71, 0.18);
  const caps = [...document.querySelectorAll('.keys a')].map((link, i) => {
    const x = (i - 2) * 2;
    const cap = group(tray);
    cap.position.set(x, 0.12, 0);
    box(tray, black, x, 0.13, 0, 1.57, 0.29, 1.58, 0.11);
    keycap(cap, i === 4 ? red : plastic);
    let pressedUntil = 0;
    const press = () => {
      pressedUntil = performance.now() + 165;
    };
    link.addEventListener('pointerdown', press);
    link.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') press();
    });
    return {
      cap,
      link,
      update() {
        const active = link.matches(':hover,:focus-visible');
        const height = performance.now() < pressedUntil ? -0.12 : active ? 0.175 : 0.1;
        cap.position.y += (height - cap.position.y) * 0.55;
      },
    };
  });
  const point = new T.Vector3();
  return (p, x, time, aspect, camera) => {
    tray.rotation.set(-0.08 + p * 0.19, 0.125 + x * 0.06, 0.026);
    for (const key of caps) key.update();
    tray.updateWorldMatrix(true, true);
    camera.updateMatrixWorld();
    for (const { cap, link } of caps) {
      point.set(0, 0.96, 0).applyMatrix4(cap.matrixWorld).project(camera);
      link.style.left = (point.x + 1) * 50 + '%';
      link.style.top = (1 - point.y) * 50 + '%';
    }
  };
}
export function gallery(root) {
  box(root, black, 0, 0, -0.42, 8, 9, 0.5);
  box(root, silver, 0, 0, -0.07, 4.25, 5.62, 0.22, 0.03);
  box(root, black, 0, 0, 0.03, 4.21, 5.58, 0.22, 0.03);
  for (const side of [-1, 1]) {
    box(root, black, 3.22 * side, 0, 0.14, 0.12, 9, 0.7);
    box(root, gold, 3.22 * side, 0, 0.51, 0.018, 9, 0.02);
  }
  const wash = new T.PointLight(0xffdeb0, 6, 6);
  root.add(wash);
  return (p) => {
    wash.position.set(-2.8 + p * 5.6, 3.3, 1.4);
    root.rotation.y = (p - 0.5) * 0.17;
  };
}

function circuit(parent, w, h, z) {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = Math.round((1536 * h) / w);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#191c1a';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 95; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    ctx.strokeStyle = i % 3 ? '#45423b' : '#33362e';
    for (let lane = 0; lane < 7; lane++) {
      const offset = y + lane * 4;
      ctx.beginPath();
      ctx.moveTo(x, offset);
      ctx.lineTo(x + 48, offset);
      ctx.lineTo(x + 105, offset - 57);
      ctx.lineTo(x + 185, offset - 57);
      ctx.stroke();
      ctx.fillStyle = '#928362';
      ctx.fillRect(x + 183, offset - 58, 3, 3);
    }
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const pcb = new T.MeshStandardMaterial({ map, roughness: 0.72, metalness: 0.08 });
  mesh(parent, new T.PlaneGeometry(w, h), pcb, 0, 0, z);
  batch(parent, cube, steel, 384, (part, i) => {
    const column = Math.floor(i / 16);
    const x = (((column % 12) - 5.5) * w) / 12;
    const y = (column < 12 ? -1 : 1) * (h * 0.397 + (i % 2) * 0.071);
    part.position.set(x + (Math.floor((i % 16) / 2) - 3.5) * 0.049, y, z + 0.012);
    part.scale.set(0.026, 0.047, 0.033);
  });
}

function edgeConnector(parent, x, y, width, count) {
  batch(parent, cube, gold, count, (part, i) => {
    part.position.set(x + ((i + 0.5) / count - 0.5) * width, y, 0.016);
    part.scale.set((width / count) * 0.75, 0.16, 0.106);
  });
}

function pipe(parent, coordinates, radius, finish) {
  const path = new T.CatmullRomCurve3(coordinates.map((p) => new T.Vector3(...p)));
  mesh(parent, new T.TubeGeometry(path, 54, radius, 10, false), finish, 0, 0, 0);
}

function screw(parent, x, y, z) {
  mesh(parent, new T.CylinderGeometry(0.067, 0.067, 0.044, 20), steel, x, y, z).rotation.x = Math.PI / 2;
  mesh(parent, new T.CylinderGeometry(0.033, 0.033, 0.046, 6), rubber, x, y, z).rotation.x = Math.PI / 2;
}
function processor(root) {
  const pins = batch(root, new T.CylinderGeometry(0.022, 0.025, 0.28, 7), gold, 36 * 36, (part, i) => {
    part.position.set(((i % 36) - 17.5) * 0.105, (Math.floor(i / 36) - 17.5) * 0.105, 0);
    part.rotation.x = Math.PI / 2;
  });
  box(root, material(0x175448), 0, 0, 0.15, 4, 4, 0.13, 0.035);
  circuit(root, 3.76, 3.76, 0.219);
  for (const [x, y, w, h] of [
    [-0.68, 0.27, 1.63, 1.35],
    [0.87, -0.26, 0.94, 1.89],
  ]) {
    box(root, steel, x, y, 0.26, w, h, 0.081, 0.023);
    box(root, graphite, x, y, 0.31, w - 0.08, h - 0.08, 0.03, 0.014);
  }
  const lid = group(root);
  box(lid, steel, 0, 0, -0.06, 3.72, 3.72, 0.155, 0.068);
  box(lid, silver, 0, 0, 0.068, 3.51, 3.51, 0.189, 0.089);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#211f1c';
  ctx.font = 'bold 56px Arial';
  ctx.fillText('AMD', 50, 90);
  ctx.font = 'bold 166px Arial';
  ctx.fillText('RYZEN', 85, 411);
  ctx.font = '34px monospace';
  ctx.fillText('AMD Ryzen 5 5600', 54, 616);
  ctx.font = '23px monospace';
  ctx.fillText('6 CORE  /  12 THREAD', 54, 664);
  const label = new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true });
  mesh(lid, new T.PlaneGeometry(3.5, 3.5), label, 0, 0, 0.168);
  return (p) => {
    lid.position.z = 0.51 + p * 1.89;
    pins.position.z = -0.08 - p * 0.92;
  };
}

function memory(root) {
  const sticks = [-1, 1].map((side) => {
    const stick = group(root);
    stick.position.set(side * 0.42, side * 1.16, -side * 0.46);
    box(stick, board, 0, 0, 0, 7.4, 1.52, 0.09);
    circuit(stick, 7.34, 1.46, 0.047);
    edgeConnector(stick, -1.91, -0.72, 3.37, 68);
    edgeConnector(stick, 1.76, -0.72, 3.67, 76);
    for (let i = 0; i < 8; i++) {
      const x = (i - 3.5) * 0.856;
      box(stick, black, x, 0, 0.11, 0.699, 0.94, 0.13, 0.023);
      box(stick, steel, x - 0.253, 0.35, 0.183, 0.052, 0.043, 0.012);
    }
    const shield = group(stick);
    box(shield, graphite, 0, 0.14, 0, 7.48, 1.4, 0.17, 0.05);
    for (const end of [-1, 1]) {
      for (let i = 0; i < 10; i++) {
        const x = end * (1.38 + i * 0.225);
        box(shield, black, x, 0.14, 0.114, 0.144, 1.08, 0.074, 0.033).rotation.z = end * 0.34;
        box(shield, steel, x, 0.15, 0.151, 0.023, 0.86, 0.012).rotation.z = end * 0.34;
      }
      screw(shield, 3.49 * end, 0.56, 0.1);
    }
    box(shield, red, 0, 0.74, 0.1, 7.28, 0.044, 0.03);
    box(shield, steel, 0, 0.13, 0.1, 2.06, 0.65, 0.05, 0.022);
    box(shield, black, 0, 0.13, 0.136, 1.95, 0.57, 0.03, 0.014);
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#efe7d7';
    ctx.font = 'italic bold 88px Arial';
    ctx.fillText('Lexar', 25, 94);
    ctx.font = '31px monospace';
    ctx.fillText('THOR', 350, 80);
    mesh(
      shield,
      new T.PlaneGeometry(1.9, 0.51),
      new T.MeshBasicMaterial({
        map: new T.CanvasTexture(canvas),
        transparent: true,
      }),
      0,
      0.13,
      0.16,
    );
    return shield;
  });
  return (p) =>
    sticks.forEach((shield) => {
      shield.position.z = 0.28 + p * 1.72;
    });
}
function graphics(root) {
  const sink = group(root);
  const fans = group(root);
  box(root, board, 0, 0, 0, 7.7, 2.65, 0.12, 0.05);
  circuit(root, 7.65, 2.61, 0.062);
  edgeConnector(root, -2.8, -1.394, 0.45, 10);
  edgeConnector(root, -1.01, -1.394, 2.97, 70);
  box(root, steel, -3.88, 0, 0.46, 0.08, 3.1, 1.2);
  for (let i = 0; i < 4; i++) box(root, rubber, -3.925, -1 + i * 0.62, 0.41, 0.045, 0.48, 0.27, 0.02);
  box(root, graphite, 0, 0, 0.12, 1.37, 1.37, 0.08, 0.03);
  box(root, silver, 0, 0, 0.17, 1.18, 1.18, 0.045, 0.02);
  box(root, material(0x33373e, 0.8, 0.12), 0, 0, 0.2, 0.8, 0.86, 0.035, 0.012);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(root, black, side * 0.98, (i - 1) * 0.53, 0.12, 0.42, 0.46, 0.103, 0.018);
      box(root, black, (i - 1) * 0.52, side * 0.965, 0.12, 0.45, 0.36, 0.104, 0.02);
    }
    for (let i = 0; i < 8; i++) {
      const y = (i - 3.5) * 0.258;
      box(root, graphite, side * 2.28, y, 0.14, 0.38, 0.211, 0.157, 0.018);
      box(root, rubber, side * 2.68, y, 0.124, 0.285, 0.186, 0.109, 0.012);
      mesh(root, new T.CylinderGeometry(0.106, 0.106, 0.28, 24), steel, side * 1.94, y, 0.19).rotation.x =
        Math.PI / 2;
    }
    for (const y of [-1.18, 1.18]) screw(root, side * 3.58, y, 0.1);
  }
  for (const x of [-3.44, -3.01, 3.13, 3.54]) {
    batch(root, cube, graphite, 9, (part, i) => {
      part.position.set(x, -0.92 + i * 0.184, 0.11);
      part.scale.set(0.293, 0.115, 0.092);
    });
    batch(root, cube, steel, 18, (part, i) => {
      part.position.set(x + (i % 2 ? 0.13 : -0.13), -0.92 + Math.floor(i / 2) * 0.184, 0.14);
      part.scale.set(0.032, 0.092, 0.042);
    });
  }
  box(root, rubber, 3.14, 1.05, 0.28, 1.06, 0.51, 0.4, 0.038);
  for (let i = 0; i < 8; i++) box(root, steel, 2.7 + i * 0.125, 1.3, 0.28, 0.062, 0.068, 0.081);
  for (const x of [-2.64, 0, 2.64]) {
    batch(sink, cube, silver, 59, (part, i) => {
      part.scale.set(0.017, 2.33, 0.5);
      part.position.set(x + (i - 29) * 0.043, 0, 0);
    });
    box(sink, graphite, x, 0, -0.235, 2.48, 2.25, 0.03);
  }
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      const y = side * (0.94 - i * 0.22);
      pipe(
        sink,
        [
          [-3.56, y, 0.22],
          [-3.89, y, 0.24],
          [-4.01, y, -0.06],
          [-3.75, y, -0.32],
          [0, y * 0.5, -0.35],
          [3.75, y, -0.32],
          [4.01, y, -0.06],
          [3.89, y, 0.24],
          [3.62, y, 0.22],
        ],
        0.063,
        steel,
      );
    }
    box(sink, steel, 0, side * 1.125, 0.23, 7.7, 0.09, 0.093, 0.032);
  }
  const frame = new T.Shape();
  frame.moveTo(-3.79, -1.31);
  for (const [x, y] of [
    [3.79, -1.31],
    [4, -1.1],
    [4, 1.1],
    [3.79, 1.31],
    [-3.79, 1.31],
    [-4, 1.1],
    [-4, -1.1],
    [-3.79, -1.31],
  ])
    frame.lineTo(x, y);
  const centers = [-2.61, 0, 2.61];
  for (const x of centers) {
    const hole = new T.Path();
    hole.absarc(x, 0, 1.212, 0, Math.PI * 2, true);
    frame.holes.push(hole);
  }
  mesh(
    fans,
    new T.ExtrudeGeometry(frame, {
      depth: 0.27,
      bevelThickness: 0.026,
      bevelSize: 0.026,
      bevelSegments: 3,
      curveSegments: 48,
    }),
    graphite,
    0,
    0,
    -0.135,
  );
  for (const side of [-1, 1]) {
    for (const x of [-3.72, -1.31, 1.31, 3.72]) screw(fans, x, side * 1.1, 0.17);
    for (const x of [-1.3, 1.3]) {
      box(fans, steel, x, side * 0.94, 0.18, 0.08, 0.76, 0.04, 0.015).rotation.z = side * 0.59;
    }
  }
  const rotors = [];
  const bladeFinish = material(0x262422, 0.38, 0.45);
  for (const x of centers) {
    mesh(fans, new T.CylinderGeometry(1.21, 1.21, 0.033, 64), rubber, x, 0, -0.142).rotation.x =
      Math.PI / 2;
    mesh(fans, new T.TorusGeometry(1.221, 0.021, 8, 80), steel, x, 0, 0.16);
    const rotor = group(fans);
    rotor.position.set(x, 0, 0.012);
    rotors.push(rotor);
    mesh(rotor, new T.CylinderGeometry(0.348, 0.363, 0.24, 60), graphite, 0, 0, 0.03).rotation.x =
      Math.PI / 2;
    mesh(rotor, new T.CylinderGeometry(0.304, 0.31, 0.024, 60), black, 0, 0, 0.16).rotation.x =
      Math.PI / 2;
    mesh(rotor, new T.TorusGeometry(0.318, 0.009, 6, 60), steel, 0, 0, 0.17);
    const blade = grid(rotor, bladeFinish, 12, 20, (u, v) => {
      const radius = 0.326 + 0.838 * v;
      const angle = 0.26 * v * v - 0.09 * Math.sin(v * Math.PI) + (u - 0.5) * (0.71 - 0.22 * v);
      return [
        radius * Math.cos(angle),
        radius * Math.sin(angle),
        0.19 * (u - 0.5) + 0.055 * Math.sin(u * Math.PI),
      ];
    });
    batch(rotor, blade.geometry, bladeFinish, 11, (wing, i) => {
      wing.rotation.z = (i * Math.PI * 2) / 11;
    });
    rotor.remove(blade);
  }
  return (p, time) => {
    fans.position.z = 1.23 + 4.46 * p;
    sink.position.z = 0.68 + 2.14 * p;
    rotors.forEach((rotor, i) => {
      rotor.rotation.z = (i === 1 ? -1 : 1) * (time * 0.61 + p * 2);
    });
  };
}
export function hardware(root) {
  const buttons = [...document.querySelectorAll('#hardware .parts button')];
  const parts = [graphics, processor, memory].map((build, index) => {
    const model = group(root);
    const update = build(model);

    return { model, update };
  });
  return (p, x, time) => {
    parts.forEach(({ model, update }, index) => {
      model.visible = buttons[index].getAttribute('aria-pressed') === 'true';
      if (!model.visible) return;
      const spread = 0.42 + 0.58 * p;
      model.rotation.set(-0.52 - p * 0.36, -0.26 + x * 0.2, 0.12);
      model.position.x = index === 0 ? 0.58 : 0.12;
      model.position.y = index === 0 ? -0.68 - p * 1.58 : -0.55;
      update(spread, time);
    });
  };
}
