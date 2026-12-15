import * as T from './vendor/three/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/three/RoundedBoxGeometry.js';

function material(color, metalness = .25, roughness = .46) {
  return new T.MeshStandardMaterial({ color, metalness, roughness });
}
const black = material(0x19181a);
const silver = material(0xb8b3a9, .74, .32);
const gold = material(0xc89152, .65);
const board = material(0x222522);
const red = material(0x992e21);
const shell = material(0x373534, .08, .6);
const cube = new T.BoxGeometry();
const grain = new Uint8Array(256 * 256);
crypto.getRandomValues(grain);
const texture = new T.DataTexture(grain,256,256,T.RedFormat);
texture.wrapS = texture.wrapT = T.RepeatWrapping;
texture.needsUpdate = true;
for (const finish of [shell,red,black]) {
  finish.bumpMap = texture;
  finish.bumpScale = .004;
}

function mesh(parent, geometry, finish, x, y, z) {
  const object = new T.Mesh(geometry, finish);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}
function box(parent, finish, x,y,z, w,h,d, radius = 0) {
  const shape = radius ? new RoundedBoxGeometry(w,h,d,3,radius) : cube;
  const object = mesh(parent, shape, finish, x,y,z);
  if (!radius) object.scale.set(w,h,d);
  return object;
}
function group(parent) {
  const part = new T.Group();
  parent.add(part);
  return part;
}

