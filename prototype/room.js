import { buildRoomVariants } from './room-variants.js?v=2';

// Lin's apartment. The exterior is a short, modeled view across the same block,
// so shifting the camera at the window changes the actual parallax.
export function buildRoom(T, {assetRoot = import.meta.url, deskDiary = false} = {}) {
  const root = new T.Group();
  root.name = 'Room 001';
  const room = new T.Group();
  const exterior = new T.Group();
  root.add(room, exterior);

  const browser = typeof document !== 'undefined';
  const loader = browser && assetRoot ? new T.TextureLoader() : null;
  const asset = (name, srgb, repeats) => {
    if (!loader) return null;
    const tx = loader.load(new URL('./room-assets/' + name, assetRoot).href);
    if (srgb) tx.colorSpace = T.SRGBColorSpace;
    tx.wrapS = tx.wrapT = T.RepeatWrapping;
    tx.repeat.set(...repeats);
    tx.anisotropy = 4;
    return tx;
  };
  let seed = 54167;
  const random = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const surface = (color, roughness = .76, extra = {}) =>
    new T.MeshStandardMaterial({color, roughness, ...extra});
  const plain = (color) => new T.MeshBasicMaterial({color});
  const canvasTexture = (w, h, draw) => {
    if (!browser) return null;
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    const ctx = image.getContext('2d');
    draw(ctx, w, h);
    const tex = new T.CanvasTexture(image);
    tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  const fabricTex = canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#c9c5b9';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) {
      ctx.fillStyle = i % 6 === 0 ? '#d5d0c5' : '#bab6ad';
      ctx.globalAlpha = .35;
      ctx.fillRect(i, 0, 1, h);
      ctx.fillRect(0, i, w, 1);
    }
    ctx.globalAlpha = .18;
    for (let i = 0; i < 6400; i++) {
      ctx.fillStyle = random() > .5 ? '#f4ecdc' : '#898275';
      ctx.fillRect(random()*w, random()*h, 1, 1);
    }
  });
  if (fabricTex) {
    fabricTex.wrapS = fabricTex.wrapT = T.RepeatWrapping;
    fabricTex.repeat.set(3, 3);
  }
  const floorColor = asset('oak-color.jpg', true, [2.7, 2.7]);
  const floorNormal = asset('oak-normal.jpg', false, [2.7, 2.7]);
  const oakMap = asset('oak-color.jpg', true, [1.1, .85]);
  const plasterMap = asset('plaster-color.jpg', true, [2.4, 1.1]);
  const brickMap = asset('brick-color.jpg', true, [2.25, 1.6]);
  const paint = surface('#e3d5bf', .97, {map:plasterMap});
  const cream = surface('#ded6bc', .88);
  const trim = surface('#c9bea7', .65);
  const dark = surface('#302e2a', .43, {metalness:.22});
  const walnut = surface('#85654e', .63, {map:oakMap});
  const oak = surface('#b38e66', .6, {map:oakMap});
  const blue = surface('#5c6a65', .98, {map:fabricTex});
  const offwhite = surface('#e3d8bd', 1, {map:fabricTex});
  const sheet = surface('#ddd5c5', .96, {map:fabricTex});
  const faded = surface('#99856e', 1, {map:fabricTex});
  const stripe = surface('#d5c5a0', 1, {map:fabricTex});
  const chrome = surface('#998e73', .34, {metalness:.62});
  const black = surface('#211e1b', .59);
  const deepGreen = surface('#3b4a42', .93, {map:fabricTex});

  const unitBox = new T.BoxGeometry();
  const piece = (geo, mat, x, y, z, into = room, shadow = true) => {
    const mesh = new T.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    into.add(mesh);
    return mesh;
  };
  const box = (w,h,d,mat,x,y,z,into = room,shadow = true) => {
    const mesh = piece(unitBox, mat, x,y,z,into,shadow);
    mesh.scale.set(w,h,d);
    return mesh;
  };
  const cylinder = (tr,br,h,mat,x,y,z,into = room, segments=24) =>
    piece(new T.CylinderGeometry(tr,br,h,segments),mat,x,y,z,into);
  const lineGeometries = new Map();
  const line = (start,end,r,mat,into = room, segments = 10) => {
    const a = new T.Vector3(...start);
    const b = new T.Vector3(...end);
    const v = b.clone().sub(a);
    const mid = a.clone().lerp(b,.5);
    if(!lineGeometries.has(segments))lineGeometries.set(segments,new T.CylinderGeometry(1,1,1,segments));
    const m = piece(lineGeometries.get(segments),mat,mid.x,mid.y,mid.z,into);
    m.scale.set(r,v.length(),r);
    m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return m;
  };
  const round = (w,h,d,r,mat,x,y,z,into = room) => {
    const geometry = new T.BoxGeometry(w,h,d,8,5,8);
    const p = geometry.attributes.position;
    for (let i=0;i<p.count;i++) {
      const a = new T.Vector3(p.getX(i),p.getY(i),p.getZ(i));
      const b = new T.Vector3(
        T.MathUtils.clamp(a.x,-w*.5+r,w*.5-r),
        T.MathUtils.clamp(a.y,-h*.5+r,h*.5-r),
        T.MathUtils.clamp(a.z,-d*.5+r,d*.5-r)
      );
      a.sub(b).normalize().multiplyScalar(r).add(b);
      p.setXYZ(i,a.x,a.y,a.z);
    }
    geometry.computeVertexNormals();
    return piece(geometry, mat,x,y,z,into);
  };

  // Uneven old plaster, a floor cutaway, and the original deep sash opening.
  const south = -2.43;
  const floor = surface('#bc9a75', .66, {
    map:floorColor, normalMap:floorNormal, normalScale:new T.Vector2(.33,.47)
  });
  box(5.36,.16,5.07,oak,0,-.102,.02,room,false);
  const finish = piece(new T.PlaneGeometry(5.30,5.01),floor,0,-.007,.02,room,false);
  finish.rotation.x = -Math.PI/2;
  box(5.30,.065,5.07,dark,0,-.178,.02,room,false);
  box(.18,3.11,5.04,paint,-2.64,1.55,.02,room);
  box(.18,3.11,3.52,paint,2.64,1.55,-.71,room);
  const wx=-.42, ww=2.56, low=.80, high=2.70;
  const leftEnd=wx-ww/2, rightEnd=wx+ww/2;
  box(leftEnd+2.64,3.1,.22,paint,(leftEnd-2.64)/2,1.55,south,room);
  box(2.64-rightEnd,3.1,.22,paint,(rightEnd+2.64)/2,1.55,south,room);
  box(ww,low,.22,paint,wx,low/2,south,room);
  box(ww,3.1-high,.22,paint,wx,(3.1+high)/2,south,room);
  box(5.35,.135,4.07,cream,0,3.116,-.45,room);
  for (const x of [-2.54,2.54]) {
    box(.065,.154,x < 0 ? 4.9 : 3.43,cream,x,.073,x < 0 ? .01 : -.71);
    box(.07,.02,x < 0 ? 4.9 : 3.43,trim,x,.163,x < 0 ? .01 : -.71);
    box(.075,.087,x < 0 ? 4.9 : 3.43,cream,x,2.985,x < 0 ? .01 : -.71);
  }
  box(5.08,.15,.051,cream,0,.075,-2.305);
  box(5.08,.08,.07,cream,0,2.985,-2.307);
  box(.024,2.95,.021,trim,2.535,1.55,1.05);
  box(.018,2.95,.021,trim,-2.54,1.55,2.42);
  const panelPaint = surface('#e0d3bd', .9);
  for (const x of [leftEnd-.052,rightEnd+.052]) {
    box(.11,high-low+.18,.082,cream,x,(high+low)/2,-2.293);
    box(.022,high-low+.15,.092,trim,x+(x<wx?.048:-.048),(high+low)/2,-2.277);
  }
  box(ww+.22,.104,.09,cream,wx,high+.02,-2.277);
  box(ww+.23,.075,.32,cream,wx,low-.017,-2.262);
  box(ww+.16,.04,.33,trim,wx,low+.022,-2.245);
  box(ww+.036,.067,.077,cream,wx,low-.108,-2.289);
  for (const y of [low+.07,high-.062,1.70]) box(ww,.080,.059,panelPaint,wx,y,-2.444);
  box(.053,high-low,.093,panelPaint,wx,(high+low)/2,-2.414);
  for (const x of [leftEnd+.040,rightEnd-.040]) box(.065,high-low,.077,cream,x,(high+low)/2,-2.436);
  const glass = surface('#bac6bd',.13,{transparent:true,opacity:.075,metalness:.2,depthWrite:false});
  for (const x of [wx-.615,wx+.615]) {
    for(const [y,h] of [[1.265,.73],[2.175,.84]]) {
      box(1.19,h,.017,glass,x,y,-2.443,room,false);
    }
    box(.11,.024,.046,chrome,x,1.715,-2.391);
    box(.066,.014,.024,dark,x+.01,1.72,-2.362);
    for(const y of [1.28,2.18]) box(.018,.040,.016,trim,x-.575,y,-2.393,room,false);
  }
  line([leftEnd-.22,2.86,-2.112],[rightEnd+.23,2.86,-2.112],.015,chrome);
  for (const x of [leftEnd-.197,rightEnd+.197]) {
    box(.073,.081,.015,trim,x,2.846,-2.304);
    for(const y of [2.825,2.867])cylinder(.006,.006,.009,chrome,x,y,-2.292,room,8).rotation.x=Math.PI/2;
    line([x,2.846,-2.297],[x,2.846,-2.099],.009,chrome,room,9);
    line([x,2.846,-2.099],[x,2.868,-2.104],.008,chrome,room,9);
    cylinder(.030,.030,.045,chrome,x,2.86,-2.112).rotation.z=Math.PI/2;
  }
  const gauze = surface('#d7c8a8', .94, {map:fabricTex,side:T.DoubleSide});
  function curtain(x, w, phase) {
    const geometry = new T.PlaneGeometry(w,2.74,38,36);
    const data = geometry.attributes.position;
    for(let i=0;i<data.count;i++) {
      const a = (data.getX(i)+w/2)/w;
      const b = (data.getY(i)+1.37)/2.74;
      const fold = Math.sin(a*22+phase+b*.56)*(.031+.008*(1-b)) + Math.sin(a*42+phase+b*2.5)*.011;
      data.setZ(i,fold*(.65+b*.35) + Math.sin(b*2+a*7)*.024);
      data.setX(i,data.getX(i)*(1-.23*b));
    }
    geometry.computeVertexNormals();
    piece(geometry,gauze,x,1.467,-2.127);
    for(let i=0;i<5;i++) {
      piece(new T.TorusGeometry(.018,.003,6,12),chrome,x+(i-2)*w*.14,2.855,-2.114).rotation.y=Math.PI/2;
    }
  }
  curtain(leftEnd-.036,.45,0);
  curtain(rightEnd+.109,.40,Math.PI/3);
  const radiator = surface('#a9a89b',.73);
  for(let i=0;i<20;i++){
    const x=wx-.80+i*.084;
    round(.061,.43,.155,.026,radiator,x,.327,-2.161);
    if(i%4===0) box(.046,.075,.11,dark,x,.068,-2.182);
  }
  line([wx-.85,.48,-2.164],[wx+.86,.48,-2.164],.023,radiator);
  line([wx+.86,.48,-2.16],[wx+.95,.48,-2.16],.019,chrome);
  line([wx+.95,.48,-2.16],[wx+.95,.2,-2.16],.014,chrome);
  cylinder(.045,.034,.028,chrome,wx+.95,.51,-2.16);

  // Inlay and old hardware tell the age of the room at close range.
  const ivory = surface('#e1dac6',.71);
  for(const [x,y,z,side] of [[-2.532,.32,.59,-1],[2.535,.32,-1.09,1]]) {
    box(.011,.118,.073,ivory,x,y,z);
    for(const sy of [-.021,.021]){
      box(.014,.025,.031,dark,x-side*.006,y+sy,z);
      box(.015,.017,.003,ivory,x-side*.012,y+sy,z-.006);
      box(.015,.017,.003,ivory,x-side*.012,y+sy,z+.005);
    }
  }
  line([-2.543,2.78,-1.82],[-2.543,2.78,1.93],.008,cream);
  line([-2.543,2.79,1.93],[-2.543,.86,1.93],.008,cream);
  const scratches = canvasTexture(768,768,(ctx,w,h)=>{
    ctx.clearRect(0,0,w,h);
    ctx.lineCap='round';
    for(let i=0;i<145;i++) {
      const x=random()*w,y=random()*h;
      ctx.strokeStyle=i%2?'#664f3b28':'#faf4da34';
      ctx.lineWidth=.5+random()*1.4;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+random()*10+4,y+random()*1.9);ctx.stroke();
    }
  });
  const bench = new T.Group();
  bench.position.set(-.23,0,-1.37);
  room.add(bench);
  box(1.54,.061,.731,walnut,0,.795,0,bench);
  box(1.54,.019,.732,oak,0,.824,0,bench);
  if(scratches){
    const patina = piece(new T.PlaneGeometry(1.52,.71),new T.MeshBasicMaterial({map:scratches,transparent:true,depthWrite:false}),0,.835,0,bench,false);
    patina.rotation.x=-Math.PI/2;
  }
  for(const x of [-.67,.67]){
    for(const z of [-.276,.276]){
      const leg=box(.069,.758,.075,walnut,x,.386,z,bench);
      leg.rotation.z=x*.064;
    }
    box(.047,.048,.537,walnut,x,.191,0,bench);
  }
  box(1.34,.074,.049,walnut,0,.727,-.243,bench);
  box(.443,.144,.574,walnut,.47,.704,-.027,bench);
  box(.405,.115,.020,oak,.47,.704,.269,bench);
  box(.131,.025,.036,chrome,.47,.704,.287,bench);
  for(const x of [.418,.522]) box(.026,.029,.014,dark,x,.704,.311,bench);
  const lampShade = surface('#6c7862',.49,{metalness:.10,side:T.DoubleSide});
  cylinder(.114,.12,.037,dark,.515,.846,-.210,bench);
  line([.515,.864,-.21],[.515,1.104,-.21],.015,dark,bench);
  line([.515,1.104,-.21],[.371,1.268,-.21],.012,dark,bench);
  line([.371,1.268,-.21],[.258,1.286,-.07],.012,dark,bench);
  for(const [x,y,z] of [[.515,1.104,-.21],[.371,1.268,-.21],[.258,1.286,-.07]]) cylinder(.026,.026,.042,chrome,x,y,z,bench).rotation.z=Math.PI/2;
  const lamp = piece(new T.CylinderGeometry(.070,.123,.115,30,1,true),lampShade,.24,1.214,-.047,bench);
  lamp.rotation.z=-.2;
  const diffuser=piece(new T.SphereGeometry(.037,12,8),plain('#e1bb75'),.242,1.18,-.047,bench,false);
  diffuser.scale.y=.45;
  const task = new T.SpotLight('#ffc893',7.2,2.2,.68,.62,2);
  task.position.set(.246,1.157,-.044);
  task.target.position.set(.183,.826,.035);
  const lampBounce=new T.PointLight('#ffd5a6',1.5,1.45,2);
  lampBounce.position.set(.246,1.157,-.044);
  bench.add(task,task.target,lampBounce);
  const spine = new T.CatmullRomCurve3([
    new T.Vector3(.60,.846,-.21),new T.Vector3(.68,.827,-.29),new T.Vector3(.72,.69,-.33),
    new T.Vector3(.76,.18,-.435),new T.Vector3(.82,.034,-.61),
    new T.Vector3(.96,.045,-.765),new T.Vector3(1.176,.075,-.885),
    new T.Vector3(1.193,.31,-.905)
  ]);
  piece(new T.TubeGeometry(spine,40,.004,8,false),black,0,0,0,bench);
  round(.075,.101,.018,.008,cream,1.194,.31,-.929,bench);
  round(.031,.032,.032,.005,black,1.195,.31,-.908,bench);
  const papers = [
    {x:-.38,z:.115,a:-.10,m:surface('#d4cbb8',.89)},
    {x:-.40,z:.122,a:.077,m:surface('#dfd3b7',.93)},
    {x:-.29,z:.093,a:-.21,m:surface('#e9dfcd',.94)}
  ];
  papers.forEach((p,i)=>{
    const x = deskDiary ? p.x - .205 : p.x;
    const z = deskDiary ? p.z + .081 : p.z;
    box(.218,.002,.153,p.m,x,.838+i*.0024,z,bench,false).rotation.y=p.a;
  });
  const [padX,padZ] = deskDiary ? [.322,.220] : [.062,.151];
  const pad = round(.180,.027,.239,.006,deepGreen,padX,.846,padZ,bench);
  pad.rotation.y=.13;
  box(.166,.008,.211,sheet,padX+.001,.856,padZ,bench).rotation.y=.13;
  const pencil = deskDiary ?
    line([.170,.839,.022],[.237,.839,.138],.004,chrome,bench) :
    line([-.190,.837,.209],[-.066,.837,.247],.004,chrome,bench);
  pencil.castShadow=false;
  line([-.607,.864,.063],[-.444,.866,.031],.0043,dark,bench);
  const markTex=canvasTexture(256,256,(c,w,h)=>{
    c.clearRect(0,0,w,h);c.lineCap='round';
    for(let j=0;j<7;j++){
      c.strokeStyle=j%2?'rgba(73,50,32,.15)':'rgba(86,60,41,.29)';
      c.lineWidth=1+random()*3;c.beginPath();
      c.ellipse(126+random()*5,126+random()*4,76+random()*6,76+random()*5,.06,j*.76,j*.76+4.8);c.stroke();
    }
  });
  if(markTex){
    const mark=piece(new T.PlaneGeometry(.165,.165),new T.MeshBasicMaterial({map:markTex,transparent:true,depthWrite:false}),.467,.836,.169,bench,false);
    mark.rotation.x=-Math.PI/2;
  }
  const mug = new T.Group();
  mug.position.set(.51,.827,.104); bench.add(mug);
  const glaze=surface('#87917c',.32);
  piece(new T.CylinderGeometry(.045,.034,.078,34,1,true),new T.MeshStandardMaterial({color:'#839081',roughness:.30,side:T.DoubleSide}),0,.041,0,mug);
  cylinder(.033,.034,.008,glaze,0,.009,0,mug);
  piece(new T.TorusGeometry(.045,.0045,10,32),glaze,0,.080,0,mug).rotation.x=Math.PI/2;
  piece(new T.TorusGeometry(.025,.006,9,22),glaze,.045,.049,0,mug);
  cylinder(.037,.037,.003,surface('#523722',.33),0,.050,0,mug);

  // The booking notice is an in-world device near the window, not a fictitious
  // live reservation. Its ink changes when the visitor jumps to Lin's return.
  const tablet = new T.Group();
  tablet.position.set(-.03,.961,-.196);
  tablet.rotation.set(-.18,0,-.025);
  bench.add(tablet);
  round(.298,.212,.021,.010,dark,0,0,0,tablet);
  const notices = {
    waitlist: ['Clinic cancellations','A room has opened','Thursday 11:08','Please confirm before noon','Room 001','Response deadline 12:00'],
    resale: ['Residential management','Thursday package','Advanced date hold','Clinic appointment with home care','The same date as the clinic','Private bundle'],
    released: ['Human Rewilding Clinic','Thursday returned','Released hold','Three-day appointment','Room 001','Confirmed at official rate'],
    return: ['Human Rewilding Clinic','Back at Room 001','Day three','Handover record saved','Departure on schedule','Visit complete']
  };
  function screen(copy) {
    const map=canvasTexture(768,544,(ctx,w,h)=>{
      ctx.fillStyle='#d4d8c9';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#33463c';ctx.fillRect(0,0,w,105);
      ctx.fillStyle='#d4dbcd';ctx.font='bold 31px Arial';ctx.fillText(copy[0],43,67);
      ctx.fillStyle='#29372e';ctx.font='bold 49px Arial';ctx.fillText(copy[1],43,181);
      ctx.font='31px Arial';ctx.fillText(copy[2],44,232);
      ctx.strokeStyle='#97a092';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(43,282);ctx.lineTo(724,282);ctx.stroke();
      ctx.font='29px Arial';ctx.fillText(copy[3],43,337);
      ctx.font='27px Arial';ctx.fillText(copy[4],43,387);
      ctx.fillStyle='#bec9b9';ctx.fillRect(43,432,680,58);
      ctx.fillStyle='#3b4f42';ctx.font='bold 25px Arial';ctx.fillText(copy[5],61,471);
    });
    return map ? new T.MeshBasicMaterial({map,color:'#e0e4d7',toneMapped:false}) : plain('#adb9a9');
  }
  const screenMaterials=Object.fromEntries(Object.entries(notices).map(([k,v])=>[k,screen(v)]));
  const display = piece(new T.PlaneGeometry(.276,.191),screenMaterials.waitlist,0,.001,.0108,tablet,false);
  box(.065,.105,.025,dark,0,-.089,-.022,tablet);
  box(.083,.014,.121,dark,-.03,.834,-.198,bench);
  const phone = round(.066,.011,.129,.004,black,-.548,.837,-.087,bench);
  phone.rotation.y=.43;
  const phoneFace=box(.058,.001,.117,plain('#5c7260'),-.548,.843,-.087,bench,false);phoneFace.rotation.y=.43;

  // Remote receiver paired to the assistance button in her father's room.
  // An ordinary domestic device, separate from the clinic booking screen.
  const receiver=new T.Group();
  receiver.position.set(.273,.838,.106);
  receiver.rotation.y=-.19;
  bench.add(receiver);
  const bake=surface('#b9ab8e',.72);
  round(.136,.071,.086,.013,dark,0,.034,0,receiver);
  round(.130,.066,.009,.009,bake,0,.037,.045,receiver);
  box(.049,.018,.002,plain('#70796c'),-.031,.05,.05,receiver,false);
  const receiverText=canvasTexture(430,140,(ctx,w,h)=>{
    ctx.fillStyle='#676c5a';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#d1d0b5';ctx.font='bold 30px Arial';ctx.fillText('Bedside call',23,60);
    ctx.font='23px Arial';ctx.fillText('Dad’s room',23,107);
  });
  if(receiverText)piece(new T.PlaneGeometry(.054,.017),new T.MeshBasicMaterial({map:receiverText}),-.028,.050,.0512,receiver,false);
  const statusLed=piece(new T.SphereGeometry(.0032,9,6),plain('#e5b165'),.038,.059,.052,receiver,false);
  statusLed.scale.z=.37;
  for(let i=0;i<5;i++)for(let j=0;j<3;j++){
    const hole=piece(new T.SphereGeometry(.0015,5,4),black,.013+i*.0065,.025+j*.006,.051,receiver,false);hole.scale.z=.39;
  }
  for(const x of [-.04,.036])round(.027,.006,.017,.002,chrome,x,.070,.011,receiver);
  const cable = new T.CatmullRomCurve3([
    new T.Vector3(.251,.852,.061),new T.Vector3(.258,.839,-.026),
    new T.Vector3(.232,.839,-.128),new T.Vector3(.266,.837,-.369),
    new T.Vector3(.298,.768,-.401),new T.Vector3(.34,.685,-.343),
    new T.Vector3(.40,.691,-.324)
  ]);
  piece(new T.TubeGeometry(cable,33,.0023,7,false),black,0,0,0,bench,false);
  round(.085,.042,.026,.007,dark,.426,.691,-.311,bench);
  const schedule = canvasTexture(500,380,(ctx,w,h)=>{
    ctx.fillStyle='#d6c7a8';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#3b483c';ctx.font='bold 39px Arial';ctx.fillText('Room 001',32,59);
    ctx.font='28px Arial';ctx.fillText('Dad’s cover',33,115);
    ctx.lineWidth=2;ctx.strokeStyle='#a29981';
    [144,208,272,336].forEach(y=>{ctx.beginPath();ctx.moveTo(29,y);ctx.lineTo(468,y);ctx.stroke();});
    ctx.fillStyle='#65654f';ctx.font='29px Arial';
    ['Thursday','Friday','Saturday'].forEach((day,i)=>ctx.fillText(day,35,187+i*64));
    ctx.fillStyle='#7a6359';ctx.fillText('Rosa',340,185);
    ctx.fillText('Rosa',340,249);ctx.fillText('Rosa',340,313);
  });
  if(schedule){
    const [scheduleX,scheduleZ] = deskDiary ? [-.573,.189] : [-.223,.155];
    const scheduleSheet=piece(new T.PlaneGeometry(.184,.140),new T.MeshBasicMaterial({map:schedule,color:'#d6c7b8'}),scheduleX,.851,scheduleZ,bench,false);
    scheduleSheet.rotation.set(-Math.PI/2,0,-.14);
  }

  // Chair faces the bench. Its front legs are the pair nearest the desk.
  const chair = new T.Group();
  chair.position.set(-.20,0,-.421);
  chair.rotation.y=.12;
  room.add(chair);
  round(.474,.043,.455,.017,walnut,0,.459,0,chair);
  round(.451,.047,.411,.022,deepGreen,0,.49,-.011,chair);
  for(const x of [-.206,.206]){
    line([x*.90,.442,-.182],[x,.018,-.215],.022,walnut,chair);
    line([x*.94,.442,.180],[x,.018,.232],.023,walnut,chair);
    line([x*.91,.425,.180],[x*.93,.903,.259],.023,walnut,chair);
    line([x,.231,-.199],[x,.239,.208],.014,walnut,chair);
  }
  round(.407,.168,.042,.019,walnut,0,.845,.246,chair).rotation.x=-.12;
  line([-.192,.733,.227],[.192,.733,.227],.017,walnut,chair);

  // Soft goods and an ordinary single bed on the wall opposite the radiator.
  const bed = new T.Group();
  bed.position.set(-1.82,0,.075);
  room.add(bed);
  const oliveCloth=surface('#798172',.98,{map:fabricTex});
  const paleGreen=surface('#a3a08a',.99,{map:fabricTex});
  box(1.164,.154,2.126,walnut,0,.238,0,bed);
  round(1.125,.196,2.067,.085,sheet,0,.405,.008,bed);
  for (const x of [-.53,.53]) {
    for (const z of [-.96,.96]) box(.055,.27,.06,walnut,x,.138,z,bed);
    box(.055,.454,.053,walnut,x,.412,-1.045,bed);
  }
  round(1.17,.259,.055,.018,oak,0,.529,-1.053,bed);
  round(.70,.134,.398,.064,offwhite,.032,.546,-.716,bed).rotation.y=-.070;
  const quiltGeometry = new T.PlaneGeometry(1.22,1.417,37,45);
  const qa=quiltGeometry.attributes.position;
  qa.applyMatrix4(new T.Matrix4().makeRotationX(-Math.PI/2));
  for(let i=0;i<qa.count;i++){
    const x=qa.getX(i),z=qa.getZ(i);
    const drop=Math.max(0,Math.abs(x)-.51);
    qa.setY(i,.020*Math.sin(z*7+x*10)+.009*Math.cos(x*39) * (1-Math.abs(z)*.76) - drop*1.78);
  }
  quiltGeometry.computeVertexNormals();
  oliveCloth.side=T.DoubleSide;
  piece(quiltGeometry,oliveCloth,0,.526,.255,bed);
  for(let i=0;i<7;i++){
    const z=-.365+i*.195;
    const coords=Array.from({length:21},(_,j)=>{
      const x=-.58+j*.058;
      const drop=Math.max(0,Math.abs(x)-.51);
      return new T.Vector3(x,.530+.020*Math.sin((z-.255)*7+x*10)+.009*Math.cos(x*39)*(1-Math.abs(z-.255)*.76)-drop*1.78,z);
    });
    piece(new T.TubeGeometry(new T.CatmullRomCurve3(coords),28,.0018,3,false),paleGreen,0,0,0,bed,false);
  }
  const folded=round(.68,.053,.393,.026,faded,-.012,.543,.691,bed);
  folded.rotation.y=.055;
  for(let i=0;i<5;i++)line([-.353,.568,.58+i*.041],[.327,.568,.617+i*.041],.0031,stripe,bed,5);
  const rug=piece(new T.PlaneGeometry(1.65,1.42),blue,.212,.003,.672,room,false);
  rug.rotation.x=-Math.PI/2;
  for (const d of [-.73,.73]) {
    for(let i=0;i<42;i++){
      const x=-.60+i*.0397;
      line([x,.007,.672+d],[x+.010*(random()-.5),.004,.672+d+Math.sign(d)*(.028+random()*.026)],.0017,paleGreen,room,4).castShadow=false;
    }
  }
  for(const d of [-.64,-.59,.59,.64])box(1.637,.002,.01,stripe,.213,.006,.672+d,room,false);

  // A compact dresser on the side wall and things routinely left on it.
  const dresser=new T.Group();
  dresser.position.set(2.25,0,-1.07);dresser.rotation.y=-Math.PI/2;room.add(dresser);
  box(.91,.717,.421,walnut,0,.445,0,dresser);
  box(.95,.042,.46,oak,0,.823,0,dresser);
  for(const x of [-.365,.365])for(const z of [-.141,.141]){
    line([x,.168,z],[x*1.08,.012,z*1.13],.022,walnut,dresser);
  }
  for(const y of [.289,.493,.699]){
    box(.836,.187,.021,oak,0,y,.215,dresser);
    for(const x of [-.073,.073])cylinder(.010,.012,.027,chrome,x,y,.234,dresser).rotation.x=Math.PI/2;
    line([-.073,y,.245],[.073,y,.245],.007,chrome,dresser);
  }
  const tray=round(.226,.026,.152,.012,dark,-.232,.856,.050,dresser);
  tray.rotation.y=-.15;
  for(let i=0;i<5;i++){
    const x=.134+sin(i)*.034;
    box(.16+i*.005,.028,.135,i%2?deepGreen:sheet,x,.854+i*.028,-.002+i*.008,dresser).rotation.y=i*.08;
  }
  function sin(i){return Math.sin(i*2.13);}
  cylinder(.046,.075,.154,glaze,.301,.907,-.082,dresser);
  cylinder(.050,.049,.012,blue,.301,.982,-.082,dresser);
  for(let i=0;i<8;i++){
    const a=(i/8)*Math.PI*2;
    const b=(i%3)*.035;
    const top=[.301+Math.cos(a)*.063,.996+b,.082+Math.sin(a)*.074-.164];
    line([.301,.98,-.082],top,.0025,paleGreen,dresser);
    const leaf=piece(new T.SphereGeometry(.018,7,5),i%2?deepGreen:oliveCloth,...top,dresser);
    leaf.scale.set(1,.22,1.45);leaf.rotation.z=i*.365;
  }
  const picture=new T.Group();
  picture.position.set(-2.523,1.73,-.23);
  picture.rotation.y=Math.PI/2;
  room.add(picture);
  box(.494,.602,.028,walnut,0,0,0,picture);
  box(.442,.545,.011,offwhite,0,0,.02,picture);
  const print=canvasTexture(360,460,(c,w,h)=>{
    c.fillStyle='#cec4ae';c.fillRect(0,0,w,h);
    c.fillStyle='#9ba197';c.fillRect(19,22,w-38,h-44);
    c.fillStyle='#d2c0a8';c.fillRect(19,h*.53,w-38,h*.42);
    for(let i=0;i<6;i++){
      c.fillStyle=i%2?'#716459':'#897a6d';
      c.fillRect(45+i*49,h*.42+(i%3)*14,40,140-(i%2)*25);
      c.fillStyle='#c2baa3';
      for(let j=0;j<5;j++)c.fillRect(52+i*49,h*.46+j*18,8,9);
    }
    c.fillStyle='#7b897a';c.fillRect(19,331,w-38,39);
  });
  const paper=print?new T.MeshBasicMaterial({map:print,color:'#b7b2a6'}):plain('#9b9c86');
  piece(new T.PlaneGeometry(.343,.444),paper,0,0,.029,picture,false);

  // A canvas bag is visible only on the return passage. Use plain silhouette
  // and seams at close range, right next to the same sill from the opening.
  const bag = new T.Group();
  bag.position.set(.964,0,-1.830);
  bag.rotation.y=-.34;
  room.add(bag);
  const canvas = surface('#938674',1,{map:fabricTex});
  round(.324,.294,.127,.038,canvas,0,.155,0,bag);
  box(.281,.028,.114,walnut,0,.285,.009,bag);
  const handle = new T.CatmullRomCurve3([
    new T.Vector3(-.101,.270,.050),new T.Vector3(-.095,.386,.053),
    new T.Vector3(0,.410,.057),new T.Vector3(.107,.386,.050),new T.Vector3(.114,.272,.046)
  ]);
  piece(new T.TubeGeometry(handle,32,.014,8,false),blue,0,0,0,bag);
  for(const x of [-.107,.108])box(.022,.129,.006,blue,x,.201,.065,bag);
  round(.089,.069,.011,.005,walnut,.048,.145,.069,bag);
  cylinder(.013,.017,.017,chrome,0,.281,.069,bag).rotation.x=Math.PI/2;

  // Window view: slightly lower neighbors, setback glass tower and fire escape.
  const brick = surface('#bd8a70',.91,{map:brickMap});
  const courtyardMetal=surface('#4b514b',.52,{metalness:.3});
  const alleyStone=surface('#b7ae9d',.92);
  const stone=surface('#c1bcb0',.87);
  const windowReflect=surface('#647373',.52,{metalness:.23,emissive:'#809083',emissiveIntensity:.12});
  const litWindow=surface('#adb4a2',.56,{emissive:'#cbb483',emissiveIntensity:.32});
  const towerGlass=surface('#789093',.4,{metalness:.22,emissive:'#738e92',emissiveIntensity:.12});
  box(15,.25,14,alleyStone,-.4,-3.54,-8.86,exterior,false);
  box(9,7.3,2.50,brick,-2.65,.67,-10.92,exterior,false);
  box(9.36,.18,.18,stone,-2.65,4.22,-9.60,exterior,false);
  box(9.32,.17,2.75,stone,-2.65,4.27,-10.92,exterior,false);
  for (let i=0;i<5;i++){
    const x=-6.28+i*1.82;
    for(const y of [-1.35,.69,2.76]){
      box(.989,1.288,.049,stone,x,y,-9.635,exterior,false);
      box(.843,1.143,.054,courtyardMetal,x,y,-9.612,exterior,false);
      const wmat=i%3===2?litWindow:windowReflect;
      box(.734,1.037,.056,wmat,x,y,-9.587,exterior,false);
      box(.032,1.061,.067,courtyardMetal,x,y,-9.56,exterior,false);
      box(.745,.03,.062,courtyardMetal,x,y-.064,-9.56,exterior,false);
      box(1.014,.067,.16,stone,x,y-.655,-9.525,exterior,false);
      box(.997,.09,.082,stone,x,y+.642,-9.56,exterior,false);
      if(i%2===0){
        for(let b=0;b<9;b++)box(.716,.006,.010,stone,x,y+.364-b*.045,-9.549,exterior,false);
      }
    }
  }
  // The wall landings stay aligned to the operable sash. Each flight sits
  // in the outside row and alternates direction so it joins the next floor.
  const iron=surface('#353e3c',.72,{metalness:.36});
  const wornIron=surface('#526059',.67,{metalness:.42});
  const masonryZ=-9.659, innerZ=-9.615, railZ=-8.895;
  const left=-3.83, right=-1.44, center=(left+right)*.5;
  const bridgeW=.58, stairNear=-8.332, stairFar=-8.905;
  const floors=[-2.00,.04,2.09];
  const joist=(a,b,depth,width,mat=iron)=>{
    const first=new T.Vector3(...a), last=new T.Vector3(...b);
    const v=last.clone().sub(first), middle=first.clone().lerp(last,.5);
    const frame=box(depth,v.length(),width,mat,middle.x,middle.y,middle.z,exterior,false);
    frame.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());
    return frame;
  };
  const baluster=(x,y,z,h=.89)=>line([x,y,z],[x,y+h,z],.011,iron,exterior,6);
  for (const [storey,y] of floors.entries()) {
    // A clear doorway-width grating connects the sash to each side of the
    // landing. The ledgers and diagonal brackets bear against the masonry.
    box(right-left,.060,.038,iron,center,y-.028,innerZ,exterior,false);
    box(right-left,.085,.043,iron,center,y-.036,railZ,exterior,false);
    for(let i=0;i<=43;i++){
      const x=left+.036+i*(right-left-.072)/43;
      box(.020,.025,railZ-innerZ,wornIron,x,y, (innerZ+railZ)/2,exterior,false);
    }
    for(const x of [left+.12,center-.59,center+.59,right-.12]) {
      box(.104,.172,.030,wornIron,x,y-.035,masonryZ+.007,exterior,false);
      box(.079,.198,.027,wornIron,x,y-.474,masonryZ+.005,exterior,false);
      joist([x,y-.08,innerZ],[x,y-.08,railZ+.028],.072,.049);
      joist([x,y-.435,innerZ],[x,y-.061,railZ-.063],.055,.044);
      for(const yy of [y+.019,y-.084,y-.434,y-.529]) {
        cylinder(.009,.009,.019,courtyardMetal,x,yy,masonryZ+.027,exterior,6).rotation.x=Math.PI/2;
      }
    }
    for(const side of [left,right]){
      line([side,y+.89,innerZ],[side,y+.89,stairNear+.011],.019,iron,exterior,8);
      baluster(side,y,innerZ+.022);
      baluster(side,y,stairNear+.015);
    }
    // Rail the in-between edge. Each flight opens into a landing stub at
    // one end; the two exterior corners are connected to its own handrail.
    const opensLeft=storey%2===1;
    const openX=opensLeft?left:right;
    const a=opensLeft?left+bridgeW:left,b=opensLeft?right:right-bridgeW;
    line([a,y+.89,railZ],[b,y+.89,railZ],.018,iron,exterior,10);
    for(let i=0;i<=15;i++)baluster(a+(b-a)*i/15,y,railZ);
    const bridgeMid=openX+(opensLeft?.5:-.5)*bridgeW;
    box(bridgeW,.043,stairNear-stairFar+.050,iron,bridgeMid,y-.026,(stairNear+stairFar)*.5,exterior,false);
    for(let n=0;n<6;n++){
      const z=stairFar+.040+n*.094;
      box(bridgeW,.024,.019,wornIron,bridgeMid,y,z,exterior,false);
    }
    const edge=openX+(opensLeft?1:-1)*bridgeW;
    if(storey===0) {
      // A sprung gate covers the ladder opening without blocking egress.
      const gateZ=stairNear+.024;
      for(const height of [.26,.87]) {
        line([openX-.018,y+height,gateZ],[edge+.026,y+height,gateZ],.014,wornIron,exterior,8);
        cylinder(.015,.015,.039,wornIron,openX-.013,y+height,gateZ,exterior,10);
      }
      for(let i=0;i<5;i++){
        const x=edge+.051+i*.114;
        line([x,y+.266,gateZ],[x,y+.864,gateZ],.009,iron,exterior,6);
      }
      box(.053,.026,.025,wornIron,edge+.012,y+.817,gateZ,exterior,false);
    } else {
      line([openX,y+.89,stairNear],[edge,y+.89,stairNear],.018,iron,exterior);
    }
    baluster(edge,y,stairNear);
  }
  for(let level=0;level<floors.length-1;level++) {
    const bottom=floors[level], top=floors[level+1], lowToHigh=level%2===0?-1:1;
    const start=lowToHigh===1?left+.29:right-.29;
    const end=lowToHigh===1?right-.29:left+.29;
    const rise=top-bottom, span=end-start, treads=12;
    const foot=stairNear-.076, against=stairFar+.047;
    for(const z of [foot,against]) {
      joist([start,bottom-.067,z],[end,top-.067,z],.081,.059);
      line([start,bottom+.89,z],[end,top+.89,z],.020,iron,exterior,10);
      for(let i=0;i<=10;i++) {
        const t=i/10;
        baluster(start+span*t,bottom+rise*t,z,.89);
      }
    }
    for(let i=1;i<treads;i++){
      const x=start+i*span/treads, y=bottom+i*rise/treads;
      box(.169,.022,.01+foot-against,iron,x,y-.012,(foot+against)*.5,exterior,false);
      const edge=x+Math.sign(span)*.070;
      box(.019,.025,foot-against,wornIron,edge,y,(foot+against)*.5,exterior,false);
      for(const z of [foot,against]){
        cylinder(.008,.008,.014,wornIron,x,y-.035,z,exterior,6).rotation.x=Math.PI/2;
      }
    }
  }
  // A fixed final drop reaches the paved yard, with both ladder legs seated
  // on the ground and the upper ends bolted to the lowest escape platform.
  const ladderX=right-.30, ladderZ=stairNear+.038, pavement=-3.415;
  for(const x of [ladderX-.215,ladderX+.215]) {
    line([x,pavement,ladderZ],[x,floors[0]+.79,ladderZ],.022,iron,exterior,9);
    joist([x,floors[0]-.031,ladderZ],[x,floors[0]-.031,railZ],.047,.041);
    box(.069,.024,.081,wornIron,x,pavement+.009,ladderZ,exterior,false);
  }
  for(let y=pavement+.225;y<floors[0]-.035;y+=.252){
    line([ladderX-.215,y,ladderZ],[ladderX+.215,y,ladderZ],.014,wornIron,exterior,8);
  }
  // The radiator loop ends at the house. The large insulated lines across
  // the courtyard belong to the clinic and leave the fire stair clear.
  const insulation=surface('#344d50',.60,{metalness:.16});
  const paintedFastener=surface('#7f8d85',.44,{metalness:.56});
  const connectionStripe=surface('#a36b45',.54,{metalness:.36});
  const conduitLevels=[3.53,3.75];
  conduitLevels.forEach((y,index)=>{
    const z=-9.29+index*.10;
    line([-6.48,y,z],[1.47,y,z],.064,insulation,exterior,16);
    const elbow=new T.CatmullRomCurve3([
      new T.Vector3(1.47,y,z), new T.Vector3(1.63,y-.06,z), new T.Vector3(1.69,y-.22,z)
    ]);
    piece(new T.TubeGeometry(elbow,16,.064,14,false),insulation,0,0,0,exterior,false);
    line([1.69,y-.22,z],[1.69,-2.70,z],.064,insulation,exterior,16);
    for(let x=-6.17;x<=1.34;x+=.91){
      line([x,y-.12,-9.665],[x,y-.12,z],.027,paintedFastener,exterior);
      line([x,y-.14,z],[x,y+.063,z],.017,paintedFastener,exterior);
      line([x-.027,y,z],[x+.027,y,z],.075,paintedFastener,exterior,16);
    }
    for(const yBand of [-2.21,.02,2.04]) {
      line([1.69,yBand-.023,z],[1.69,yBand+.023,z],.075,paintedFastener,exterior,16);
    }
    const x=index ? -.64 : -.47;
    line([x-.074,y,z],[x+.074,y,z],.066,connectionStripe,exterior,16);
  });
  const serviceBoxX=1.50, serviceBoxY=-2.89;
  box(.61,.54,.26,insulation,serviceBoxX,serviceBoxY,-9.35,exterior,false);
  box(.48,.36,.023,paintedFastener,serviceBoxX,serviceBoxY,-9.209,exterior,false);
  for(let i=0;i<5;i++)box(.31,.012,.026,courtyardMetal,serviceBoxX,serviceBoxY-.093+i*.046,-9.189,exterior,false);
  box(6.8,11.2,2.75,stone,4.65,1.65,-14.40,exterior,false);
  box(6.90,.17,2.93,stone,4.65,7.18,-14.40,exterior,false);
  for(let i=0;i<6;i++) {
    const x=1.78+i*1.11;
    for(let j=0;j<5;j++){
      const y=-2.16+j*1.79;
      box(.939,1.538,.038,towerGlass,x,y,-13.004,exterior,false);
      box(.019,1.533,.044,courtyardMetal,x,y,-12.98,exterior,false);
      box(.944,.019,.041,courtyardMetal,x,y-.20,-12.98,exterior,false);
    }
  }
  box(8,14.0,4.7,plain('#a7aaa5'),-11,2.05,-29,exterior,false);
  box(5.6,11.7,3.7,plain('#b9b9ae'),-3.95,1.53,-29,exterior,false);
  box(6.2,13.8,3.3,plain('#b3b8ad'),5.3,1.96,-27,exterior,false);

  exterior.traverse(node=>{
    if(node.isMesh){node.castShadow=false;node.receiveShadow=false;}
  });

  // Light passes through the upper sash rather than coming from the viewer.
  const roomSky = new T.HemisphereLight('#e2e6ec','#aa8260',.68);
  const sun = new T.DirectionalLight('#ffd4a7',1.78);
  sun.position.set(-2.71,3.97,-7.80);
  sun.target.position.set(.86,.68,1.831);
  sun.castShadow=true;
  sun.shadow.mapSize.set(1024,1024);
  sun.shadow.camera.left=-4.6;
  sun.shadow.camera.right=4.6;
  sun.shadow.camera.top=3.5;
  sun.shadow.camera.bottom=-3.5;
  sun.shadow.camera.near=.3;
  sun.shadow.camera.far=21;
  sun.shadow.normalBias=.014;
  sun.shadow.bias=-.00023;
  room.add(roomSky,sun,sun.target);
  const daylight=new T.PointLight('#f6e8ce',17,6.9,2);
  daylight.position.set(wx,2.46,-2.005);
  room.add(daylight);
  const ceiling=new T.PointLight('#f9c991',1.7,5.0,2);
  ceiling.position.set(.75,2.89,.56);
  room.add(ceiling);
  cylinder(.084,.102,.063,cream,.75,3.019,.56);
  cylinder(.075,.075,.016,plain('#ddc6a4'),.75,2.982,.56);

  // Negative fill at floor level reads as contact in lower shadow settings.
  const dust = canvasTexture(256,256,(c,w,h)=>{
    const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w*.5);
    g.addColorStop(0,'rgba(52,40,34,.43)');g.addColorStop(.51,'rgba(52,40,34,.18)');g.addColorStop(1,'rgba(52,40,34,0)');
    c.fillStyle=g;c.fillRect(0,0,w,h);
  });
  if(dust)for(const [x,z,w,h] of [[-1.81,.06,1.5,2.27],[-.35,-1.32,1.65,.96],[2.28,-1.04,.75,1.14],[.965,-1.83,.51,.34],[-.20,-.421,.62,.62]]){
    const p=piece(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:dust,transparent:true,depthWrite:false}),x,.001,z,room,false);
    p.rotation.x=-Math.PI/2;
  }
  // A window has dozens of bars and the street has many identical mullions.
  // Batch those shapes without baking moving props or flattening the scene.
  const shared = new Set([unitBox,...lineGeometries.values()]);
  function batchStatic(group) {
    group.updateWorldMatrix(true,true);
    const inverse=group.matrixWorld.clone().invert();
    const batches=new Map();
    group.traverse(node=>{
      if(!node.isMesh||!shared.has(node.geometry))return;
      for(let parent=node.parent;parent!==group;parent=parent.parent){
        if(parent===bag)return;
      }
      const key=[node.geometry.id,node.material.id,node.castShadow,node.receiveShadow].join(':');
      if(!batches.has(key))batches.set(key,[]);
      batches.get(key).push(node);
    });
    for(const items of batches.values()){
      if(items.length<3)continue;
      const first=items[0];
      const instanced=new T.InstancedMesh(first.geometry,first.material,items.length);
      instanced.castShadow=first.castShadow;
      instanced.receiveShadow=first.receiveShadow;
      items.forEach((item,i)=>{
        instanced.setMatrixAt(i,inverse.clone().multiply(item.matrixWorld));
        item.removeFromParent();
      });
      instanced.instanceMatrix.needsUpdate=true;
      instanced.computeBoundingSphere();
      group.add(instanced);
    }
  }
  batchStatic(room);
  batchStatic(exterior);
  const variants=buildRoomVariants(T,{root,room,exterior,surface,plain,canvasTexture,piece,box,round,cylinder,line,random,cream,chrome,trim,deepGreen,fabricTex,windowX:wx,apertureWidth:ww,lowerSash:low,upperSash:high});
  bag.visible=false;
  let previousNotice;
  function update(state={},dt=0) {
    const returning=state.phase==='return';
    const booking=Object.hasOwn(notices,state.booking)?state.booking:'waitlist';
    const notice=returning?'return':booking;
    if(notice!==previousNotice){
      display.material=screenMaterials[notice];
      bag.visible=returning;
      previousNotice=notice;
    }
    variants.update(state,dt);
    const cloud=state.weather==='cloud';
    const hour=Number.isFinite(state.hour)?state.hour:15;
    const night=hour<6||hour>=19;
    const cold=state.season==='winter';
    const hot=state.season==='summer';
    const sunny=hot||(!cloud&&!cold&&!night);
    roomSky.color.set(cold?'#bdcfe4':hot?'#f4e5cd':'#e2e5e1');
    roomSky.groundColor.set(cold?'#8a7260':'#ab8460');
    roomSky.intensity=cold?.41:night?.27:cloud?.49:.37;
    sun.color.set(cold?'#d6e8ff':hot?'#ffbf7c':'#ffd8b3');
    sun.intensity=cold?.51:hot?2.76:night?.05:cloud?.66:1.92;
    daylight.color.set(cold?'#c2d8ee':hot?'#ffe1ad':'#f5e2bf');
    daylight.intensity=cold?8:hot?18:night?2.5:cloud?9:13.7;
    task.intensity=cold?13:night?18:sunny?5.2:7.2;
    ceiling.intensity=cold?4.8:night?6.5:1.0;
  }
  update({phase:'visit',weather:'sun',booking:'waitlist',hour:15},0);
  return {
    root,
    views:{
      overview:{position:[2.12,1.52,2.17],target:[-.43,1.29,-1.75],fov:46},
      window:{position:[1.18,1.54,.38],target:[-.48,1.68,-2.45],fov:43},
      desk:{position:[.89,1.36,.03],target:[-.244,1.0,-1.549],fov:43},
      ...variants.views
    },
    hotspots:[
      {id:'window',label:'Across the courtyard',position:[-.75,1.90,-2.25]},
      {id:'booking',label:'Appointment notice',position:[-.245,1.23,-1.57]},
      {id:'return',label:'Back by the window',position:[.96,.58,-1.84]},
      {id:'bell',label:'Bedside call receiver',position:[.043,.956,-1.264]}
    ],
    update
  };
}
