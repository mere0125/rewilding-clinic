import * as T from './prototype/vendor/three.module.js';
import { buildInteriorReflections } from './prototype/atmosphere.js';

const V=(x,y,z)=>new T.Vector3(x,y,z);
const vertical=V(0,1,0);
const mat=(color,metalness,roughness,other={})=>new T.MeshStandardMaterial({color,metalness,roughness,...other});

function machinedFinish() {
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=128;
  const ctx=canvas.getContext('2d');
  let seed=20217;
  const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  ctx.fillStyle='#9ba197';ctx.fillRect(0,0,256,128);
  for(let i=0;i<8600;i++) {
    const shade=rng()>.5?245:26;
    ctx.fillStyle=`rgba(${shade},${shade},${shade},${rng()*.18})`;
    ctx.fillRect(rng()*256,rng()*128,.5+rng()*22,.3+rng()*.69);
  }
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function createBay() {
  const scene=new T.Scene();
  scene.background=new T.Color('#101d1b');
  scene.fog=new T.FogExp2('#132220',.075);
  scene.environment=buildInteriorReflections(T);
  scene.environmentIntensity=.53;

  const brushed=machinedFinish();
  const shale=mat('#283534',.53,.46,{map:brushed});
  const hardware=mat('#939896',.83,.33,{map:brushed});
  const gunmetal=mat('#303d36',.78,.34,{map:brushed});
  const warmSteel=mat('#ae8a67',.67,.34,{map:brushed});
  const turquoise=mat('#436c5f',.35,.44,{map:brushed});
  const tan=mat('#9c6041',.36,.37,{map:brushed});
  const layers=mat('#0c1412',.03,.86);
  const tubePink=mat('#ab7956',.76,.37,{map:brushed});
  const rubber=mat('#1e2422',.08,.80);
  const brass=mat('#ab8974',.74,.33,{map:brushed});
  const lit=mat('#e1eabd',.23,.31,{emissive:'#d2e4ad',emissiveIntensity:.51});
  const bolts=new T.CylinderGeometry(.026,.026,.035,6);
  const moving=[];
  function add(geometry,material,x=0,y=0,z=0,parent=scene) {
    const mesh=new T.Mesh(geometry,material);
    mesh.position.set(x,y,z);parent.add(mesh);
    mesh.castShadow=true;mesh.receiveShadow=true;
    return mesh;
  }
  const box=(w,h,d,x,y,z,m,parent)=>add(new T.BoxGeometry(w,h,d),m,x,y,z,parent);
  const cylinder=(r,h,x,y,z,m,faces=72)=>add(new T.CylinderGeometry(r,r,h,faces,1),m,x,y,z);
  function lathe(profile,material,x,y,z) {
    return add(new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),90),material,x,y,z);
  }
  function torus(r,t,x,y,z,m) {
    const ring=add(new T.TorusGeometry(r,t,9,80),m,x,y,z);
    ring.rotation.x=Math.PI/2;
    return ring;
  }
  function port(position,direction,metal=warmSteel,rad=.064) {
    for(const [length,mult,offset,m,faces] of [[.061,1.14,0,rubber,24],[.105,1,.043,metal,6],[.052,.86,.110,hardware,20],[.026,.93,.143,gunmetal,24]]) {
      const p=position.clone().addScaledVector(direction,offset);
      const collar=cylinder(rad*mult,length,p.x,p.y,p.z,m,faces);
      collar.quaternion.setFromUnitVectors(vertical,direction);
    }
  }
  function pipe(points,r,material,segments=70) {
    const route=new T.CatmullRomCurve3(points.map(point=>V(...point)),false,'centripetal');
    add(new T.TubeGeometry(route,segments,r,10),material);
    return route;
  }
  function gauge(x,z) {
    const body=new T.Group();body.position.set(x,.715,z);body.rotation.x=-.49;scene.add(body);
    const shell=add(new T.CylinderGeometry(.131,.136,.041,48),gunmetal,0,.003,0,body);
    shell.rotation.x=Math.PI/2;
    add(new T.CircleGeometry(.112,56),mat('#999e8c',.10,.52),0,.002,.024,body);
    for(let i=0;i<29;i++) {
      const a=i/28*4.22-2.11;
      const r=i%4===0?.089:.096;
      const tick=box(i%4===0?.006:.0032,.015,.002,Math.sin(a)*r,Math.cos(a)*r,.028,layers,body);
      tick.rotation.z=-a;
    }
    const pin=add(new T.SphereGeometry(.008,12,8),warmSteel,0,0,.030,body);
    pin.scale.z=.58;
    const axis=new T.Group();axis.position.z=.032;body.add(axis);
    box(.0039,.083,.003,0,.029,0,tubePink,axis);
    add(new T.CircleGeometry(.111,56),new T.MeshPhysicalMaterial({color:'#c7d1b8',opacity:.20,transparent:true,depthWrite:false,roughness:.12,clearcoat:1}),0,0,.039,body);
    moving.push(t=>{axis.rotation.z=.72+.19*T.MathUtils.smoothstep(t,.33,2.1)+Math.sin(t*.54)*.031;});
  }

  // The instrument sits in a framed service recess; dark surfaces leave its connections legible.
  box(8,.14,7,0,-.12,-.7,shale);
  box(7.7,3.8,.27,0,1.8,-2.0,gunmetal);
  box(3.7,1.81,.051,.30,1.16,-1.82,layers);
  for(let i=0;i<41;i++)box(.055,1.8,.08,-1.47+i*.089,1.16,-1.80,i%7===0?shale:gunmetal);
  for(const y of [.25,2.09])box(3.83,.078,.092,.31,y,-1.76,hardware);
  for(const x of [-1.58,2.20]) {
    box(.072,2.91,.090,x,1.43,-1.66,hardware);
    for(let y=.44;y<2.77;y+=.32)add(bolts,warmSteel,x,y,-1.603).rotation.x=Math.PI/2;
  }
  box(3.86,.068,.037,.32,2.41,-1.56,lit);
  box(3.88,.089,.078,.32,2.48,-1.56,gunmetal);
  box(4.05,.14,1.47,.16,.14,-.057,gunmetal);
  box(4.14,.047,1.55,.16,.233,-.057,hardware);
  box(3.90,.047,.048,.16,.205,.718,warmSteel);
  for(let i=0;i<23;i++)box(.058,.035,.031,-1.715+i*.162,.135,.690,layers);
  for(const x of [-1.71,-.98,1.20,1.87])add(bolts,warmSteel,x,.262,.58);

  // Both garment circuits take heat into separate sealed immersed loops.
  const tx=.91,tz=-.21, waterTop=1.52;
  lathe([[.63,.258],[.71,.258],[.73,.280],[.73,.353],[.69,.379],[.69,.423],[.664,.447],[.644,.447]],gunmetal,tx,0,tz);
  lathe([[.63,1.83],[.68,1.83],[.72,1.86],[.72,1.906],[.68,1.926],[.64,1.926]],hardware,tx,0,tz);
  cylinder(.635,.053,tx,1.948,tz,shale);
  cylinder(.446,.073,tx,1.993,tz,gunmetal);
  torus(.66,.011,tx,.429,tz,brass);
  torus(.66,.012,tx,1.831,tz,brass);
  torus(.735,.011,tx,.289,tz,rubber);
  for(let i=0;i<24;i++) {
    const a=i/24*Math.PI*2;
    add(bolts,brass,tx+.693*Math.sin(a),.401,tz+.693*Math.cos(a));
    add(bolts,brass,tx+.673*Math.sin(a),1.923,tz+.673*Math.cos(a));
  }
  const shell=new T.CylinderGeometry(.653,.653,1.405,94,1,true,1.10,Math.PI*2-2.20);
  add(shell,gunmetal,tx,1.133,tz);
  const glass=new T.MeshPhysicalMaterial({color:'#92ad88',metalness:.06,roughness:.18,clearcoat:1,clearcoatRoughness:.08,opacity:.20,transparent:true,depthWrite:false,side:T.DoubleSide});
  const front=add(new T.CylinderGeometry(.655,.655,1.408,96,1,true,-1.102,2.204),glass,tx,1.134,tz);
  front.renderOrder=4;
  front.castShadow=false;
  for(const a of [-1.1,1.1]) {
    const x=tx+.658*Math.sin(a),z=tz+.658*Math.cos(a);
    box(.044,1.441,.041,x,1.132,z,hardware).rotation.y=a;
    box(.012,1.388,.047,x-.024*Math.cos(a),1.124,z-.027*Math.sin(a),rubber).rotation.y=a;
    for(const y of [.55,.78,1.01,1.24,1.47,1.70]) {
      add(bolts,brass,x,y,z).scale.set(.64,.52,.65);
    }
  }
  // An optical section of turbid live culture, with denser green through
  // the middle of the vessel and a thin meniscus under the empty headspace.
  const cultureTime={value:0};
  const liquid=new T.MeshPhysicalMaterial({
    color:'#659050',roughness:.53,opacity:.78,transparent:true,depthWrite:false,clearcoat:.21,
  });
  liquid.onBeforeCompile=shader=>{
    shader.uniforms.cultureTime=cultureTime;
    shader.uniforms.cultureCentre={value:V(tx,waterTop,tz)};
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nvarying vec3 culturePoint;')
      .replace('#include <begin_vertex>','#include <begin_vertex>\nculturePoint=(modelMatrix*vec4(position,1.0)).xyz;');
    shader.fragmentShader=shader.fragmentShader
      .replace('#include <common>',`#include <common>
        uniform float cultureTime;
        uniform vec3 cultureCentre;
        varying vec3 culturePoint;
        float cultureNoise(vec3 p) {
          vec3 cell=floor(p);
          vec3 f=fract(p);
          f=f*f*(3.-2.*f);
          float blend=0.;
          for(int i=0;i<8;i++) {
            vec3 bit=vec3(float(i%2),float((i/2)%2),float(i/4));
            vec3 w=mix(1.-f,f,bit);
            float n=fract(sin(dot(cell+bit,vec3(72.431,37.159,91.653)))*523.1376);
            blend+=w.x*w.y*w.z*n;
          }
          return blend;
        }`)
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 pos=culturePoint-cultureCentre;
        float depth=clamp(-pos.y,0.,1.);
        vec2 incoming=normalize(cameraPosition.xz-culturePoint.xz);
        float opticalPath=clamp(dot(normalize(pos.xz),incoming),0.,1.);
        float eddy=cultureNoise(vec3(pos.x*8., pos.y*8.-cultureTime*.07, pos.z*8.));
        float grain=cultureNoise(pos*62.);
        float suspended=.61*eddy+.39*grain;
        float streak=.5+.5*sin(pos.y*51.+pos.x*5.+eddy*2.);
        diffuseColor.rgb*=mix(vec3(.48,.61,.40),vec3(1.29,1.20,.70),
            clamp(.6+suspended*.38-depth*.59+streak*.038,0.,1.));
        diffuseColor.a*=.51+opticalPath*.38+depth*.12+suspended*.055;`);
  };
  const volume=add(new T.CylinderGeometry(.616,.609,1.05,96,1,true,-1.106,2.22),liquid,tx,waterTop-.526,tz);
  volume.renderOrder=3;volume.castShadow=false;volume.receiveShadow=false;
  const meniscus=new T.MeshPhysicalMaterial({
    color:'#9cb876',roughness:.30,metalness:.07,transparent:true,opacity:.64,depthWrite:false,
  });
  const rim=torus(.606,.006,tx,waterTop,tz,meniscus);
  rim.renderOrder=4;rim.castShadow=false;
  const surface=add(new T.CircleGeometry(.604,96),new T.MeshPhysicalMaterial({
    color:'#789655',roughness:.38,clearcoat:.32,opacity:.75,transparent:true,depthWrite:false,
  }),tx,waterTop-.003,tz);
  surface.rotation.x=-Math.PI/2;surface.renderOrder=4;surface.castShadow=false;
  front.renderOrder=5;
  for(let i=0;i<4;i++)box(.009,1.367,.005,tx-.395+i*.028,1.129,tz+.521+i*.020,new T.MeshBasicMaterial({color:'#deebd5',transparent:true,opacity:[.09,.026,.045,.019][i],depthWrite:false})).renderOrder=6;
  const etching=new T.MeshBasicMaterial({color:'#d7dfc7',transparent:true,opacity:.46,depthWrite:false});
  const sightAngle=.82;
  for(let i=0;i<25;i++){
    const length=i%5===0?.062:.026;
    const y=.488+i*.048;
    const mark=box(length,.0036,.003,tx+.655*Math.sin(sightAngle),y,tz+.655*Math.cos(sightAngle),etching);
    mark.rotation.y=sightAngle;
    mark.renderOrder=7;
    mark.castShadow=false;
  }
  const rimGasket=mat('#223631',.16,.76);
  const seamFinish=mat('#b1aa89',.04,.94);
  const shellCloth=document.createElement('canvas');
  shellCloth.width=shellCloth.height=128;
  const textileInk=shellCloth.getContext('2d');
  textileInk.fillStyle='#c0c9c8';
  textileInk.fillRect(0,0,128,128);
  for(let y=0;y<128;y++) {
    textileInk.fillStyle=y%3?'#eef4ef19':'#606c7041';
    textileInk.fillRect(0,y,128,y%3?.54:1);
  }
  for(let x=0;x<128;x+=2) {
    textileInk.fillStyle=x%4?'#d4dbdd21':'#68777c31';
    textileInk.fillRect(x,0,1,128);
  }
  const fabric=new T.CanvasTexture(shellCloth);
  fabric.colorSpace=T.SRGBColorSpace;
  fabric.wrapS=fabric.wrapT=T.RepeatWrapping;
  fabric.repeat.set(4,3);
  fabric.anisotropy=4;
  const shellFinish=new T.MeshPhysicalMaterial({
    color:'#a8b8c2',metalness:.34,roughness:.34,side:T.DoubleSide,map:fabric,bumpMap:fabric,
    bumpScale:.0014,sheen:.87,sheenColor:'#e5f1f4',sheenRoughness:.71,clearcoat:.39,clearcoatRoughness:.37,
  });
  const panelFinish=mat('#a4b8c0',.49,.36,{map:fabric,bumpMap:fabric,bumpScale:.0017,side:T.DoubleSide});
  const shoulderCloth=mat('#adc0c9',.48,.36,{map:fabric,bumpMap:fabric,bumpScale:.0017,side:T.DoubleSide});
  const bodyFinish=mat('#8a8578',.01,.91,{map:fabric});
  const fitOrigin=V(-3.35,.648,1.055);
  const refs=[
    [0,.162,.097],[.10,.188,.107],[.19,.164,.090],[.28,.157,.09],[.39,.173,.108],[.50,.216,.134],
    [.59,.253,.122],[.66,.247,.091],[.71,.190,.068],[.76,.086,.047],[.80,.061,.042],[.84,.060,.042],
  ];
  function dressed(a,t,lift=0) {
    const i=Math.min(Math.max(refs.findIndex(v=>v[0]>=t),1),refs.length-1);
    const low=refs[i-1],high=refs[i];
    const u=T.MathUtils.clamp((t-low[0])/(high[0]-low[0]),0,1);
    const radX=T.MathUtils.lerp(low[1],high[1],u);
    const radZ=T.MathUtils.lerp(low[2],high[2],u);
    const wrinkles=.0029*Math.sin(35*t+a*4)*Math.cos(2.5*a+35*t)
      +.0018*Math.sin(15*a+6*t)*Math.sin(Math.PI*t/.84);
    return [fitOrigin.x+(radX+wrinkles+lift)*Math.sin(a),fitOrigin.y+t,
      fitOrigin.z+(radZ+wrinkles+lift)*Math.cos(a)];
  }
  function sewn(sample,material,cols=59,rows=43) {
    const vertices=[],uv=[],triangles=[];
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      vertices.push(...sample(i/cols,j/rows));uv.push(i/cols,j/rows);
      if(i&&j){
        const at=j*(cols+1)+i;
        triangles.push(at-1,at,at-cols-1,at-cols-1,at-cols-2,at-1);
      }
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geometry.setIndex(triangles);
    geometry.computeVertexNormals();
    return add(geometry,material);
  }
  function seam(sample,r,mat,count=26) {
    return pipe(Array.from({length:count+1},(_,i)=>sample(i/count)),r,mat,2*count);
  }

  // The same green shoulder group and copper back group seen elsewhere are
  // mounted together at the accessible right side of a tailored garment.
  box(.75,.079,.61,-3.38,.23,1.02,hardware);
  box(.62,.035,.51,-3.38,.286,1.02,shale);
  cylinder(.095,.048,-3.35,.33,1.055,gunmetal,48);
  cylinder(.030,.285,-3.35,.494,1.055,hardware,40);
  sewn((u,v)=>dressed(u*6.2832,.84*v,-.004),bodyFinish,60,44);
  function bodiceTop(angle) {
    const a=Math.acos(Math.cos(angle));
    const scoop=.078*Math.exp(-Math.pow(a/.48,2));
    const armscye=.074*Math.exp(-Math.pow((a-1.52)/.30,2));
    const back=.029*Math.exp(-Math.pow((a-Math.PI)/.57,2));
    return .735-scoop-armscye-back;
  }
  const bodice=(u,v,raised=0)=>{
    const angle=(u-.5)*Math.PI*2;
    const bottom=.037+.017*Math.pow(Math.sin(angle),2);
    return dressed(angle,T.MathUtils.lerp(bottom,bodiceTop(angle),v),.0052+raised);
  };
  sewn(bodice,shellFinish,102,70);
  sewn((u,v)=>bodice(u,.956+.039*v,.00115),panelFinish,96,12);
  for(const v of [.007,.993]){
    seam(u=>bodice(u,v,.0019),.0018,rimGasket,94);
  }
  for(const sign of [-1,1]){
    const sleeve=(u,v,raised=0)=>{
      const a=u*Math.PI*2;
      const turn=sign*(1.50-.79*Math.cos(a));
      const section=dressed(turn,bodiceTop(turn)-.016+.014*Math.cos(a),.008+raised);
      const side=.246+(.046-.009*v)*Math.sin(a);
      const cap=[fitOrigin.x+sign*side,fitOrigin.y+.594+.019*Math.cos(a)-.010*Math.sin(a),
        fitOrigin.z-.009+(.053-.010*v)*Math.cos(a)];
      const blend=T.MathUtils.smoothstep(v,0,1);
      return section.map((p,i)=>T.MathUtils.lerp(p,cap[i],blend)+(i===1?.019*Math.sin(Math.PI*v):0));
    };
    sewn(sleeve,shellFinish,68,26);
    seam(u=>sleeve(u,.975,.0014),.0021,rimGasket,63);
    const sweep=(u,v)=>dressed(sign*(.75+.63*Math.sin(v*1.95)+(.17-.041*v)*u),.068+.467*v,.0064);
    sewn(sweep,panelFinish,18,48);
    seam(v=>sweep(.055,v),.0014,seamFinish,50);
  }
  const shoulderQuilt=(u,v)=>dressed(.51+2.10*u,.582+.048*v+.042*Math.sin(Math.PI*u),.0081);
  const spineQuilt=(u,v)=>dressed(1.24+1.18*u,.242+.202*v+.035*Math.sin(Math.PI*u),.010);
  for(const quilt of [shoulderQuilt,spineQuilt]){
    sewn(quilt,quilt===shoulderQuilt?shoulderCloth:panelFinish,44,24);
    for(const t of [0,.22,.44,.66,.88,1]){
      seam(u=>quilt(u,t),t===0||t===1?.0026:.0019,rimGasket,34);
    }
    for(let i=0;i<46;i++)for(const row of [0,1]){
      const q=quilt((i+.40)/46,row);
      const stitch=box(.0061,.0011,.0025,q[0],q[1]+.002,q[2],seamFinish);
      stitch.rotation.y=-.41;
    }
  }
  const circuits=[
    {paint:turquoise,radius:.431,low:.597,high:.959,inlet:0,seam:1.17,height:.569},
    {paint:tan,radius:.431,low:1.044,high:1.405,inlet:2,seam:1.46,height:.365},
  ];
  const planeBack=-.129;
  const garmentDirection=V(.96,-.025,.28).normalize();
  const hoseFace=.700;
  const faceY=.429;

  function plaque(copy,width,x,y,z) {
    const canvas=document.createElement('canvas');
    canvas.width=780;canvas.height=160;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#172421';ctx.fillRect(0,0,780,160);
    ctx.strokeStyle='#69766a';ctx.lineWidth=3;ctx.strokeRect(5,5,770,150);
    ctx.fillStyle='#e6e7d4';ctx.font='600 92px sans-serif';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillText(copy,390,82);
    const ink=new T.CanvasTexture(canvas);ink.colorSpace=T.SRGBColorSpace;
    add(new T.PlaneGeometry(width,width*160/780),new T.MeshBasicMaterial({map:ink}),x,y,z);
  }
  function braid(route,finish,length) {
    const ring=new T.TorusGeometry(.025,.0012,6,20);
    const bindings=new T.InstancedMesh(ring,finish,length);
    const stamp=new T.Object3D();
    const normal=V(0,0,1);
    for(let i=0;i<length;i++){
      const t=.015+i*.0063;
      stamp.position.copy(route.getPointAt(t));
      stamp.quaternion.setFromUnitVectors(normal,route.getTangentAt(t));
      stamp.updateMatrix();
      bindings.setMatrixAt(i,stamp.matrix);
    }
    scene.add(bindings);
  }
  // The garment fluid stays in this closed loop. The culture occupies the
  // volume outside it. The upper and lower coils have their own wall unions.
  for(const circuit of circuits) {
    const {radius,low,high,inlet,paint,seam:sideAngle,height}=circuit;
    const material=tubePink.clone();
    material.color.set(inlet?'#a37658':'#b59b79');
    const xAtGlass=tx-.654;
    const coilZ=tz+.058;
    const helix=Array.from({length:137},(_,i)=>{
      const ratio=i/136;
      const turn=Math.PI+4*Math.PI*ratio;
      return [tx+Math.cos(turn)*radius,low+(high-low)*ratio,coilZ+Math.sin(turn)*radius];
    });
    // Each straight lead enters at the coil tangent axis without a bend
    // crossing the culture volume or another circuit.
    const coil=pipe([[xAtGlass-.021,low,coilZ],...helix,[xAtGlass-.021,high,coilZ]],.017,material,238);
    // Temperature is drawn on the sealed exchanger wall as a soft gradient.
    // The surrounding culture is shaded independently and does not flash.
    const heatMark=new T.MeshBasicMaterial({
      color:inlet?'#d5a06b':'#dbb283',transparent:true,opacity:.22,depthWrite:false,
    });
    const contact=add(new T.TubeGeometry(new T.CatmullRomCurve3(
      Array.from({length:20},(_,i)=>coil.getPointAt(.065+i*.010)),false,'centripetal'
    ),41,.01725,10),heatMark);
    contact.castShadow=false;
    contact.renderOrder=2;
    const socketX=-1.675+(inlet/2)*.38;
    const seamPort=V(...dressed(sideAngle,height,.017));
    const seamOut=seamPort.clone().addScaledVector(garmentDirection,.110);
    const hoseFaceDirection=V(0,0,1);
    // One keyed fitting per garment zone, matching the suit at intake:
    // supply and return stay in separate lumens inside each common jacket.
    port(seamPort,garmentDirection,paint,.034);
    port(V(socketX,faceY,hoseFace),hoseFaceDirection,paint,.035);
    const slot=inlet/2;
    const harness=pipe([
      seamOut.toArray(),[seamOut.x+.075,seamOut.y-.017,seamOut.z+.020],
      [-2.59,.845-slot*.138,1.30+slot*.047],
      [-2.17,.629-slot*.079,1.344+slot*.045],
      [socketX-.096,faceY+.027,1.149+slot*.021],
      [socketX,faceY,hoseFace+.13],
    ],.0234,paint,94);
    braid(harness,slot?warmSteel:hardware,31);
    for(const [index,y] of [low,high].entries()) {
      const returning=index===1;
      const channel=inlet+index;
      const outletX=-1.77+channel*.19;
      const depth=planeBack+.074*channel;
      port(V(xAtGlass,y,coilZ),V(-1,0,0),hardware,.038);
      const steelRun=pipe([
        [outletX,faceY,.355],[outletX,faceY,.245],
        [outletX,faceY,depth+.051],[outletX+.012,faceY+.015,depth],
        [outletX+.075,y-.035,depth],[outletX+.15,y,depth],
        [-.22,y,depth],[-.03,y,coilZ],[xAtGlass-.02,y,coilZ],
      ],.019,returning?hardware:brass,92);
      for(const t of [.94,.977]){
        const at=steelRun.getPointAt(t);
        const collar=cylinder(.032,.023,at.x,at.y,at.z,returning?hardware:paint,16);
        collar.quaternion.setFromUnitVectors(vertical,steelRun.getTangentAt(t));
      }
    }
  }
  // Saddles hold the two flexible jackets without joining the circuits.
  box(.191,.031,.166,-2.59,.015,1.22,shale);
  box(.024,.91,.037,-2.59,.469,1.205,gunmetal);
  for(const slot of [0,1]) {
    const y=.845-slot*.138,z=1.30+slot*.047;
    box(.026,.017,z-1.205,-2.59,y,(z+1.205)*.5,hardware);
    const clip=add(new T.TorusGeometry(.028,.0042,7,28),warmSteel,-2.59,y,z);
    clip.rotation.y=Math.PI/2;
  }
  BoxManifold();
  function BoxManifold(){
    box(.89,.24,.43,-1.392,.37,.481,shale);
    box(.96,.025,.47,-1.392,.508,.481,hardware);
    box(.97,.023,.058,-1.39,.456,.713,warmSteel);
    box(.977,.027,.034,-1.390,.330,.705,gunmetal);
    for(const x of [-1.813,-.971]) for(const z of [.285,.663]) add(bolts,brass,x,.527,z).scale.setScalar(.63);
    gauge(-1.675,.469);gauge(-1.285,.469);
    plaque('Shoulder',.321,-1.677,.574,.764);
    plaque('Back',.321,-1.288,.574,.764);
    ['Warm out','Cool back','Warm out','Cool back'].forEach((label,i)=>plaque(label,.153,-1.77+i*.19,.557,.273));
  }

  box(.435,.090,.025,tx,1.924,.484,gunmetal);
  plaque('Sealed coils',.410,tx,1.924,.498);
  plaque('Algae culture',.416,tx,.309,.531);

  const nodes=new T.BufferGeometry();
  const count=790,puffs=[];
  let seed=4733;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const coords=new T.BufferAttribute(new Float32Array(count*3),3);
  const tints=new T.Float32BufferAttribute(new Float32Array(count*3),3);
  nodes.setAttribute('position',coords);
  nodes.setAttribute('color',tints);
  const particleCanvas=document.createElement('canvas');
  particleCanvas.width=particleCanvas.height=16;
  const particleInk=particleCanvas.getContext('2d');
  const softEdge=particleInk.createRadialGradient(8,8,1,8,8,8);
  softEdge.addColorStop(0,'#fff');
  softEdge.addColorStop(.5,'#ffffffb0');
  softEdge.addColorStop(1,'#ffffff00');
  particleInk.fillStyle=softEdge;
  particleInk.fillRect(0,0,16,16);
  const particleTexture=new T.CanvasTexture(particleCanvas);
  const darkCell=new T.Color('#52693e'),yellowCell=new T.Color('#b3bc77');
  const tint=new T.Color();
  for(let i=0;i<count;i++){
    puffs.push({a:next()*6.283,r:.578*Math.sqrt(next()),y:.51+next()*.956,speed:.023+next()*.059});
    tint.copy(darkCell).lerp(yellowCell,next());
    tints.setXYZ(i,tint.r,tint.g,tint.b);
  }
  const motes=new T.Points(nodes,new T.PointsMaterial({
    map:particleTexture,vertexColors:true,size:.012,opacity:.73,transparent:true,depthWrite:false,
  }));
  motes.renderOrder=2;motes.frustumCulled=false;scene.add(motes);
  moving.push(seconds=>{
    cultureTime.value=seconds;
    puffs.forEach(({a,r,y,speed},i)=>{
      const drift=a+seconds*speed;
      coords.setXYZ(i,tx+Math.sin(drift)*r,y+Math.sin(drift*1.5+r*12)*.019,tz+Math.cos(drift)*r);
    });
    coords.needsUpdate=true;
    rim.position.y=waterTop+Math.sin(seconds*.87)*.0014;
    surface.position.y=rim.position.y-.003;
  });

  const ambient=new T.HemisphereLight('#cfddd1','#3a2621',1.24);
  const key=new T.SpotLight('#ffe0b1',88,8,.69,.66,1.75);
  key.position.set(-1,3.23,2.22);key.target.position.set(.03,.78,-.15);
  key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.bias=-.00038;
  const accent=new T.PointLight('#bacbb1',25,5,1.75);accent.position.set(1.91,1.83,.91);
  const rimLight=new T.PointLight('#97c3bf',29,5,1.7);rimLight.position.set(-1.77,2.06,-.81);
  const waterLight=new T.PointLight('#c7d1a5',3.5,2.7,1.6);waterLight.position.set(tx,1.41,tz-.40);
  const fabricLight=new T.SpotLight('#e0e8e5',41,6,.57,.80,1.55);
  fabricLight.position.set(-3.68,2.82,2.0);fabricLight.target.position.set(-3.22,1.10,1.04);
  const fabricRim=new T.PointLight('#a5d2cb',7.0,4.8,1.6);
  fabricRim.position.set(-3.56,1.6,.50);
  scene.add(ambient,key,key.target,accent,rimLight,waterLight,fabricLight,fabricLight.target,fabricRim);
  return {scene,update:t=>moving.forEach(action=>action(t))};
}

function release(scene) {
  const resources=new Set([scene?.environment]);
  scene?.traverse(({material,geometry,shadow})=>{
    if(geometry)resources.add(geometry);
    if(shadow?.map)resources.add(shadow.map);
    if(!material)return;
    resources.add(material);
    for(const value of Object.values(material))if(value?.isTexture)resources.add(value);
  });
  for(const resource of resources)resource?.dispose();
}

class ClinicExchange extends HTMLElement {
  connectedCallback() {
    this.dataset.render='loading';
    this.start=requestAnimationFrame(()=>this.open());
  }

  open() {
    if(!this.isConnected)return;
    let renderer,bay,frame,observer;
    this.close=()=>{
      cancelAnimationFrame(frame);
      observer?.disconnect();
      release(bay?.scene);
      renderer?.forceContextLoss();
      renderer?.dispose();
      renderer?.domElement.remove();
    };
    try {
      renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
      renderer.outputColorSpace=T.SRGBColorSpace;
      renderer.toneMapping=T.ACESFilmicToneMapping;
      renderer.toneMappingExposure=.86;
      renderer.shadowMap.enabled=true;
      renderer.shadowMap.type=T.PCFSoftShadowMap;
      renderer.shadowMap.autoUpdate=false;
      const motion=matchMedia('(prefers-reduced-motion: reduce)');
      bay=createBay();
      const camera=new T.PerspectiveCamera(43,1,.06,60);
      const aim=V(0,0,0);
      const opening=V(-2.95,1.39,2.39), lane=V(-1.94,1.47,3.31), tank=V(-.18,1.64,2.40);
      const firstAim=V(-3.19,1.106,1.087), lineAim=V(-1.56,.74,.72), tankAim=V(.75,1.093,.035);
      const cameraRail=new T.CatmullRomCurve3([opening,lane,tank],false,'centripetal');
      const aimRail=new T.CatmullRomCurve3([firstAim,lineAim,tankAim],false,'centripetal');
      const overview=V(-1.28,2.08,5.97);
      const overviewAim=V(-1.13,1.03,.26);
      const retreatRail=new T.CatmullRomCurve3([tank,V(-.54,1.86,3.87),overview],false,'centripetal');
      const retreatAim=new T.CatmullRomCurve3([tankAim,V(-.18,1.05,.15),overviewAim],false,'centripetal');
      const retreatStart=6.50;
      const retreatEnd=10.65;
      let started;
      let last=-Infinity;
      const draw=now=>{
        const t=motion.matches ? retreatEnd : Math.max(0,(now-(started??now))*.001);
        if(t<retreatStart){
          const approach=T.MathUtils.smootherstep(t,1.18,4.52);
          cameraRail.getPoint(approach,camera.position);
          aimRail.getPoint(approach,aim);
        }else{
          const retreat=T.MathUtils.smootherstep(t,retreatStart,retreatEnd);
          retreatRail.getPoint(retreat,camera.position);
          retreatAim.getPoint(retreat,aim);
          const halfWidth=Math.tan(T.MathUtils.degToRad(camera.fov*.5))*camera.aspect;
          camera.position.z+=retreat*Math.max(0,1.10+2.55/halfWidth-overview.z);
        }
        camera.lookAt(aim);
        bay.update(t);
        this.dataset.beat=t<3.04?'garment':t<retreatStart?'transfer':t<retreatEnd?'return':'overview';
        renderer.render(bay.scene,camera);
        started??=performance.now();
        last=now;
      };
      const tick=now=>{
        if(now-last>32)draw(now);
        if(!motion.matches)frame=requestAnimationFrame(tick);
      };
      const canvas=renderer.domElement;
      canvas.addEventListener('webglcontextlost',()=>{
        this.dataset.render='fallback';cancelAnimationFrame(frame);observer?.disconnect();
      },{once:true});
      this.append(canvas);
      const resize=()=>{
        const width=this.clientWidth,height=this.clientHeight;
        if(!width||!height)return;
        camera.aspect=width/height;
        camera.fov=43+Math.max(0,1.22-camera.aspect)*26;
        camera.updateProjectionMatrix();
        renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.28,1440/width));
        renderer.setSize(width,height,false);
        renderer.shadowMap.needsUpdate=true;
        draw(performance.now());
      };
      observer=new ResizeObserver(resize);
      observer.observe(this);
      resize();
      if(!motion.matches)frame=requestAnimationFrame(tick);
      this.dataset.render='ready';
    } catch(error) {
      this.close();this.close=null;this.dataset.render='fallback';
      console.debug('The exchange preview is shown as a still.',error);
    }
  }

  disconnectedCallback() {
    cancelAnimationFrame(this.start);
    this.close?.();
    this.close=null;
  }
}

if(!customElements.get('clinic-exchange'))customElements.define('clinic-exchange',ClinicExchange);