// A contoured shell with independent click panels and a recessed wheel.
export function mouse(root) {
  const body = group(root);
  function surface(start, end, left, right, finish, lift) {
    const points = [], faces = [], uv = [];
    const steps = 48;
    for (let j = 0; j <= steps; j++) {
      const t = Math.sin(T.MathUtils.lerp(Math.asin(start), Math.asin(end), j / steps));
      const width = 1.43 * Math.pow(Math.max(0,1 - t ** 4), .31)
        * (1 - .095 * Math.cos((t + .15) * 4.5));
      const height = 1.6 * Math.sqrt(Math.max(.001,1 - t*t)) * (1 + t * .31);
      for (let i = 0; i <= steps; i++) {
        const angle = T.MathUtils.lerp(left,right,i / steps);
        const arc = Math.cos(angle);
        const y = .34 + (arc >= 0 ? height * arc ** .59 : .32 * arc) + lift;
        uv.push(angle,t * 2);
        points.push(width * Math.sin(angle), y, t * 2.85);
        if (i && j) {
          const n = points.length / 3 - 1;
          faces.push(n-steps-2,n-1,n,n-steps-2,n,n-steps-1);
        }
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    finish.side = T.DoubleSide;
    mesh(body,geometry,finish,0,0,0);
  }
  surface(-1,1,-Math.PI,Math.PI,black,0);
  surface(-.119,1,-1.55,1.55,shell,.042);
  surface(-1,-.134,-1.48,-.014,shell,.056);
  surface(-1,-.134,.014,1.48,shell,.056);
  const wheel = group(body);
  wheel.position.set(0,1.53,-1.04);
  mesh(wheel,new T.CylinderGeometry(.425,.425,.31,48),black,0,0,0).rotation.z = Math.PI/2;
  for (let i=0; i<48; i++) {
    const a = i*Math.PI/24;
    box(wheel,shell,0,.425*Math.cos(a),.425*Math.sin(a),.29,.024,.028).rotation.x = a;
  }
  for (const z of [-.72,.05]) box(body,black,-1.36,1.01,z,.15,.21,.7,.07);
  const shadow = mesh(root,new T.PlaneGeometry(5,8),shadowMaterial(),0,0,0);
  shadow.rotation.x = -Math.PI/2;
  return (p,x) => {
    body.rotation.y = .58 + .6*p + x*.12;
    body.position.x = shadow.position.x = (p-.5)*1.65;
    shadow.rotation.z = body.rotation.y;
    wheel.rotation.x = p*3;
  };
}

function shadowMaterial() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d');
  const gradient = ctx.createRadialGradient(64,64,15,64,64,64);
  gradient.addColorStop(0,'#000');
  gradient.addColorStop(.55,'#000b');
  gradient.addColorStop(1,'#0000');
  ctx.fillStyle = gradient;
  ctx.fillRect(0,0,128,128);
  return new T.MeshBasicMaterial({ map:new T.CanvasTexture(canvas), transparent:true, depthWrite:false });
}

export function keyboard(root) {
  box(root,black,0,-.38,0,10.65,.63,2.52,.16);
  box(root,silver,0,-.08,0,10.56,.08,2.46,.04);
  box(root,black,0,-.035,0,10.42,.06,2.33,.03);
  const links = [...document.querySelectorAll('.keys a')];
  const caps = links.map((link,i) => {
    const cap = box(root,i===4 ? red : shell,(i-2)*2, .45,0,1.92,1,1.98,.14);
    const points = cap.geometry.attributes.position;
    for (let n=0; n<points.count; n++) {
      const k = 1 - .14 * (points.getY(n)+.5);
      points.setX(n,points.getX(n)*k);
      points.setZ(n,points.getZ(n)*k);
    }
    cap.geometry.computeVertexNormals();
    let down = false;
    const press = () => { down = true; setTimeout(()=>{ down=false; },155); };
    link.addEventListener('pointerdown',press);
    link.addEventListener('keydown',e=>{ if(e.key==='Enter') press(); });
    return () => {
      const active = link.matches(':hover,:focus-visible');
      cap.position.y += ((down ? .14 : active ? .57 : .45)-cap.position.y)*.5;
    };
  });
  return p => {
    root.rotation.x = (p-.5)*.23;
    caps.forEach(update=>update());
  };
}

export function gallery(root) {
  box(root,black,0,0,-.42,8,9,.5);
  box(root,silver,0,0,-.07,4.25,5.62,.22,.03);
  box(root,black,0,0,.03,4.21,5.58,.22,.03);
  for (const side of [-1,1]) {
    box(root,black,3.22*side,0,.14,.12,9,.7);
    box(root,gold,3.22*side,0,.51,.018,9,.02);
  }
  const wash = new T.PointLight(0xffdeb0, 6, 6);
  root.add(wash);
  return p => {
    wash.position.set(-2.8+p*5.6, 3.3, 1.4);
    root.rotation.y=(p-.5)*.17;
  };
}

function processor(root) {
  const pins = new T.InstancedMesh(new T.CylinderGeometry(.018,.018,.19,6),gold,400);
  for (let i=0; i<400; i++) {
    pins.setMatrixAt(i,new T.Matrix4().makeTranslation((i%20-9.5)*.19,(Math.floor(i/20)-9.5)*.19,0)
      .multiply(new T.Matrix4().makeRotationX(Math.PI/2)));
  }
  root.add(pins);
  box(root,board,0,0,.15,4,4,.13,.04);
  const lid = group(root);
  box(lid,silver,0,0,0,3.7,3.7,.24,.13);
  const canvas = document.createElement('canvas');
  canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#282426';
  ctx.font='bold 39px Arial';
  ctx.fillText('AMD',35,67);
  ctx.font='bold 108px Arial';
  ctx.fillText('RYZEN',65,290);
  ctx.font='24px monospace';
  ctx.fillText('AMD Ryzen 5 5600',38,432);
  const label = new T.MeshBasicMaterial({map:new T.CanvasTexture(canvas),transparent:true});
  mesh(lid,new T.PlaneGeometry(3.5,3.5),label,0,0,.125);
  return p => {
    lid.position.z=.34+p*1.8;
    pins.position.z=-p*.85;
  };
}

function memory(root) {
  const sticks = [-1,1].map(side=>{
    const stick=group(root);
    stick.position.y=side*.96;
    box(stick,board,0,0,0,7.4,1.52,.09);
    box(stick,gold,0,-.7,0,7.2,.15,.11);
    for (let i=0;i<9;i++) box(stick,black,(i-4)*.78,0,.11,.65,.92,.14,.04);
    const shield=group(stick);
    box(shield,shell,0,.14,0,7.48,1.4,.17,.05);
    for (let i=0;i<24;i++) box(shield,silver,(i-11.5)*.29,.16,.095,.04,1,.04).rotation.z=-.43;
    box(shield,red,0,.66,.1,7.2,.038,.03);
    return shield;
  });
  return p => sticks.forEach(shield=>{ shield.position.z=.29+p*1.5; });
}

function graphics(root) {
  const sink=group(root);
  const fans=group(root);
  box(root,board,0,0,0,7.7,2.65,.12,.06);
  box(root,gold,-1.21,-1.4,0,3.45,.19,.075);
  box(root,silver,-3.88,0,.46,.09,3.1,1.2);
  box(root,silver,0,0,.11,1.37,1.37,.1);
  box(root,black,0,0,.18,.95,.95,.065);
  for(let i=0;i<14;i++) {
    const x=(i-6.5)*.51;
    if(Math.abs(x)>.9) box(root,black,x,0,.13,.42,.84,.12,.025);
    for(const y of [-1,1]) box(root,silver,x,y,.14,.29,.12,.1);
  }
  const fins = new T.InstancedMesh(cube,silver,118);
  for(let i=0;i<118;i++) {
    fins.setMatrixAt(i,new T.Matrix4().makeScale(.018,2.42,.51).setPosition((i-58.5)*.064,0,0));
  }
  sink.add(fins);
  for(const y of [-1.04,1.04]) {
    mesh(sink,new T.CylinderGeometry(.07,.07,7.55,12),gold,0,y,.28).rotation.z=Math.PI/2;
  }
  box(fans,shell,0,0,0,7.98,2.68,.28,.135);
  const rotors=[];
  for(const x of [-2.61,0,2.61]) {
    mesh(fans,new T.CylinderGeometry(1.22,1.22,.06,64),black,x,0,.16).rotation.x=Math.PI/2;
    mesh(fans,new T.TorusGeometry(1.21,.033,8,64),silver,x,0,.22);
    const rotor=group(fans);
    rotor.position.set(x,0,.28);
    rotors.push(rotor);
    mesh(rotor,new T.CylinderGeometry(.35,.35,.18,40),shell,0,0,.04).rotation.x=Math.PI/2;
    const blade=new T.Shape();
    blade.moveTo(.28,0);
    blade.quadraticCurveTo(.76,-.35,1.14,-.08);
    blade.lineTo(1.08,.31);
    blade.quadraticCurveTo(.8,.08,.25,.16);
    const shape=new T.ExtrudeGeometry(blade,{depth:.032,bevelThickness:.012,bevelSize:.012,bevelSegments:2});
    for(let i=0;i<11;i++) {
      const wing=mesh(rotor,shape,shell,0,0,0);
      wing.rotation.order='ZXY';
      wing.rotation.z=i*Math.PI*2/11;
      wing.rotation.x=.28;
    }
  }
  return (p,time)=>{
    fans.position.z=1.07+2.7*p;
    sink.position.z=.5+1.15*p;
    for(const rotor of rotors) rotor.rotation.z=time*.65+p*2;
  };
}

export function hardware(root) {
  const buttons=[...document.querySelectorAll('#hardware .parts button')];
  const parts=[graphics,processor,memory].map((build,index)=>{
    const model=group(root);
    const update=build(model);

    return {model,update};
  });
  return (p,x,time)=>{
    parts.forEach(({model,update},index)=>{
      model.visible=buttons[index].getAttribute('aria-pressed')==='true';
      if (!model.visible) return;
      const spread=.30+.70*p;
      model.rotation.set(-.64-p*.29,.28+x*.24,.17);
      model.position.y=index===0 ? -.62-p*.95 : -.42;
      update(spread,time);
    });
  };
}
