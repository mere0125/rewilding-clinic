import * as T from './prototype/vendor/three.module.js';
import { roomNotebook, projectDiary } from './tabletop-diary.mjs';

const diaries = {
  '08': {desk:'#825e43', light:0xffd7a4, turn:-.073, home:true},
  '15': {desk:'#435851', light:0xcbe6eb, turn:-.035},
  '21': {desk:'#58645c', light:0xedebd0, turn:.041},
  '22': {desk:'#79533e', light:0xffc695, turn:.073, home:true},
};

const mat=(color,roughness=.74,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
function map(color,wood=false){
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=384;
  const ctx=canvas.getContext('2d');
  let seed=831;
  const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  ctx.fillStyle=color;ctx.fillRect(0,0,384,384);
  for(let i=0;i<5700;i++){
    ctx.fillStyle=i%3?'#39292126':'#f5e5c52c';
    ctx.globalAlpha=.18+random()*.54;
    ctx.fillRect(random()*384,random()*384,wood?2+random()*58:1+random()*4,.5+random()*.9);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  return texture;
}
function mesh(parent,geometry,material,at){
  const object=new T.Mesh(geometry,material);
  object.position.set(...at);object.castShadow=true;object.receiveShadow=true;
  parent.add(object);return object;
}
function box(parent,size,material,at,angle=0){
  const object=mesh(parent,new T.BoxGeometry(...size),material,at);
  object.rotation.y=angle;return object;
}

function traces(scene,id){
  const brass=mat(0xaa8d61,.36,.67);
  const ink=mat(0x2a3b34,.38,.37);
  const paper=mat(0xe1d1ab,.91);
  const pen=new T.Group();
  pen.position.set(.349,.086,.053);pen.rotation.y=1.67;scene.add(pen);
  for(const [x,length,r1,r2,finish] of [[0,.123,.008,.007,ink],[-.061,.005,.0084,.0084,brass],[.053,.006,.0086,.0086,brass],[.077,.033,.002,.007,brass]]){
    mesh(pen,new T.CylinderGeometry(r1,r2,length,18),finish,[x,0,0]).rotation.z=-Math.PI/2;
  }
  box(pen,[.044,.002,.004],brass,[-.034,.009,0],-.15);
  if(id==='15'){
    const cuff=new T.Group();
    cuff.position.set(-.364,.076,-.07);cuff.rotation.y=.28;scene.add(cuff);
    const textile=mat(0xffffff,.94);textile.map=map('#65786d');
    box(cuff,[.083,.019,.146],textile,[0,0,0]);
    for(const [x,color] of [[-.022,0x6ca791],[.022,0xb5825a]]){
      mesh(cuff,new T.CylinderGeometry(.003,.003,.131,12),mat(color),[x,.012,-.003]).rotation.x=Math.PI/2;
      box(cuff,[.022,.014,.020],brass,[x,.008,-.072]);
    }
  } else if(id==='22'){
    for(const [i,mark] of ['♥','♣','♦'].entries()){
      const texture=map('#e9dfc8');
      const ctx=texture.image.getContext('2d');
      ctx.globalAlpha=1;ctx.fillStyle=i===1?'#2b3933':'#934b3f';ctx.font='126px Georgia';
      ctx.fillText(mark,133,230);
      const face=mat(0xffffff,.85);face.map=texture;
      box(scene,[.066,.002,.099],[paper,paper,face,paper,paper,paper],
        [-.371+i*.023,.074+i*.003,.097],-.19+i*.33);
    }
  } else {
    const note=new T.Group();
    note.position.set(-.359,.073,-.123);note.rotation.y=.42;scene.add(note);
    box(note,[.115,.002,.076],paper,[0,0,0]);
    const eyelet=mesh(note,new T.TorusGeometry(.012,.0018,6,18),brass,[-.028,.004,-.029]);
    eyelet.rotation.x=Math.PI/2;eyelet.scale.y=.55;
    if(id==='21')for(const x of [-.025,-.005,.015])box(note,[.007,.0007,.037],ink,[x,.002,.012]);
  }
}

function build(id){
  const setup=diaries[id];
  const scene=new T.Scene();
  scene.background=new T.Color(0x201c17);
  const table=mat(0xffffff,.75);
  table.map=map(setup.desk,setup.home);
  box(scene,[1.55,.069,1.12],table,[0,.034,0]);
  const book=roomNotebook(T);
  book.position.set(0,.069,0);book.rotation.y=setup.turn;scene.add(book);
  const sheet=mat(0xffffff,.95);sheet.map=map(id==='15'?'#ede5d4':'#f1e5c9');
  for(const side of [-1,1]) box(book,[.285,.002,.348],sheet,[side*.147,.023,0]);
  const thread=mat(0xbaaa87,.88);
  for(const z of [-.123,-.061,0,.061,.123]){
    const loop=mesh(book,new T.TorusGeometry(.0025,.00042,5,14),thread,[0,.0255,z]);
    loop.rotation.x=Math.PI/2;loop.scale.y=.54;
  }
  traces(scene,id);
  const plane=new T.PlaneGeometry(.285,.348,18,10);
  plane.rotateX(-Math.PI/2);plane.translate(.148,0,0);
  const base=plane.attributes.position.array.slice();
  const folded=sheet.clone();folded.side=T.DoubleSide;
  const leaf=mesh(book,plane,folded,[0,.0265,0]);
  const ambient=new T.HemisphereLight(0xccdad2,0x4b4135,.60);
  const key=new T.DirectionalLight(setup.light,1.67);
  key.position.set(-.52,1.22,-.47);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-.63,right:.63,top:.59,bottom:-.59,near:.12,far:3});
  key.shadow.normalBias=.0012;
  scene.add(ambient,key,key.target);
  function curl(t){
    const lift=(1-T.MathUtils.smoothstep(t,0,1))**1.43;
    leaf.visible=lift>.002;
    const pos=plane.attributes.position;
    for(let i=0;i<pos.count;i++){
      const x=base[i*3],z=base[i*3+2];
      pos.setXYZ(i,x*Math.cos(lift*.96),.001+x*Math.sin(lift*.96)+lift*.034*Math.sin(x/.29*Math.PI)*(1+z),z);
    }
    pos.needsUpdate=true;
    plane.computeVertexNormals();
  }
  return {scene,book,curl};
}

