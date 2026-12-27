// Bir turnuva arenasının ortası. Başlık açıları derece, sola dönüş artı.
import * as THREE from './vendor/three/three.module.min.js';

THREE.ColorManagement.enabled = false; // renkler doğrudan ekran değeri
const RAD = Math.PI / 180;
const HORIZON = 0.46; // zeminin bittiği çizginin ekranın altından yüksekliği
const ROSE = new THREE.Color('#ff8f9b');
const WHITE = new THREE.Color('#eef1f8');
const WARM = new THREE.Color('#ffd9b8');

let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const at = (h, r, y = 0) => new THREE.Vector3(-Math.sin(h * RAD) * r, y, -Math.cos(h * RAD) * r);
const VIEW = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);';

export function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  const world = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1, 1, 3000);
  const time = { value: 0 };
  const power = { value: 0 }; // salonun ışıkları 0'dan 1'e yanar
  const pixel = { value: 1 }, tall = { value: 900 };

  // Salonun karanlığı
  world.add(new THREE.Mesh(new THREE.SphereGeometry(2500, 48, 32), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { power },
    vertexShader: `varying vec3 d;void main(){d=normalize(position);${VIEW}}`,
    fragmentShader: `varying vec3 d;uniform float power;
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){float e=max(d.y,0.),a=atan(-d.x,-d.z);
        vec3 c=vec3(.075,.078,.09)*exp(-e*3.2)*(.3+.7*power);
        c+=vec3(.07,.035,.042)*exp(-e*4.)*exp(-a*a*2.2)*power;
        gl_FragColor=vec4(c+(h(gl_FragCoord.xy)-.5)/255.,1.);}`
  })));

  // Işık noktaları: telefonlar, spotlar, basamak ışıkları
  const lights = { p: [], c: [], s: [], k: [] };
  const lamp = (v, color, size, dim = 1) => {
    lights.p.push(v.x, v.y, v.z);
    lights.c.push(color.r * dim, color.g * dim, color.b * dim);
    lights.s.push(size); lights.k.push(rnd());
  };
  const geometry = (attributes) => {
    const g = new THREE.BufferGeometry();
    for (const [name, [list, size]] of Object.entries(attributes)) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
    return g;
  };
  const add = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; world.add(o); return o; };

  // Tribünler
  const TIERS = [{ r: 330, y: 15, rows: 15, dr: 13, dy: 4.6 }, { r: 552, y: 108, rows: 17, dr: 13, dy: 6.6 }];
  const cone = (r0, y0, r1, y1, color) => {
    const v = [], idx = [];
    for (let i = 0; i <= 180; i++) {
      const a = at(i * 2, r0, y0), b = at(i * 2, r1, y1);
      v.push(a.x, a.y, a.z, b.x, b.y, b.z);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const g = geometry({ position: [v, 3] }); g.setIndex(idx);
    add(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
  };
  cone(322, -2, 322, 13, '#060608');
  const crowd = { p: [], k: [] };
  for (const { r, y, rows, dr, dy } of TIERS) {
    cone(r - 8, y - 3, r + rows * dr, y + rows * dy, '#08090b');
    for (let i = 0; i < rows; i++) {
      const R = r + i * dr, Y = y + i * dy, step = 5.1 / R / RAD;
      for (let h = rnd() * step; h < 360; h += step) {
        const aisle = Math.abs(((h + 7.5) % 15) - 7.5);
        if (aisle < .62) continue;
        if (rnd() < .06) continue;
        crowd.p.push(...at(h + (rnd() - .5) * step * .4, R + rnd() * 3, Y + 1.6 + rnd() * 1.5)); crowd.k.push(rnd());
        if (rnd() < .03) lamp(at(h, R - 5, Y + 3.5 + rnd() * 3), rnd() > .25 ? WHITE : WARM, 5 + rnd() * 5, .45 + rnd() * .55);
      }
      if (i % 2) for (let h = 0; h < 360; h += 15) lamp(at(h, R - 7, Y - .5), WARM, 5, .4);
    }
  }
  const people = new THREE.Points(geometry({ position: [crowd.p, 3], key: [crowd.k, 1] }), new THREE.ShaderMaterial({
    uniforms: { time, power, tall },
    vertexShader: `attribute float key;uniform float time,power,tall;varying float l;varying float k;
      void main(){vec3 p=position;k=key;
        float a=atan(-p.x,-p.z);
        float mexican=pow(max(.5+.5*cos(a-time*.95),0.),40.);
        p.y+=max(0.,sin(time*(4.2+key*2.)+key*40.))*1.5*step(.45,key)+mexican*5.;
        float wave=pow(max(.5+.5*cos(a*2.-time*.9),0.),7.)+1.2*mexican;
        float stage=.5+.5*cos(a);
        l=(.045+.05*key+.12*wave+.035*stage)*smoothstep(.1,.9,power)*(1.15-p.y/330.);
        vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
        gl_PointSize=9.4*projectionMatrix[1][1]*tall*.5/-m.z;}`,
    fragmentShader: `varying float l;varying float k;void main(){vec2 p=gl_PointCoord*2.-1.;
      float head=length((p-vec2((k-.5)*.12,-.42))*vec2(1.,.86))-.27;
      float body=length((p-vec2(0.,.72))*vec2(1.,.92))-.66;
      if(min(head,body)>0.)discard;
      float rim=smoothstep(-.24,0.,min(head,body))*step(p.y,.25);
      vec3 c=mix(vec3(.82,.84,.94),vec3(1.,.84,.8),k);
      gl_FragColor=vec4(c*l*(.42+1.15*rim),1.);}`
  }));
  people.frustumCulled = false; world.add(people);

  // İki tribün arasındaki ışıklı bant: 360 derecelik cetvel
  {
    const W = 8192, H = 128, c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d'); g.fillStyle = '#0a0709'; g.fillRect(0, 0, W, H);
    g.textAlign = 'center'; g.font = '500 62px "Geist Mono",Consolas,monospace';
    for (let h = 0; h < 360; h++) {
      const x = (1 - h / 360) * W, big = h % 5 === 0;
      g.fillStyle = big ? '#ff9da6' : '#7a4a50';
      g.fillRect(x - 1.5, H - (big ? 40 : 22), 3, big ? 40 : 22);
      if (h % 15 === 0) { g.fillText(h, x, 70); if (!h) g.fillText(h, 0, 70); }
    }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8;
    const p = [], uv = [], idx = [];
    for (let i = 0; i <= 240; i++) {
      const h = i * 1.5, a = at(h, 534, 85), b = at(h, 534, 99);
      p.push(a.x, a.y, a.z, b.x, b.y, b.z); uv.push(1 - h / 360, 0, 1 - h / 360, 1);
      if (i) idx.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1);
    }
    const strip = geometry({ position: [p, 3], uv: [uv, 2] }); strip.setIndex(idx);
    add(strip, new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { map: { value: map }, power },
      vertexShader: `varying vec2 u;void main(){u=uv;${VIEW}}`,
      fragmentShader: 'uniform sampler2D map;uniform float power;varying vec2 u;void main(){gl_FragColor=vec4(texture2D(map,u).rgb*.8*smoothstep(.35,.8,power),1.);}'
    }));
  }

  // Nesneler için basit ışık: üstten ve yandan
  const matte = (color, strength = 1) => new THREE.ShaderMaterial({
    uniforms: { power, color: { value: new THREE.Color(color) }, strength: { value: strength } },
    vertexShader: 'varying vec3 n;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform vec3 color;uniform float strength,power;varying vec3 n;varying vec3 w;
      void main(){vec3 m=normalize(n),v=normalize(-w),s=normalize(vec3(-v.z,0.,v.x));
      float f=max(dot(m,v),0.);float rim=pow(clamp(1.-f,0.,1.),2.5);
      float l=.05+.4*max(m.y,0.)+.5*pow(max(dot(m,normalize(v+s*1.2+vec3(0.,.8,0.))),0.),3.)+.55*rim*max(dot(m,-s)+.3,0.);
      gl_FragColor=vec4(color*l*strength*smoothstep(.2,.9,power),1.);}`
  });
  const put = (group, geo, mat, x, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); group.add(m); return m; };
  const place = (h, r, y = 0) => { const g = new THREE.Group(); g.position.copy(at(h, r, y)); g.rotation.y = h * RAD; world.add(g); return g; };
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);

  // Sahne (0°): ışık çubukları ve iki takımın masaları
  {
    const back = place(0, 318), n = 49, bars = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
      uniforms: { time, power, rose: { value: ROSE } },
      vertexShader: `varying vec2 u;varying float x;void main(){u=uv;x=instanceMatrix[3][0];gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float time,power;uniform vec3 rose;varying vec2 u;varying float x;
        void main(){float on=smoothstep(.0,.3,power*1.3-abs(x)/220.);
        float s=fract(sin(abs(x)*12.7)*437.5);
        float beat=pow(.5+.5*cos(time*6.6),6.);
        float level=.3+.45*abs(sin(time*(2.1+s*2.4)+s*6.3))+.3*beat;
        float w=.5+.5*sin(abs(x)*.045-time*3.);
        float l=(.1+.9*(1.-smoothstep(level-.04,level+.04,u.y)))*(.45+.55*w)*mix(1.,.3,u.y)*(1.-pow(abs(u.x*2.-1.),6.));
        gl_FragColor=vec4(rose*l*on*.8,1.);}`
    }), n), o = new THREE.Object3D();
    put(back, box(420, 128, 4), new THREE.MeshBasicMaterial({ color: '#030304' }), 0, 62, -6);
    const frame = new THREE.MeshBasicMaterial({ color: '#1d1e24' });
    put(back, box(424, 3, 5), frame, 0, 127, -5); for (const s of [-1, 1]) put(back, box(3, 128, 5), frame, s * 211, 62, -5);
    for (let x = -200; x <= 200; x += 20) lamp(back.position.clone().add(new THREE.Vector3(x, 124, 1)), WHITE, 9, .7);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * 8.2, h = 26 + 88 * (Math.abs(x) / 200) ** 1.7;
      o.position.set(x, h / 2, 0); o.scale.set(2.3, h, 1); o.updateMatrix(); bars.setMatrixAt(i, o.matrix);
    }
    back.add(bars);
    const desk = matte('#9a9fae', .55), cloth = matte('#c4c8d4', .5), glow = new THREE.MeshBasicMaterial({ color: '#ffb3ba' }), dark = matte('#7a7e8c', .5);
    for (const side of [-1, 1]) {
      const g = place(0, 236);
      g.position.x = side * 116; g.rotation.y = -side * .2;
      put(g, box(82, 1.4, 10), desk, 0, 9.4); put(g, box(82, 9, 1), new THREE.MeshBasicMaterial({ color: '#0d0d11' }), 0, 4.6, 4.6);
      put(g, box(82, .5, .4), glow, 0, 8.2, 5.4);
      for (let i = -2; i <= 2; i++) {
        put(g, box(10.5, 6.4, .7), dark, i * 16, 14.4, 2.4); put(g, box(1, 2.4, 1), dark, i * 16, 10.6, 2);
        put(g, box(3, .4, .2), glow, i * 16, 14.4, 2.9);
        put(g, new THREE.SphereGeometry(2.5, 18, 14), cloth, i * 16, 20.4, -6).scale.y = 1.15;
        put(g, new THREE.TorusGeometry(2.8, .5, 8, 20, Math.PI), desk, i * 16, 20.6, -6);
        put(g, new THREE.CapsuleGeometry(4.6, 6, 6, 16), cloth, i * 16, 11.5, -7);
      }
    }
  }

  // Asılı ekran (72°): açılıp kapanan nişangah
  {
    const g = place(72, 318, 80);
    put(g, box(128, 74, 4), new THREE.MeshBasicMaterial({ color: '#040405' }), 0, 0, -3);
    put(g, new THREE.PlaneGeometry(124, 70), new THREE.ShaderMaterial({
      uniforms: { time, power, rose: { value: ROSE } },
      vertexShader: `varying vec2 u;void main(){u=(uv-.5)*vec2(124.,70.);${VIEW}}`,
      fragmentShader: `varying vec2 u;uniform float time,power;uniform vec3 rose;
        float b(vec2 p,vec2 s){vec2 d=abs(p)-s;return 1.-smoothstep(-.12,.12,max(d.x,d.y));}
        vec2 spot(float n){return (fract(sin(vec2(n,n+4.7)*vec2(12.9,78.2))*43758.5)-.5)*vec2(84.,38.);}
        void main(){float n=floor(time/1.05),t=time-n*1.05,go=1.-pow(1.-clamp(t/.2,0.,1.),4.);
          vec2 to=spot(n),q=u-mix(spot(n-1.),to,go);
          float shot=t-.27;float kick=exp(-max(shot,0.)*9.)*step(0.,shot);
          float gap=3.+7.*kick;vec2 a=abs(q);
          float c=max(b(a-vec2(gap+3.5,0.),vec2(3.5,.6)),b(a-vec2(0.,gap+3.5),vec2(.6,3.5)));
          vec2 g=abs(fract(u/7.-.5)-.5)*7.;float grid=1.-smoothstep(.0,.16,min(g.x,g.y));
          float live=1.-step(0.,shot);float dotT=(1.-smoothstep(2.6,2.9,length(u-to)))*live;
          float next=(1.-smoothstep(2.6,2.9,length(u-spot(n+1.))))*step(.6,t)*.35;
          float ring=(1.-smoothstep(.0,.5,abs(length(u-to)-(3.+shot*60.))))*step(0.,shot);
          vec3 k=vec3(.040,.042,.05)*(1.-length(u)/110.)+vec3(.05)*grid*.7+vec3(.9,.91,.94)*(dotT+next)+rose*c+rose*ring*.7*exp(-shot*6.);
          gl_FragColor=vec4(k*smoothstep(.4,.7,power),1.);}`
    }), 0, 0);
    for (const x of [-50, 50]) put(g, box(.6, 200, .6), new THREE.MeshBasicMaterial({ color: '#17181c' }), x, 137, -3);
  }

  // Kupa (163°), kendi ekseninde döner
  let cup;
  {
    const g = cup = place(163, 92), metal = new THREE.ShaderMaterial({
      uniforms: { power, time }, side: THREE.DoubleSide,
      vertexShader: 'varying vec3 n;varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;n=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: `uniform float power,time;varying vec3 n;varying vec3 w;void main(){
        vec3 v=normalize(-w),m=normalize(n);if(!gl_FrontFacing)m=-m;vec3 r=reflect(-v,m);vec3 s=normalize(vec3(-v.z,0.,v.x));
        float x=dot(r,s);float strips=smoothstep(.2,.32,x)*(1.-smoothstep(.5,.62,x))+.7*smoothstep(-.86,-.8,x)*(1.-smoothstep(-.66,-.56,x));
        float l=.05+.75*strips+.55*pow(max(r.y,0.),2.)+.12*max(m.y,0.)+.18*smoothstep(-.1,.0,r.y)*(1.-smoothstep(0.,.14,r.y));
        gl_FragColor=vec4(mix(vec3(.86,.88,.95),vec3(1.,.84,.68),.55)*l*smoothstep(.3,.9,power),1.);}`
    });
    put(g, box(13, 8, 13), matte('#8b8f9c', .3), 0, 4);
    const profile = [[0, 8], [5, 8], [5, 9.2], [3.4, 10], [1.3, 12.4], [1, 15], [1.9, 16], [1.1, 17], [2.6, 18.6], [5, 21.4], [6.4, 25.5], [6.9, 30.5], [7.4, 31.2], [6.7, 31.2], [6.2, 25.5], [0, 20]];
    put(g, new THREE.LatheGeometry(profile.map(p => new THREE.Vector2(...p)), 72), metal, 0, 0);
    for (const s of [-1, 1]) { const ear = put(g, new THREE.TorusGeometry(3.7, .5, 12, 32, Math.PI * 1.15), metal, s * 6.2, 25.8); ear.rotation.z = s > 0 ? -Math.PI * .56 : Math.PI * .41; }
  }

  // Türk bayrağı (239°), ölçüleri resmî oranlarda
  {
    const c = document.createElement('canvas'), G = 700; c.width = G * 1.5; c.height = G;
    const g = c.getContext('2d'), disc = (x, r, f) => { g.fillStyle = f; g.beginPath(); g.arc(x * G, G / 2, r * G, 0, 7); g.fill(); };
    g.fillStyle = '#e30a17'; g.fillRect(0, 0, c.width, G);
    disc(.5, .25, '#fff'); disc(.5625, .2, '#e30a17');
    g.fillStyle = '#fff'; g.beginPath();
    const X = .5625 - .2 + 1 / 3 + .125;
    for (let i = 0; i < 5; i++) { const a = Math.PI + i * Math.PI * .8; g.lineTo((X + .125 * Math.cos(a)) * G, (.5 + .125 * Math.sin(a)) * G); }
    g.fill();
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.NoColorSpace; map.anisotropy = 8;
    const flag = place(239, 380, 124); flag.scale.setScalar(.85);
    put(flag, new THREE.PlaneGeometry(105, 70, 60, 24), new THREE.ShaderMaterial({
      side: THREE.DoubleSide, uniforms: { map: { value: map }, time, power },
      vertexShader: `varying vec2 u;varying float s;uniform float time;void main(){u=uv;vec3 p=position;
        float k=1.-uv.y*.85;p.z+=k*(3.*sin(p.x*.085-time*1.7)+1.4*sin(p.x*.17+p.y*.06-time*2.4));
        s=k*(cos(p.x*.085-time*1.7)*.22+cos(p.x*.17+p.y*.06-time*2.4)*.2);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
      fragmentShader: 'varying vec2 u;varying float s;uniform sampler2D map;uniform float power;void main(){gl_FragColor=vec4(texture2D(map,u).rgb*(.62+s*.7)*smoothstep(.3,.9,power),1.);}'
    }), 0, 0);
    put(flag, box(112, 1, 1), new THREE.MeshBasicMaterial({ color: '#24252a' }), 0, 35.5);
    for (const x of [-50, 50]) put(flag, box(.6, 160, .6), new THREE.MeshBasicMaterial({ color: '#17181c' }), x, 115);
  }

  // Tavan iskeleti, spotlar ve süzülen ışık huzmeleri
  const truss = new THREE.MeshBasicMaterial({ color: '#17181c' });
  for (const [r, y] of [[470, 236], [470, 248], [640, 300]]) { const t = add(new THREE.TorusGeometry(r, 1, 5, 120), truss); t.rotation.x = Math.PI / 2; t.position.y = y; }
  for (let h = 0; h < 360; h += 3) { const v = at(h, 470, 242); const p = add(box(.9, 12, .9), truss); p.position.copy(v); if (h % 6 === 0) lamp(at(h, 466, 232), h % 24 ? WHITE : ROSE, 9, .55); }
  const beamGeo = new THREE.CylinderGeometry(1.4, 30, 330, 28, 1, true); beamGeo.translate(0, -165, 0);
  const beamMat = color => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { power, color: { value: color } },
    vertexShader: 'varying float t;varying vec3 n;varying vec3 e;void main(){t=-position.y/330.;vec4 m=modelViewMatrix*vec4(position,1.);e=normalize(-m.xyz);n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*m;}',
    fragmentShader: 'uniform vec3 color;uniform float power;varying float t;varying vec3 n;varying vec3 e;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);gl_FragColor=vec4(color*f*pow(clamp(1.-t,0.,1.),1.7)*.2*smoothstep(.55,1.,power),1.);}'
  });
  const white = beamMat(new THREE.Color('#dfe4f2')), rose = beamMat(ROSE);
  const beams = Array.from({ length: 18 }, (_, i) => {
    const h = i * 15 + 52.5, m = add(beamGeo, i % 4 === 1 ? rose : white);
    m.position.copy(at(h, 466, 232)); m.rotation.order = 'YXZ';
    lamp(at(h, 464, 231), i % 4 === 1 ? ROSE : WHITE, 24, 1);
    return { m, h, k: rnd() * 6.3 };
  });

  const lampPoints = new THREE.Points(geometry({ position: [lights.p, 3], color: [lights.c, 3], size: [lights.s, 1], key: [lights.k, 1] }), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { time, power, pixel },
    vertexShader: `attribute vec3 color;attribute float size;attribute float key;uniform float time,power,pixel;varying vec3 c;
      void main(){float on=smoothstep(key*.85,key*.85+.15,power);
        c=color*on*(.8+.2*sin(time*(.6+key*2.4)+key*90.));gl_PointSize=size*pixel;${VIEW}}`,
    fragmentShader: `varying vec3 c;void main(){float r=length(gl_PointCoord-.5)*2.;
      float a=smoothstep(.3,.08,r)+.34*pow(max(1.-r,0.),2.2);gl_FragColor=vec4(c*a,1.);}`
  }));
  lampPoints.frustumCulled = false; world.add(lampPoints);

  // Tur tamamlanınca konfeti
  const party = { value: 0 };
  {
    const p = [], k = [];
    for (let i = 0; i < 900; i++) { const r = 70 + rnd() * 190; p.push((rnd() - .5) * r * 2, rnd() * 150, -r); k.push(rnd()); }
    const confetti = new THREE.Points(geometry({ position: [p, 3], key: [k, 1] }), new THREE.ShaderMaterial({
      uniforms: { time, party, tall },
      vertexShader: `attribute float key;uniform float time,party,tall;varying float k;varying float a;
        void main(){k=key;a=key*40.+time*(3.+key*5.);vec3 p=position;
          p.y=mod(position.y-time*(16.+key*16.),150.);p.x+=sin(time*1.6+key*50.)*5.;
          vec4 m=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*m;
          gl_PointSize=step(key,party)*2.6*projectionMatrix[1][1]*tall*.5/-m.z;}`,
      fragmentShader: `varying float k;varying float a;void main(){vec2 p=gl_PointCoord-.5;float c=cos(a),s=sin(a);
        p=mat2(c,s,-s,c)*p;float flip=abs(cos(a*1.7));if(abs(p.x)>.34||abs(p.y)>.2*flip+.02)discard;
        vec3 col=k<.5?vec3(1.,.56,.61):k<.85?vec3(.93,.94,.97):vec3(1.,.82,.62);gl_FragColor=vec4(col*(.35+.65*flip),1.);}`
    }));
    confetti.frustumCulled = false; confetti.renderOrder = 3; world.add(confetti);
  }

  // Zeminde duran ad
  const nameCanvas = document.createElement('canvas');
  nameCanvas.width = 2048; nameCanvas.height = 960;
  const nameTexture = new THREE.CanvasTexture(nameCanvas);
  nameTexture.colorSpace = THREE.NoColorSpace; nameTexture.anisotropy = 8;
  const lit = { value: 0 }, NAME_R = 228;
  const name = add(new THREE.PlaneGeometry(200, 93.75), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { map: { value: nameTexture }, lit },
    vertexShader: `varying vec2 u;void main(){u=uv;${VIEW}}`,
    fragmentShader: `uniform sampler2D map;uniform float lit;varying vec2 u;void main(){float a=texture2D(map,u).r;
      float on=smoothstep(u.x*.75,u.x*.75+.25,lit);
      gl_FragColor=vec4(mix(vec3(.05,.05,.06),vec3(.957,.961,.969),on)*mix(.9,1.,u.y),a*mix(.55,1.,on));}`
  }));
  name.renderOrder = 2;
  const drawName = () => {
    const c = nameCanvas.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, 2048, 960);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    let size = 1240;
    c.font = `400 ${size}px "Instrument Serif",Georgia,serif`;
    size *= Math.min(1, 1980 / c.measureText('Pifo').width);
    c.font = `400 ${size}px "Instrument Serif",Georgia,serif`;
    c.fillText('Pifo', 1024, 950);
    nameTexture.needsUpdate = true;
  };
  drawName();
  document.fonts.load('400 200px "Instrument Serif"', 'Pifo').then(() => { drawName(); if (frozen) render(); }).catch(() => {});

  // Cilalı siyah zemin: üst yarının panellere bölünmüş yansıması
  const target = new THREE.WebGLRenderTarget(4, 4, { samples: 4, type: THREE.HalfFloatType });
  const post = new THREE.Scene(), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const floor = { map: { value: target.texture }, yaw: { value: 0 }, horizon: { value: HORIZON }, span: { value: new THREE.Vector2() }, dim: { value: 1 }, blur: { value: 0 } };
  post.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, uniforms: floor,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D map;uniform float yaw,horizon,dim,blur;uniform vec2 span;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      void main(){vec3 c;
        if(u.y>=horizon){
          if(abs(blur)<.0008)c=texture2D(map,u).rgb;
          else{c=vec3(0.);float j=h(gl_FragCoord.xy)-.5;
            for(int i=0;i<14;i++)c+=max(texture2D(map,vec2(u.x+blur*((float(i)+j)/13.-.5),u.y)).rgb,0.);c/=14.;}
        }
        else{
          float d=horizon-u.y,q=d/horizon,tx=(u.x-.5)*2.*span.x;
          float dist=2.6/max(d*span.y,.004),a=yaw+atan(-tx);
          vec2 p=vec2(-sin(a),-cos(a))*dist*sqrt(1.+tx*tx)/2.2;
          float near=smoothstep(.02,.12,d);
          vec2 id=floor(p),e=abs(fract(p)-.5);
          vec2 tilt=(vec2(h(id),h(id+7.3))-.5)*near;
          float jit=h(gl_FragCoord.xy)-.5;
          c=vec3(0.);float s=0.;
          for(int i=0;i<12;i++){float k=(float(i)+jit)/11.-.5;float g=1.-abs(k)*1.3;
            float yy=horizon+d*(1.+tilt.y*.05+k*.34*near)+.001;
            float x=u.x+tilt.x*.012+sin(float(i)*2.4)*.0045*q+blur*(fract(float(i)*.618+jit)-.5);
            c+=max(texture2D(map,vec2(x,clamp(yy,horizon+.0015,.998))).rgb,0.)*g;s+=g;}
          c/=s;
          c*=mix(.62,.05,smoothstep(0.,.78,q))*(1.+(h(id+3.1)-.5)*.22*near);
          float w=dist*.0016+.006;float seam=smoothstep(.5-w*2.,.5-w,max(e.x,e.y))*near;
          c*=1.-seam*.75;
          c+=vec3(.012,.0125,.015)*(1.-q)*(1.-seam);
        }
        float v=smoothstep(1.25,.35,length((u-.5)*vec2(1.,.8)));
        c*=dim*mix(.72,1.,v);
        gl_FragColor=vec4(pow(max(c,0.),vec3(.92)),1.);}`
  })));

  let yaw = 0, dim = 1, sway = 0, lift = 0, frozen = false, quality = 1, speed = 0, baseFov = 50;
  function resize() {
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio || 1, w < 800 ? 2 : 1.5) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(w, h, false);
    target.setSize(Math.round(w * dpr), Math.round(h * dpr));
    tall.value = h * dpr;
    pixel.value = dpr * Math.min(1.25, Math.max(.85, h / 850));
    camera.aspect = w / h;
    // Dar ekranda ad sığsın diye yatay açıyı en az 44° tut
    const hfov = Math.min(84, Math.max(44, 46 * camera.aspect ** .95));
    baseFov = 2 * Math.atan(Math.tan(hfov * RAD / 2) / camera.aspect) / RAD;
    const fit = NAME_R / 330 * Math.min(1, Math.tan(hfov * RAD / 2) * 330 * 2 * .86 / 200);
    name.scale.setScalar(fit);
    name.position.copy(at(0, NAME_R, (93.75 / 2 - 1.2) * fit));
  }
  function render() {
    camera.fov = baseFov * (1 + .1 * Math.min(1, Math.abs(speed) / 260)); // hızlanınca görüş açılır
    camera.rotation.set(0, (yaw + sway) * RAD, 0);
    camera.updateProjectionMatrix();
    const hz = HORIZON + lift;
    camera.projectionMatrix.elements[9] = 1 - 2 * hz; // merceği kaydır, kamera düz baksın
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    floor.yaw.value = (yaw + sway) * RAD; floor.horizon.value = hz; floor.dim.value = dim;
    const ty = Math.tan(camera.fov * RAD / 2);
    floor.span.value.set(ty * camera.aspect, ty * 2);
    // 1/90 sn enstantane
    floor.blur.value = Math.max(-.16, Math.min(.16, speed * RAD / 90 / (2 * Math.atan(ty * camera.aspect))));
    cup.rotation.y = 163 * RAD + time.value * .55;
    for (const { m, h, k } of beams) {
      const t = time.value * .75;
      m.rotation.set(-.35 + .55 * Math.sin(t + k), h * RAD, .65 * Math.sin(t * .8 + k * 2));
    }
    renderer.setRenderTarget(target); renderer.render(world, camera);
    renderer.setRenderTarget(null); renderer.render(post, flat);
  }
  resize();

  return {
    resize() { resize(); render(); },
    lighter() { if (quality > .5) { quality *= .8; resize(); } },
    frame(dt, state) {
      speed = state.speed || 0;
      time.value += dt * (1 + Math.min(1.6, Math.abs(speed) / 90)); // kaydırdıkça salon coşar
      party.value = Math.min(1, Math.max(0, (state.yaw - 318) / 36));
      power.value = state.power; lit.value = state.lit;
      ({ yaw, dim, sway, lift, frozen } = state);
      render();
    }
  };
}
