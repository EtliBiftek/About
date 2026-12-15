import * as THREE from './vendor/three/three.module.min.js';
import { createFerry } from './ferry.js';

export function createVoyage() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(39, 1, .1, 180);
  const ferry = createFerry();
  scene.add(ferry);
  scene.fog = new THREE.FogExp2(0x302d30, .023);
  const sky = new THREE.HemisphereLight(0xfff3de, 0x756b6b, 1.12);
  const key = new THREE.DirectionalLight(0xffddb0, 2.2);
  key.position.set(7, 8, 4);
  scene.add(sky, key);

  const water = new THREE.Mesh(new THREE.PlaneGeometry(180, 180), new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      uniform float time;
      varying vec3 world;
      void main() {
        vec2 p = world.xz;
        float d = distance(world, cameraPosition);
        float wave = sin(19.*p.y + sin(p.x*2. + time) + time*1.7)
          + sin(31.*p.y - time + sin(p.x*4. + p.y))
          + sin(8.*p.y + p.x + time);
        float ripple = sin(11.*p.x + wave + time) + sin(5.*p.x - time + 2.*p.y);
        float glint = smoothstep(1.25, 3.4, wave + ripple * .72);
        vec3 color = vec3(.009,.01,.014) + glint * .042;
        color += vec3(.83,.47,.18) * glint * exp(-abs(p.y)*.29)
          * (1. - smoothstep(2.8,4.6,abs(p.x + .24*wave)));
        color += vec3(.28,.035,.015)*glint*exp(-abs(p.x+3.+.2*wave)*2.);
        color = mix(color, vec3(.036,.031,.035), smoothstep(10.,60.,d));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`
  }));
  water.rotation.x = -Math.PI / 2;
  scene.add(water);

  // Low silhouettes and scattered windows along the far shore.
  const coast = new THREE.Group();
  const buildings = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ color: 0x16151a }), 180);
  const windows = new THREE.InstancedMesh(new THREE.BoxGeometry(),
    new THREE.MeshBasicMaterial({ color: 0xd5b991 }), 360);
  const matrix = new THREE.Matrix4();
  for (let i = 0; i < 180; i++) {
    const x = i * .56 - 50;
    const height = 2.6 + Math.sin(x * .22) + Math.sin(x * .58) * .45 + Math.random();
    buildings.setMatrixAt(i, matrix.makeScale(.63, height, 1).setPosition(x, height / 2, -38));
    for (let j = 0; j < 2; j++) {
      windows.setMatrixAt(i * 2 + j, matrix.makeScale(.085,.062,.05)
        .setPosition(x + j * .21, Math.random() * (height - .2), -37.47));
    }
  }
  coast.add(buildings, windows);
  scene.add(coast);

  return function draw(renderer, progress, time, aspect) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    const angle = -.36 + progress * 1.64;
    const distance = Math.max(13, 16 / aspect) * (1.35 - progress * .35);
    camera.position.set(Math.sin(angle) * distance, 2.15 + progress * 3.25, Math.cos(angle) * distance);
    camera.lookAt(0, 1.52 - progress * .86, 0);
    coast.rotation.y = angle;
    ferry.position.y = Math.sin(time * .94) * .041;
    ferry.rotation.x = Math.sin(time * .72) * .023;
    water.material.uniforms.time.value = time;
    renderer.render(scene, camera);
  };
}