function dispose(scene){
  const assets=new Set();
  scene.traverse(node=>{
    if(node.geometry)assets.add(node.geometry);
    if(node.shadow?.map)assets.add(node.shadow.map);
    for(const value of [node.material??[]].flat()){
      assets.add(value);
      if(value.map)assets.add(value.map);
    }
  });
  assets.forEach(item=>item.dispose());
}

class ClinicJournal extends HTMLElement{
  connectedCallback(){
    const view=this.closest('.folio-diary');
    const id=view?.className.match(/at-(\d+)/)?.[1];
    if(!diaries[id]||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    requestAnimationFrame(()=>{
      if(!view?.isConnected || view.clientWidth<730 || view.clientWidth/view.clientHeight<1.26)return;
      let renderer,kit,observer,frame,stopped=false;
      const stop=()=>{
        if(stopped)return;
        stopped=true;cancelAnimationFrame(frame);observer?.disconnect();
        if(kit)dispose(kit.scene);
        renderer?.dispose();
        renderer?.domElement.remove();
      };
      try{
        renderer=new T.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;
        renderer.toneMappingExposure=.95;
        renderer.shadowMap.enabled=true;
        renderer.shadowMap.type=T.PCFSoftShadowMap;
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1,1.25));
        renderer.domElement.setAttribute('aria-hidden','true');
        kit=build(id);
        const camera=new T.PerspectiveCamera(31,1,.018,6);
        camera.up.set(0,0,-1);
        let begun,width,height;
        const redraw=(now)=>{
          if(stopped||!view.isConnected||view.inert)return;
          const w=view.clientWidth,h=view.clientHeight;
          if(!w||!h)return;
          if(w!==width||h!==height){width=w;height=h;renderer.setSize(w,h,false);}
          const elapsed=begun===undefined?0:now-begun;
          const f=T.MathUtils.smootherstep(elapsed,0,1410);
          const eye=Math.max(.805,1.245/(w/h));
          camera.position.set(.042-.027*f,eye+.055*(1-f),.109-.030*f);
          camera.aspect=w/h;camera.lookAt(0,.090,0);
          camera.updateProjectionMatrix();camera.updateMatrixWorld();
          kit.curl(elapsed/790);
          renderer.render(kit.scene,camera);
          begun??=performance.now();
          projectDiary(T,kit.book,camera,view,w,h);
          view.style.setProperty('--journal-ink',String(T.MathUtils.smoothstep(elapsed,350,830)));
          if(elapsed<1490)frame=requestAnimationFrame(redraw);
        };
        this.append(renderer.domElement);redraw(performance.now());
        view.classList.add('journal-projected');
        this.dataset.render='ready';this.release=stop;
        observer=new ResizeObserver(()=>{
          if(view.clientWidth<730||view.clientWidth/view.clientHeight<1.26){
            stop();view.classList.remove('journal-projected');return;
          }
          cancelAnimationFrame(frame);redraw(performance.now());
        });
        observer.observe(view);
        renderer.domElement.addEventListener('webglcontextlost',()=>{
          stop();view.classList.remove('journal-projected');
        },{once:true});
      }catch{
        stop();view.classList.remove('journal-projected');
      }
    });
  }
  disconnectedCallback(){this.release?.();}
}
if(!customElements.get('clinic-journal'))customElements.define('clinic-journal',ClinicJournal);
