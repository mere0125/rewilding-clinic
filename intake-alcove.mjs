import * as T from './prototype/vendor/three.module.js';
import { buildInteriorReflections } from './prototype/atmosphere.js';

function surface(kind) {
  const salt = kind === 'cloth' ? 713 : 641;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const data = ctx.createImageData(256, 256);
  let seed = salt;
  const random = () => {
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const striation = kind === 'cloth'
      ? 6*Math.sin(x*1.58)+5*Math.sin(y*1.56)+3*Math.cos(x*.016+y*.021)
      : 5*Math.sin(x*.52+y*.006)+3*Math.sin(x*.28+y*.027);
    const tone = 211+striation+(random()-.5)*19;
    const n=(y*256+x)*4;
    data.data.set([tone,tone,tone,255],n);
  }
  ctx.putImageData(data,0,0);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.repeat.set(kind === 'cloth' ? 4 : 1, kind === 'cloth' ? 4 : 3);
  texture.anisotropy = 5;
  return texture;
}

export function buildIntakeAlcove() {
  const scene = new T.Scene();
  scene.background = new T.Color(0x29382e);
  scene.environment = buildInteriorReflections(T);
  scene.environmentIntensity = .46;
  const m = (color,roughness=.65,metalness=0,extra={}) => new T.MeshStandardMaterial({color,roughness,metalness,...extra});
  const cloth = surface('cloth');
  const brushed = surface('metal');
  const green=m(0x324a45,.40,.29);
  const dark=m(0x172b26,.34,.41);
  const aluminum=m(0x6b756e,.40,.81,{map:brushed});
  const bronze=m(0xb08554,.33,.67,{map:brushed});
  const slate=m(0x22312a,.74,.20);
  const linoleum=m(0xa29e82,.57,.04,{map:brushed,bumpMap:brushed,bumpScale:.0028});
  const stone=m(0x808676,.73,0);
  const wood=m(0x726448,.63,0,{map:brushed});
  const wool=new T.MeshPhysicalMaterial({color:0xa8b8c2,metalness:.34,roughness:.34,side:T.DoubleSide,map:cloth,bumpMap:cloth,bumpScale:.00074,sheen:.87,sheenColor:0xe5f1f4,sheenRoughness:.71,clearcoat:.39,clearcoatRoughness:.37});
  const channels=new T.MeshPhysicalMaterial({color:0xa2b5bd,metalness:.25,roughness:.46,side:T.DoubleSide,map:cloth,bumpMap:cloth,bumpScale:.00084,sheen:.82,sheenColor:0xd5e2e7,sheenRoughness:.69});
  const stitching=m(0x829ca6,.58,.21,{map:cloth,side:T.DoubleSide});
  const thread=m(0xc2d4d7,.63,.13);
  const canvasWebbing=m(0x242d30,.9,0,{map:cloth,bumpMap:cloth,bumpScale:.002,side:T.DoubleSide});
  const standFinish=m(0x3d4445,.77,.025,{map:cloth,bumpMap:cloth,bumpScale:.002});
  const greenHose=m(0x689e8f,.48,.12);
  const redHose=m(0xb17956,.50,.09);
  const backing=m(0x7d939b,.68,.07,{map:cloth,bumpMap:cloth,bumpScale:.0015,side:T.DoubleSide});
  const relief=m(0xa8bec4,.53,.20,{map:cloth,bumpMap:cloth,bumpScale:.0018,side:T.DoubleSide});
  const diffuser=m(0xf7dab3,.30,0,{emissive:0xffbd75,emissiveIntensity:1.28});
  const frosted=new T.MeshPhysicalMaterial({color:0xc6dec4,roughness:.47,metalness:.13,clearcoat:.47,transparent:true,opacity:.35,depthWrite:false});
  const ribbonGlass=new T.MeshPhysicalMaterial({color:0xc3d6c1,roughness:.24,metalness:.36,clearcoat:.74,transparent:true,opacity:.37,depthWrite:false});

  function mesh(geometry,material,at,parent=scene,shadow=true){
    const object=new T.Mesh(geometry,material);
    object.position.set(...at);
    object.castShadow=shadow;
    object.receiveShadow=true;
    parent.add(object);
    return object;
  }
  function block(dimensions,at,material,parent,shadow){
    return mesh(new T.BoxGeometry(...dimensions),material,at,parent,shadow);
  }
  function cylinder(radius,height,at,material,parent,sides=24){
    return mesh(new T.CylinderGeometry(radius,radius,height,sides),material,at,parent);
  }
  function roundBeam(a,b,radius,material,parent){
    const from=new T.Vector3(...a),to=new T.Vector3(...b);
    const beam=cylinder(radius,from.distanceTo(to),from.clone().lerp(to,.5).toArray(),material,parent);
    beam.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),to.sub(from).normalize());
    return beam;
  }
  function path(points,radius,material,parent,segments=42){
    const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    mesh(new T.TubeGeometry(curve,segments,radius,8),material,[0,0,0],parent);
    return curve;
  }
  function screw(x,y,z,parent,vertical=false){
    const screw=cylinder(.0052,.002,[x,y,z],bronze,parent,12);
    const score=block([.008,.0005,.0011],[0,.0011,0],slate,screw,false);
    score.rotation.y=.61;
    if(vertical) screw.rotation.x=Math.PI/2;
  }

  block([3.85,.15,3.8],[.15,-.085,-.40],stone);
  block([4.2,2.85,.110],[.18,1.375,-1.375],dark);
  block([2.78,.058,.69],[.12,.87,-.33],linoleum);
  block([2.78,.008,.017],[.12,.835,.019],bronze);
  block([2.70,.11,.05],[.12,.807,-.013],green);
  block([2.64,.64,.055],[.12,.448,-.11],dark);
  for(let x=-1.12;x<1.31;x+=.117) block([.015,.53,.012],[x,.476,-.076],green);
  block([2.68,.026,.04],[.12,.136,-.08],aluminum);
  for(const x of [-1.14,1.38]) {
    block([.059,.83,.048],[x,.419,-.06],green);
    for(const y of [.39,.723]) screw(x,y,-.033,scene,true);
  }

  // The alcove lines up with the corridor. Ribbed real panes soften it without disguising the room.
  block([2.95,.050,.12],[.07,.120,-1.010],slate);
  block([2.95,.075,.12],[.07,2.46,-1.010],slate);
  for(const x of [-1.385,-.65,.11,.85,1.53]){
    block([.040,2.36,.072],[x,1.282,-1.011],green);
    block([.011,2.36,.014],[x+.015,1.282,-.967],aluminum);
  }
  for(const x of [-1.011,-.270,.475,1.196]){
    block([.717,2.30,.012],[x,1.283,-1.019],frosted,scene,false);
    for(let offset=-.34;offset<=.34;offset+=.022) {
      const rib=cylinder(.0063,2.286,[x+offset,1.284,-1.004],ribbonGlass,scene,8);
      rib.castShadow=false;
    }
  }
  block([3.38,.037,.720],[.16,2.505,-.76],dark);
  block([3.38,.026,.047],[.16,2.470,-.399],bronze);
  block([3.18,.0085,.039],[.16,2.448,-.407],diffuser,scene,false);
  for(let x=-1.44;x<=1.61;x+=.123) block([.022,.031,.607],[x,2.476,-.722],wood);

  // The shirt sits on a fitting buck, with open sides, overlapping panels and access to the couplings.
  const hanger = new T.Group();
  hanger.position.set(-.298,1.000,-.458);
  hanger.rotation.y=-.29;
  scene.add(hanger);
  const workingBase=block([.46,.028,.33],[0,-.078,-.047],dark,hanger);
  workingBase.receiveShadow=true;
  for(const x of [-.202,.202])for(const z of [-.18,.078])screw(x,-.062,z,hanger);
  cylinder(.070,.031,[0,-.054,-.096],aluminum,hanger,42);
  cylinder(.031,.327,[0,.122,-.096],aluminum,hanger,32);
  cylinder(.023,.225,[0,.396,-.096],dark,hanger,28);
  cylinder(.032,.050,[0,.276,-.096],bronze,hanger,36);
  roundBeam([.015,.27,-.096],[.112,.285,-.036],.007,aluminum,hanger);
  const adjust=cylinder(.021,.024,[.126,.285,-.029],green,hanger,20);
  adjust.rotation.z=Math.PI/2;

  const bustProfile=[
    [.275,.146,.069,-.015],[.318,.178,.079,-.009],[.407,.191,.093,-.006],
    [.511,.160,.092,-.008],[.614,.191,.105,-.004],[.701,.230,.113,.000],
    [.741,.210,.088,-.003],[.782,.165,.065,-.002],[.819,.084,.047,-.004],
    [.855,.064,.047,-.008],[.883,.061,.041,-.009],
  ];
  function section(y) {
    let i=bustProfile.findIndex(a=>a[0]>=y);
    i=i<0?bustProfile.length-1:Math.max(i,1);
    const a=bustProfile[i-1],b=bustProfile[i];
    const f=T.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
    return [1,2,3].map(n=>T.MathUtils.lerp(a[n],b[n],f));
  }
  function buckPoint(theta,y) {
    const [rx,rz,centerZ]=section(y);
    return [rx*Math.sin(theta),y,centerZ+rz*Math.cos(theta)];
  }
  function sewSurface(sample,finish,across=64,down=53,parent=hanger){
    const vertices=[],indices=[],uv=[];
    for(let row=0;row<=down;row++)for(let col=0;col<=across;col++){
      vertices.push(...sample(col/across,row/down));
      uv.push(col/across,row/down);
      if(col&&row){
        const i=row*(across+1)+col;
        indices.push(i-across-2,i-across-1,i,i-across-2,i,i-1);
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return mesh(geo,finish,[0,0,0],parent);
  }
  standFinish.side=T.DoubleSide;
  const buck=sewSurface((u,v)=>buckPoint(u*2*Math.PI,.275+.608*v),standFinish);
  buck.name='Linen-covered fitting buck';
  cylinder(.059,.009,[0,.883,-.009],standFinish,hanger,48);

  // Compression knit stays on the contours of the fitting form. No raised
  // fastening runs across the front; the side of the garment is serviceable.
  const tau=2*Math.PI;
  const flex=m(0xa4b8c0,.53,.19,{map:cloth,bumpMap:cloth,bumpScale:.00081,side:T.DoubleSide});
  const micro=m(0xd5ebef,.39,.29,{map:cloth,side:T.DoubleSide});
  const gasket=m(0x839ba2,.55,.34);
  function textile(theta,y,offset=0){
    const [x,yy,z]=buckPoint(theta,y);
    const stretch=.0014*Math.sin(theta*7+yy*38)*Math.cos(theta*4.1-yy*27)
      +.0012*Math.sin(theta*13+yy*71);
    const ease=.0039*T.MathUtils.smootherstep(.406-y,0,.13);
    const bias=.0073+offset+stretch+ease;
    return [x+Math.sin(theta)*bias,yy,z+Math.cos(theta)*bias];
  }
  const seam=(sample,radius,finish,steps=52,parent=hanger)=>
    path(Array.from({length:steps},(_,i)=>sample(i/(steps-1))),radius,finish,parent,steps*2);
  const stitchGeometry=new T.CylinderGeometry(1,1,1,7);
  const stitchUp=new T.Vector3(0,1,0);
  function stitch(sample,count,width=.00043,parent=hanger){
    const seams=new T.InstancedMesh(stitchGeometry,thread,count);
    const knot=new T.Object3D();
    for(let i=0;i<count;i++){
      const a=new T.Vector3(...sample((i+.24)/count));
      const b=new T.Vector3(...sample((i+.63)/count));
      const direction=b.clone().sub(a);
      knot.position.copy(a).lerp(b,.5);
      knot.scale.set(width,direction.length(),width);
      knot.quaternion.setFromUnitVectors(stitchUp,direction.normalize());
      knot.updateMatrix();
      seams.setMatrixAt(i,knot.matrix);
    }
    parent.add(seams);
  }
  function bodiceTop(theta) {
    const a=Math.acos(Math.cos(theta));
    const scoop=.064*Math.exp(-Math.pow(a/.44,2));
    const armscye=.071*Math.exp(-Math.pow((a-1.52)/.30,2));
    const back=.029*Math.exp(-Math.pow((a-Math.PI)/.57,2));
    return .811-scoop-armscye-back;
  }
  const shell=(u,v,ease=0)=>{
    const a=(u-.5)*tau;
    const bottom=.308+.018*Math.sin(a)**2+.007*Math.sin(a*.8);
    return textile(a,T.MathUtils.lerp(bottom,bodiceTop(a),v),ease);
  };
  sewSurface(shell,wool,105,79);
  for(const v of [.015,.989]) {
    seam(u=>shell(u,v,.001),.00175,gasket,113);
    stitch(u=>shell(u,v===.015?.033:.978,.0018),142,.00051);
  }
  const neckBand=(u,v)=>shell(u,.949+.042*v,.0012);
  sewSurface(neckBand,flex,82,14);
  seam(u=>neckBand(u,.95),.0013,micro,83);

  // Short raglan ends hug the shoulders and are fused at their outer edges.
  // The surface bends down as it passes from the outer shoulder into the arm.
  for(const sign of [-1,1]){
    const sleeve=(u,v,ease=0)=>{
      const a=u*tau;
      const theta=sign*(1.53-.79*Math.cos(a));
      const torso=textile(theta,bodiceTop(theta)-.020+.011*Math.cos(a),.0055+ease);
      const rx=.035+.014*(1-v)+ease;
      const rz=.042+.013*(1-v)+ease;
      const shoulder=[sign*(.229+rx*Math.sin(a)),.686-.009*Math.sin(a)+.020*Math.cos(a),-.029+rz*Math.cos(a)];
      const blend=T.MathUtils.smoothstep(v,0,1);
      return [T.MathUtils.lerp(torso[0],shoulder[0],blend),
        T.MathUtils.lerp(torso[1],shoulder[1],blend)+.021*Math.sin(Math.PI*v),
        T.MathUtils.lerp(torso[2],shoulder[2],blend)];
    };
    sewSurface(sleeve,wool,68,26);
    for(const t of [.032,.972]){
      seam(u=>sleeve(u,t,.0020),.0015,gasket,74);
      stitch(u=>sleeve(u,t===.032?.067:.93,.0024),72,.00041);
    }
    // Broad thin thermal knit sweeps over the upper chest and back, stopping
    // before the side port. The piping reads as knitted tracer, not a tube.
    const fan=(u,v)=>{
      const a=sign*(.49+2.19*u);
      const center=.701+.059*Math.sin(.32+u*2.34);
      return textile(a,center+(.029*v-.018)*(.59+.41*Math.sin(u*Math.PI)),.0018);
    };
    sewSurface(fan,channels,61,16);
    for(const v of [.02,.29,.58,.87])
      seam(u=>fan(u,v),v===.02?.00162:.00092,v===.02?gasket:micro,58);
    for(let n=0;n<20;n++)stitch(t=>fan((n+.36)/20,t),8,.00038);

    const sweep=(u,v)=>{
      const y=.331+.292*v;
      const a=sign*(.56+.69*Math.sin(Math.PI*.69*v)+u*(.179-.048*v));
      return textile(a,y,.0013);
    };
    sewSurface(sweep,flex,25,52);
    seam(t=>sweep(.024,t),.00122,stitching,56);
    stitch(t=>sweep(.11,t),49,.00050);
  }
  const spine=(u,v)=>{
    const a=2.46+1.34*u;
    return textile(a,.359+.255*v+.016*Math.sin(u*Math.PI),.0015);
  };
  sewSurface(spine,channels,52,36);
  for(let n=0;n<16;n++)stitch(t=>spine(t,.028+n*.061),40,.00038);
  for(const u of [.025,.975])seam(t=>spine(u,t),.00152,gasket,47);
  // Heat-transfer ports are proud of the knit by just the clearance needed
  // for the keyed dry-break collars. The hoses remain the color identifiers.
  for(const [theta,y] of [[1.11,.743],[1.76,.530]]){
    const boundary=(u,v)=>textile(theta+(u-.5)*.23,y+(v-.5)*.059,.006+.0015*Math.sin(v*Math.PI));
    sewSurface(boundary,flex,23,22);
    for(const v of [.075,.925])seam(u=>boundary(u,v),.00136,stitching,24);
    for(const u of [.07,.93])stitch(t=>boundary(u,t),21,.00042);
  }

  // Retaining cup pairs keep the isolated dry-break ends on the same side of the fitting bench.
  roundBeam([.444,.032,-.168],[.444,.247,-.168],.010,green,hanger);
  roundBeam([.444,.182,-.168],[.444,.182,.074],.009,aluminum,hanger);
  block([.165,.020,.058],[.432,.184,.062],dark,hanger);
  for(const [index,matter,theta,startY] of [[0,greenHose,1.11,.743],[1,redHose,1.76,.530]]){
    const dockX=.390+index*.096;
    const from=textile(theta,startY,.015);
    const routing=index?[
      [.284,.508,.071],[.424,.434,.162],[.491,.343,.136],
    ]:[
      [.286,.667,.120],[.286,.464,.166],[.319,.324,.135],
    ];
    const tube=path([from,[from[0]+.054,startY-.010,from[2]+.039],
      ...routing,[dockX,.273,.076],[dockX,.225,.071]],.0090,matter,hanger,78);
    for(let i=0;i<42;i++){
      const t=i/88;
      const pt=tube.getPointAt(t), tangent=tube.getTangentAt(t);
      const ring=new T.Mesh(new T.TorusGeometry(.00935,.00061,6,20),i%5===0?micro:canvasWebbing);
      ring.position.copy(pt);ring.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),tangent);
      hanger.add(ring);
    }
    for(const [site,sign] of [[0,-1],[1,1]]){
      const pt=tube.getPointAt(site), axis=tube.getTangentAt(site);
      for(const [offset,length,radius,finish] of [[-.003,.014,.0117,canvasWebbing],[.009,.012,.0138,aluminum],[.019,.013,.0142,bronze],[.029,.009,.0123,dark]]){
        const pos=pt.clone().addScaledVector(axis,sign*offset);
        const end=cylinder(radius,length,pos.toArray(),finish,hanger,offset===.019?12:32);
        end.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis);
      }
    }
    for(const dx of [-.025,.024]){
      const rest=block([.012,.023,.035],[dockX+dx,.198,.069],aluminum,hanger);
      rest.rotation.z=-dx*2;
    }
  }

  // A short sewn access leaf protects the side closure without covering either fluid port.
  const openSeam=new T.Group();
  const fabricHinge=textile(.98,.546,.0145);
  openSeam.position.set(...fabricHinge);
  hanger.add(openSeam);
  const leafShape=(u,v,depth=0)=>{
    const p=textile(.98+.48*u,.471+.158*v+.004*Math.sin(Math.PI*u),
      .0145+depth+u*(.0022*Math.sin(v*8)+.0021));
    return p.map((value,i)=>value-fabricHinge[i]);
  };
  const leafUnder=(u,v)=>textile(.995+.44*u,.479+.139*v,
    .0088+.0019*Math.sin(Math.PI*u));
  sewSurface(leafUnder,backing,26,28);
  sewSurface((u,v)=>leafShape(u,v,-.0037),backing,31,30,openSeam);
  sewSurface(leafShape,relief,34,39,openSeam);
  for(const v of [0,1]){
    seam(t=>leafShape(t,v,.0015),.00155,gasket,24,openSeam);
    stitch(t=>leafShape(t,v===0?.017:.981,.001),28,.00055,openSeam);
  }
  for(const u of [0,1]){
    seam(t=>leafShape(u,t,.0012),.00145,stitching,24,openSeam);
    stitch(t=>leafShape(u===0?.026:.974,t,.002),35,.00051,openSeam);
  }
  for(const v of [.24,.53,.76]){
    seam(u=>leafUnder(u,v),.0014,stitching,26);
    stitch(u=>leafUnder(u,v+.047),18,.00040);
  }
  // The articulated inspection arm holds the cloth edge clear while both dry breaks are parked.
  const workingEnd=new T.Vector3(...leafShape(.95,.47,.0045));
  const pullTab=new T.Mesh(new T.TorusGeometry(.0081,.00215,8,23),bronze);
  pullTab.position.copy(workingEnd);
  pullTab.rotation.y=Math.PI*.36;
  openSeam.add(pullTab);
  const mount=new T.Vector3(.579,.568,.244);
  block([.078,.019,.114],[mount.x,-.073,mount.z-.043],slate,hanger);
  roundBeam([mount.x,-.062,mount.z-.043],[mount.x,mount.y-.016,mount.z-.043],.0085,green,hanger);
  roundBeam([mount.x,mount.y,mount.z-.043],[mount.x,mount.y,mount.z],.0093,bronze,hanger);
  cylinder(.019,.020,[mount.x,mount.y-.007,mount.z-.033],aluminum,hanger,31);
  const arm=cylinder(.0102,1,mount.toArray(),dark,hanger,30);
  const sliding=cylinder(.0055,1,mount.toArray(),aluminum,hanger,22);
  const eye=cylinder(.0094,.009,workingEnd.toArray(),bronze,hanger,20);
  const normal=new T.Vector3(0,1,0);
  const armDiff=new T.Vector3(),armEnd=new T.Vector3();
  function showFitting(elapsed){
    openSeam.rotation.y=-.71*T.MathUtils.smootherstep(elapsed,700,2350);
    openSeam.updateMatrix();
    armEnd.copy(workingEnd).applyMatrix4(openSeam.matrix);
    armDiff.subVectors(armEnd,mount);
    const distance=armDiff.length();
    arm.position.copy(mount).addScaledVector(armDiff,.22);
    arm.quaternion.setFromUnitVectors(normal,armDiff.clone().normalize());
    arm.scale.y=distance*.44;
    sliding.position.copy(mount).addScaledVector(armDiff,.69);
    sliding.quaternion.copy(arm.quaternion);
    sliding.scale.y=distance*.62;
    eye.position.copy(armEnd);
    eye.quaternion.copy(arm.quaternion);
  }
  showFitting(0);

  // Instrument tray and sealed fitting caliper. Ribbed handles give the objects a hand scale.
  const tray = new T.Group();
  tray.position.set(.411,.899,-.105);
  tray.rotation.y=-.12;
  scene.add(tray);
  block([.403,.014,.253],[0,.009,0],slate,tray);
  for(const x of [-.195,.195])block([.010,.029,.25],[x,.023,0],bronze,tray);
  for(const z of [-.122,.122])block([.390,.029,.010],[0,.023,z],bronze,tray);
  const caliper=path([[-.136,.034,-.071],[-.177,.038,-.004],[-.093,.041,.080],[.045,.041,.087],[.133,.040,.016],[.144,.033,-.069]],.0065,aluminum,tray);
  for(const [t,color] of [[.08,greenHose],[.92,redHose]]){
    const pt=caliper.getPoint(t);
    const handle=cylinder(.013,.043,pt.toArray(),color,tray,16);
    handle.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),caliper.getTangent(t));
  }
  for(let i=0;i<9;i++)block([.0021,.001,.018],[.011+i*.016,.024,-.012],bronze,tray,false);
  block([.185,.009,.034],[.063,.018,-.012],green,tray);
  block([.019,.017,.049],[.062,.030,-.012],aluminum,tray);

  // Folded fitting cloth sits under the illumination, with imperfect seam and hems.
  const pad=new T.Group();
  pad.position.set(-.718,.908,-.229);
  pad.rotation.y=.105;
  scene.add(pad);
  const padFinish=m(0x766857,.92,0,{map:cloth,bumpMap:cloth,bumpScale:.0022});
  for(let i=0;i<5;i++){
    mesh(new T.CylinderGeometry(.017,.017,.302,14,1,false,0,Math.PI),padFinish,[0,.003+i*.003,.090-i*.034],pad).rotation.z=Math.PI/2;
    block([.302,.003,.05],[0,.002+i*.003,.074-i*.034],padFinish,pad);
  }
  for(let x=-.120;x<=.125;x+=.010)block([.005,.00035,.00065],[x,.018,.015],thread,pad,false);

  const hemisphere = new T.HemisphereLight(0xb9c9cb,0x4e4942,.76);
  const practical = new T.SpotLight(0xffdab0,17.4,5,.43,.69,1.95);
  practical.position.set(-.81,2.42,.32);
  practical.target.position.set(-.27,1.57,-.345);
  practical.castShadow=true;
  practical.shadow.mapSize.set(1536,1536);
  practical.shadow.normalBias=.002;
  practical.shadow.radius=3.1;
  const side = new T.DirectionalLight(0xa4d6df,1.76);
  side.position.set(1.82,2.43,1.22);
  side.target.position.set(.12,1.40,-.54);
  const edge=new T.PointLight(0x9be2e7,4.7,3.0,2.0);
  edge.position.set(.77,1.54,-1.17);
  scene.add(hemisphere,practical,practical.target,side,side.target,edge);
  return {scene,hanger,showFitting};
}

