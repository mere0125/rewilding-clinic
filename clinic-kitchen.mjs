import * as T from './prototype/vendor/three.module.js';
import {installNeighborhoodInteriors} from './prototype/neighborhood-interiors.js?v=2';
import {buildInteriorReflections} from './prototype/atmosphere.js';

function buildPantry(scene) {
  const parent=new T.Group();
  const unit=new T.BoxGeometry();
  const mat=(color,roughness,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
  const silver=mat(0xa5a99d,.28,.72);
  const iron=mat(0x293530,.45,.22);
  const wood=mat(0x835436,.64);
  const deepWood=mat(0x463021,.73);
  const soil=mat(0x403324,.89);
  const lamp=new T.MeshStandardMaterial({color:0xecd3a2,emissive:0xffbb76,emissiveIntensity:1.3});
  const y=new T.Vector3(0,1,0);
  let seed=941305;
  const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function canvasTexture(width,height,paint) {
    const canvas=document.createElement('canvas');
    canvas.width=width;
    canvas.height=height;
    const ctx=canvas.getContext('2d');
    paint(ctx,width,height);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }
  function box(material,size,position,angle=0) {
    const mesh=new T.Mesh(unit,material);
    mesh.position.set(...position);
    mesh.scale.set(...size);
    mesh.rotation.y=angle;
    mesh.receiveShadow=true;
    mesh.castShadow=!material.transparent;
    parent.add(mesh);
    return mesh;
  }
  function rod(material,from,to,radius) {
    const start=new T.Vector3(...from), end=new T.Vector3(...to), direction=end.clone().sub(start);
    const mesh=new T.Mesh(new T.CylinderGeometry(radius,radius,direction.length(),9),material);
    mesh.position.copy(start).lerp(end,.5);
    mesh.quaternion.setFromUnitVectors(y,direction.normalize());
    parent.add(mesh);
    return mesh;
  }
  function sign(lines,x,y,z,width,height,options={}) {
    const map=canvasTexture(384,Math.max(88,Math.round(384*height/width)),(ctx,w,h)=>{
      ctx.fillStyle=options.bg||'#d5c5a5';
      ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#252d26';
      ctx.font=`600 ${Math.round(h*.28)}px sans-serif`;
      ctx.textBaseline='middle';
      lines.forEach((line,i)=>ctx.fillText(line,w*.055,h*(.31+i*.34),w*.87));
    });
    const mesh=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map,toneMapped:true}));
    mesh.position.set(x,y,z);
    mesh.rotation.y=options.yaw||0;
    parent.add(mesh);
    return mesh;
  }
  const pantry=installNeighborhoodInteriors(T,{parent,box,rod,sign,lamp,silver,iron,wood,soil,deepWood,canvasTexture,random});
  const finished=parent.getObjectByName('Finished bread on the serving table');
  pantry.update({mode:'kitchen',dough:'ready'},1);
  finished.position.x=.44;
  finished.visible=true;
  finished.position.set(.44,.013,-.072);
  surfaceBreadCrust(finished,canvasTexture,random);

  // The rough brick absorbs the shelf light. Warm highlights on its edges
  // come from the same fixtures that light the fermenting jars.
  const brickMap=canvasTexture(640,512,(ctx,w,h)=>{
    ctx.fillStyle='#544135';
    ctx.fillRect(0,0,w,h);
    for(let j=0;j<22;j++) {
      for(let i=-1;i<12;i++) {
        const px=i*57+(j%2)*28.5, py=j*24, tint=Math.round(15+random()*30);
        ctx.fillStyle=`rgb(${tint+62},${tint+30},${tint+19})`;
        ctx.fillRect(px,py,54,21);
        ctx.fillStyle='#caa57e26';
        ctx.fillRect(px+1,py+1,51,1);
        for(let k=0;k<21;k++){
          ctx.fillStyle=k%2?'#100b0740':'#d0a57a39';
          ctx.fillRect(px+random()*53,py+random()*20,random()*3+.4,.9);
        }
      }
    }
  });
  const brick=new T.MeshStandardMaterial({map:brickMap,bumpMap:brickMap,bumpScale:.016,color:0xf5dbcc,roughness:.87});
  box(brick,[7.4,3.6,.16],[0,1.75,-10.93]);
  box(brick,[3.55,3.6,.16],[-2.09,1.76,-9.42],Math.PI/2);
  box(mat(0x313a30,.80),[7.5,.17,4.4],[0,-.03,-9.0]);
  box(mat(0x354038,.79),[7.5,.18,4.5],[0,3.29,-9.0]);
  const air=new T.HemisphereLight(0xd1e0cd,0x48372f,1.02);
  const soft=new T.PointLight(0xffd2a1,4.8,4,2);
  soft.position.set(.23,1.85,-8.02);
  const bowlLight=new T.PointLight(0xffc78b,3.7,1.6,2);
  bowlLight.position.set(.44,1.43,-8.9);
  scene.add(parent,air,soft,bowlLight);

  // This pass-through has a tambour door. Each slat follows the same fixed
  // guides: up the jamb, around the head radius and back under the hood.
  const enamelGrain=canvasTexture(300,300,(context,width,height)=>{
    context.fillStyle='#939c8c';
    context.fillRect(0,0,width,height);
    for(let i=0;i<13000;i++){
      context.fillStyle=i%3===0?'#d7d0b55b':'#46544a35';
      context.fillRect(random()*width,random()*height,.3+random()*1.2,.4+random()*1.35);
    }
    for(let i=0;i<80;i++){
      const x=random()*width,y=random()*height;
      context.fillStyle=i%4===0?'#ddd7b558':'#576b5c38';
      context.fillRect(x,y,1,4+random()*16);
    }
  });
  const enamel=new T.MeshStandardMaterial({
    color:0x5e7569, roughness:.59, metalness:.16,
    map:enamelGrain, bumpMap:enamelGrain, bumpScale:.0065,
  });
  const patina=mat(0x725943,.48,.54);
  const nickel=mat(0xafa492,.33,.71);
  const dark=mat(0x242f2a,.84);
  const porcelain=mat(0x8e8777,.56);
  const ivoryGrout=mat(0x736e61,.88);
  const opening={left:.541,right:1.766,center:1.1535,floor:1.001,head:1.510,front:-8.578,radius:.105};
  const back=-9.53, mid=(back+opening.front)/2;
  const depth=opening.front-back;
  const doorWidth=opening.right-opening.left;
  box(enamel,[doorWidth+.135,.112,depth+.075],[opening.center,opening.head+.131,mid-.014]);
  box(patina,[doorWidth+.16,.023,.056],[opening.center,opening.head+.138,opening.front+.026]);
  box(dark,[doorWidth+.072,.397,.042],[opening.center,1.254,back]);
  box(ivoryGrout,[doorWidth-.092,.30,.015],[opening.center,1.161,back+.024]);
  const tileWidth=(doorWidth-.102)/7;
  const tileHeight=.091;
  for(let row=0;row<3;row++){
    for(let col=0;col<7;col++){
      box(porcelain,[tileWidth-.005,tileHeight-.003,.014],[
        opening.left+.058+(col+.5)*tileWidth,
        1.161+(row-1)*tileHeight,
        back+.034,
      ]);
    }
  }
  for (const post of [opening.left-.035,opening.right+.035]) {
    box(enamel,[.078,.597,depth],[post,1.296,mid-.018]);
    box(dark,[.022,.518,.052],[post+(post<opening.center?.041:-.041),1.258,opening.front+.008]);
    box(patina,[.035,.565,.043],[post,1.283,opening.front+.026]);
    for(const h of [1.041,1.47,1.525]){
      const rivet=new T.Mesh(new T.CylinderGeometry(.006,.006,.006,10),nickel);
      rivet.rotation.x=Math.PI/2;
      rivet.position.set(post,h,opening.front+.051);
      parent.add(rivet);
    }
  }
  const hatchSide=opening.left-.075;
  for(const height of [1.043,1.525]){
    rod(patina,[hatchSide,height,back+.028],[hatchSide,height,opening.front-.006],.008);
  }
  for(const z of [back+.039,opening.front-.033]){
    rod(patina,[hatchSide,1.045,z],[hatchSide,1.520,z],.008);
  }
  box(dark,[.015,.21,.30],[hatchSide-.010,1.233,mid+.1]);
  box(enamel,[.011,.19,.28],[hatchSide-.021,1.233,mid+.1]);
  const vents=new T.InstancedMesh(new T.BoxGeometry(.006,.008,.235),dark,7);
  const vent=new T.Object3D();
  for(let i=0;i<vents.count;i++){
    vent.position.set(hatchSide-.027,1.169+i*.021,mid+.1);
    vent.updateMatrix();vents.setMatrixAt(i,vent.matrix);
  }
  parent.add(vents);
  const elbow=new T.CatmullRomCurve3([
    [hatchSide-.023,1.47,back+.23],
    [hatchSide-.043,1.57,back+.23],
    [hatchSide-.063,1.647,back+.23],
    [hatchSide+.166,1.681,back+.23],
  ].map(v=>new T.Vector3(...v)));
  const supply=new T.Mesh(new T.TubeGeometry(elbow,28,.012,10,false),patina);
  supply.castShadow=true;
  parent.add(supply);
  const terminalZ=back+.23;
  box(dark,[.017,.069,.064],[hatchSide-.008,1.446,terminalZ]);
  box(patina,[.026,.056,.051],[hatchSide-.020,1.445,terminalZ]);
  for (const h of [1.458,1.469]){
    const collar=new T.Mesh(new T.CylinderGeometry(.016,.016,.007,12),nickel);
    collar.position.set(hatchSide-.023,h,terminalZ);
    parent.add(collar);
  }
  const tray = new T.Group();
  tray.name='Warming tray on the hatch rails';
  parent.add(tray);
  const trayBed = box(silver,[1.03,.012,.680],[opening.center,.997,-9.016]);
  const trayGasket = box(dark,[1.024,.005,.674],[opening.center,.991,-9.016]);
  const trayHandle = box(nickel,[.336,.011,.026],[opening.center,1.002,-8.675]);
  const runningSides=[-.505,.505].map(offset => box(patina,[.019,.015,.66],[opening.center+offset,1.004,-9.016]));
  const trayLip = box(nickel,[1.034,.025,.018],[opening.center,1.005,-8.681]);
  tray.add(trayBed,trayGasket,trayHandle,trayLip,...runningSides);
  for (const x of [opening.left+.085,opening.right-.084]) {
    box(dark,[.064,.012,.824],[x,.994,-9.013]);
    box(patina,[.044,.005,.804],[x,1.003,-9.013]);
    for (let i=0;i<4;i++){
      const z=-9.327+i*.187;
      const roller=new T.Mesh(new T.CylinderGeometry(.010,.010,.031,12),nickel);
      roller.rotation.z=Math.PI/2;
      roller.position.set(x,1.003,z);
      parent.add(roller);
    }
  }
  const slats=Array.from({length:17},(_,index)=>{
    const blade=box(index%3===0?patina:enamel,[doorWidth-.006,.028,.021],[opening.center,0,0]);
    // The light edge is on the face of the slat, so it turns with it.
    const lip=new T.Mesh(unit,nickel);
    lip.position.set(0,-.46,.60);
    lip.scale.set(.997,.086,.22);
    blade.add(lip);
    return blade;
  });
  const servingLamp=new T.PointLight(0xffb477,.25,1.67,2);
  servingLamp.position.set(1.113,1.448,-8.91);
  scene.add(servingLamp);
  box(dark,[doorWidth-.092,.033,.065],[opening.center,1.605,-8.914]);
  box(lamp,[doorWidth-.16,.009,.018],[opening.center,1.586,-8.914]);
  const bar=box(nickel,[.188,.012,.02],[opening.center,0,0]);
  const barMounts=[-.071,.071].map(offset=>box(dark,[.013,.026,.057],[opening.center+offset,0,0]));
  const travel=opening.head-opening.floor;

  const slatHeight=.0297;
  function guideAt(distance,part,extraZ=0){
    const t=Math.max(0,distance-travel);
    const arc=opening.radius*Math.PI*.5;
    const angle=Math.min(Math.PI/2,t/opening.radius);
    part.position.y=distance<travel?opening.floor+distance:opening.head+Math.sin(angle)*opening.radius;
    part.position.z=opening.front+extraZ-(opening.radius*(1-Math.cos(angle))+Math.max(0,t-arc));
    part.rotation.x=-angle;
  }

  // The ceramic feed measure and the jar share a small dedicated bench.
  const cupBody=mat(0xadbcac,.34);
  const cupInside=mat(0xe0d8be,.40);
  const cup=new T.Mesh(new T.LatheGeometry([
    [0,.002],[.040,.002],[.047,.011],[.056,.076],[.058,.081],
    [.054,.082],[.050,.075],[.042,.015],[0,.012],
  ].map(([r,h])=>new T.Vector2(r,h)),48),cupBody);
  cup.position.set(-.878,.994,-8.80);
  cup.castShadow=cup.receiveShadow=true;
  parent.add(cup);
  const flour=new T.Mesh(new T.CircleGeometry(.044,38),cupInside);
  flour.rotation.x=-Math.PI/2;
  flour.position.set(-.878,1.056,-8.80);
  parent.add(flour);
  const flourDust=new T.InstancedMesh(new T.DodecahedronGeometry(.0023,0),cupInside,132);
  const sample=new T.Object3D();
  for(let i=0;i<flourDust.count;i++){
    const a=random()*Math.PI*2;
    const radius=Math.sqrt(random());
    sample.position.set(-.18+Math.cos(a)*radius*.195,.992+random()*.002,-8.88+Math.sin(a)*radius*.124);
    sample.rotation.set(random()*6,random()*6,0);
    sample.scale.setScalar(.22+.72*random());
    sample.updateMatrix();
    flourDust.setMatrixAt(i,sample.matrix);
  }
  flourDust.receiveShadow=true;
  parent.add(flourDust);
  const culture = fermentationJar(parent,canvasTexture,random,iron);

  return elapsed=>{
    const door=T.MathUtils.smootherstep(elapsed,3.6,6.28)*.545;
    for(let i=0;i<slats.length;i++) guideAt(.018+i*slatHeight+door,slats[i]);
    guideAt(.045+door,bar,.044);
    for(const mount of barMounts) guideAt(.045+door,mount,.021);
    const plated = T.MathUtils.smootherstep(elapsed,5.70,7.07)*.147;
    tray.position.z = plated;
    finished.position.z = -.072 + plated;
    soft.intensity=4.4;
    bowlLight.intensity=1.8;
    servingLamp.intensity=.61+T.MathUtils.smootherstep(elapsed,3.1,6.6)*3.7;
    culture(elapsed);
  };
}

