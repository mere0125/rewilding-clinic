import { buildPatient } from './clinic-patient.js?v=3';

// A one-room section of the clinic, with the independent outdoor-air system
// and the two selectable recirculation paths drawn at architectural scale.
export function buildLivingEnvironments(T, {inspection=false} = {}) {
  const root = new T.Group();
  root.name = 'Living Environments department';
  const room = new T.Group(), ducts = new T.Group(), filter = new T.Group();
  room.name = 'Dormancy ward and daylight service bay';
  ducts.name = 'Outdoor air and selectable return ductwork';
  filter.name = 'Sealed living root-media cartridge';
  root.add(room, ducts, filter);

  const seeded = start => {
    let value = start;
    return () => ((value = (Math.imul(value, 1664525) + 1013904223) >>> 0) / 4294967296);
  };
  const random = seeded(71122);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const M = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .65, ...options });
  function texture(width, height, draw, repeat = [1,1]) {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = width;
    c.height = height;
    draw(c.getContext('2d'), width, height);
    const image = new T.CanvasTexture(c);
    image.colorSpace = T.SRGBColorSpace;
    image.anisotropy = 4;
    image.wrapS = image.wrapT = T.RepeatWrapping;
    image.repeat.set(...repeat);
    return image;
  }
  function grain(dark, pale, inc, repeat = [1,1]) {
    return texture(256,256,(c,w,h)=>{
      const shade = c.createLinearGradient(0,0,w,h);
      shade.addColorStop(0,dark);
      shade.addColorStop(.48,pale);
      shade.addColorStop(1,dark);
      c.fillStyle=shade;
      c.fillRect(0,0,w,h);
      for(let i=0;i<4800;i++){
        c.fillStyle=i%2?'#190f0f13':'#fdedc71a';
        const size=.4+random()*2.2;
        c.fillRect(random()*w,random()*h,inc*size,size*.48);
      }
    },repeat);
  }
  const stoneGrain=grain('#918a77','#b4b09e',1.6,[3,3]);
  const brassGrain=grain('#7f674d','#ad8e6b',4,[1.2,1]);
  const woven=grain('#b4ae93','#d2cbb2',1,[2.2,3]);
  const timberMap=grain('#835e44','#b38762',8,[1,1.5]);
  const grit=grain('#434032','#695941',1,[4,2]);
  const wall=M('#b4b6a6',{map:stoneGrain,bumpMap:stoneGrain,bumpScale:.011});
  const warmPlaster=M('#c3b29f',{map:stoneGrain,bumpMap:stoneGrain,bumpScale:.009});
  const mineral=M('#708681',{map:stoneGrain,bumpMap:stoneGrain,bumpScale:.012});
  const floor=M('#9d9b88',{map:stoneGrain,bumpMap:stoneGrain,bumpScale:.007,roughness:.49});
  const slate=M('#52635d',{map:stoneGrain,bumpMap:stoneGrain,bumpScale:.014,roughness:.46});
  const timber=M('#b88760',{map:timberMap,bumpMap:timberMap,bumpScale:.005});
  const cleanCeramic=M('#c3c3a9',{roughness:.44});
  const charcoal=M('#202d2e',{roughness:.60,metalness:.35});
  const black=M('#131b1b',{roughness:.86});
  const bronze=M('#bd9f77',{map:brassGrain,roughness:.37,metalness:.59});
  const oxidized=M('#6f8c83',{map:brassGrain,bumpMap:brassGrain,bumpScale:.008,roughness:.45,metalness:.47});
  const alloy=M('#aeb4aa',{roughness:.36,metalness:.64});
  const gasket=M('#273b35',{roughness:.91});
  const glass=M('#b9e2d0',{transparent:true,opacity:.105,roughness:.10,metalness:.08,depthWrite:false});
  const skylight=M('#a6c9d2',{transparent:true,opacity:.24,roughness:.19,metalness:.12,depthWrite:false});
  const linen=M('#c9c3ad',{map:woven,bumpMap:woven,bumpScale:.0027,roughness:.9});
  const mossLinen=M('#84948a',{map:woven,bumpMap:woven,bumpScale:.0021,roughness:.88});
  const warmLight=M('#fff0b9',{emissive:'#eebc7b',emissiveIntensity:1.3,roughness:.28});
  const dimLight=M('#a5c9bf',{emissive:'#60ac9f',emissiveIntensity:.76,roughness:.33});
  const waterLine=M('#7ccfc3',{roughness:.45,metalness:.18});
  const inspectionGlass=inspection ? new T.MeshPhysicalMaterial({
    color:'#c1d9c0',transparent:true,opacity:.19,depthWrite:false,
    roughness:.13,metalness:.045,clearcoat:.85,clearcoatRoughness:.16,
  }) : glass;
  const plantRoots=['#b8a27d','#cfb790','#9d7956','#dbbf97'].map(color=>M(color,{roughness:.96}));
  const substrate=M('#9c8266',{map:grit,bumpMap:grit,bumpScale:.024,roughness:.98});
  const substrateBrown=M('#755c47',{map:grit,bumpMap:grit,bumpScale:.022,roughness:.9});
  const ceramicMedia=M('#aa795a',{map:grit,bumpMap:grit,bumpScale:.017,roughness:.88});

  function mesh(geometry, material, x, y, z, parent = root, cast = true) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x,y,z);
    object.castShadow = cast && !material.transparent;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  const unitBox = new T.BoxGeometry(1,1,1);
  const sphereGeo = new T.SphereGeometry(1,16,10);
  function box(x,y,z,w,h,d,mat,parent=root,cast=true) {
    const block=mesh(unitBox,mat,x,y,z,parent,cast);
    block.scale.set(w,h,d);
    return block;
  }
  function softBox(x,y,z,w,h,d,radius,mat,parent=root) {
    const left=-w/2,right=w/2,bottom=-h/2,top=h/2,r=radius;
    const shape=new T.Shape();
    shape.moveTo(left+r,bottom);
    shape.lineTo(right-r,bottom);shape.quadraticCurveTo(right,bottom,right,bottom+r);
    shape.lineTo(right,top-r);shape.quadraticCurveTo(right,top,right-r,top);
    shape.lineTo(left+r,top);shape.quadraticCurveTo(left,top,left,top-r);
    shape.lineTo(left,bottom+r);shape.quadraticCurveTo(left,bottom,left+r,bottom);
    const rounded=new T.ExtrudeGeometry(shape,{
      depth:d,steps:1,curveSegments:4,bevelEnabled:true,
      bevelThickness:Math.min(.014,r*.23),bevelSize:Math.min(.014,r*.23),bevelSegments:2
    });
    rounded.translate(0,0,-d/2);
    return mesh(rounded,mat,x,y,z,parent);
  }
  function sphere(x,y,z,sx,sy,sz,material,parent=root) {
    const o=mesh(sphereGeo,material,x,y,z,parent);
    o.scale.set(sx,sy,sz);
    return o;
  }
  function pipe(points,r,mat,parent=root,cast=true,segments=null,open=false) {
    const curve=new T.CatmullRomCurve3(points.map(point=>V(...point)),false,'centripetal');
    const geometry=new T.TubeGeometry(curve,segments??Math.max(7,points.length*7),r,open?20:10,false);
    return {object:mesh(geometry,mat,0,0,0,parent,cast),curve};
  }
  function rod(start,end,r,mat,parent=root) {
    const first=V(...start), delta=V(...end).sub(first);
    if(delta.lengthSq()<1e-10)return null;
    const center=first.addScaledVector(delta,.5);
    const o=mesh(new T.CylinderGeometry(r,r,delta.length(),14),mat,...center.toArray(),parent);
    o.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());
    return o;
  }
  const arcGeometry=new Map();
  function ring(position,axis,radius,section,mat,parent=root) {
    const key=radius+':'+section;
    if(!arcGeometry.has(key))arcGeometry.set(key,new T.TorusGeometry(radius,section,6,24));
    const o=mesh(arcGeometry.get(key),mat,...position,parent);
    o.quaternion.setFromUnitVectors(V(0,0,1),V(...axis).normalize());
    return o;
  }
  function rivets(x,y,z,dx,dy,parent=root) {
    for(const a of [-1,1])for(const b of [-1,1]){
      rod([x+a*dx,y+b*dy,z-.011],[x+a*dx,y+b*dy,z+.005],.008,bronze,parent);
    }
  }
  function label(title,subtitle,x,y,z,w,h,colors=['#132927','#e9d2a8'],parent=room) {
    box(x,y,z-.026,w+.035,h+.035,.040,charcoal,parent);
    const image=texture(832,Math.max(112,Math.round(832*h/w)),(c,ww,hh)=>{
      c.fillStyle=colors[0];c.fillRect(0,0,ww,hh);
      c.strokeStyle=colors[1]+'4d';c.lineWidth=2;c.strokeRect(9,9,ww-18,hh-18);
      c.fillStyle=colors[1];
      const size=Math.min(58,Math.round(ww/(title.length*.61)));
      c.font='600 '+size+'px sans-serif';c.textBaseline='middle';
      c.fillText(title,29,hh*(subtitle?.37:.52),ww-58);
      if(subtitle){
        c.fillStyle=colors[1]+'c8';c.font='500 '+Math.max(19,Math.min(29,Math.round(ww/(subtitle.length*.58))))+'px monospace';
        c.fillText(subtitle,30,hh*.72,ww-60);
      }
    });
    const sign=mesh(new T.PlaneGeometry(w,h),M(image?'#ffffff':colors[0],{map:image,emissive:'#627d60',emissiveMap:image,emissiveIntensity:.15}),x,y,z,parent,false);
    rivets(x,y,z-.003,w/2+.004,h/2-.021,parent);
    return sign;
  }

  // The section cuts through a steel curb and a change from ward stone to the
  // wet-service floor. Full heights and access widths remain visible.
  box(0,-.25,-.95,12.56,.42,7.52,charcoal,room);
  box(0,-.058,-.95,12.51,.078,7.44,bronze,room);
  box(-3.14,-.020,-.95,6.20,.039,7.39,floor,room);
  box(3.12,-.019,-.95,6.24,.040,7.39,slate,room);
  for(let i=0;i<19;i++)box(0,.004,-4.43+i*.373,12.54,.004,.010,gasket,room,false);
  for(let i=0;i<16;i++)box(-5.86+i*.785,.003,-.95,.009,.005,7.37,gasket,room,false);
  // The rear wall, liner panels, and daylight clerestory. Most of the dome
  // opens to the viewer as a theatrical cutaway, leaving the framing intact.
  box(-3.15,1.74,-4.64,6.16,3.57,.155,warmPlaster,room);
  box(3.13,1.39,-4.64,6.23,2.84,.161,mineral,room);
  box(-6.21,1.6,-2.1,.134,3.27,5.03,wall,room);
  box(6.24,1.20,-2.68,.137,2.42,3.97,mineral,room);
  box(-.08,1.00,-3.94,.148,2.03,1.31,wall,room);
  box(-.08,1.016,-2.03,.091,2.05,2.27,glass,room,false);
  for(const z of [-3.17,-2.37,-1.57,-.87]){
    box(-.08,1.0,z,.101,2.04,.069,bronze,room);
    box(-.108,.044,z,.19,.088,.149,bronze,room);
  }
  box(-.08,2.060,-2.03,.166,.091,2.31,charcoal,room);
  box(-.08,.067,-2.035,.164,.12,2.30,charcoal,room);
  for(let j=0;j<9;j++){
    const x=-5.95+j*.640;
    box(x,.462,-4.532,.579,.825,.041,timber,room);
    box(x,.915,-4.515,.585,.038,.068,bronze,room);
  }
  for(let j=0;j<8;j++){
    const x=.35+j*.755;
    box(x,.595,-4.544,.693,1.09,.032,mineral,room);
    for(const y of [.102,1.087])rivets(x,y,-4.517,.302,.027,room);
  }
  for(const x of [.12,1.38,2.57,3.77,4.98,6.21]){
    box(x,1.943,-4.534,.082,3.88,.161,charcoal,room);
    rod([x,3.87,-4.50],[x,4.29,-2.59],.025,oxidized,room);
    box(x,4.239,-2.08,.075,.100,1.139,oxidized,room);
  }
  const backGlass=box(3.18,3.444,-4.55,5.99,1.154,.023,skylight,room,false);
  backGlass.renderOrder=4;
  box(3.06,4.282,-2.105,6.31,.109,.084,charcoal,room);
  box(3.13,2.87,-4.54,6.24,.112,.165,charcoal,room);
  box(3.13,4.02,-4.49,6.24,.108,.140,charcoal,room);
  // The bay was inserted beneath a bronze daylight canopy. A shallow
  // asymmetric arc admits high light while shielding the service aisle.
  const spanAt=x=>[[x,3.902,-4.60],[x,4.303,-4.11],[x,4.559,-3.30],
    [x,4.582,-2.63],[x,4.462,-1.58],[x,4.162,-.603]];
  const canopyFrames=[.21,1.43,2.65,3.86,5.07,6.18];
  const canopyGlass=M('#94bcc1',{transparent:true,opacity:.18,depthWrite:false,side:T.DoubleSide,roughness:.25});
  for(const x of canopyFrames){
    pipe(spanAt(x),.041,bronze,room,true,40);
    pipe(spanAt(x).map(([a,b,c])=>[a,b+.039,c]),.013,alloy,room,true,40);
    box(x,4.116,-.603,.104,.108,.12,gasket,room);
    box(x,3.880,-4.60,.132,.136,.103,oxidized,room);
    box(x,4.119,-1.15,.085,.108,1.089,oxidized,room);
  }
  for(let i=0;i<canopyFrames.length-1;i++){
    const a=canopyFrames[i]+.027,b=canopyFrames[i+1]-.027;
    const curve=new T.CatmullRomCurve3(spanAt(a).map(v=>V(...v)));
    const points=[],indices=[],uv=[];
    for(let j=0;j<=22;j++){
      const t=j/22,p=curve.getPoint(t);
      points.push(a,p.y+.005,p.z,b,p.y+.005,p.z);
      uv.push(0,t,1,t);
      if(j>0)indices.push(j*2-2,j*2-1,j*2,j*2-1,j*2+1,j*2);
    }
    const shape=new T.BufferGeometry();
    shape.setAttribute('position',new T.Float32BufferAttribute(points,3));
    shape.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    shape.setIndex(indices);shape.computeVertexNormals();
    mesh(shape,canopyGlass,0,0,0,room,false).renderOrder=3;
  }
  box(3.21,4.145,-.602,6.09,.098,.118,charcoal,room);
  box(3.21,4.092,-.618,5.98,.023,.022,dimLight,room,false);
  for(const x of [.21,6.18]){
    box(x,2.077,-.603,.109,4.154,.107,oxidized,room);
    box(x,.049,-.603,.210,.098,.207,bronze,room);
    rod([x,3.48,-.602],[x,4.11,-1.23],.022,bronze,room);
  }
  const pavilionSky=texture(256,128,(c,w,h)=>{
    const s=c.createLinearGradient(0,0,0,h);
    s.addColorStop(0,'#648e9e');s.addColorStop(.67,'#8db4b4');s.addColorStop(1,'#c6cdb5');
    c.fillStyle=s;c.fillRect(0,0,w,h);
    for(let i=0;i<14;i++){
      const x=random()*w,y=h*.24+random()*h*.61,r=17+random()*33;
      const g=c.createRadialGradient(x,y,r*.08,x,y,r);
      g.addColorStop(0,'#dce6d32e');g.addColorStop(1,'#dce6d300');
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    }
  });
  mesh(new T.PlaneGeometry(6.22,1.64),new T.MeshBasicMaterial({color:'#aac6c5',map:pavilionSky}),3.12,3.52,-4.70,room,false);
  box(-3.09,3.597,-4.47,6.12,.118,.382,bronze,room);
  box(-3.09,3.540,-4.31,5.69,.025,.031,warmLight,room,false);
  box(-5.84,3.15,-3.19,.081,.09,2.35,bronze,room);
  box(-5.79,3.12,-3.19,.028,.03,2.18,warmLight,room,false);
  label('03   Living Environments','Ward air and root-media service bay',-3.33,2.06,-4.511,3.95,.47);
  label('Service bay','Root-media cartridges',4.80,2.28,-4.502,2.08,.35);
  label('Outdoor air','Independent supply',-3.61,2.932,-4.518,1.56,.26);

  for(const x of [.35,4.88,5.42]){
    box(x,.013,-1.22,.21,.020,3.63,bronze,room);
    for(let k=0;k<30;k++)box(x,.026,-2.93+k*.116,.16,.007,.025,charcoal,room,false);
  }
  for(let i=0;i<43;i++){
    const x=.39+i*.128;
    if(i%7<5)box(x,.009,1.18,.069,.008,.020,bronze,room,false);
  }
  // Service position: an uncluttered circulation path in front of both
  // cartridges, dry-floor cable cam plates, and a tethered sampling console.
  box(5.00,.51,-2.99,.83,1.018,.66,charcoal,room);
  box(5.00,1.031,-2.99,.88,.050,.72,bronze,room);
  for(const y of [.27,.56,.80]){
    softBox(5.0,y,-2.641,.70,.205,.037,.017,oxidized,room);
    rod([4.94,y+.040,-2.603],[5.06,y+.040,-2.603],.010,bronze,room);
  }
  label('Service sampling','Pressure and irrigation',5.01,1.346,-3.012,.83,.28,['#182a28','#bad8bc']);
  rod([5.0,1.06,-3.05],[5.0,1.235,-3.05],.036,oxidized,room);
  for(const x of [4.76,5.22]){
    const tube=pipe([[x,1.073,-2.96],[x,1.225,-2.96],[x+.023,1.312,-2.99],[x+.023,1.35,-3.04]],.012,alloy,room);
    tube.object.name='Console sensor cable';
  }

  // The familiar clinic bed, without the algae vat. Local garment ports are
  // capped; this visual keeps room air routing distinct from the garment.
  const bedX=-3.53,bedZ=.07,mattressTop=.860;
  const bed=new T.Group();
  bed.name='Lin in the dormancy ward';
  bed.position.z=bedZ;
  room.add(bed);
  softBox(bedX,.131,.339,1.29,.16,1.88,.069,charcoal,bed);
  softBox(bedX,.386,.341,1.06,.47,1.41,.081,oxidized,bed);
  softBox(bedX,.646,.342,1.38,.119,2.143,.060,bronze,bed);
  softBox(bedX,.774,.342,1.28,.145,2.045,.062,mossLinen,bed);
  const pillow=softBox(bedX,.883,-.438,.644,.104,.349,.041,linen,bed);
  pillow.rotation.x=.08;
  for(const x of [bedX-.482,bedX+.482])for(const z of [-.338,1.048]){
    rod([x,.009,z],[x,.114,z],.040,gasket,bed);
  }
  for(const side of [-1,1]){
    const x=bedX+side*.754;
    pipe([[x,.662,-.19],[x,.767,-.18],[x,.792,.16],[x,.792,.38],[x,.750,.59],[x,.66,.625]],.018,bronze,bed);
    for(const z of [-.18,.62]){
      box(x,.666,z,.095,.080,.058,charcoal,bed);
      rivets(x,.69,z+.036,.024,.016,bed);
    }
  }
  const patientMaterials={sheet:linen,alloy,tubeShoulder:dimLight,tubeBack:bronze};
  const patient=buildPatient(T,{root:bed,bedX,mattressTop,materials:patientMaterials,M,mesh,sphere,pipe,rod,texture,seeded});
  for(const port of patient.ports){
    const end=[port[0]+.0045,port[1]+.006,port[2]];
    rod(port,end,.0129,gasket,bed);
  }
  box(-5.10,.393,-.85,.509,.733,.425,charcoal,room);
  softBox(-5.1,.771,-.86,.612,.053,.462,.019,timber,room);
  softBox(-5.10,.967,-.927,.313,.328,.029,.025,charcoal,room);
  label('Ward active','Base air available',-5.10,.963,-.898,.287,.227,['#203d32','#b5d4ad']);
  box(-1.48,.08,-1.28,.075,.128,.48,charcoal,room);
  rod([-1.48,.138,-1.50],[-1.48,2.70,-1.50],.018,bronze,room);
  rod([-1.48,.138,-1.07],[-1.48,2.70,-1.07],.018,bronze,room);
  box(-1.48,2.72,-1.29,.055,.093,.49,charcoal,room);
  box(-1.48,1.425,-1.284,.019,2.51,.388,glass,room,false);

  // A single planted cartridge. The wet loop descends to its own sump.
  // Recirculated room air uses plenums on either side of this block.
  const filterX=2.74, filterZ=-1.69, filterFront=-.917;
  box(filterX,.19,filterZ,2.99,.35,1.74,charcoal,filter);
  box(filterX,.428,filterZ,2.96,.16,1.68,bronze,filter);
  box(filterX,.52,filterZ,2.80,.070,1.555,oxidized,filter);
  box(filterX,1.142,-2.452,2.78,1.70,.052,substrate,filter);
  box(filterX,2.350,filterZ,2.91,.103,1.631,bronze,filter);
  box(filterX,2.412,filterZ,2.76,.063,1.505,substrateBrown,filter);
  box(filterX,2.537,filterZ,2.98,.177,1.68,charcoal,filter);
  box(filterX,2.643,filterZ,2.95,.057,1.655,oxidized,filter);
  for(const y of [.537,1.209,1.787,2.359]){
    box(filterX,y,filterFront,2.92,.048,.053,gasket,filter);
    box(filterX,y+.021,filterFront+.028,2.89,.027,.042,bronze,filter);
  }
  for(const x of [1.308,2.259,3.220,4.173]){
    box(x,1.438,filterFront,.073,1.91,.074,bronze,filter);
    box(x,1.437,filterFront+.041,.020,1.88,.018,alloy,filter);
    for(const y of [.601,1.183,1.757,2.340])rod([x,y,filterFront+.048],[x,y,filterFront+.062],.013,bronze,filter);
  }
  for(const x of [1.28,4.19]){
    box(x,1.459,filterZ,.075,1.91,1.559,oxidized,filter);
    box(x,1.44,-2.459,.078,1.89,.164,bronze,filter);
    box(x,.05,filterZ,.21,.086,1.45,gasket,filter);
  }
  for(const x of [1.777,2.739,3.692]){
    const pane=box(x,1.439,filterFront+.045,.886,1.716,.023,inspectionGlass,filter,false);
    pane.renderOrder=4;
    rod([x-.321,.649,filterFront+.090],[x-.099,.649,filterFront+.090],.015,bronze,filter);
    for(const dx of [-.321,-.099])rod([x+dx,.649,filterFront+.051],[x+dx,.649,filterFront+.090],.012,bronze,filter);
    box(x,.940,-2.329,.884,.140,.19,ceramicMedia,filter);
    box(x,1.057,-2.360,.876,.083,.121,substrateBrown,filter);
  }
  box(filterX,.564,-1.693,2.75,.037,1.434,substrateBrown,filter);
  box(filterX,.589,-1.003,2.73,.014,.021,dimLight,filter,false);
  box(filterX,2.298,-2.396,2.66,.023,.052,warmLight,filter,false);
  label('Living roots','Optical access to the sealed cartridge',filterX,2.516,filterFront+.097,2.52,.210,['#223530','#d9d7a9'],filter);
  label('Drain plenum','Water loop contained',filterX,.190,-.797,1.73,.192,['#283734','#d0c6a0'],filter);

  if(inspection){
    // Enclose the working bay at the camera end while preserving a clear
    // view from the ward's observation corridor.
    const corridorFrame=M('#263533',{roughness:.48,metalness:.55,map:brassGrain});
    const corridorTrim=M('#9a8265',{roughness:.35,metalness:.62});
    const corridorEdge=5.71, corridorZ=1.59;
    softBox(0,4.647,corridorZ,11.83,.289,.265,.029,corridorFrame,room);
    box(0,4.496,corridorZ+.129,11.77,.016,.049,corridorTrim,room);
    for(const x of [-corridorEdge,corridorEdge]){
      softBox(x,2.329,corridorZ,.263,4.646,.253,.027,corridorFrame,room);
      box(x,2.329,corridorZ+.132,.018,4.475,.018,corridorTrim,room);
      for(const y of [.196,.422,3.846,4.138]){
        rod([x,y,corridorZ+.115],[x,y,corridorZ+.147],.017,corridorTrim,room);
      }
    }
    box(0,.016,1.889,11.6,.033,.106,bronze,room);
    for(const z of [1.92,1.962,2.003])box(0,.034,z,11.6,.014,.007,gasket,room);
    box(0,4.438,1.549,10.99,.032,.059,warmLight,room,false);

    // The quiet ward has an acoustic canopy. It closes the far edge of the
    // frame without placing a wall between the bed and the audience.
    const ceiling=M('#494b40',{map:stoneGrain,roughness:.82});
    const acoustic=M('#756d52',{map:timberMap,roughness:.84});
    box(-3.14,4.13,-4.571,6.04,1.07,.135,ceiling,room);
    box(-3.13,4.652,-2.34,6.12,.178,4.28,ceiling,room);
    for(const z of [-4.12,-3.12,-2.13,-1.13,-.20]){
      box(-3.11,4.519,z,6.04,.118,.065,corridorFrame,room);
      box(-3.11,4.451,z,5.93,.025,.036,bronze,room);
    }
    for(let i=0;i<19;i++){
      const x=-5.92+i*.306;
      box(x,4.364,-1.87,.049,.226,3.28,acoustic,room);
      box(x,4.246,-1.87,.056,.019,3.28,timber,room);
    }
    for(const x of [-5.14,-2.23]){
      box(x,3.65,-4.428,1.004,.042,.051,charcoal,room);
      box(x,3.627,-4.424,.969,.018,.027,warmLight,room,false);
    }
    for(const [x,z] of [[1.16,-.585],[5.19,-.632]]){
      rod([x,.032,z],[x,.904,z],.0205,oxidized,room);
      rod([x,.903,z],[x,1.00,z],.032,bronze,room);
      box(x,.045,z,.118,.067,.105,charcoal,room);
    }
    rod([4.94,.987,-.632],[5.40,.987,-.632],.034,bronze,room);

    // Camera-facing glazing is sealed, with the moist roots in their own
    // compartment. Keep the marks on the inside rather than in the ward.
    const marks=texture(318,520,(c,w,h)=>{
      const draw=seeded(83094);
      for (let i=0;i<190;i++){
        const right=i%2===0;
        const edge=Math.pow(draw(),1.7)*w*.25;
        const x=right?w-13-edge:13+edge,y=19+draw()*(h-38);
        const size=.48+Math.pow(draw(),4.4)*3.1;
        const reflection=c.createRadialGradient(x-size*.27,y-size*.36,0,x,y,size);
        reflection.addColorStop(0,'#f3ffddbd');
        reflection.addColorStop(.22,'#dce7c57a');
        reflection.addColorStop(.63,'#596b5b24');
        reflection.addColorStop(.92,'#19291c52');
        reflection.addColorStop(1,'#22382c00');
        c.fillStyle=reflection;
        c.beginPath();c.ellipse(x,y,size*.75,size,0,0,Math.PI*2);c.fill();
        if(size>2.65) {
          const drip=c.createLinearGradient(x,y,x,y+size*(2.8+draw()*5));
          drip.addColorStop(0,'#cadaaa5a');drip.addColorStop(1,'#cadab400');
          c.fillStyle=drip;c.fillRect(x-.45,y,size*.27,size*7);
        }
      }
    });
    const condensation=new T.MeshBasicMaterial({map:marks,opacity:.71,transparent:true,depthWrite:false,toneMapped:false});

    // Inspection panels bolt into the original four mullions. Polished
    // bevels and a gasket seat make the glazing read at projection distance.
    const enamel=M('#d0d8be',{roughness:.29,metalness:.30});
    const aged=M('#556e60',{metalness:.60,roughness:.31});
    for(const x of [1.308,2.259,3.220,4.173]){
      for(const offset of [-.033,.033]) box(x+offset,1.437,filterFront+.078,.008,1.802,.012,gasket,filter);
      for(const height of [.742,1.438,2.116]){
        box(x,height,filterFront+.070,.081,.074,.033,aged,filter);
        rod([x,height,filterFront+.083],[x,height,filterFront+.099],.0105,enamel,filter);
      }
    }
    for(const x of [1.777,2.739,3.692]){
      const humidPane=mesh(new T.PlaneGeometry(.882,1.684),condensation,x,1.455,filterFront+.061,filter,false);
      humidPane.renderOrder=5;
      for(const y of [.610,2.286]) {
        box(x,y,filterFront+.080,.855,.015,.017,gasket,filter);
        box(x,y+.014,filterFront+.092,.838,.008,.008,enamel,filter);
      }
      // Small reflected glints catch the edge of a removable cartridge.
      box(x-.401,1.464,filterFront+.066,.010,1.477,.011,enamel,filter,false);
      box(x+.402,1.464,filterFront+.066,.005,1.477,.011,aged,filter,false);
      const panelSill=box(x,.447,-1.19,.782,.017,.385,aged,filter);
      panelSill.name='Removable cartridge sill, behind inspection glazing';
      box(x,.507,filterFront+.052,.821,.031,.063,alloy,filter);
      for(let s=0;s<15;s++)box(x-.363+s*.052,.524,filterFront+.060,.023,.008,.025,gasket,filter);
      for(const dx of [-.321,-.099]){
        softBox(x+dx,.649,filterFront+.053,.071,.061,.029,.012,aged,filter);
        rod([x+dx,.649,filterFront+.076],[x+dx,.649,filterFront+.104],.014,enamel,filter);
      }
    }

    // Each light housing is mounted on the canopy rail or the filter frame.
    for(const x of [1.43,2.65,3.86,5.07]){
      box(x,4.077,-.643,.121,.074,.165,aged,room);
      box(x,4.037,-.681,.087,.011,.093,warmLight,room,false);
    }
    box(2.74,2.294,-1.017,2.67,.026,.083,aged,filter);
    box(2.74,2.271,-.999,2.56,.012,.045,dimLight,filter,false);
    const rootSpot=new T.SpotLight('#d9e9ae',9.6,4.1,.69,.65,2);
    rootSpot.position.set(2.74,2.267,-.987);
    rootSpot.target.position.set(2.78,.812,-1.461);
    filter.add(rootSpot,rootSpot.target);
    const sideSpot=new T.SpotLight('#b1e2d9',13.5,6.2,.54,.82,2);
    sideSpot.position.set(3.86,4.032,-.677);
    sideSpot.target.position.set(2.55,2.52,-1.89);
    room.add(sideSpot,sideSpot.target);
  }

  // Reeds above the mineral bed and their roots inside the inspection panel.
  const leaf=texture(128,256,(ctx,w,h)=>{
    const g=ctx.createLinearGradient(0,h,0,0);
    g.addColorStop(0,'#426a44');g.addColorStop(.65,'#6f9860');g.addColorStop(1,'#8da66b');
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    for(let i=0;i<1400;i++){
      ctx.fillStyle=i%2?'#b7d89d32':'#24493137';
      ctx.fillRect(random()*w,random()*h,1+random()*3,1+random()*4);
    }
    ctx.strokeStyle='#c2cd9a8f';ctx.lineWidth=1.5;
    ctx.beginPath();ctx.moveTo(w*.5,h);ctx.quadraticCurveTo(w*.53,h*.54,w*.71,0);ctx.stroke();
  });
  const greens=['#9ebc86','#8bb48b','#bed090','#788a63'].map(color=>M(color,{map:leaf,side:T.DoubleSide,roughness:.68}));
  const leafBase=new T.BufferGeometry(),leafV=[],leafUV=[],leafIX=[];
  for(let row=0;row<=15;row++)for(let col=0;col<=4;col++){
    const t=row/15,s=col/4,u=2*s-1;
    const c=Math.max(.009,Math.sin(t*Math.PI)**.91);
    leafV.push(.11*c*u+.09*t*t,t,-.40*t*t-.028*u*u*c);
    leafUV.push(s,t);
    const i=row*5+col;
    if(row<15&&col<4)leafIX.push(i,i+1,i+5,i+1,i+6,i+5);
  }
  leafBase.setAttribute('position',new T.Float32BufferAttribute(leafV,3));
  leafBase.setAttribute('uv',new T.Float32BufferAttribute(leafUV,2));
  leafBase.setIndex(leafIX);leafBase.computeVertexNormals();
  const swath=[];
  for(let j=0;j<26;j++){
    const x=1.53+j*.095,z=-1.17-random()*.71,y=2.673;
    const length=.30+random()*.63;
    for(let i=0;i<4;i++){
      const blade=mesh(leafBase,greens[(i+j)%greens.length],x+random()*.049,y,z+random()*.039,filter);
      const size=length*(.44+random()*.53);
      blade.scale.set(size*(.89+random()*.41),size,size);
      blade.rotation.set(.06+random()*.55,random()*Math.PI*2,(random()-.50)*1.21);
      swath.push({blade,roll:blade.rotation.z,phase:random()*6.28});
    }
    const rX=x+(random()-.52)*.23,rZ=filterFront-.18-random()*.86;
    const center=[[x,2.365,rZ],[x+.104*Math.sin(j*4),1.936,rZ-.03],
      [rX,1.48,rZ+.08],[rX+(random()-.51)*.14,.63+random()*.16,rZ+.035]];
    const parentRoot=pipe(center,.0067+random()*.0058,plantRoots[j%plantRoots.length],filter,false,18).curve;
    for(let i=0;i<5;i++){
      const progress=(i+1)/6,start=parentRoot.getPointAt(progress).toArray();
      const sign=i%2?1:-1;
      const spread=sign*(.071+random()*.15);
      pipe([start,[start[0]+spread*.52,start[1]-.101,start[2]-.031],[start[0]+spread,start[1]-.233,start[2]+.026]],
        .0019+random()*.001,plantRoots[(i+j)%plantRoots.length],filter,false,9);
    }
  }
  const media=new T.InstancedMesh(new T.DodecahedronGeometry(1,0),ceramicMedia,320);
  const dummy=new T.Object3D(), color=new T.Color();
  for(let i=0;i<media.count;i++){
    dummy.position.set(1.385+random()*2.716,.596+random()*.116,-2.354+random()*1.335);
    dummy.rotation.set(random()*6,random()*6,random()*6);
    const scale=.020+random()*.044;
    dummy.scale.set(scale,.58*scale,scale);
    dummy.updateMatrix();
    media.setMatrixAt(i,dummy.matrix);
    media.setColorAt(i,color.setHSL(.054+random()*.062,.26+random()*.14,.42+random()*.22));
  }
  media.instanceMatrix.needsUpdate=true;
  media.instanceColor.needsUpdate=true;
  filter.add(media);

  const irrigationEntry=[4.274,.444,-2.20];
  const irrigation=pipe([irrigationEntry,[4.453,.453,-2.20],[4.64,.806,-2.20],[4.64,2.536,-2.20],[4.45,2.73,-2.20],[4.10,2.742,-2.20],[1.50,2.742,-2.20]],.032,waterLine,filter);
  irrigation.object.name='Closed irrigation manifold';
  for(const y of [.719,1.194,1.83,2.406]){
    ring([4.639,y,-2.201],[0,1,0],.034,.010,alloy,filter);
    box(4.508,y,-2.201,.221,.035,.067,gasket,filter);
  }
  for(const x of [1.63,2.16,2.69,3.22,3.75]){
    pipe([[x,2.74,-2.20],[x,2.719,-2.04],[x,2.731,-1.85],[x,2.68,-1.78]],.0095,alloy,filter);
    rod([x,2.68,-1.78],[x,2.634,-1.78],.014,bronze,filter);
  }

  const routeStyles={
    fresh:{shell:'#87a8b2',stripe:'#8fcdd2',pulse:'#b9faff'},
    common:{shell:'#618a81',stripe:'#80c7b3',pulse:'#a6f6d7'},
    root:{shell:'#627d63',stripe:'#adc98b',pulse:'#daf6a8'},
    bypass:{shell:'#8b6d47',stripe:'#e1a66b',pulse:'#ffd190'},
  };
  const particles=[];
  const dotTexture=texture(64,64,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);
    g.addColorStop(0,'#ffffff');g.addColorStop(.24,'#ffffffdc');
    g.addColorStop(.54,'#ffffff4e');g.addColorStop(1,'#ffffff00');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  function duct(points,r,category,{shell=true,rate=.16,count=21,collars=6}={}){
    const style=routeStyles[category];
    const shellMat=M(style.shell,{transparent:true,opacity:.17,depthWrite:false,roughness:.22,metalness:.17});
    const trajectory=shell?pipe(points,r,shellMat,ducts,false,64,true).curve:
      new T.CatmullRomCurve3(points.map(point=>V(...point)),false,'centripetal');
    if(shell){
      for(let i=0;i<collars;i++){
        const t=.012+(.977*i/Math.max(1,collars-1));
        const at=trajectory.getPointAt(t),direction=trajectory.getTangentAt(t);
        ring(at.toArray(),direction.toArray(),r+.005,.014,bronze,ducts);
        ring(at.clone().addScaledVector(direction,.029).toArray(),direction.toArray(),r-.002,.006,oxidized,ducts);
      }
      // A small inspection stripe is recessed from outer collars along the
      // upper edge, so it stays aligned during turns.
      const edge=Array.from({length:54},(_,i)=> {
        const t=i/53,at=trajectory.getPointAt(t),direction=trajectory.getTangentAt(t);
        const side=V(0,.38,1).addScaledVector(direction,-direction.dot(V(0,.38,1))).normalize();
        return at.addScaledVector(side,r*.992).toArray();
      });
      const indicator=M(style.stripe,{roughness:.38,emissive:style.stripe,emissiveIntensity:.24});
      pipe(edge,inspection?.0115:.0085,indicator,ducts,false,76);
      shellMat.userData.indicator=indicator;
    }
    const positions=new Float32Array(count*3);
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.BufferAttribute(positions,3));
    const material=new T.PointsMaterial({color:style.pulse,map:dotTexture,transparent:true,opacity:.92,
      size:r*.44,sizeAttenuation:true,depthWrite:false,blending:T.AdditiveBlending});
    const pointsObject=new T.Points(geometry,material);
    pointsObject.frustumCulled=false;
    pointsObject.renderOrder=7;
    ducts.add(pointsObject);
    particles.push({category,trajectory,geometry,material,object:pointsObject,rate,count,shellMat,fade:0,phase:random()});
  }

  // The fresh-air branch never switches off. The intake plenum and the
  // diffuse ward outlet sit on a separate duct, behind the recovery loop.
  const freshPath=[
    [5.88,3.925,-4.26],[5.60,3.768,-4.03],[5.29,3.51,-3.55],[4.78,3.43,-3.37],
    [1.58,3.43,-3.37],[-.44,3.31,-3.33],[-3.03,3.31,-3.32],[-4.26,3.12,-3.27],[-4.40,2.736,-3.25]
  ];
  duct(freshPath,.139,'fresh',{rate:.105,count:30,collars:12});
  softBox(5.91,3.914,-4.298,.52,.428,.208,.017,charcoal,ducts);
  for(let j=0;j<9;j++)box(5.915,3.763+j*.036,-4.170,.412,.009,.069,bronze,ducts);
  softBox(-4.40,2.589,-3.25,.492,.392,.326,.033,charcoal,ducts);
  for(let j=0;j<7;j++)box(-4.40,2.461+j*.040,-3.069,.380,.012,.062,alloy,ducts);

  const collector = [
    [-5.58,2.23,-1.91],[-5.58,2.48,-1.91],[-5.37,2.92,-1.91],[-4.71,3.18,-1.91],
    [-2.68,3.223,-1.96],[-.80,3.223,-1.96],[.29,3.223,-1.96],[.67,3.223,-1.752]
  ];
  duct(collector,.148,'common',{count:26,collars:10});
  softBox(-5.58,2.199,-1.92,.52,.334,.305,.039,charcoal,ducts);
  for(let i=0;i<6;i++)box(-5.58,2.08+i*.045,-1.731,.40,.010,.053,oxidized,ducts);
  const fanSplit=[.70,3.223,-1.752], merge=[4.77,3.596,-2.83];
  softBox(.71,3.236,-1.76,.425,.350,.425,.056,bronze,ducts);
  softBox(merge[0],merge[1],merge[2],.419,.38,.408,.050,bronze,ducts);
  const biologicalIn=[fanSplit,[.988,3.214,-1.73],[1.186,2.981,-1.64],[1.18,2.719,-1.67],
    [1.17,2.449,-1.74],[1.343,2.209,-1.80]];
  duct(biologicalIn,.127,'root',{count:14,collars:7});
  const biologicalOut=[[4.142,.740,-1.85],[4.351,.74,-1.85],[4.596,.98,-1.947],[4.673,1.53,-1.998],
    [4.673,2.756,-1.998],[4.757,3.33,-2.237],merge];
  duct(biologicalOut,.129,'root',{count:15,collars:8});
  // Multiple tracer paths follow the downward flow visible behind glazing.
  for(let i=0;i<4;i++){
    const x=1.61+i*.626;
    duct([[1.41,2.22,-1.845],[x,2.168,-1.376],[x,1.857,-1.174],[x+.022,1.262,-1.148],
      [x+.15,.823,-1.21],[4.142,.74,-1.85]],.076,'root',{shell:false,rate:.16,count:8});
  }
  const bypassPath=[
    fanSplit,[.965,3.242,-1.741],[1.201,3.424,-1.629],[1.70,3.591,-1.636],
    [3.53,3.591,-1.636],[4.22,3.584,-1.758],[4.499,3.596,-2.25],merge
  ];
  duct(bypassPath,.155,'bypass',{count:23,collars:9});
  const recirculation=[
    merge,[4.502,3.596,-2.83],[2.11,3.596,-2.81],[-.18,3.561,-2.78],
    [-2.41,3.466,-2.753],[-2.66,3.084,-2.738],[-2.655,2.704,-2.706],[-2.64,2.61,-2.54]
  ];
  duct(recirculation,.135,'common',{rate:.108,count:29,collars:12});
  softBox(-2.64,2.598,-2.47,.574,.351,.249,.031,charcoal,ducts);
  for(let i=0;i<7;i++)box(-2.64,2.479+i*.039,-2.315,.473,.013,.076,alloy,ducts);

  // Hang ductwork from steel ribs rather than leaving it suspended over the
  // section. Branch dampers remain in the service bay, clear of the bed.
  for(const x of [1.45,2.76,4.31]){
    for(const [y,z] of [[3.60,-1.646],[3.59,-2.816],[3.43,-3.374]]){
      ring([x,y,z],[1,0,0],.166,.014,gasket,ducts);
      rod([x,y+.179,z-.043],[x,4.178,z-.043],.011,alloy,ducts);
      rod([x,y+.179,z+.043],[x,4.178,z+.043],.011,alloy,ducts);
      box(x,4.181,-2.72,.058,.080,1.605,charcoal,ducts);
    }
  }
  for(const x of [-4.67,-3.11,-1.63]){
    rod([x,3.196,-1.954],[x,3.665,-4.356],.010,oxidized,ducts);
  }
  const rootDamper=new T.Group(), bypassDamper=new T.Group();
  rootDamper.position.set(1.182,2.832,-1.655);
  bypassDamper.position.set(2.45,3.596,-1.636);
  ducts.add(rootDamper,bypassDamper);
  const rootVane=mesh(new T.CircleGeometry(.110,28),M('#a5b39b',{roughness:.35,metalness:.65,side:T.DoubleSide}),0,0,0,rootDamper);
  const bypassVane=mesh(new T.CircleGeometry(.136,28),M('#b39670',{roughness:.32,metalness:.61,side:T.DoubleSide}),0,0,0,bypassDamper);
  rod([-.134,0,0],[.134,0,0],.014,bronze,rootDamper);
  rod([0,0,-.168],[0,0,.168],.014,bronze,bypassDamper);
  softBox(2.45,3.597,-1.418,.201,.145,.137,.018,bronze,ducts);
  softBox(1.179,2.832,-1.47,.171,.173,.125,.021,bronze,ducts);
  box(2.450,3.611,-1.334,.097,.023,.015,dimLight,ducts,false);
  box(1.180,2.838,-1.398,.085,.025,.014,warmLight,ducts,false);
  let statusRoot, statusBypass, bypassSpindle, serviceSpill;
  if(inspection){
    const cap=M('#b0986d',{roughness:.29,metalness:.65});
    for(const [x,y,z] of [[2.45,3.597,-1.348],[1.18,2.838,-1.415]]){
      box(x,y,z,.134,.091,.018,gasket,ducts);
      for(const dx of [-.049,.049]) rod([x+dx,y,z+.010],[x+dx,y,z+.023],.0095,cap,ducts);
    }
    statusRoot=box(1.180,2.838,-1.388,.066,.016,.010,dimLight.clone(),ducts,false);
    statusBypass=box(2.450,3.597,-1.330,.066,.016,.010,warmLight.clone(),ducts,false);
    const serviceLight=M('#edb46e',{emissive:'#ffae46',emissiveIntensity:.1,roughness:.32});
    // A low-profile light pipe set into the metal beside the bypass label.
    const rail=softBox(2.89,3.665,-1.406,1.68,.046,.031,.012,gasket,ducts);
    rail.name='Bypass status light housing';
    statusBypass.userData.rail=box(2.89,3.666,-1.382,1.579,.017,.008,serviceLight,ducts,false);
    serviceSpill=new T.PointLight('#e9a052',0,1.36,2);
    serviceSpill.position.set(2.89,3.673,-1.32);
    ducts.add(serviceSpill);
    const wheel=[2.449,3.598,-1.231];
    const drive=ring(wheel,[0,0,1],.107,.011,cap,ducts);
    drive.name='Damper actuator quadrant';
    for(let i=0;i<13;i++){
      const angle=Math.PI*(.17+i*.056);
      const point=[wheel[0]+.119*Math.cos(angle),wheel[1]+.119*Math.sin(angle),wheel[2]];
      const inner=[wheel[0]+.107*Math.cos(angle),wheel[1]+.107*Math.sin(angle),wheel[2]];
      rod(inner,point,i%3===0?.0032:.0018,alloy,ducts);
    }
    bypassSpindle=new T.Group();
    bypassSpindle.position.set(...wheel);
    ducts.add(bypassSpindle);
    rod([0,0,-.131],[0,0,.019],.029,oxidized,bypassSpindle);
    rod([-.077,0,.013],[.055,0,.013],.0108,cap,bypassSpindle);
    softBox(.066,0,.013,.059,.025,.025,.008,warmLight,bypassSpindle);
  }
  label('Recirculation bypass','Sealed alternative',2.88,3.774,-1.434,2.14,.240,['#32302a','#e2ac72'],ducts);
  for(const x of [2.08,3.68]){
    rod([x,3.889,-1.457],[x,4.122,-1.457],.012,bronze,ducts);
    box(x,4.132,-1.15,.058,.058,.658,charcoal,ducts);
  }
  label('Root-route inlet','Recirculated ward air',1.258,2.891,-1.405,1.36,.178,['#25372c','#bdd399'],ducts);
  rod([1.15,2.891,-1.515],[1.15,2.891,-1.429],.016,bronze,ducts);

  // Purposeful film lighting. Keep the far side cool, with lower amber light
  // from the ward practicals and the cartridge strip beneath its roots.
  function point(color,intensity,distance,position) {
    const light=new T.PointLight(color,intensity,distance,2);
    light.position.set(...position);
    root.add(light);
    return light;
  }
  point('#ffd19f',21.2,6.7,[-4.30,2.51,-2.96]);
  point('#ffd7a4',7.5,5.6,[-5.81,2.35,-1.17]);
  point('#aad9d4',46,8.1,[3.89,3.86,-3.77]);
  point('#a6e2c5',18,6.2,[1.01,1.65,-.361]);
  point('#f5c796',13,5.1,[3.30,2.79,-2.34]);
  const fill=new T.HemisphereLight('#d8eeea','#343128',.35);
  root.add(fill);

  let time=0, switchPosition=0;
  function update(state={},dt=0) {
    const bypass=state.airRoute==='bypass';
    const step=Number.isFinite(dt)?Math.min(.1,Math.max(0,dt)):0;
    time+=step;
    const response=step?1-Math.exp(-step*10):1;
    switchPosition+=((bypass?1:0)-switchPosition)*response;
    rootVane.rotation.x=1.571*(1-switchPosition);
    bypassVane.rotation.y=1.571*switchPosition;
    if(statusRoot) statusRoot.material.emissiveIntensity=.16+1.21*(1-switchPosition);
    if(statusBypass) {
      statusBypass.material.emissiveIntensity=.16+1.21*switchPosition;
      statusBypass.userData.rail.material.emissiveIntensity=.042+1.50*switchPosition;
      serviceSpill.intensity=.83*switchPosition;
    }
    if(bypassSpindle) bypassSpindle.rotation.z=.88-switchPosition*Math.PI/2;
    for(const lane of particles) {
      const available=lane.category==='root'?1-switchPosition:lane.category==='bypass'?switchPosition:1;
      lane.material.opacity=.94*available;
      lane.object.visible=available>.02;
      lane.shellMat.opacity=.08+.14*available;
      if(lane.shellMat.userData.indicator)lane.shellMat.userData.indicator.emissiveIntensity=.08+(inspection?1.28:.64)*available;
      const position=lane.geometry.getAttribute('position');
      for(let i=0;i<lane.count;i++){
        const fraction=(lane.phase+i/lane.count+time*lane.rate)%1;
        const normal=lane.trajectory.getPointAt(fraction);
        position.setXYZ(i,normal.x+.015*Math.sin(i*3.93+time),normal.y+.014*Math.cos(i*1.89+time),normal.z);
      }
      position.needsUpdate=true;
    }
    for(const {blade,roll,phase} of swath)blade.rotation.z=roll+.021*Math.sin(time*.81+phase);
  }
  update();
  return {
    root,
    views:{
      overview:{position:[5.42,4.58,10.3],target:[-.35,.97,-1.31],fov:49},
      ward:{position:[-1.38,2.45,4.23],target:[-3.68,1.37,-1.93],fov:43},
      filter:{position:[6.13,2.90,4.90],target:[2.43,1.72,-1.05],fov:41},
      airflow:{position:[3.93,3.92,6.53],target:[1.78,2.39,-1.60],fov:47},
      inspection:{position:[1.24,2.56,8.32],target:[-.16,2.09,-1.8],fov:39},
    },
    hotspots:[
      {id:'ward',label:'Dormancy ward',position:[-3.60,1.42,.45]},
      {id:'filter',label:'Living root cartridge',position:[2.80,1.66,-.82]},
      {id:'airflow',label:'Recirculation bypass',position:[2.74,3.71,-1.51]},
    ],
    update,
  };
}