export function positionIntakeCamera(camera,width,height,elapsed) {
  const t=T.MathUtils.smootherstep(elapsed,0,2450);
  const narrow = width/height<1.15;
  camera.position.set(.59-.035*t,1.54-.009*t,1.41-.072*t);
  camera.aspect=width/height;
  camera.fov=32.5 + (narrow?8.5:0);
  camera.lookAt(-.098+.061*t,1.476+.012*t,-.431);
  camera.updateProjectionMatrix();
}

function dispose(scene){
  const resources=new Set();
  if(scene.environment)resources.add(scene.environment);
  scene.traverse(item=>{
    if(!item.isMesh)return;
    resources.add(item.geometry);
    resources.add(item.material);
    if(item.material.map)resources.add(item.material.map);
    if(item.material.bumpMap)resources.add(item.material.bumpMap);
  });
  for(const resource of resources)resource.dispose();
}

export function configureIntakeRenderer(renderer){
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.02;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;
  renderer.shadowMap.needsUpdate=true;
}

class IntakeAlcove extends HTMLElement {
  connectedCallback(){
    const motion=matchMedia('(prefers-reduced-motion: reduce)');
    if(motion.matches)return;
    this.pending=requestAnimationFrame(()=>this.open());
  }

  open(){
    if(!this.isConnected)return;
    let scene,renderer,observer,frame;
    try{
      const view=buildIntakeAlcove();
      scene=view.scene;
      renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
      configureIntakeRenderer(renderer);
      const canvas=renderer.domElement;
      this.append(canvas);
      const camera=new T.PerspectiveCamera(37,1,.032,14);
      let width,height,time,previous;
      const render=now=>{
        if(!this.isConnected)return;
        const w=this.clientWidth,h=this.clientHeight;
        if(!w||!h)return;
        if(width!==w||height!==h){
          width=w;height=h;
          renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.35,1520/w));
          renderer.setSize(w,h,false);
        }
        time??=now;
        const elapsed=now-time;
        if(!previous||now-previous>34||elapsed>=2480){
          positionIntakeCamera(camera,width,height,elapsed);
          view.showFitting(elapsed);
          if(elapsed<2600)renderer.shadowMap.needsUpdate=true;
          renderer.render(scene,camera);
          this.dataset.render='ready';
          previous=now;
        }
        if(elapsed<2680)frame=requestAnimationFrame(render);
      };
      const release=()=>{
        cancelAnimationFrame(frame);
        observer?.disconnect();
        dispose(scene);
        renderer.dispose();
        renderer.forceContextLoss();
        canvas.remove();
      };
      this.release=release;
      observer=new ResizeObserver(()=>{
        cancelAnimationFrame(frame);
        frame=requestAnimationFrame(render);
      });
      observer.observe(this);
      canvas.addEventListener('webglcontextlost',()=>{
        this.dataset.render='fallback';
        cancelAnimationFrame(frame);
      },{once:true});
      frame=requestAnimationFrame(render);
    }catch{
      this.dataset.render='fallback';
      if(scene)dispose(scene);
      renderer?.dispose();
    }
  }

  disconnectedCallback(){
    cancelAnimationFrame(this.pending);
    this.release?.();
  }
}
if(!customElements.get('clinic-intake-alcove'))customElements.define('clinic-intake-alcove',IntakeAlcove);