function fermentationJar(parent, texture, random, iron) {
  const jar=parent.children.find(item=>item.isGroup && item.position.distanceTo(new T.Vector3(-.65,1.010,-9.004))<.002);
  if(!jar)return ()=>{};
  const vessel=jar.children.find(item=>item.geometry?.type==='LatheGeometry');
  const body=jar.children.find(item=>item.geometry?.parameters?.height===1);
  const lip=jar.children.find(item=>item.geometry?.parameters?.height===.0024);
  if(!vessel||!body||!lip)return ()=>{};
  const top=lip.position.y;
  const fill=body.scale.y;
  const glass=new T.MeshPhysicalMaterial({
    color:0xdce3d3, roughness:.10, metalness:.01, clearcoat:1,
    clearcoatRoughness:.079, transparent:true, opacity:.21, depthWrite:false, side:T.DoubleSide,
  });
  vessel.material=glass;
  vessel.renderOrder=5;

  const halo=texture(80,80,(ctx,w,h)=>{
    ctx.fillStyle='#0000';ctx.clearRect(0,0,w,h);
    const shade=ctx.createRadialGradient(w*.54,h*.52,4,w*.5,h*.5,w*.48);
    shade.addColorStop(0,'#6942199a');shade.addColorStop(.57,'#61451c4d');
    shade.addColorStop(.77,'#af7c4451');shade.addColorStop(1,'#ae824e00');
    ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);
    ctx.lineWidth=2.7;ctx.strokeStyle='#fff1c898';
    ctx.beginPath();ctx.ellipse(w*.5,h*.5,w*.306,h*.268,.2,Math.PI*.93,Math.PI*1.61);ctx.stroke();
  });
  const pore=new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,opacity:.88,toneMapped:true});
  const particle=new T.PlaneGeometry(.016,.017);
  const bubbles=[];
  for(let i=0;i<52;i++){
    const angle=(random()-.5)*3.9, offset=random();
    const spot=new T.Mesh(particle,pore);
    spot.renderOrder=4;
    spot.rotation.y=angle;
    spot.position.set(Math.sin(angle)*.1004,0,Math.cos(angle)*.1004);
    jar.add(spot);
    bubbles.push({spot,offset,pace:.035+random()*.065,width:.20+Math.pow(random(),1.6)*.79});
  }
  const glaze=new T.MeshPhysicalMaterial({
    color:0xdac28e,roughness:.52,clearcoat:.26,
    clearcoatRoughness:.47,metalness:0
  });
  const grain=new T.InstancedMesh(new T.SphereGeometry(.006,8,6),glaze,110);
  const fleck=new T.Object3D();
  for(let i=0;i<grain.count;i++){
    const rotation=random()*Math.PI*2;
    const radius=.097*Math.sqrt(random());
    fleck.position.set(Math.cos(rotation)*radius,.0003+random()*.0006,Math.sin(rotation)*radius);
    const scale=.32+Math.pow(random(),2)*.67;
    fleck.scale.set(scale,scale*.31,scale*.88);
    fleck.updateMatrix();
    grain.setMatrixAt(i,fleck.matrix);
  }
  grain.instanceMatrix.needsUpdate=true;
  grain.position.y=top;
  jar.add(grain);

  const strip=texture(96,256,(ctx,w,h)=>{
    const glare=ctx.createLinearGradient(0,0,w,0);
    glare.addColorStop(0,'#fff0');glare.addColorStop(.32,'#fff1ce38');
    glare.addColorStop(.46,'#fff2c88c');glare.addColorStop(.51,'#fff9edb8');
    glare.addColorStop(.55,'#fff7dc5c');glare.addColorStop(1,'#fff0');
    ctx.fillStyle=glare;ctx.fillRect(0,0,w,h);
    ctx.globalCompositeOperation='destination-in';
    const fade=ctx.createLinearGradient(0,0,0,h);
    fade.addColorStop(0,'#fff0');fade.addColorStop(.13,'#fffc');fade.addColorStop(.84,'#fffa');fade.addColorStop(1,'#fff0');
    ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
  });
  const glint=new T.MeshBasicMaterial({map:strip,transparent:true,depthWrite:false,side:T.DoubleSide,opacity:.65,toneMapped:true});
  for(const [angle,span] of [[-.42,.22],[.83,.13]]){
    const mesh=new T.Mesh(new T.CylinderGeometry(.1065,.1065,.246,14,1,true,angle,span),glint);
    mesh.position.y=.140;
    mesh.renderOrder=6;
    jar.add(mesh);
  }
  const gauge=new T.Group();
  gauge.name='Etched fermentation rise marks on glass';
  gauge.rotation.y=-.29;
  const tickGeometry=new T.BoxGeometry(1,1,1);
  for(let index=0;index<10;index++){
    const mark=new T.Mesh(tickGeometry,iron);
    const width=index%5===0?.027:.011;
    mark.position.set(.009+width*.5,.055+index*.013,.104-index%5*.00013);
    mark.scale.set(width,.00105,.00045);
    gauge.add(mark);
  }
  jar.add(gauge);
  return elapsed=>{
    // A few millimetres of rise, projected across Lin’s time asleep.
    const grow=T.MathUtils.smoothstep(elapsed,.33,4.90)*.009;
    body.scale.y=fill+grow;
    body.position.y=.019+(fill+grow)*.5;
    lip.position.y=top+grow;
    grain.position.y=lip.position.y+.0013;
    for(const {spot,offset,pace,width} of bubbles){
      const lap=(offset+elapsed*pace)%1;
      spot.position.y=.028+lap*(fill+grow-.012);
      const shape=width*(.26+.74*Math.sin(lap*Math.PI));
      spot.scale.set(shape*(1+.12*Math.sin(elapsed+offset)),shape*.84,1);
    }
    glint.opacity=.69+.035*Math.sin(elapsed*.72);
  };
}

