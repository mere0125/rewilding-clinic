// Study frames share a lens and camera within each comparison. The inventory
// photographs take place in a separate managed apartment across the courtyard.
export function buildRoomVariants(T, {root, room, exterior, surface, plain, canvasTexture,
  piece, box, round, cylinder, line, random, cream, chrome, trim, deepGreen,
  fabricTex, windowX, apertureWidth, lowerSash, upperSash}) {
  const winter = new T.Group();
  const summer = new T.Group();
  const streetWinter = new T.Group();
  const streetSummer = new T.Group();
  winter.name = 'Winter sash details';
  summer.name = 'Summer sash details';
  exterior.add(streetWinter, streetSummer);
  room.add(winter, summer);

  // Thin, patchy ice against the sash. Leave the building readable through
  // clear areas rather than whitening the entire glazing.
  const ice = canvasTexture(512, 392, (c, w, h) => {
    c.clearRect(0,0,w,h);
    const bottom = c.createLinearGradient(0,h-120,0,h);
    bottom.addColorStop(0,'rgba(193,218,221,0)');
    bottom.addColorStop(.68,'rgba(204,226,225,0.2)');
    bottom.addColorStop(1,'rgba(235,242,239,0.85)');
    c.fillStyle=bottom;c.fillRect(0,h-120,w,120);
    const left=c.createLinearGradient(0,0,65,0);
    left.addColorStop(0,'rgba(222,232,232,.61)');left.addColorStop(1,'rgba(222,232,232,0)');
    c.fillStyle=left;c.fillRect(0,0,65,h);
    const right=c.createLinearGradient(w,0,w-56,0);
    right.addColorStop(0,'rgba(235,242,239,.58)');right.addColorStop(1,'rgba(222,232,232,0)');
    c.fillStyle=right;c.fillRect(w-56,0,56,h);
    const thread=(x,y,angle,length,depth)=>{
      const xx=x+Math.cos(angle)*length, yy=y+Math.sin(angle)*length;
      c.lineWidth=depth*.37;
      c.beginPath();c.moveTo(x,y);c.lineTo(xx,yy);c.stroke();
      if(depth>1){
        const stem=.48+random()*.22, ax=x+(xx-x)*stem,ay=y+(yy-y)*stem;
        thread(ax,ay,angle-.5-random()*.7,length*.52,depth-1);
        thread(ax,ay,angle+.48+random()*.56,length*.48,depth-1);
      }
    };
    c.strokeStyle='rgba(235,247,244,.45)';
    for(let i=0;i<135;i++){
      const x=random()*w,y=h-random()*33,edge=random();
      thread(x,y,edge>.2?-Math.PI*.5+(random()-.5)*1.7:Math.PI,
        4+Math.pow(random(),3)*67,1+Math.floor(random()*4));
    }
    for(let i=0;i<30;i++){
      const leftSide=i%2===0;
      thread(leftSide?random()*12:w-random()*12,random()*h,
        (leftSide?0:Math.PI)+(random()-.5)*2,5+random()*43,2);
    }
  });
  if(ice){
    const frostLeft=ice.clone();
    frostLeft.needsUpdate=true;
    const frosty = new T.MeshBasicMaterial({map:ice,transparent:true,opacity:.92,depthWrite:false,toneMapped:false});
    const frostMatAlt = frosty.clone();
    frostMatAlt.map=frostLeft;
    for(const x of [windowX-.615,windowX+.615]){
      const pane=piece(new T.PlaneGeometry(1.18,.74),x<windowX?frosty:frostMatAlt,x,1.265,-2.430,winter,false);
      pane.renderOrder=4;
      const top=piece(new T.PlaneGeometry(1.18,.84),frostMatAlt,x,2.175,-2.430,winter,false);
      top.renderOrder=4;
    }
  }
  const snow=surface('#cedce0',.99,{emissive:'#ccdce3',emissiveIntensity:.11});
  const snowBlue=surface('#aac1c9',.96,{emissive:'#b8d0d7',emissiveIntensity:.08});
  round(apertureWidth,.064,.20,.023,snow,windowX,lowerSash+.058,-2.579,streetWinter).castShadow=false;
  round(8.81,.045,.22,.014,snow,-2.65,4.35,-9.578,streetWinter).castShadow=false;
  for(let i=0;i<5;i++)for(const y of [-1.35,.69,2.76]){
    const x=-6.28+i*1.82;
    round(.97,.024,.16,.008,snow,x,y-.614,-9.51,streetWinter).castShadow=false;
  }
  for (const y of [-2.0,.04,2.09]) {
    box(2.28,.009,.043,snow,-2.635,y+.018,-9.58,streetWinter,false);
    for(let i=0;i<34;i++){
      const x=-3.744+.055*i;
      if(i%3!==1)box(.013,.005,.082+random()*.09,snowBlue,x,y+.015,-9.535+random()*.05,streetWinter,false);
    }
  }
  for(let i=0;i<22;i++){
    const length=.031+Math.pow(random(),3)*.139;
    const m=piece(new T.ConeGeometry(.008+length*.07,length,5),snowBlue,
      windowX-apertureWidth*.43+random()*apertureWidth*.87,upperSash-.093-length*.5,
      -2.546,streetWinter,false);
    m.rotation.z=Math.PI+(random()-.5)*.07;
  }
  function particles(size,color,count,ranges,alpha,into) {
    const vectors=new Float32Array(count*3);
    const speed=new Float32Array(count);
    for(let i=0;i<count;i++){
      for(let j=0;j<3;j++){
        vectors[i*3+j]=ranges[j][0]+random()*(ranges[j][1]-ranges[j][0]);
      }
      speed[i]=.08+random()*.36;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(vectors,3));
    const map=canvasTexture(64,64,(c,w,h)=>{
      const g=c.createRadialGradient(w*.5,h*.5,0,w*.5,h*.5,w*.5);
      g.addColorStop(0,'rgba(255,255,255,.92)');
      g.addColorStop(.26,'rgba(255,255,255,.48)');
      g.addColorStop(1,'rgba(255,255,255,0)');
      c.fillStyle=g;c.fillRect(0,0,w,h);
    });
    const points=new T.Points(geo,new T.PointsMaterial({color,size,map,opacity:alpha,
      transparent:true,depthWrite:false,sizeAttenuation:true,toneMapped:false}));
    points.frustumCulled=false;
    into.add(points);
    return (dt,fall)=>{
      for(let i=0;i<count;i++){
        const y=i*3+1;
        vectors[y]+=speed[i]*dt*fall;
        if(vectors[y]<ranges[1][0])vectors[y]=ranges[1][1];
        if(vectors[y]>ranges[1][1])vectors[y]=ranges[1][0];
      }
      geo.attributes.position.needsUpdate=true;
    };
  }
  const fallSnow=particles(.028,'#e4edf1',570,[[-5,4],[-2.8,5],[-10,-2.82]],.64,streetWinter);
  const stirDust=particles(.013,'#f4d8aa',128,[[-1.0,1.1],[.48,2.52],[-2.04,-.28]],.34,summer);

  // Small changes in what residents set out during a cold spell or heat wave.
  const oldGlass = surface('#bed0bd',.26,{transparent:true,opacity:.52,metalness:.18,depthWrite:false,side:T.DoubleSide});
  const water = surface('#88a29a',.37,{transparent:true,opacity:.28,depthWrite:false});
  const coaster=surface('#ad8163',.82);
  cylinder(.118,.118,.014,coaster,.675,.845,-2.171,summer,24);
  piece(new T.CylinderGeometry(.056,.048,.167,28,1,true),oldGlass,.674,.935,-2.169,summer,false);
  cylinder(.046,.046,.006,oldGlass,.674,.857,-2.169,summer);
  cylinder(.052,.047,.05,water,.674,.887,-2.169,summer);
  piece(new T.TorusGeometry(.056,.0021,6,28),oldGlass,.674,1.017,-2.169,summer,false).rotation.x=Math.PI/2;
  const blanket=surface('#8a6261',1,{map:fabricTex});
  round(.44,.098,.237,.04,blanket,.54,.067,-1.53,winter);
  for(let i=0;i<10;i++){
    const x=.35+i*.04;
    line([x,.107,-1.451],[x-.005,.075,-1.398],.0019,blanket,winter,5).castShadow=false;
  }

  // Branches in the same courtyard carry leaf clusters in summer. Winter
  // leaves the structure visible behind the glass and snow.
  const twig=surface('#66665c',.96);
  for(let stem=0;stem<3;stem++){
    let base=[2.38+stem*.18,-3.45,-7.53+stem*.08];
    let main=[2.04-stem*.32,1.47+stem*.40,-7.52-stem*.32];
    line(base,main,.042-stem*.007,twig,exterior,8).castShadow=false;
    for(let j=0;j<5;j++){
      const blend=.44+j*.132;
      const p=base.map((a,i)=>a+(main[i]-a)*blend);
      const q=[p[0]+(-1+j*.46)*(1.26-stem*.08),p[1]+.84+j*.06,p[2]-.22+j*.13];
      line(p,q,.014-stem*.002,twig,exterior,6).castShadow=false;
      const leafMat=surface(j%3===0?'#767d55':'#556747',1,{emissive:'#8e8a66',emissiveIntensity:.14});
      const c=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),leafMat,17);
      const a=new T.Object3D();
      for(let i=0;i<17;i++){
        a.position.set(q[0]+(random()-.5)*.77,q[1]+(random()-.5)*.56,q[2]+(random()-.5)*.67);
        a.scale.set(.13+random()*.19,.10+random()*.15,.12+random()*.16);
        a.rotation.y=random()*6.28;a.updateMatrix();c.setMatrixAt(i,a.matrix);
      }
      streetSummer.add(c);
    }
  }

  // The premium inventory comparison has its own room. Camera, pot, tabletop
  // and hardware stay fixed in both images, while the species changes.
  const managed = new T.Group();
  managed.name='Managed apartment inventory';
  const before=new T.Group(), after=new T.Group();
  before.name='Original plant';after.name='Replacement plant';
  managed.add(before,after);
  root.add(managed);
  const plaster=surface('#d2c8b7',.92);
  const ash=surface('#a69274',.81,{map:fabricTex});
  const oak=surface('#765741',.66);
  const floor=surface('#8d795d',.7,{map:fabricTex});
  const black=surface('#353530',.46,{metalness:.2});
  const cot=surface('#b3a38d',.97,{map:fabricTex});
  const fabric=surface('#897c70',.96,{map:fabricTex});
  const brass=surface('#9e8c73',.43,{metalness:.48});
  box(4.7,.14,5.5,floor,0,-.075,.05,managed,false);
  const seams = surface('#74664e',.84);
  for(let i=0;i<23;i++){
    box(.009,.006,5.48,seams,-2.18+i*.192,-.003,.05,managed,false);
  }
  box(.13,3.03,4.6,plaster,-2.36,1.51,-.431,managed);
  box(.13,3.03,3.8,plaster,2.36,1.51,-.85,managed);
  box(4.69,.12,4.2,plaster,0,3.045,-.79,managed);
  box(2.62,3.0,.17,plaster,.985,1.5,-2.59,managed);
  box(2.12,.58,.17,plaster,-1.31,.29,-2.59,managed);
  box(2.12,.22,.17,plaster,-1.31,2.87,-2.59,managed);
  box(2.12,.95,.14,plaster,-1.31,1.005,-2.59,managed);
  box(2.13,.135,.298,trim,-1.31,1.545,-2.514,managed);
  for(const x of [-2.25,-1.59,-.94,-.35])box(.064,1.23,.077,black,x,2.16,-2.52,managed);
  box(1.95,.057,.085,black,-1.31,2.714,-2.52,managed);
  box(1.94,.019,.057,black,-1.31,2.194,-2.52,managed);
  const managedLight=new T.PointLight('#ffe2b1',15,5,2);
  managedLight.position.set(-1.37,2.27,-2.37);managed.add(managedLight);
  const windowFill=plain('#b8c3b6');
  box(3.2,2.3,.05,windowFill,-1.38,2.055,-4.57,managed,false);
  for(let i=0;i<5;i++)box(.05,2.21,.014,plain('#a5aea4'),-2.66+i*.48,2.06,-4.535,managed,false);
  box(4.70,.108,.043,cream,0,.054,-2.47,managed,false);
  box(.049,.108,5.2,cream,-2.27,.052,-.34,managed,false);
  box(.049,.108,3.8,cream,2.27,.052,-.76,managed,false);
  // The linen is hung from the actual rings of a recessed window rod.
  // Gravity draws the full-length hem down, with shallower folds near the feet.
  const curtainTrackY=2.753, curtainTrackZ=-2.327;
  line([-2.31,curtainTrackY,curtainTrackZ],[-.084,curtainTrackY,curtainTrackZ],.013,black,managed);
  for(const x of [-2.275,-.117]){
    line([x,2.744,-2.568],[x,2.744,curtainTrackZ],.012,black,managed);
    box(.051,.066,.015,black,x,2.737,-2.565,managed);
    cylinder(.021,.021,.033,brass,x,curtainTrackY,curtainTrackZ,managed,15).rotation.z=Math.PI/2;
  }
  function hangCurtain(center, width, tone, seed) {
    const geometry=new T.PlaneGeometry(width,2.602,46,30);
    const p=geometry.attributes.position;
    const xAt=(u,v)=>center+(u-.5)*width*(.84+v*.16)+.011*Math.sin(v*2.2+u*4+seed);
    const zAt=(u,v)=>curtainTrackZ+.018
      +Math.sin(u*30.5+seed+v*.43)*(.031+.010*v)
      +Math.sin(u*17+v*3+seed)*.008+(.011+.013*u)*v*v*v;
    for(let i=0;i<p.count;i++) {
      const u=p.getX(i)/width+.5, v=.5-p.getY(i)/2.602;
      p.setXYZ(i,xAt(u,v),curtainTrackY-.022-v*2.602+.013*v*v*Math.sin(u*8+seed),zAt(u,v));
    }
    geometry.computeVertexNormals();
    const mat=surface(tone,1,{map:fabricTex,side:T.DoubleSide});
    piece(geometry,mat,0,0,0,managed);
    for(let i=0;i<7;i++) {
      const u=.07+i*.142;
      const along=piece(new T.TorusGeometry(.017,.0027,7,17),brass,xAt(u,0),curtainTrackY-.005,curtainTrackZ,managed);
      along.rotation.y=Math.PI/2;
      line([xAt(u,0),curtainTrackY-.018,curtainTrackZ],[xAt(u,.003),curtainTrackY-.034,zAt(u,.003)],.0024,brass,managed,6);
    }
    const hem=Array.from({length:27},(_,i)=>{
      const u=i/26;
      return new T.Vector3(xAt(u,1),curtainTrackY-.022-2.602+.013*Math.sin(u*8+seed),zAt(u,1));
    });
    piece(new T.TubeGeometry(new T.CatmullRomCurve3(hem),40,.0026,5,false),mat,0,0,0,managed,false);
  }
  hangCurtain(-1.99,.465,'#a79e87',.7);
  hangCurtain(-.184,.448,'#b4aa90',2.14);

  // Keep the plant centered in a tall slide composition and the wall, arm
  // chair and window recognizable around it.
  const px=-.12, pz=-.76, top=.786;
  round(1.06,.054,.496,.024,oak,px,top-.027,pz,managed);
  for(const x of [px-.45,px+.45])for(const z of [pz-.18,pz+.18]){
    line([x,.032,z],[x,.749,z],.020,black,managed);
  }
  for(const x of [px-.45,px+.45])line([x,.733,pz-.18],[x,.733,pz+.18],.014,black,managed);
  line([px-.46,.674,pz-.18],[px+.46,.674,pz-.18],.018,black,managed);
  const sofaX=.92, sofaZ=-1.58;
  round(.96,.187,.788,.060,fabric,sofaX,.215,sofaZ,managed);
  round(.866,.149,.631,.069,cot,sofaX,.338,sofaZ+.041,managed);
  round(.983,.456,.239,.102,fabric,sofaX,.517,sofaZ-.303,managed);
  for(const x of [sofaX-.443,sofaX+.443]){
    round(.144,.276,.719,.068,cot,x,.398,sofaZ+.009,managed);
    for(const z of [sofaZ-.275,sofaZ+.265])cylinder(.020,.014,.119,black,x,.066,z,managed,12);
  }
  const pillow=round(.414,.391,.154,.066,ash,sofaX-.207,.577,sofaZ-.124,managed);
  pillow.rotation.set(-.32,.07,-.14);
  const frameX=.901,frameY=1.86;
  box(.643,.657,.028,oak,frameX,frameY,-2.469,managed);
  box(.588,.604,.010,cream,frameX,frameY,-2.45,managed);
  const litho = canvasTexture(400,400,(c,w,h)=>{
    c.fillStyle='#a9ac9b';c.fillRect(0,0,w,h);
    c.fillStyle='#c8c0a5';c.fillRect(57,30,209,294);
    c.fillStyle='#626b5b';c.fillRect(149,116,207,204);
    c.fillStyle='#b89d82';c.fillRect(214,81,140,214);
    c.fillStyle='#b9bcb4';c.fillRect(90,241,191,124);
  });
  if(litho)piece(new T.PlaneGeometry(.462,.49),new T.MeshBasicMaterial({map:litho,color:'#b0b0a4'}),frameX,frameY,-2.438,managed,false);
  const rug=piece(new T.PlaneGeometry(2.19,2.2),surface('#a89981',1,{map:fabricTex}),.06,.004,-.20,managed,false);
  rug.rotation.x=-Math.PI/2;
  const floorLampX=-.914, floorLampZ=-1.67;
  cylinder(.173,.174,.023,black,floorLampX,.018,floorLampZ,managed);
  line([floorLampX,.03,floorLampZ],[floorLampX,1.60,floorLampZ],.011,brass,managed);
  line([floorLampX,1.58,floorLampZ],[floorLampX+.159,1.75,floorLampZ],.011,brass,managed);
  const shade=piece(new T.CylinderGeometry(.095,.196,.221,36,1,true),
    surface('#cab88f',.89,{side:T.DoubleSide,map:fabricTex}),floorLampX+.167,1.623,floorLampZ,managed);
  shade.castShadow=false;
  const bulb=piece(new T.SphereGeometry(.038,16,12),plain('#dbc091'),floorLampX+.167,1.55,floorLampZ,managed,false);
  const lamp=new T.PointLight('#ffc98b',5.9,3,2);lamp.position.copy(bulb.position);managed.add(lamp);
  const sky=new T.HemisphereLight('#e2e6d8','#a0866d',.21);
  const sideKey=new T.DirectionalLight('#ffe0a3',.83);
  sideKey.position.set(-5.5,4.1,-4.56);
  sideKey.target.position.set(.34,1.07,.20);
  managed.add(sky,sideKey,sideKey.target);

  const glaze=surface('#9d8c72',.69,{map:fabricTex});
  const rim=surface('#a89576',.60);
  const potDark=surface('#62503c',.91);
  const clayProfile=[[.0,.004],[.095,.004],[.103,.011],[.109,.027],[.135,.151],[.137,.179],[.136,.186],[.127,.188],[.121,.181],[.118,.161]]
    .map(([a,b])=>new T.Vector2(a,b));
  piece(new T.LatheGeometry(clayProfile,44),glaze,px,top,pz,managed);
  cylinder(.143,.145,.012,glaze,px,top+.004,pz,managed,44);
  cylinder(.120,.108,.018,potDark,px,top+.165,pz,managed,42);
  const edge=piece(new T.TorusGeometry(.128,.008,8,42),rim,px,top+.182,pz,managed);
  edge.rotation.x=Math.PI/2;
  const chip=new T.CatmullRomCurve3([
    new T.Vector3(px+.087,top+.178,pz+.101),new T.Vector3(px+.082,top+.149,pz+.096),
    new T.Vector3(px+.049,top+.124,pz+.112),new T.Vector3(px+.042,top+.101,pz+.105)
  ]);
  piece(new T.TubeGeometry(chip,17,.0017,4,false),potDark,0,0,0,managed,false);
  for(let i=0;i<19;i++){
    const a=random()*6.28,r=random()*.114;
    const mound=piece(new T.IcosahedronGeometry(.008,0),i%4?potDark:glaze,px+Math.cos(a)*r,top+.177,pz+Math.sin(a)*r,managed,false);
    mound.scale.y=.43;
  }
  const leafSkin=canvasTexture(256,512,(ctx,w,h)=>{
    const crease=ctx.createLinearGradient(0,0,w,0);
    crease.addColorStop(0,'#8e9984');
    crease.addColorStop(.18,'#bcc4aa');
    crease.addColorStop(.49,'#d3d7bc');
    crease.addColorStop(.57,'#b6bc9d');
    crease.addColorStop(1,'#a1a88b');
    ctx.fillStyle=crease;ctx.fillRect(0,0,w,h);
    ctx.globalAlpha=.28;
    for(let i=0;i<4600;i++){
      const x=random()*w,y=random()*h;
      ctx.fillStyle=i%2?'#d3ccb0':'#8f9b86';
      ctx.fillRect(x,y,.5+random()*1.5,.3+random()*2);
    }
    ctx.globalAlpha=1;ctx.lineCap='round';
    const veins=['#9ca47f66','#e3dec388'];
    for(let n=0;n<10;n++){
      const y=41+n*47;
      for(const sign of [-1,1]) {
        const side=w*(.5+sign*(.42+.04*Math.sin(n*1.22)));
        ctx.lineWidth=.6+n*.055;
        ctx.strokeStyle=veins[(n+(sign+1)/2)%2];
        ctx.beginPath();ctx.moveTo(w*.5,y);
        ctx.quadraticCurveTo(w*.5+sign*w*.19,y-13,side,y-34-Math.sin(n)*6);
        ctx.stroke();
      }
    }
    ctx.strokeStyle='#dfd6a4a9';ctx.lineWidth=2.8;
    ctx.beginPath();ctx.moveTo(w*.5,h);ctx.bezierCurveTo(w*.494,h*.67,w*.512,h*.31,w*.5,4);ctx.stroke();
  });
  function leafMesh(start,end,width,curvature,mat,group,taper,turn) {
    const a=new T.Vector3(...start), b=new T.Vector3(...end);
    const long=b.clone().sub(a);
    const lateral=new T.Vector3(-long.z,0,long.x).normalize();
    const geom=new T.PlaneGeometry(1,1,16,23);
    const pos=geom.attributes.position;
    for(let i=0;i<pos.count;i++){
      const u=pos.getY(i)+.5, v=pos.getX(i)*2;
      const taperShape=Math.pow(Math.max(0,Math.sin(Math.PI*u)),taper)*(1.07-.14*u);
      const belly=Math.sin(Math.PI*u);
      const bend=(.89+.11*Math.sin(5.6*u+turn))*(1+v*.14*Math.sin(3.0*u+turn));
      const p=a.clone().addScaledVector(long,u)
        .addScaledVector(lateral,v*width*taperShape*bend + .12*width*Math.sin(Math.PI*u)*Math.cos(turn));
      const roll=width*v*(.08*Math.cos(turn+u*4)+.13*Math.sin(turn));
      p.y+=belly*(curvature*(.69+.31*u)+roll)-width*.42*v*v*belly
        +.0034*Math.sin(18*u+turn)*Math.pow(Math.abs(v),5)*belly;
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    geom.computeVertexNormals();
    const blade=piece(geom,mat,0,0,0,group);
    blade.castShadow=true;
  }
  function leafMaterial(color, roughness){
    return new T.MeshPhysicalMaterial({
      color,roughness,map:leafSkin,bumpMap:leafSkin,bumpScale:.0022,
      clearcoat:.12,clearcoatRoughness:.68,side:T.DoubleSide
    });
  }
  const oldLeaf=[leafMaterial('#748857',.81),leafMaterial('#9a9b5b',.83),leafMaterial('#8c8653',.90)];
  const newLeaf=[leafMaterial('#547c4c',.66),leafMaterial('#6d854d',.71),leafMaterial('#8a9756',.71)];

  // Original plant has a long leaning stem, older lower leaves and gaps.
  const a=[px,top+.173,pz], b=[px-.127,top+.76,pz-.078];
  line(a,b,.006,deepGreen,before);
  for(let i=0;i<10;i++){
    const t=.17+i*.087, ang=.49+i*2.23;
    const base=a.map((c,d)=>c+(b[d]-c)*t);
    const middle=[base[0]+Math.cos(ang)*.031,base[1]+.012,base[2]+Math.sin(ang)*.032];
    const len=.10+(1-t)*.19;
    const tip=[base[0]+Math.cos(ang)*len,base[1]+.049-(1-t)*.095,
      base[2]+Math.sin(ang)*len];
    line(base,middle,.0023,deepGreen,before,6);
    leafMesh(middle,tip,.034+(1-t)*.022,.022,oldLeaf[i%3],before,.73,ang*.68);
  }
  // The replacement has the same silhouette height but visibly broader leaves
  // and two young stems. Pot and tabletop never move.
  for(let p=0;p<2;p++){
    const u=[px+(p-.5)*.036,top+.179,pz+p*.015];
    const v=[px+(p-.51)*.168,top+.76-(p*.13),pz+.065-p*.098];
    line(u,v,.0055,deepGreen,after);
    for(let i=0;i<7;i++){
      const t=.25+i*.114, ang=.9+p*.73+i*2.54;
      const base=u.map((q,d)=>q+(v[d]-q)*t);
      const h=.111+(1-t)*.092;
      const mid=[base[0]+Math.cos(ang)*.032,base[1]+.036,base[2]+Math.sin(ang)*.033];
      const tip=[base[0]+Math.cos(ang)*h,base[1]+.089,base[2]+Math.sin(ang)*h];
      line(base,mid,.0025,deepGreen,after,6);
      leafMesh(mid,tip,.057+(1-t)*.012,.020,newLeaf[(i+p)%3],after,.68,ang*.79);
    }
  }
  const ledger = new T.Group();
  ledger.position.set(px-.312,top+.094,pz+.094);
  ledger.rotation.set(-.17,.073,.018);
  managed.add(ledger);
  round(.214,.144,.016,.009,black,0,0,0,ledger);
  box(.071,.105,.018,black,0,-.049,-.020,ledger);
  const ledgerMaterial=(isAfter)=>{
    const tex=canvasTexture(680,440,(c,w,h)=>{
      c.fillStyle='#d9dcc8';c.fillRect(0,0,w,h);
      c.fillStyle='#4a5846';c.fillRect(0,0,w,86);
      c.fillStyle='#e0e1ce';c.font='bold 30px Arial';c.fillText('Residential management',34,54);
      c.fillStyle='#304236';c.font='bold 48px Arial';c.fillText(isAfter?'Return check':'Intake photo',34,158);
      c.font='31px Arial';c.fillText('Living room inventory',36,226);
      c.font='29px Arial';c.fillText(isAfter?'Pot matched to original':'Plant logged by window',36,281);
      c.strokeStyle='#a2aa94';c.beginPath();c.moveTo(35,308);c.lineTo(641,308);c.stroke();
      c.fillText(isAfter?'Replacement complete':'Photo retained',36,372);
    });
    return tex?new T.MeshBasicMaterial({map:tex,color:'#d3d8cb',toneMapped:false}):plain('#c1c8b8');
  };
  const intake=ledgerMaterial(false), returned=ledgerMaterial(true);
  const ledgerFace=piece(new T.PlaneGeometry(.197,.127),intake,0,0,.0087,ledger,false);
  winter.visible=summer.visible=streetWinter.visible=streetSummer.visible=false;
  managed.visible=false;
  before.visible=false;
  after.visible=false;
  function update({season,inventory}={},dt=0) {
    const showInventory=inventory==='before'||inventory==='after';
    const cold=!showInventory&&season==='winter';
    const hot=!showInventory&&season==='summer';
    room.visible=exterior.visible=!showInventory;
    managed.visible=showInventory;
    before.visible=inventory==='before';
    after.visible=inventory==='after';
    ledgerFace.material=after.visible?returned:intake;
    winter.visible=streetWinter.visible=cold;
    summer.visible=hot;
    streetSummer.visible=!showInventory&&!cold;
    if(cold)fallSnow(dt,-1);
    if(hot)stirDust(dt,.35);
  }
  return {
    update,
    views: {
      seasonal:{position:[.57,1.51,1.25],target:[-.478,1.50,-2.18],fov:45},
      inventory:{position:[.507,1.36,1.77],target:[-.117,1.106,-.86],fov:37},
      notice:{position:[.287,1.178,-.525],target:[-.028,.998,-1.535],fov:43}
    }
  };
}
