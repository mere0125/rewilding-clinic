/* Shared-kitchen close-ups and the environmental service wing at Warren Court. */
export function installNeighborhoodInteriors(T, tools) {
  const {parent, box, rod, sign, lamp, silver, iron, wood, soil, deepWood, canvasTexture, random} = tools;
  const surface = (color, roughness = .6, options = {}) => new T.MeshStandardMaterial({color, roughness, ...options});
  const ivory=surface(0xe3ded0,.44);
  const ceramic=surface(0xd6d2c0,.31,{metalness:.045});
  const cream=surface(0xe1cba3,.81);
  const counterStone=canvasTexture(512,512,(c,w,h)=>{
    c.fillStyle="#bcb9ac";c.fillRect(0,0,w,h);
    for(let i=0;i<8400;i++){
      const x=random()*w,y=random()*h,diameter=.45+random()*2.25;
      c.fillStyle=i%5===0?"#67655848":i%3===0?"#eeece040":"#aaa38f48";
      c.beginPath();c.ellipse(x,y,diameter,diameter*(.38+random()*.6),random()*Math.PI,0,Math.PI*2);c.fill();
    }
  });
  if (counterStone) {
    counterStone.wrapS=counterStone.wrapT=T.RepeatWrapping;
    counterStone.repeat.set(4,2);
  }
  const paleStone=surface(0xcfcfc5,.62,{map:counterStone,bumpMap:counterStone,bumpScale:.009});
  const walnut=surface(0x583b29,.61);
  const darkSage=surface(0x48574c,.67);
  const dullBrass=surface(0x80602c,.46,{metalness:.50});
  const earthen=surface(0x823f2a,.72);
  const oat=surface(0xbea583,.77);
  const charcoal=surface(0x263234,.67);
  const mineralGreen=surface(0x263e3a,.53,{metalness:.27});
  const gasket=surface(0x242b2a,.91);
  const instrumentGlass=surface(0x7a988c,.16,{metalness:.16,transparent:true,opacity:.13,depthWrite:false});
  const amber=surface(0xdaa76f,.32,{emissive:0xe6a754,emissiveIntensity:1.3});
  const ice=surface(0x95ccc8,.3,{emissive:0x85c6bd,emissiveIntensity:.67});
  const kitchenZ=-9.83;
  const ready=new T.Group(), slow=new T.Group(), prep=new T.Group();
  ready.name="Finished bread on the serving table";
  slow.name="Plain rice on the serving table";
  prep.name="Feeding and dough preparation";
  parent.add(ready,slow,prep);

  function object(geo,mat,pos,group=parent) {
    const o=new T.Mesh(geo,mat);
    o.position.set(...pos);o.castShadow=!mat.transparent;o.receiveShadow=true;group.add(o);
    return o;
  }
  function cylinder(mat,r,h,x,y,z,group=parent,n=28){
    return object(new T.CylinderGeometry(r,r,h,n),mat,[x,y,z],group);
  }
  function assembly(x,y,z) {
    const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;
  }
  function geometryBox(m,size,pos,group,angle=0) {
    const o=object(new T.BoxGeometry(...size),m,pos,group);
    o.rotation.y=angle;
    return o;
  }
  function rail(m,from,to,r=.015,group=parent){
    const a=new T.Vector3(...from),b=new T.Vector3(...to);
    const q=b.clone().sub(a),len=q.length();
    if(len<1e-5)return;
    const o=object(new T.CylinderGeometry(r,r,len,12),m,a.add(b).multiplyScalar(.5).toArray(),group);
    o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.multiplyScalar(1/len));
    return o;
  }
  const paths = new Map();
  function loop(m,points,r,group=parent,n=15) {
    const path=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
    const geo=new T.TubeGeometry(path,n,r,6,false);
    if(!paths.has(group))paths.set(group,new Map());
    const batch=paths.get(group);
    if(!batch.has(m))batch.set(m,[]);
    batch.get(m).push(geo);
  }
  function addPaths() {
    for(const [group,batches] of paths)for(const [mat,batch] of batches){
      const flat=batch.map(geo=>geo.index?geo.toNonIndexed():geo);
      const combined=new T.BufferGeometry();
      for(const field of ["position","normal","uv"]){
        const count=flat.reduce((sum,geo)=>sum+geo.getAttribute(field).array.length,0);
        const array=new Float32Array(count);
        let offset=0;
        for(const geo of flat){
          const src=geo.getAttribute(field).array;
          array.set(src,offset);offset+=src.length;
        }
        combined.setAttribute(field,new T.BufferAttribute(array,field==="uv"?2:3));
      }
      object(combined,mat,[0,0,0],group);
      for(let i=0;i<batch.length;i++){
        if(flat[i]!==batch[i])flat[i].dispose();
        batch[i].dispose();
      }
    }
  }
  const localLights=[];
  function localLamp(color,intensity,distance,x,y,z,room) {
    const light=new T.PointLight(color,intensity,distance,2);
    light.position.set(x,y,z);parent.add(light);
    localLights.push({light,intensity,room});
  }
  function fasten(x,y,z,r=.005,group=parent) {
    const bolt=cylinder(dullBrass,r,.006,x,y,z,group,6);
    bolt.rotation.x=Math.PI/2;
    return bolt;
  }
  function mountedLabel(lines,x,y,z,width,height){
    box(charcoal,[width+.018,height+.018,.027],[x,y,z-.015]);
    return sign(lines,x,y,z,width,height,{bg:"#c3b99c",ink:"#263731"});
  }
  const occlusionMap=canvasTexture(128,128,(ctx,w,h)=>{
    const gradient=ctx.createRadialGradient(w/2,h/2,w*.13,w/2,h/2,w*.5);
    gradient.addColorStop(0,"#00000080");gradient.addColorStop(.52,"#00000057");
    gradient.addColorStop(.83,"#00000018");gradient.addColorStop(1,"#00000000");
    ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  });
  const occlusion= new T.MeshBasicMaterial({color:0x19201f,map:occlusionMap,transparent:true,depthWrite:false});
  function groundShadow(group,x,y,z,width,depth){
    const mesh=object(new T.PlaneGeometry(width,depth),occlusion,[x,y,z],group);
    mesh.rotation.x=-Math.PI/2;
    mesh.renderOrder=1;
    return mesh;
  }
  function readout(x,y,z,w,h,lines){
    const map=canvasTexture(320,144,(c,width,height)=>{
      const background=c.createLinearGradient(0,0,0,height);
      background.addColorStop(0,"#173837");background.addColorStop(1,"#101d21");
      c.fillStyle=background;c.fillRect(0,0,width,height);
      c.fillStyle="#a0c4b0";c.font="500 19px monospace";c.fillText(lines[0],19,29);
      c.fillStyle="#e1b078";c.font="500 17px monospace";c.fillText(lines[1],19,119);
      c.lineWidth=1;c.strokeStyle="#b7c4ae59";
      c.beginPath();c.moveTo(19,50);c.lineTo(19,97);c.lineTo(293,97);c.stroke();
      c.beginPath();c.strokeStyle="#9edcbb";c.lineWidth=1.6;
      for(let i=0;i<=70;i++){
        const x=19+i*3.9;
        const y=82+Math.cos(i*.404)*.73+Math.sin(i*.61)*1.5-12/(1+Math.exp(13-i*.38));
        if(i===0)c.moveTo(x,y);else c.lineTo(x,y);
      }
      c.stroke();
    });
    box(gasket,[w+.032,h+.034,.041],[x,y,z-.024]);
    const material=surface(0xffffff,.32,{map,emissive:0x91c9b1,emissiveMap:map,emissiveIntensity:.50});
    object(new T.PlaneGeometry(w,h),material,[x,y,z]);
  }
  function bowl(material,radius,height,x,y,z,group=parent) {
    const profile=[
      [0,0],[radius*.46,0],[radius*.50,height*.09],[radius*.72,height*.18],
      [radius*.88,height*.54],[radius,height*.92],[radius*.985,height],
      [radius*.91,height*.99],[radius*.86,height*.72],[radius*.68,height*.27],
      [radius*.48,height*.17],[0,height*.16]
    ].map(([a,b])=>new T.Vector2(a,b));
    return object(new T.LatheGeometry(profile,44),material,[x,y,z],group);
  }

  // The starter bank holds the dormant portion and the daily culture separately.
  const cx=.39,cz=kitchenZ+.72;
  const worktopY=.9905;
  box(darkSage,[3.03,.79,.88],[cx,.47,cz]);
  box(paleStone,[3.13,.065,.99],[cx,.958,cz]);
  box(silver,[3.14,.023,.025],[cx,.941,cz+.50]);
  box(charcoal,[2.94,.105,.74],[cx,.107,cz-.033]);
  box(gasket,[3.13,.013,.030],[cx,.92,cz+.497]);
  box(silver,[3.12,.155,.031],[cx,1.057,cz-.482]);
  for(let i=0;i<5;i++){
    const x=cx-1.18+i*.59;
    box(darkSage,[.556,.644,.036],[x,.489,cz+.454]);
    box(iron,[.56,.009,.037],[x,.79,cz+.478]);
    rod(silver,[x-.094,.718,cz+.490],[x+.094,.718,cz+.490],.008);
  }
  const bankZ=kitchenZ-.62;
  box(mineralGreen,[4.0,2.08,.12],[.18,1.74,bankZ-.287]);
  box(charcoal,[4.0,.469,.420],[.18,.469,bankZ-.157]);
  box(mineralGreen,[3.99,.043,.447],[.18,.715,bankZ-.157]);
  for(const x of [-1.678,-.529,.92,2.006]){
    box(charcoal,[.089,.158,.226],[x,.216,bankZ-.167]);
    box(gasket,[.139,.025,.28],[x,.235,bankZ-.167]);
  }
  for(const xx of [-1.77,.90,2.14]){
    box(darkSage,[.08,2.12,.40],[xx,1.75,bankZ-.142]);
    box(silver,[.023,2.11,.018],[xx,1.75,bankZ+.066]);
  }
  box(charcoal,[3.99,.19,.37],[.183,2.75,bankZ-.13]);
  const chamberX=-.44;
  for(const [center,row] of [[1.55,1],[2.13,2]]){
    box(mineralGreen,[2.59,.06,.49],[chamberX,center-.275,bankZ-.035]);
    box(silver,[2.59,.023,.024],[chamberX,center-.249,bankZ+.194]);
    box(amber,[2.52,.011,.028],[chamberX,center+.253,bankZ+.069],0,false);
    for(let i=0;i<7;i++){
      const x=chamberX+(i-3)*.345,z=bankZ-.005;
      const base=center-.243;
      const glassBody=surface(row===1?0xaba792:0xd4c8a6,.27,{metalness:.18});
      const fill=[oat,cream,earthen,ivory][(i+row)%4];
      cylinder(silver,.096,.018,x,base+.009,z);
      cylinder(glassBody,.083,.178,x,base+.106,z);
      cylinder(mineralGreen,.089,.028,x,base+.204,z);
      cylinder(fill,.059,.014,x,base+.226,z);
      box(gasket,[.12,.037,.007],[x,base+.090,z+.084]);
      mountedLabel([`${row===1?"Reserve":"Daily"} ${String(i+1).padStart(2,"0")}`,i%3===1?"Resting":"In culture"],x,base+.092,z+.091,.114,.033);
    }
    for(const x of [-1.735,.875]){
      box(gasket,[.035,.545,.026],[x,center,bankZ+.208]);
      for(const yy of [center-.229,center+.233])fasten(x,yy,bankZ+.224);
    }
  }
  box(instrumentGlass,[2.54,1.09,.014],[chamberX,1.849,bankZ+.208],0,false);
  for(const yy of [1.299,1.861,2.413]){
    box(iron,[2.61,.039,.062],[chamberX,yy,bankZ+.228]);
  }
  rod(silver,[.810,1.74,bankZ+.274],[.810,1.98,bankZ+.274],.009);
  for(const yy of [1.74,1.98])rod(silver,[.810,yy,bankZ+.245],[.810,yy,bankZ+.274],.008);
  mountedLabel(["Starter bank","Preserved cultures"],chamberX,2.75,bankZ+.063,1.28,.121);
  readout(1.519,2.20,bankZ+.075,.707,.316,["Culture chamber","Daily jar · rising"]);
  mountedLabel(["Feeding register","Daily culture · Kitchen"],1.522,1.91,bankZ+.081,.549,.107);
  for(let i=0;i<4;i++){
    const x=1.219+i*.200;
    box(iron,[.142,.052,.067],[x,1.734,bankZ+.080]);
    box(i===1?amber:ice,[.049,.012,.009],[x,1.734,bankZ+.116],0,false);
  }
  for(const yy of [1.49,1.36,1.20]){
    box(charcoal,[.76,.088,.041],[1.52,yy,bankZ+.065]);
    for(let i=0;i<15;i++)box(gasket,[.025,.041,.007],[1.166+i*.05,yy,bankZ+.090]);
  }
  const utilityZ=bankZ-.082;
  const headerZ=utilityZ+.26;
  rod(charcoal,[-1.04,3.018,headerZ],[2.01,3.018,headerZ],.036);
  for(const x of [-1.04,.5,2.01]){
    box(silver,[.063,.079,.076],[x,3.018,headerZ]);
    rod(iron,[x,3.056,headerZ],[x,3.217,headerZ],.012);
  }
  for(const x of [-1.29,-.88,1.57]){
    loop(dullBrass,[[x,2.84,utilityZ],[x,2.98,utilityZ],[x+.21,3.018,utilityZ],[x+.38,3.018,utilityZ+.26]],.012,parent,25);
    for(const pos of [[x,2.861,utilityZ],[x+.20,3.006,utilityZ]]){
      cylinder(silver,.019,.015,...pos);
    }
  }
  for(const x of [-.82,1.68]){
    box(charcoal,[1.18,.056,.105],[x,2.695,cz+.075]);
    box(amber,[1.08,.009,.069],[x,2.662,cz+.075],0,false);
    for(const dx of [-.46,.46])rod(iron,[x+dx,2.721,cz+.075],[x+dx,3.215,cz+.075],.009);
    localLamp(0xffb577,11.6,3.75,x,2.602,cz+.068,"kitchen");
  }
  localLamp(0xedab65,6,3.1,-.57,1.945,bankZ+.30,"kitchen");
  localLamp(0xa5c7dd,3.8,3.4,1.04,1.52,-8.02,"kitchen");
  groundShadow(parent,-.515,worktopY+.0009,cz+.056,.61,.43);
  geometryBox(silver,[.53,.019,.369],[-.51,1.000,cz+.057],parent,-.065);
  geometryBox(charcoal,[.462,.006,.305],[-.51,1.013,cz+.057],parent,-.065);
  for(const x of [-.764,-.246])geometryBox(wood,[.029,.019,.333],[x,1.016,cz+.057],parent,-.065);
  const dishTowel=canvasTexture(192,192,(c,w,h)=>{
    c.fillStyle="#d2c5aa";c.fillRect(0,0,w,h);
    c.fillStyle="#f1e8cd";
    for(let k=0;k<192;k+=3)c.fillRect(k,0,1,h);
    c.fillStyle="#625b5267";
    for(let k=0;k<192;k+=4)c.fillRect(0,k,w,1);
    c.fillStyle="#737a66";
    c.fillRect(24,0,2,h);c.fillRect(31,0,5,h);c.fillRect(156,0,5,h);c.fillRect(166,0,2,h);
  });
  const towelMat=surface(0xffffff,.88,{map:dishTowel,side:T.DoubleSide});
  const linenGeo=new T.PlaneGeometry(.49,.37,24,16);
  const lv=linenGeo.attributes.position;
  for(let i=0;i<lv.count;i++){
    const x=lv.getX(i), y=lv.getY(i);
    lv.setZ(i,.004*Math.sin(x*84+y*21)+.004*Math.cos(x*39-y*43)-Math.max(0,(-y-.15))*.49);
  }
  linenGeo.computeVertexNormals();
  const cloth=object(linenGeo,towelMat,[.308,.999,cz+.302]);
  cloth.rotation.set(-Math.PI/2,0,-.08);

  const jarGlass=surface(0xf4ead6,.08,{metalness:.095,opacity:.18,transparent:true,depthWrite:false,side:T.DoubleSide});
  const jarLip=surface(0xe1e8d9,.16,{metalness:.12,opacity:.36,transparent:true,depthWrite:false});
  const starterTexture=canvasTexture(256,256,(c,w,h)=>{
    c.fillStyle="#d7b884";c.fillRect(0,0,w,h);
    for(let i=0;i<1750;i++){
      const r=.2+random()*6,x=random()*w,y=random()*h;
      c.fillStyle=i%3===0?"#88725644":i%2===0?"#f1d8a366":"#bf925642";
      c.beginPath();c.ellipse(x,y,r,r*(.42+random()*.55),random()*Math.PI,0,Math.PI*2);c.fill();
      if(i%5===0){c.strokeStyle="#fff0c280";c.lineWidth=.59;c.beginPath();c.arc(x-.29,y-.19,r*.84,Math.PI,Math.PI*1.85);c.stroke();}
    }
  });
  const starter=surface(0xffffff,.79,{map:starterTexture});
  const dryFlour=surface(0xe4dbbd,.96);
  const starterJarAssets=[];
  function jar(x,z,r,h,full) {
    const group=assembly(x,1.010,z);
    groundShadow(parent,x,1.0165,z,r*2.64,r*2.42);
    const p=[[r*.73,.006],[r*.91,.015],[r,.029],[r,h*.86],[r*.90,h*.94],[r*.89,h],[r*.78,h],[r*.78,h*.964]]
      .map(([a,b])=>new T.Vector2(a,b));
    object(new T.LatheGeometry(p,48),jarGlass,[0,0,0],group);
    const lid=object(new T.CylinderGeometry(r*.925,r*.918,.017,36),jarLip,[0,.007+h,0],group);
    const ring=object(new T.TorusGeometry(r*.94,.005,6,44),dullBrass,[0,h-.011,0],group);ring.rotation.x=Math.PI/2;
    const mass=object(new T.CylinderGeometry(r*.94,r*.90,1,40),starter,[0,.07,0],group);
    const top=object(new T.CylinderGeometry(r*.937,r*.937,.0024,40),starter,[0,.14,0],group);
    const mesh0=object(new T.CylinderGeometry(r*.94,r*.94,.007,40),jarLip,[0,.027,0],group);
    mesh0.renderOrder=-1;
    lid.renderOrder=3;
    if(full) {
      for(let d=0;d<10;d++){
        const yy=.057+d*.011;
        rail(iron,[r*.51,yy,r*.843],[r*.60,yy,r*.903],.0007,group);
      }
    } else {
      const cl=object(new T.CylinderGeometry(r*.924,r*.95,.014,36),brownCloth,[0,h+.009,0],group);
      cl.renderOrder=4;
    }
    const height=h*(full?.66:.30);
    starterJarAssets.push({mass,top,normal:height,low:h*(full?.39:.27)});
    return group;
  }
  const brownCloth=surface(0xc4aa78,.85);
  jar(-.65,cz+.106,.106,.276,true);
  jar(-.40,cz+.14,.066,.151,false);
  sign(["Mother starter","Warren Court"],-.649,1.165,cz+.214,.164,.074,
    {bg:"#ded5b9",ink:"#3d4434"});
  mountedLabel(["To keep","For the next feeding"],-.390,1.031,cz+.238,.159,.041);
  groundShadow(parent,-.366,worktopY+.001,cz-.106,.131,.129);
  bowl(ceramic,.046,.032,-.366,worktopY,cz-.106);
  cylinder(dryFlour,.035,.011,-.366,worktopY+.021,cz-.106);
  rod(wood,[-.356,worktopY+.026,cz-.128],[-.34,worktopY+.037,cz-.241],.014);
  for(let i=0;i<27;i++){
    const a=random()*Math.PI*2,r=random()*.075;
    geometryBox(dryFlour,[.002+random()*.004,.0009,.002+random()*.003],[-.265+Math.cos(a)*r,worktopY+.0008,cz-.15+Math.sin(a)*r],parent,random()*6);
  }

  const crustMap=canvasTexture(384,256,(c,w,h)=>{
    c.fillStyle="#aa642a";c.fillRect(0,0,w,h);
    for(let i=0;i<450;i++){
      const x=random()*w,y=random()*h,r=3+random()*30;
      const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,i%4<2?"#e6b27470":"#5325106a");g.addColorStop(1,"#74422200");
      c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
    }
    for(let i=0;i<3150;i++){
      const r=.3+random()*2.2,x=random()*w,y=random()*h;
      c.fillStyle=i%3===0?"#6437158a":i%3===1?"#fdd5a26b":"#a6672e7d";
      c.beginPath();c.ellipse(x,y,r,r*.59,random()*Math.PI,0,Math.PI*2);c.fill();
    }
  });
  const crumbMap=canvasTexture(300,300,(c,w,h)=>{
    c.fillStyle="#e3c28b";c.fillRect(0,0,w,h);
    for(let i=0;i<850;i++){
      const x=random()*w,y=random()*h,r=.28+Math.pow(random(),2)*7;
      const a=random()*Math.PI;c.fillStyle="#9c7549";
      c.beginPath();c.ellipse(x,y,r,r*(.45+random()*.45),a,0,Math.PI*2);c.fill();
      c.strokeStyle="#f3dda9";c.lineWidth=.7;c.beginPath();c.ellipse(x,y+.3,r,r*.62,a,0,Math.PI*1.12);c.stroke();
    }
  });
  const crust=surface(0xffffff,.84,{map:crustMap});
  const crumb=surface(0xffffff,.88,{map:crumbMap});
  const scoreMat=surface(0x8a542b,.94);
  function breadLoaf(x,z,group) {
    const geo=new T.SphereGeometry(1,39,23),p=geo.attributes.position;
    for(let i=0;i<p.count;i++){
      let a=p.getX(i), b=p.getY(i),c=p.getZ(i);
      const ripple=1+.043*Math.sin(a*12+c*17)+.041*Math.sin(a*19+b*18+c*13);
      p.setXYZ(i,a*.236*ripple,Math.max(-.045,b*.083)*ripple,c*.111*ripple);
    }
    geo.computeVertexNormals();
    const bread=object(geo,crust,[x,worktopY+.027+.043,z],group);
    bread.rotation.y=.26;
    bread.updateMatrixWorld(true);
    const surfaceProbe=new T.Raycaster(),verticalDown=new T.Vector3(0,-1,0);
    for(const offset of [-.108,0,.093]){
      const score=[];
      for(let i=0;i<11;i++){
        const fraction=i/10;
        const sx=x+offset+(fraction-.5)*.050,sz=z-.048+fraction*.092;
        surfaceProbe.set(new T.Vector3(sx,1.3,sz),verticalDown);
        const contact=surfaceProbe.intersectObject(bread,false)[0];
        if(contact)score.push([sx,contact.point.y+.00065,sz]);
      }
      if(score.length>2)loop(scoreMat,score,.00135,group,18);
    }
  }
  function slice(x,y,z,yaw,group) {
    const s=new T.Shape(), rx=.077, ry=.060;
    s.moveTo(-rx,-ry*.63);
    s.quadraticCurveTo(-rx*1.1,ry*.1,-rx*.82,ry*.61);
    s.quadraticCurveTo(-rx*.57,ry*.96,-rx*.15,ry*.92);
    s.quadraticCurveTo(rx*.27,ry*1.09,rx*.78,ry*.7);
    s.quadraticCurveTo(rx,ry*.53,rx,-ry*.54);
    s.quadraticCurveTo(rx*.48,-ry*.75,0,-ry*.76);
    s.quadraticCurveTo(-rx*.54,-ry*.79,-rx,-ry*.63);
    const geo=new T.ExtrudeGeometry(s,{depth:.013,bevelEnabled:true,bevelSegments:2,bevelSize:.003,bevelThickness:.002,curveSegments:14});
    const o=object(geo,[crumb,crust],[x,y,z],group);
    // Scale local grain UVs to the slice. The edge uses the same baked palette.
    const uv=geo.attributes.uv;
    for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/(rx*2)+.5,uv.getY(i)/(ry*2)+.5);
    o.rotation.set(-.73,.04,yaw);
  }
  const platePos={x:.66,z:cz+.175};
  groundShadow(ready,.50,worktopY+.0009,cz-.201,.70,.39);
  groundShadow(ready,platePos.x,worktopY+.0009,platePos.z,.47,.46);
  bowl(ceramic,.205,.023,platePos.x,worktopY,platePos.z,ready);
  geometryBox(wood,[.62,.027,.34],[.50,worktopY+.0135,cz-.201],ready,.08);
  breadLoaf(.47,cz-.191,ready);
  for(let i=0;i<3;i++)slice(.58+i*.061,1.032+i*.006,platePos.z-.025+i*.043,-.22+i*.19,ready);
  for(let i=0;i<18;i++) {
    const xx=.50+random()*.33, zz=platePos.z+.003+(random()-.5)*.21;
    object(new T.DodecahedronGeometry(.0027+random()*.004,0),cream,[xx,1.007,zz],ready);
  }
  const breadFront=sign(["Starter bread","Ready to serve"],.809,1.016,cz+.488,.196,.041,
    {bg:"#d7ccb1",ink:"#433723"});
  geometryBox(charcoal,[.216,.052,.013],[.809,1.014,cz+.479],ready);

  const rice=surface(0xede6cd,.83);
  const riceAmber=surface(0xd4c8a2,.92);
  function riceBowl(x,z,group,showLid=false){
    groundShadow(group,x,worktopY+.0009,z,.36,.36);
    bowl(ceramic,.153,.087,x,worktopY,z,group);
    if(showLid){
      const lid=object(new T.SphereGeometry(.151,28,11,0,Math.PI*2,0,Math.PI*.52),ceramic,[x,worktopY+.088,z],group);
      lid.scale.y=.22;
      cylinder(wood,.018,.024,x,worktopY+.129,z,group,16);
      return;
    }
    object(new T.SphereGeometry(.125,26,15),riceAmber,[x,worktopY+.066,z],group).scale.y=.19;
    const g=new T.CapsuleGeometry(.0019,.0046,3,6);
    const inst=new T.InstancedMesh(g,rice,470);
    const d=new T.Object3D(),color=new T.Color();
    for(let i=0;i<470;i++){
      const a=random()*Math.PI*2,r=Math.sqrt(random())*.117,dx=Math.cos(a)*r,dz=Math.sin(a)*r;
      d.position.set(x+dx,worktopY+.071+Math.sqrt(1-(r/.125)**2)*.019+(random()-.5)*.004,z+dz);
      d.rotation.set(random()*6,random()*6,random()*6);d.scale.setScalar(.72+random()*.42);d.updateMatrix();
      inst.setMatrixAt(i,d.matrix);inst.setColorAt(i,color.setHSL(.115+random()*.02,.35+random()*.13,.78+random()*.18));
    }
    inst.instanceMatrix.needsUpdate=true;inst.instanceColor.needsUpdate=true;inst.castShadow=true;inst.receiveShadow=true;group.add(inst);
  }
  riceBowl(.95,cz-.30,ready,true);
  riceBowl(platePos.x,platePos.z,slow);
  groundShadow(slow,.52,worktopY+.0009,cz-.21,.66,.39);
  geometryBox(wood,[.57,.028,.32],[.52,worktopY+.014,cz-.21],slow,.08);
  const folded=bowl(ivory,.168,.058,.47,worktopY+.028,cz-.211,slow);
  folded.rotateY(.33);
  object(new T.SphereGeometry(.128,29,11,0,Math.PI*2,0,Math.PI*.51),towelMat,[.47,1.079,cz-.211],slow).scale.set(1,.28,.86);
  const riceFront=sign(["Plain rice","Served while the dough rests"],.809,1.018,cz+.488,.222,.048,
    {bg:"#d7ccb1",ink:"#433723"});
  geometryBox(charcoal,[.244,.058,.013],[.809,1.017,cz+.479],slow);
  parent.remove(riceFront);slow.add(riceFront);
  const riceBack=sign(["Plain rice","Back-up meal"],1.017,1.016,cz-.131,.196,.042,
    {bg:"#d9ceb5",ink:"#433723"});
  geometryBox(charcoal,[.214,.052,.014],[1.017,1.016,cz-.139],ready);
  parent.remove(riceBack);ready.add(riceBack);
  parent.remove(breadFront);ready.add(breadFront);
  // Morning preparation keeps the portion in a mixing bowl beside the two jars.
  groundShadow(prep,-.08,worktopY+.0009,cz+.012,.241,.24);
  bowl(earthen,.101,.073,-.08,worktopY,cz+.013,prep);
  const mixture=object(new T.SphereGeometry(.081,24,15),starter,[-.08,1.048,cz+.015],prep);
  mixture.scale.y=.21;
  const spoonTip=object(new T.SphereGeometry(.021,15,8),wood,[-.091,1.068,cz-.005],prep);
  spoonTip.scale.set(.69,.27,1.22);
  rail(wood,[-.095,1.072,cz-.014],[-.162,1.108,cz-.162],.0057,prep);
  const prepLabel=sign(["Today’s dough","Mix before resting"],-.047,1.027,cz+.139,.181,.046,
    {bg:"#d7ccb1",ink:"#433723"});
  geometryBox(charcoal,[.20,.061,.018],[-.047,1.021,cz+.125],prep);
  parent.remove(prepLabel);prep.add(prepLabel);

  // The former public nursery has become an environmental service wing.
  // The detailed ward/filter relationship is drawn in living-environments.js.
  // No extra post-discharge seat, root-expansion policy or nursery stop remains.
  const sx=10.52,sz=-9.72;
  box(charcoal,[7.78,.09,4.19],[sx,.24,sz+.06]);
  for(let z=sz-1.91;z<=sz+1.94;z+=.32)box(gasket,[7.72,.004,.012],[sx,.287,z],0,false);
  const serviceSurface=surface(0x9da69e,.40,{metalness:.46});
  for(const x of [8.06,10.51,12.96]){
    box(mineralGreen,[1.86,1.93,.79],[x,1.26,sz-.76]);
    box(serviceSurface,[1.77,1.82,.045],[x,1.26,sz-.335]);
    for(let y=.48;y<=1.96;y+=.105)box(charcoal,[1.48,.015,.012],[x,y,sz-.305],0,false);
    rail(silver,[x+.68,.98,sz-.273],[x+.68,1.31,sz-.273],.014);
    for(const xx of [x-.69,x+.69])for(const y of [.48,2.03])fasten(xx,y,sz-.279,.005);
    box(iron,[1.91,.055,.91],[x,2.254,sz-.76]);
    box(iron,[.58,.31,.53],[x,2.429,sz-.76]);
  }
  box(silver,[7.04,.22,.45],[sx,2.66,sz-.76]);
  sign(["Living Environments","Filter maintenance"],sx,2.97,sz-.285,2.15,.37,{bg:"#c8d2c4"});
  for(const x of [7.36,13.73]){
    rail(iron,[x,.37,sz+.73],[x,2.81,sz+.73],.065);
    box(silver,[.15,.09,.19],[x,.32,sz+.73]);
  }
  mountedLabel(["Fresh-air supply","Separate service circuit"],12.98,1.67,sz+.83,1.19,.26);
  localLamp(0xb9cfc7,5.2,5.0,sx,2.68,sz+.92,"services");

  addPaths();
  let fill=1;
  return {
    update(state,dt){
      const breadReady=state?.dough!=="slow";
      const mixing=state?.mode==="kitchen";
      ready.visible=!mixing&&breadReady;slow.visible=!mixing&&!breadReady;prep.visible=mixing;
      const focus=state?.mode==="meal"||mixing?"kitchen":"block";
      for(const {light,intensity,room} of localLights)light.intensity=intensity*(focus===room?1:focus==="block"?.24:0);
      const pace=1-Math.exp(-Math.max(.015,dt??.016)*6);
      fill+=((breadReady?1:0)-fill)*pace;
      for(const jar of starterJarAssets) {
        const y=jar.low+(jar.normal-jar.low)*fill;
        jar.mass.scale.y=y;
        jar.mass.position.y=.019+y*.5;
        jar.top.position.y=.019+y;
      }
    }
  };
}