function surfaceBreadCrust(tray, texture, random){
  const bread=tray.children.find(item=>item.geometry?.type==='SphereGeometry' && Math.abs(item.position.x-.47)<.001);
  if(!bread)return;
  const crust=texture(640,512,(ctx,w,h)=>{
    ctx.fillStyle='#935119';ctx.fillRect(0,0,w,h);
    for(let i=0;i<640;i++){
      const x=random()*w,y=random()*h,r=9+random()*53;
      const brown=ctx.createRadialGradient(x,y,2,x,y,r);
      brown.addColorStop(0, i%5<2?'#40220f74':i%5===2?'#ecb97198':'#c4782d93');
      brown.addColorStop(1,'#73412000');
      ctx.fillStyle=brown;ctx.fillRect(x-r,y-r,r*2,r*2);
    }
    for(let i=0;i<3400;i++){
      const x=random()*w,y=random()*h,r=.28+Math.pow(random(),3)*4.8;
      ctx.fillStyle=i%3===0?'#4f261553':i%3===1?'#e9b47580':'#9e673ca0';
      ctx.beginPath();ctx.ellipse(x,y,r,r*(.34+random()*.52),random()*6.3,0,6.3);ctx.fill();
      if(i%9===0){
        ctx.lineWidth=.64;ctx.strokeStyle='#f9cb8e95';
        ctx.beginPath();ctx.ellipse(x-.3,y-.2,r+.21,r*.7,.45,2.8,5.1);ctx.stroke();
      }
    }
  });
  const scored=new T.SphereGeometry(1,102,62);
  const vertices=scored.getAttribute('position');
  const colors=new Float32Array(vertices.count*3);
  for(let i=0;i<vertices.count;i++){
    const a=vertices.getX(i),b=vertices.getY(i),c=vertices.getZ(i);
    const irregular=1+.026*Math.sin(9*a+18*c)+.018*Math.sin(18*a+14*b+11*c);
    const x=a*.239*irregular,z=c*.115*irregular;
    const feather=T.MathUtils.smoothstep(b,.14,.66);
    const length=(1-T.MathUtils.smoothstep(Math.abs(z),.044,.079))*feather;
    let groove=0,edge=0;
    for(const offset of [-.105,.006,.113]){
      const line=(x-offset-.55*z+.015*Math.sin(29*z))*114;
      groove+=Math.exp(-line*line)*length;
      edge+=Math.exp(-Math.pow(line-1.36,2))*length;
    }
    const bake=Math.max(-.045,b*.091)*irregular-.009*groove+.006*edge;
    vertices.setXYZ(i,x,bake,z);
    colors.set([1+.133*edge-.45*groove,1+.122*edge-.53*groove,1+.097*edge-.58*groove],i*3);
  }
  scored.setAttribute('color',new T.BufferAttribute(colors,3));
  scored.computeVertexNormals();
  bread.geometry.dispose();
  bread.geometry=scored;
  bread.material=new T.MeshStandardMaterial({color:0xd8be9f,map:crust,bumpMap:crust,bumpScale:.008,roughness:.79,vertexColors:true});
  const cream=tray.children.filter(item=> Array.isArray(item.material) && item.geometry?.type==='ExtrudeGeometry');
  const crumbCache = new Map();
  for(const slice of cream){
    const [front,back]=slice.material;
    if(!crumbCache.has(front)){
      const crumb=front.clone();crumb.bumpMap=crumb.map;crumb.bumpScale=.010;
      crumb.color.setHex(0xe8dcc4);crumbCache.set(front,crumb);
    }
    slice.material=[crumbCache.get(front),back];
  }
}

