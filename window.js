import * as T from './vendor/three/three.module.min.js';
import { mouse, hardware, keyboard, gallery } from './models.js';

import { studio, lightProduct, fabric } from './studio.js';

const motion = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.createElement('canvas');
const context = canvas.getContext('webgl2', { alpha:true, antialias:true });
if (context) start();

function glass(root) {
  const image = new T.TextureLoader().load('istanbul.webp');
  image.colorSpace = T.SRGBColorSpace;
  const view = new T.Mesh(new T.PlaneGeometry(2,2), new T.MeshBasicMaterial({map:image}));
  view.position.z=-1;
  root.add(view);
  const pane = new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,
    uniforms:{clock:{value:0}, aspect:{value:1}, photo:{value:image}, crop:{value:new T.Vector2()}},
    vertexShader:`
      varying vec2 coord;
      void main(){
        coord=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 coord;
      uniform float clock,aspect;
      uniform vec2 crop;
      uniform sampler2D photo;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      void main(){
        vec2 cell=coord*vec2(aspect,1.)*32.;
        float column=hash(vec2(floor(cell.x),1.));
        cell.y+=clock*step(.87,column)*(.25+column)*.56;
        vec2 id=floor(cell);
        float rnd=hash(id);
        vec2 pos=fract(cell)-.5+vec2(rnd-.5,hash(id+4.)-.5)*.61;
        pos.y*=.78;
        float size=.021+.104*pow(rnd,4.);
        float r=length(pos)/size;
        vec2 uv=(coord-.5)*crop+vec2(.5);
        vec3 tint=texture2D(photo,uv+pos*.38).rgb;
        float gleam=exp(-55.*dot(pos/size-vec2(-.28,.43),pos/size-vec2(-.28,.43)));
        float streak=smoothstep(.95,.995,cos((coord.y-.18*coord.x)*16.))*smoothstep(.8,.98,coord.y);
        gl_FragColor=vec4(tint*.65+gleam*.72+streak*.16, .78*(1.-smoothstep(.71,1.,r))+.18*streak);
        #include <colorspace_fragment>
      }`
  }));
  root.add(pane);
  return (p,x,time,aspect)=>{
    const w=Math.max(aspect,1.48)*1.04, h=Math.max(1,aspect/1.48)*1.04;
    view.scale.set(w,h,1);
    view.position.x=-(w-aspect)*.43-x*.03;
    pane.scale.set(aspect,1,1);
    pane.position.x=-x*.008;
    pane.material.uniforms.aspect.value=aspect;
    pane.material.uniforms.crop.value.set(aspect/w,1/h);
    pane.material.uniforms.clock.value=time;
  };
}

function start() {
  const renderer = new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const env = studio();
  fabric();
  const scenes = [glass,mouse,hardware,keyboard,gallery].map((build,index)=>{
    const section = document.querySelectorAll('main > section')[index];
    const stage = section.querySelector('.stage');
    const output = document.createElement('canvas');
    output.setAttribute('aria-hidden','true');
    stage.prepend(output);
    const scene = new T.Scene();
    const camera = new T.OrthographicCamera(-1,1,1,-1,.1,100);
    const root = new T.Group();
    scene.add(root);
    if (index >= 1 && index <= 3) lightProduct(scene,env);
    const key = new T.DirectionalLight(0xffeed7,3.6);
    key.position.set(-4,6,2);
    const rim = new T.DirectionalLight(0xffefdf,3.2);
    rim.position.set(2,3,-5);
    if (index===4) scene.add(key,rim,new T.HemisphereLight(0xfff8f0,0xbfb7ad,1.22));
    const update = build(root);
    return {section,stage,output,scene,camera,root,update,index,ctx:output.getContext('2d')};
  });
  const nav = [...document.querySelectorAll('nav a')];
  let pointer=0, x=0, last=0, elapsed=0;
  addEventListener('pointermove',e=>{ if(e.pointerType==='mouse') pointer=e.clientX/innerWidth-.5; });
  document.body.classList.toggle('interactive',!motion.matches);
  motion.addEventListener('change',()=>document.body.classList.toggle('interactive',!motion.matches));

  function draw(item,rect,p) {
    const {output,scene,camera,update,index,ctx}=item;
    const ratio=Math.min(devicePixelRatio,1.5,1920/rect.width);
    const width=Math.round(rect.width*ratio), height=Math.round(rect.height*ratio);
    if (!width || !height) return;
    // Static product frames stay on their own canvas until the view changes.
    const selection = index===2 ? document.querySelector('#hardware [aria-pressed=true]') : null;
    const spinning = selection && selection === selection.parentElement.firstElementChild && !motion.matches;
    const idle = index===1 || (index===2 && !spinning);
    if (idle && item.lastPart===selection && item.progress===p && Math.abs(item.pointer-x)<.004 &&
        output.width===width && output.height===height) return;
    item.lastPart=selection;
    item.progress=p;
    item.pointer=x;
    if (output.width!==width || output.height!==height) {
      output.width=width;
      output.height=height;
    }
    if (canvas.width!==width || canvas.height!==height) renderer.setSize(width,height,false);
    const aspect=width/height;
    const span=[2, Math.max(6.8,7.45/aspect), Math.max(8.75,10.55/aspect),Math.max(4.5,11.9/aspect),
      4*rect.height/document.querySelector('#archive img').offsetWidth][index];
    camera.left=-span*aspect/2;
    camera.right=-camera.left;
    camera.top=span/2;
    camera.bottom=-span/2;
    camera.updateProjectionMatrix();
    const angle=[0,.73,0,.89,0][index];
    const center=index===1 ? .62 : 0;
    camera.position.set(0,center+Math.sin(angle)*14,Math.cos(angle)*14);
    camera.lookAt(0,center,0);

    update(p,x,elapsed,aspect,camera);
    renderer.render(scene,camera);
    ctx.clearRect(0,0,width,height);
    ctx.drawImage(canvas,0,0);
  }

  function frame(now) {
    if (now-last<31 || document.hidden || document.querySelector('dialog').open) return;
    const dt=Math.min((now-last)/1000,.05);
    last=now;
    if (!motion.matches) elapsed+=dt;
    x=motion.matches ? 0 : T.MathUtils.damp(x,pointer,5,dt);
    for (const item of scenes) {
      const rect=item.stage.getBoundingClientRect();
      const box=item.section.getBoundingClientRect();
      const current=box.top<=innerHeight*.5 && box.bottom>innerHeight*.5;
      const link = nav[item.index];
      if (current && !link.hasAttribute('aria-current')) link.setAttribute('aria-current','location');
      if (!current) link.removeAttribute('aria-current');
      if (rect.bottom<=0 || rect.top>=innerHeight) continue;
      const p=motion.matches ? .55 : T.MathUtils.clamp(-box.top/Math.max(1,box.height-innerHeight),0,1);
      draw(item,rect,p);
    }
  }
  renderer.setAnimationLoop(frame);
}