function freeScene(scene) {
  const resources=new Set([scene.environment]);
  scene.traverse(o=>{
    if(o.geometry) resources.add(o.geometry);
    if(o.shadow?.map) resources.add(o.shadow.map);
    if(!o.material) return;
    for(const material of Array.isArray(o.material)?o.material:[o.material]){
      resources.add(material);
      for(const value of Object.values(material)) if(value?.isTexture) resources.add(value);
    }
  });
  for(const resource of resources) resource?.dispose();
}

const benchTrack = new T.CubicBezierCurve3(
  new T.Vector3(-.79,1.46,-8.18),
  new T.Vector3(-.35,1.60,-7.83),
  new T.Vector3(.56,1.57,-7.67),
  new T.Vector3(1.475,1.44,-7.86),
);
const benchSight = new T.CubicBezierCurve3(
  new T.Vector3(-.60,1.233,-9.04),
  new T.Vector3(-.14,1.24,-9.17),
  new T.Vector3(.65,1.28,-9.09),
  new T.Vector3(1.088,1.195,-8.975),
);

class ClinicKitchen extends HTMLElement {
  connectedCallback() {
    if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.dataset.render='loading';
    this.pending=requestAnimationFrame(()=>this.open());
  }

  open() {
    if(!this.isConnected) return;
    try {
      const scene=new T.Scene();
      const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
      const canvas=renderer.domElement;
      let frame;
      let observer;
      let lost=false;
      this.release=()=>{
        cancelAnimationFrame(frame);
        observer?.disconnect();
        freeScene(scene);
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=.88;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;
      scene.background=new T.Color(0x332a21);
      scene.environment=buildInteriorReflections(T);
      scene.environmentIntensity=.36;
      const update=buildPantry(scene);
      const key=new T.SpotLight(0xffdbb3,19.5,9,.76,.68,2);
      key.position.set(-.79,2.83,-7.96);
      key.target.position.set(.05,1.00,-9.12);
      key.castShadow=true;
      key.shadow.mapSize.set(1024,1024);
      key.shadow.normalBias=.009;
      scene.add(key,key.target);
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      const camera=new T.PerspectiveCamera(45,1,.055,17);
      const look=new T.Vector3();
      let time;
      let previous;
      let stage;
      const paper=this.closest('.at-13');
      const setStage=value=>{
        stage=value;
        this.dataset.stage=value;
        if(paper) paper.dataset.kitchenStage=value;
        renderer.shadowMap.needsUpdate=true;
      };
      const draw=(now,force=false)=>{
        frame=0;
        if(lost || !this.isConnected) return;
        const settled=time!==undefined&&now-time>7250;
        const interval=settled?110:34;
        if(force||previous===undefined||now-previous>=interval){
          const elapsed=motion.matches?0:Math.max(0,(now-(time??now))/1000);
          const move=T.MathUtils.smootherstep(elapsed,.65,7.05);
          const current=elapsed>=5.7?'serving':'feeding';
          if(stage!==current) setStage(current);
          benchTrack.getPoint(move,camera.position);
          benchSight.getPoint(move,look);
          camera.lookAt(look);
          update(elapsed);
          renderer.shadowMap.needsUpdate=elapsed<=7.12;
          renderer.render(scene,camera);
          time ??= performance.now();
          previous=now;
          this.dataset.render='ready';
        }
        if(!motion.matches) frame=requestAnimationFrame(draw);
      };
      function resize(){
        const {clientWidth:width,clientHeight:height}=canvas.parentElement;
        if(!width||!height||lost) return;
        camera.aspect=width/height;
        camera.fov=41+Math.max(0,1.22-camera.aspect)*18;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.29,1400/width));
        renderer.setSize(width,height,false);
        renderer.shadowMap.needsUpdate=true;
        cancelAnimationFrame(frame);
        draw(performance.now(),true);
      }
      canvas.addEventListener('webglcontextlost',()=>{
        lost=true;
        this.dataset.render='fallback';
        cancelAnimationFrame(frame);
      },{once:true});
      this.append(canvas);
      resize();
      observer=new ResizeObserver(resize);
      observer.observe(this);
    } catch(error) {
      this.release?.();
      this.release=null;
      this.dataset.render='fallback';
      console.debug('The kitchen is shown as two stills.',error);
    }
  }

  disconnectedCallback(){
    cancelAnimationFrame(this.pending);
    this.release?.();
    this.release=null;
  }
}

if(!customElements.get('clinic-kitchen')) customElements.define('clinic-kitchen',ClinicKitchen);
