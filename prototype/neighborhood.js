import {installNeighborhoodInteriors} from "./neighborhood-interiors.js?v=2";
import {installHeatGallery} from "./neighborhood-heat-gallery.js?v=2";

/* Street, service bays and courtyard for the three-day appointment. */
export function buildNeighborhood(T, { walkThrough = false, assetRoot = import.meta.url, loadingManager } = {}) {
  const root = new T.Group();
  root.name = "Warren Court";
  const staticGroup = new T.Group();
  root.add(staticGroup);

  let seed = 76121;
  const random = () => ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);
  const pick = array => array[Math.floor(random() * array.length)];
  const canvasTexture = (w, h, draw, color = true) => {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    const p = c.getContext("2d");
    if (!p) return null;
    draw(p, w, h);
    const tex = new T.CanvasTexture(c);
    if (color) tex.colorSpace = T.SRGBColorSpace;
    tex.anisotropy = 6;
    return tex;
  };
  const surface = (color, roughness = .73, extra = {}) => new T.MeshStandardMaterial({ color, roughness, ...extra });
  const loader = typeof document === "undefined" || !assetRoot ? null : new T.TextureLoader(loadingManager);
  const cache = new Map();
  function materialMap(mat, field, filename, repeat, srgb = false, tint) {
    if (!loader) return;
    const key=JSON.stringify([filename,repeat,srgb]);
    const cached=cache.get(key);
    function apply(texture) {
      mat[field]=texture;
      if(tint!==undefined)mat.color.set(tint);
      mat.needsUpdate=true;
    }
    if (cached) {apply(cached);return;}
    const path=new URL("./neighborhood-assets/"+filename+".jpg",assetRoot).href;
    loader.load(path,texture=>{
      texture.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;
      texture.wrapS=texture.wrapT=T.RepeatWrapping;
      texture.repeat.set(...repeat);
      texture.anisotropy=8;
      cache.set(key,texture);
      apply(texture);
    });
  }
  function mineralMaps(mat,textures,repeat,tint,scale=.4){
    materialMap(mat,"map",textures+"-color",repeat,true,tint);
    materialMap(mat,"normalMap",textures+"-normal",repeat);
    if(textures!=="court")materialMap(mat,"roughnessMap",textures+"-rough",repeat);
    mat.normalScale.set(scale,scale);
  }
  function brickSurface(base,mortar,repeat) {
    // Keep a drawable preview while the matched PBR maps load.
    const mat=surface(0xfff0e6,.84,{map:brickTexture(base,mortar,repeat[0],repeat[1])});
    mineralMaps(mat,"brick",repeat,base[0]>140?0xd1a98c:0xa77d65,.76);
    return mat;
  }

  function grit(low, high, size = 256) {
    const texture = canvasTexture(size, size, (c, w, h) => {
      const tile = c.createImageData(w, h);
      for (let k = 0; k < tile.data.length; k += 4) {
        const n = Math.floor(low + random() * (high - low));
        tile.data[k] = n; tile.data[k + 1] = n; tile.data[k + 2] = n; tile.data[k + 3] = 255;
      }
      c.putImageData(tile, 0, 0);
    });
    if (texture) texture.wrapS = texture.wrapT = T.RepeatWrapping;
    return texture;
  }
  function brickTexture(base, mortar, repeatX, repeatY) {
    const texture = canvasTexture(512, 512, (c, w, h) => {
      c.fillStyle = mortar;
      c.fillRect(0, 0, w, h);
      for (let row = 0; row < 22; row++) {
        const y = row * 512 / 22;
        for (let col = -1; col <= 8; col++) {
          const x = col * 64 + ((row % 2) ? 32 : 0);
          const tone = (random() - .5) * 28;
          c.fillStyle = 'rgb(' + [base[0] + tone, base[1] + tone * .74, base[2] + tone * .56].map(Math.floor).join(',') + ')';
          c.fillRect(x + 1.2, y + 1.4, 61.1, 20.6);
          c.fillStyle = "#fff1cd21";
          c.fillRect(x + 1.5, y + 1.5, 61, 1);
          c.fillStyle = "#3f282d35";
          c.fillRect(x + 1, y + 20.7, 62, 1.4);
          for (let i = 0; i < 8; i++) {
            c.fillStyle = i % 2 ? "#30222d1a" : "#f7d6af22";
            c.fillRect(x + random() * 60, y + 1 + random() * 20, 1 + random() * 5, .6 + random() * 1.1);
          }
        }
      }
    });
    if (texture) {
      texture.wrapS = texture.wrapT = T.RepeatWrapping;
      texture.repeat.set(repeatX, repeatY);
    }
    return texture;
  }
  const concreteMap = grit(163, 237);
  const roadMap = grit(111, 178);
  if (concreteMap) concreteMap.repeat.set(6, 6);
  if (roadMap) roadMap.repeat.set(18, 5);
  const limestone = surface(0xc4b6a1, .86, { map: concreteMap });
  const stone = surface(0xc8c2ad, .9, { map: concreteMap });
  const paving = Array.from({length: 6}, (_, i) => surface(new T.Color().setHSL(.105 + i * .012, .08, .57 + i * .027), .95, { map: concreteMap }));
  const road = surface(0x515957, .42, { map: roadMap, roughnessMap: roadMap, metalness: .13 });
  const soil = surface(0x44382c, 1, { map: concreteMap });
  for(let i=0;i<paving.length;i++)mineralMaps(paving[i],"concrete",[1.15,1.15],paving[i].color.getHex(),.27);
  mineralMaps(limestone,"concrete",[1.0,1.0],0xcabda7,.34);
  const courtyardStone=surface(0x9c9985,.88,{map:concreteMap});
  mineralMaps(courtyardStone,"court",[2.25,1.5],0xc4bca5,.50);

  const pearl = surface(0xe2dfcc, .58);
  const dark = surface(0x293938, .69);
  const iron = surface(0x364742, .66, { metalness: .28 });
  const silver = surface(0xa2b8b2, .35, { metalness: .40 });
  const green = surface(0x50694f, .7);
  const wood = surface(0x9c7451, .77, { map: concreteMap });
  const deepWood = surface(0x685142, .86);
  const enamel = surface(0xbc623e, .54);
  const lineMat = surface(0xded4a7, .9);
  const lamp = surface(0xffe4b1, .36, { emissive: 0xf1be76, emissiveIntensity: .68 });
  const glass = new T.MeshStandardMaterial({color:0xbaccbc, metalness:.10, roughness:.17, transparent:true, opacity:.14, depthWrite:false, side:T.DoubleSide});
  const paneMats = [0x658385, 0x899a91, 0x5b7475, 0xa79b7d, 0x748783, 0x758388].map((c, i) => {
    const map = canvasTexture(96, 128, (p,w,h) => {
      const g = p.createLinearGradient(0,0,0,h);
      g.addColorStop(0, "#9baead");
      g.addColorStop(.51, "#c0c1aa");
      g.addColorStop(.54, "#68766a");
      g.addColorStop(1, "#465454");
      p.fillStyle = g; p.fillRect(0,0,w,h);
      p.fillStyle = i === 3 ? "#e1c69aaf" : "#d4ddce40";
      p.fillRect(0, 0, 14+i*2, h);
      p.fillStyle = "#e2e7db27";
      p.beginPath(); p.moveTo(33,0); p.lineTo(69,0); p.lineTo(38,h); p.lineTo(12,h); p.fill();
    });
    return surface(c, .23, { metalness:.12, map, emissive:i===3 ? 0x9e6e32:0x738683, emissiveIntensity:i===3?.28:.08 });
  });

  const boxGeo = new T.BoxGeometry(1,1,1);
  const groups = new Map();
  const dummy = new T.Object3D();
  function box(m, size, pos, rotation = 0, cast = true) {
    const key = m.uuid + cast;
    if (!groups.has(key)) groups.set(key, {m,cast,items:[]});
    dummy.position.set(...pos);
    dummy.scale.set(...size);
    if (Array.isArray(rotation)) dummy.rotation.set(...rotation);
    else dummy.rotation.set(0,rotation,0);
    dummy.updateMatrix();
    groups.get(key).items.push(dummy.matrix.clone());
  }
  function mesh(geometry, m, x, y, z, cast = true) {
    const o = new T.Mesh(geometry,m);
    o.position.set(x,y,z);
    o.castShadow = cast;
    o.receiveShadow = true;
    staticGroup.add(o);
    return o;
  }
  const roundGroups = new Map();
  const cyl = new T.CylinderGeometry(1,1,1,14,1);
  const axis = new T.Vector3(0,1,0);
  function rod(m, a, b, radius = .026) {
    const start = new T.Vector3(...a), end = new T.Vector3(...b), diff = end.clone().sub(start);
    if (diff.lengthSq() < .000001) return;
    dummy.position.copy(start).add(end).multiplyScalar(.5);
    dummy.quaternion.setFromUnitVectors(axis, diff.clone().normalize());
    dummy.scale.set(radius, diff.length(), radius);
    dummy.updateMatrix();
    if (!roundGroups.has(m)) roundGroups.set(m, []);
    roundGroups.get(m).push(dummy.matrix.clone());
  }
  function sign(lines, x,y,z, w,h, opts={}) {
    const yaw=opts.yaw ?? 0;
    const bg=opts.bg ?? "#dfe4d3";
    const ink=opts.ink ?? "#304b43";
    const resolution=opts.enamel ? 1536 : 1024;
    const map=canvasTexture(resolution,Math.max(96,Math.round(resolution*h/w)),(c,W,H)=>{
      c.fillStyle=bg;c.fillRect(0,0,W,H);
      c.fillStyle=ink;
      const inset=W*(opts.enamel?.083:.055);
      const bodySize=(lines.length>2?.205:.24)*H;
      const fontFamily=opts.enamel?'"Helvetica Neue", Arial, sans-serif':'Arial, sans-serif';
      for(const [index,line] of lines.entries()){
        const top=index===0;
        const size=top ? H*(lines.length>2?.258:.39):bodySize;
        const weight=top?650:500;
        c.font=weight+' '+size+'px '+fontFamily;
        const fit=Math.min(1,(W-inset*2)/c.measureText(line).width);
        c.font=weight+' '+Math.floor(size*fit)+'px '+fontFamily;
        c.textBaseline="middle";
        const baseline=lines.length===1?.53:lines.length===2 ? (top?.36:.72):.24+index*.26;
        c.fillText(line,inset,H*baseline);
      }
    });
    const face=opts.enamel?new T.MeshBasicMaterial({map,color:0xffffff,toneMapped:false,fog:false}):
      new T.MeshStandardMaterial({map,color:0xffffff,roughness:.75,emissive:0xa9b4a5,emissiveIntensity:.11});
    const plate = mesh(new T.PlaneGeometry(w,h),face,x,y,z,false);
    plate.rotation.y=yaw;
    return plate;
  }

  // A single street datum, including its ordinary maintenance infrastructure.
  box(stone,[44,.52,33],[0,-.34,1]);
  box(stone,[42,.18,20.8],[0,-.05,-4.7],0,false);
  box(road,[44,.06,7.4],[0,-.10,12.4],0,false);
  box(road,[6.9,.06,24.8],[19.1,-.11,-3.6],0,false);
  box(stone,[43,.18,2.23],[0,-.035,7.55],0,false);
  box(stone,[1.65,.16,24.5],[15.85,-.04,-3.75],0,false);

  // The presentation model remains isolated from above. In the street lens,
  // the pavement continues beyond the model's cut edge to the opposite curb.
  const streetContext=new T.Group();
  streetContext.name="Street-level continuity";
  streetContext.visible=false;
  staticGroup.add(streetContext);
  function contextBox(material,w,h,d,x,y,z,cast=false) {
    const o=new T.Mesh(boxGeo,material);
    o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=cast;o.receiveShadow=true;
    streetContext.add(o);
    return o;
  }
  const tarmac=surface(0x565956,.96,{map:roadMap});
  const sidewalk=surface(0x9b9b87,.91,{map:concreteMap});
  const slabGrout=surface(0x666c61,.98);
  contextBox(tarmac,145,.16,110,0,-.242,7);
  contextBox(road,128,.052,8.25,0,-.108,12.37);
  contextBox(sidewalk,128,.18,18.0,0,-.024,24.88);
  contextBox(limestone,128,.23,.22,0,-.026,16.01);
  for(let i=-24;i<=23;i++){
    const x=(i+.5)*1.76;
    for(let j=0;j<3;j++){
      contextBox(paving[(i+60+j*2)%paving.length],1.745,.031,1.22,x,.061,16.75+j*1.24);
      contextBox(slabGrout,.012,.008,1.22,x+.875,.082,16.75+j*1.24);
    }
  }
  for(let i=0;i<6;i++)contextBox(lineMat,.46,.006,1.74,-2.83+i*.95,-.059,15.04);
  const streetIron = surface(0x435351,.54,{ metalness:.49 });
  const streetFastener = surface(0xa6afa3,.41,{ metalness:.52 });
  const streetDrain = surface(0x273731,.76,{ metalness:.26 });
  const foreLamp = surface(0xffc58e,.52,{ emissive:0xe89c62, emissiveIntensity:.75 });
  const foreColumnGeo = new T.CylinderGeometry(.063,.083,1,16);
  const foreFootGeo = new T.CylinderGeometry(.14,.156,.031,16);
  // Low posts keep delivery trolleys off the rainwater strip beside the opposite sidewalk.
  for (const [x, z, h] of [[6.24, 21.6, .86], [7.65, 21.6, .86], [14.74,20.39,.70]]) {
    const post = new T.Mesh(foreColumnGeo, streetIron);
    post.scale.y=h;post.position.set(x,.085+h/2,z);
    post.castShadow=true;post.receiveShadow=true;streetContext.add(post);
    const foot=new T.Mesh(foreFootGeo,streetIron);
    foot.position.set(x,.084,z);streetContext.add(foot);
    for(const dx of [-.09,.09])contextBox(streetFastener,.031,.012,.022,x+dx,.104,z);
    contextBox(foreLamp,.071,.024,.035,x,h+.029,z+.068);
  }
  contextBox(streetIron,1.41,.046,.063,6.945,.64,21.6);
  contextBox(streetIron,1.41,.041,.039,6.945,.42,21.6);
  for(const [x,z] of [[4.33,16.18],[12.0,16.18],[15.40,16.18]]){
    contextBox(streetIron,.76,.02,.322,x,.076,z);
    contextBox(streetDrain,.699,.009,.275,x,.089,z);
    for(let j=-6;j<=6;j++)contextBox(streetFastener,.014,.009,.23,x+j*.051,.095,z);
  }
  for(let k=0;k<5;k++){
    const z=21.97+.55*k;
    contextBox(slabGrout,2.09,.003,.019,6.95,.067,z);
    contextBox(slabGrout,.019,.003,.544,5.901,.068,z+.275);
    contextBox(slabGrout,.019,.003,.544,7.995,.068,z+.275);
  }
  wetStreet();

  function wetStreet() {
    const splashes = canvasTexture(128, 384, (ctx, width, height) => {
      const core = ctx.createRadialGradient(width / 2, height * .34, 0, width / 2, height * .49, height * .57);
      core.addColorStop(0, "#ffffffc5");
      core.addColorStop(.36, "#ffffff73");
      core.addColorStop(.78, "#ffffff1c");
      core.addColorStop(1, "#ffffff00");
      ctx.fillStyle = core;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "destination-in";
      const feather = ctx.createLinearGradient(0, 0, width, 0);
      feather.addColorStop(0, "#fff0");
      feather.addColorStop(.35, "#fffd");
      feather.addColorStop(.65, "#fffd");
      feather.addColorStop(1, "#fff0");
      ctx.fillStyle = feather;
      ctx.fillRect(0, 0, width, height);
      ctx.globalCompositeOperation = "destination-out";
      for (let i = 0; i < 107; i++) {
        const y = random() * height;
        ctx.fillStyle = `rgba(0,0,0,${.12 + random() * .67})`;
        ctx.fillRect(random() * width, y, 9 + random() * width * .83, .4 + random() * 3.2);
      }
    });
    if (!splashes) return;
    const wetMark = (x, z, width, span, rotation, tint, opacity) => {
      const material = new T.MeshBasicMaterial({ map: splashes, color: tint, transparent: true,
        blending: T.AdditiveBlending, opacity, depthWrite: false, toneMapped: false });
      const reflection = new T.Mesh(new T.PlaneGeometry(width, span), material);
      reflection.rotation.set(-Math.PI / 2, 0, rotation);
      reflection.position.set(x, -.055, z);
      streetContext.add(reflection);
    };
    for (const [x, z, width, span, color, opacity] of [
      [-12.95, 11.07, .78, 4.1, 0xe0a265, .55], [-10.26, 13.32, .45, 2.75, 0x5e7f87, .34],
      [-4.02, 11.05, .95, 4.2, 0xcc8b60, .47], [2.34, 12.02, 1.48, 5.75, 0xf2ad69, .51],
      [4.19, 13.78, 1.12, 4.04, 0xd6945f, .39], [7.12, 11.32, .86, 4.55, 0xd3af75, .43],
      [9.03, 12.23, 1.31, 5.06, 0x90bc9d, .51], [10.77, 13.14, 1.08, 4.92, 0x95b894, .53],
      [12.84, 12.44, 1.35, 5.51, 0xa5c690, .49], [15.08, 13.16, 1.09, 3.57, 0x57898c, .45]
    ]) wetMark(x, z, width, span, .035 * (random() - .5), color, opacity);
  }
  // Distant masonry is behind the modeled block and kept lower contrast.
  const neighboringWall=surface(0x949085,.83,{map:concreteMap});
  const roofline=surface(0x72786f,.78);
  const distantGlass=surface(0x77898a,.48);
  for(const row of [
    {x:-26,z:-9.8,w:8.2,d:7.6,h:9.2,b:4},
    {x:20.0,z:-13.1,w:8.3,d:7.1,h:10.6,b:4},
    {x:28.7,z:-10.5,w:8.6,d:6.0,h:7.5,b:3}
  ]) {
    const {x,z,w,d,h,b}=row;
    contextBox(neighboringWall,w,h,d,x,h/2-.05,z);
    contextBox(roofline,w+.21,.17,d+.15,x,h-.019,z);
    const front=z+d/2+.024;
    for(let j=0;j<b;j++){
      const y=1.57+j*2.31;
      for(let k=-1;k<=1;k++){
        const xx=x+k*w*.24;
        contextBox(distantGlass,.84,1.27,.025,xx,y,front);
        contextBox(roofline,.99,.039,.097,xx,y-.66,front+.045);
      }
    }
  }
  // The city continues beyond Warren Court. Keep these rear blocks lower contrast
  // than the real stops and their working exchange gallery.
  const rearMasonry = surface(0x4e6668, .83);
  const rearRoof = surface(0x485a5c, .76);
  const rearLit = surface(0x948672, .62, { emissive: 0x8f643f, emissiveIntensity: .39 });
  const rearUnlit = surface(0x384c53, .47);
  const rearWindowTransforms = new Map([[rearLit, []], [rearUnlit, []], [rearRoof, []]]);
  for (const [x, z, w, d, h, tiers] of [
    [-42, -36, 13, 10, 25, 8], [-25, -40, 10, 10, 28, 9], [-1, -54, 13, 16, 30, 10],
    [13, -44, 9, 11, 19, 6], [26, -36, 10, 11, 23, 7], [41, -41, 13, 14, 29, 9]
  ]) {
    contextBox(rearMasonry, w, h, d, x, h / 2 - .05, z);
    contextBox(rearRoof, w + .18, .21, d + .2, x, h + .02, z);
    contextBox(rearMasonry, w * .72, 2.52, d * .72, x - w * .082, h + 1.33, z - d * .082);
    contextBox(rearRoof, w * .75, .10, d * .75, x - w * .082, h + 2.65, z - d * .082);
    const cols=Math.max(5,Math.round(w/.98));
    for (let i = 0; i < tiers; i++) {
      const y = .66 + (i + .5) * h / tiers;
      for (let j = 0; j < cols; j++) {
        const windowX=x+((j+.5)/cols-.5)*(w-.8);
        const mat=(j*13+i*7+Math.floor(x+80))%11<2?rearLit:rearUnlit;
        rearWindowTransforms.get(mat).push([.61,1.37,.035,windowX,y,z+d/2+.023]);
        rearWindowTransforms.get(rearRoof).push([.7,.047,.09,windowX,y-.72,z+d/2+.039]);
      }
    }
  }
  for(const [material, transforms] of rearWindowTransforms){
    const instances=new T.InstancedMesh(boxGeo,material,transforms.length);
    transforms.forEach(([w,h,d,x,y,z],i)=>{
      dummy.scale.set(w,h,d);dummy.position.set(x,y,z);dummy.rotation.set(0,0,0);dummy.updateMatrix();
      instances.setMatrixAt(i,dummy.matrix);
    });
    instances.computeBoundingSphere();streetContext.add(instances);
  }

  for(let j=-20;j<=20;j+=1.28) {
    box(pick(paving),[1.26,.018,1.06],[j,.064,7.00],0,false);
    box(pick(paving),[1.26,.018,1.06],[j,.064,8.08],0,false);
    box(limestone,[1.24,.19,.19],[j,-.01,8.70],0,false);
  }
  for(let i=0;i<6;i++) box(lineMat,[.46,.005,4.3],[-2.83+i*.95,-.061,12.03],0,false);
  for(let x of [-19,-15,-11,7,11,15,19]) box(lineMat,[1.62,.005,.07],[x,-.06,13.93],0,false);
  for(const x of [-13.5,6,13.8]) {
    box(iron,[.75,.009,.38],[x,.065,8.46],0,false);
    for(let q=-.28;q<.30;q+=.09) box(silver,[.022,.005,.29],[x+q,.071,8.46],0,false);
  }
  // Road repairs and edge markings build a readable curb at eye height.
  const asphaltPatch=surface(0x46494a,.95,{map:roadMap});
  const asphaltSeam=surface(0x353b3c,1);
  const laneWorn=surface(0xb4a98b,.98,{map:concreteMap});
  for(const [x,z,w,d,rot] of [[7.8,11.4,2.6,1.35,.09],[-10.9,12.6,4.1,.45,-.04],[13.7,14.3,1.75,.55,.03]]){
    const shape=new T.Shape();
    shape.moveTo(-w/2,-d*.48);shape.lineTo(-w/2+.12,d*.46);shape.lineTo(w/2,d*.51);shape.lineTo(w/2-.095,-d*.31);shape.closePath();
    const o=mesh(new T.ShapeGeometry(shape),asphaltPatch,x,-.064,z,false);o.rotation.set(-Math.PI/2,0,rot);
    box(asphaltSeam,[w*.81,.005,.012],[x+.05,-.058,z-d*.35],rot,false);
  }
  for(let i=0;i<18;i++)box(laneWorn,[.076+random()*.14,.004,.022+random()*.03],[-2.6+i*.307,-.057,13.97+random()*.034],random()*.18,false);
  const utilityLid=surface(0x535451,.82,{metalness:.22});
  mesh(new T.CylinderGeometry(.31,.32,.007,22),utilityLid,10.12,-.057,13.88,false);
  for(let i=0;i<8;i++){
    const zz=13.64+i*.064; const span=Math.sqrt(.31**2-(zz-13.88)**2)*1.7;
    box(asphaltSeam,[span,.004,.009],[10.12,-.051,zz],0,false);
  }
  const ramp=surface(0x8e6854,.94,{map:concreteMap});
  box(ramp,[1.69,.022,.88],[-.70,.09,8.1]);
  for(let i=0;i<9;i++)for(let j=0;j<5;j++)
    box(limestone,[.037,.013,.037],[-1.35+i*.162,.105,7.81+j*.141],Math.PI*.09,false);
  box(iron,[2.22,.012,.15],[-2.8,.064,6.9],0,false);
  for(let x=-3.1;x<8.5;x+=.17) box(iron,[.011,.012,.13],[x,.071,-5.25],0,false);
  for(let x=-3.5;x<=14.5;x+=.94) for(let z=-7.1;z<=6.6;z+=1.035) {
    // The visitor reaches the courtyard on a visible continuation of the pavement.
    if(z>=-.85 && z<=6.38 && x>1.3)continue;
    box(z<-3.1&&x>=3.1&&x<=6.6?courtyardStone:pick(paving),[.926,.028,1.018],[x,.056,z],0,false);
  }

  function sash(x,y,z,w,h,yaw=0,accent=false) {
    const obj=(m,u,v,d,sz)=>box(m,sz,[x+u*Math.cos(yaw)+d*Math.sin(yaw),y+v,z-u*Math.sin(yaw)+d*Math.cos(yaw)],yaw);
    obj(dark,0,0,0,[w+.09,h+.10,.051]);
    obj(accent?paneMats[3]:pick(paneMats),0,0,.031,[w,h,.016]);
    for(const a of [-1,1]) {
      obj(iron,a*w*.49,0,.056,[.035,h+.01,.057]);
      obj(iron,0,a*h*.485,.055,[w,.036,.053]);
    }
    obj(iron,0,-.045,.057,[w,.032,.045]);
    obj(iron,0,0,.057,[.022,h,.039]);
    obj(limestone,0,-h/2-.105,.067,[w+.28,.105,.23]);
    obj(limestone,0,h/2+.101,.045,[w+.24,.085,.14]);
  }
  function townhouse(x,z,w,d,floors,deep=false,selected=false) {
    const h=floors*2.82+.75, front=z+d/2+0.028;
    const mat=brickSurface(deep?[127,79,62]:[154,102,76], deep?"#a19281":"#b29a84",[w/2.8,h/2.5]);
    box(mat,[w,h,d],[x,h/2+.05,z]);
    box(limestone,[w+.10,.46,d+.13],[x,.28,z]);
    box(limestone,[w+.25,.14,d+.16],[x,h-.35,z]);
    box(dark,[w+.28,.14,d+.23],[x,h+.04,z]);
    box(iron,[w+.12,.055,d+.09],[x,h+.145,z]);
    const bays = w>6 ? 3 : 2;
    for(let f=0;f<floors;f++) {
      for(let c=0;c<bays;c++) {
        const xx=x+(c-(bays-1)/2)*w/(bays+.34);
        if(f===0 && c===0)continue;
        sash(xx,1.63+f*2.82,front,1.08,1.59,0,(selected&&f===1&&c===bays-1) || (f>1&&(f+c)%4===0));
      }
      if (f>0) {
        sash(x+w/2+.05,1.63+f*2.82,z+1.1,1.1,1.56,Math.PI/2);
        sash(x+w/2+.05,1.63+f*2.82,z-1.40,1.1,1.56,Math.PI/2, f===2 && selected);
      }
      if(f>0) box(limestone,[w+.05,.055,.10],[x, .51+f*2.82,front],0);
    }
    const ent=x-(bays-1)*w/(bays+.34)/2;
    box(dark,[1.32,2.5,.114],[ent,1.52,front+.034]);
    box(green,[1.08,2.13,.075],[ent,1.42,front+.116]);
    box(paneMats[0],[.77,.25,.021],[ent,2.67,front+.106]);
    for(const v of [-.38,.38]) box(wood,[.035,1.96,.05],[ent+v,1.43,front+.166]);
    rod(silver,[ent+.33,1.24,front+.196],[ent+.33,1.53,front+.196],.015);
    for(let k=0;k<4;k++)box(limestone,[1.74,.097,.37],[ent,.095+k*.102,front+1.38-k*.31]);
    for(const xx of [ent-.78,ent+.78]) {
      rod(iron,[xx,.09,front+1.59],[xx,.92,front+1.59],.024);
      rod(iron,[xx,.34,front+.43],[xx,1.20,front+.43],.024);
      rod(iron,[xx,.92,front+1.59],[xx,1.20,front+.43],.022);
      rod(iron,[xx,.72,front+.72],[xx,.345,front+.72],.016);
    }
    for(const xx of [x-w/2+.33,x+w/2-.33]) {
      rod(iron,[xx,.37,front+.023],[xx,h-.49,front+.023],.038);
      for(let y=.95;y<h-.5;y+=1.26)box(silver,[.08,.035,.068],[xx,y,front+.035]);
    }
    const c=x+w*.24;
    for (let f=1;f<floors;f++) {
      const yy=.50+f*2.82;
      // The ladder penetrates a deck opening rather than the platform slab.
      box(iron,[1.02,.063,.68],[c-.405,yy,front+.35]);
      box(iron,[.23,.063,.68],[c+.80,yy,front+.35]);
      box(iron,[.58,.063,.16],[c+.395,yy,front+.09]);
      box(iron,[.58,.063,.21],[c+.395,yy,front+.585]);
      for(const xx of [c-.87,c-.62,c-.37,c-.12,c+.13,c+.38,c+.63,c+.88]) rod(iron,[xx,yy,front+.67],[xx,yy+.65,front+.67],.012);
      rod(iron,[c-.89,yy+.65,front+.67],[c+.89,yy+.65,front+.67],.024);
      for(const xx of [c-.68,c+.65]) {
        rod(iron,[xx,yy-.31,front+.019],[xx,yy-.04,front+.61],.025);
        box(iron,[.12,.18,.026],[xx,yy-.26,front+.022]);
      }
      // The platform rail runs in front; the ladder is set inside that line.
      rod(iron,[c+.59,yy-.05,front+.29],[c+.59,yy-2.71,front+.29],.021);
      rod(iron,[c+.16,yy-.05,front+.29],[c+.16,yy-2.71,front+.29],.021);
      for(let s=1;s<=8;s++)rod(iron,[c+.16,yy-s*.31,front+.29],[c+.59,yy-s*.31,front+.29],.014);
    }
    const rx=x+w*.19;
    box(mat,[.72,.87,.70],[rx,h+.46,z-d*.31]);
    box(stone,[.78,.13,.75],[rx,h+.89,z-d*.31]);
    box(iron,[.89,.9,1.28],[x-w*.16,h+.48,z+.12]);
    box(silver,[1,.05,1.37],[x-w*.16,h+.94,z+.12]);
    if(selected){
      sign(["17 Warren Court", "Room 001"],ent,1.63,front+.108,1.32,.29,{bg:"#ded9c4"});
      box(enamel,[.35,.052,.27],[x+.74,.164,front+.48]);
    }
  }
  townhouse(-11.85,2.05,7.5,8.32,4,true,true);
  townhouse(-5.84,2.06,4.49,8.35,3,false,false);

  // A precise rainscreen on the management building contrasts with the brick lots.
  function residence() {
    const x=-10.15,z=-8.04,w=10.8,d=5.26,h=15.65;
    box(pearl,[w,h,d],[x,h/2,z]);
    box(iron,[w+.04,.22,d+.04],[x,h+.05,z]);
    box(stone,[6.2,.75,3.3],[x+.4,h+.47,z]);
    box(dark,[4.15,.07,2.65],[x+1.75,h+.86,z+.03],.08);
    const front=z+d/2+.023;
    for(let floor=0;floor<6;floor++) {
      const yy=1.6+floor*2.46;
      for(let i=0;i<6;i++) {
        const xx=x+(i-2.5)*1.55;
        box(dark,[1.24,1.82,.035],[xx,yy,front]);
        box(paneMats[(i+floor*2)%paneMats.length],[1.17,1.72,.025],[xx,yy,front+.032]);
        box(silver,[.028,1.73,.046],[xx+.19,yy,front+.064]);
        if((floor+i)%3===0) {
          box(pearl,[1.26,.072,.44],[xx,yy-.99,front+.22]);
          box(glass,[1.17,.48,.02],[xx,yy-.69,front+.44],0,false);
          for(const off of [-.6,.6])rod(silver,[xx+off,yy-.96,front+.44],[xx+off,yy-.45,front+.44],.014);
        }
      }
      box(silver,[w+.08,.076,d+.06],[x,yy-1.1,z]);
      for(let i=0;i<3;i++) {
        const zz=z+(i-1)*1.41;
        box(dark,[.064,1.85,1.19],[x+w/2+.01,yy,zz]);
        box(paneMats[(floor+i+2)%paneMats.length],[.024,1.73,1.11],[x+w/2+.05,yy,zz]);
        box(silver,[.043,1.73,.038],[x+w/2+.082,yy,zz+.19]);
      }
    }
    for (let i=0;i<8;i++) box(silver,[.043,h,.049],[x+(i-3.5)*1.38,h/2,front+.09]);
    sign(["Warren House","Residential services"],x+.4,.9,front+.09,3.2,.57,{bg:"#ccd2c8"});
  }
  residence();

  function glazedFront(x,z,w,h,spacing,opening) {
    let u=x-w/2;
    for(let i=0;i<Math.ceil(w/spacing);i++) {
      const q=Math.min(spacing,x+w/2-u);
      if(q<=.01)break;
      if (opening && u < opening.right && u + q > opening.left) {
        for (const [a,b] of [[u,Math.min(u+q,opening.left)],[Math.max(u,opening.right),u+q]]) {
          if (b-a>.05) box(glass,[b-a-.025,h-.07,.018],[(a+b)/2,.32+h/2,z],0,false);
        }
        const a=Math.max(u,opening.left), b=Math.min(u+q,opening.right);
        const transomHeight=.32+h-opening.top;
        box(glass,[b-a,transomHeight,.018],[(a+b)/2,opening.top+transomHeight/2,z],0,false);
      } else box(glass,[q-.036,h-.07,.018],[u+q/2,.32+h/2,z],0,false);
      if (opening && u>opening.left && u<opening.right) {
        const top=.32+h;
        box(silver,[.047,top-opening.top,.09],[u,(top+opening.top)/2,z]);
      } else box(silver,[.047,h,.09],[u,.32+h/2,z]);
      u+=q;
    }
    box(silver,[.065,h,.103],[x+w/2,.32+h/2,z]);
    for(const y of [.32,1.05,2.12,.32+h]) {
      if (opening && y<opening.top && y>.32) {
        for (const [a,b] of [[x-w/2,opening.left],[opening.right,x+w/2]]) {
          box(silver,[b-a,.049,.096],[(a+b)/2,y,z]);
        }
      } else box(silver,[w,.049,.096],[x,y,z]);
    }
  }

  function cladFront(x,z,width,y,h) {
    box(pearl,[width,h,.20],[x,y,z]);
    for(let pos=x-width/2+.15;pos<x+width/2;pos+=.42)
      box(silver,[.012,h-.012,.018],[pos,y,z+.111]);
  }
  function canopySpan(x0,x1,y,z0,z1) {
    const m=pearl;
    box(m,[x1-x0,.13,z1-z0],[(x0+x1)/2,y,(z0+z1)/2]);
    box(silver,[x1-x0+.007,.07,.08],[(x0+x1)/2,y-.035,z1+.016]);
    for(const x of [x0+.1,x1-.1]) rod(silver,[x,.12,z1-.06],[x,y,z1-.06],.037);
    for(let x=x0+.19;x<x1-.04;x+=.29)box(iron,[.012,.025,z1-z0-.04],[x,y-.069,(z0+z1)/2]);
  }

  const tankWater = surface(0x677d36,.34,{emissive:0x4a6630,emissiveIntensity:.24, transparent:true,opacity:.85,depthWrite:false});
  const tankShell = new T.MeshStandardMaterial({color:0xc7d8ab, transparent:true,opacity:.16,depthWrite:false,roughness:.16,metalness:.10,side:T.DoubleSide});
  const tankTop = surface(0x9ca96b,.56,{emissive:0x678334,emissiveIntensity:.29});
  const tankCoordinates = [];
  const entryLeaves = [];
  function hingedEntry(z, opening) {
    const { left, right, top } = opening;
    const height = top-.32;
    const width = (right-left)/2-.052;
    const reflectedPane = surface(0xa8c7bb,.13,{
      transparent:true,opacity:.11,depthWrite:false,metalness:.15,side:T.DoubleSide
    });
    const safetyEtch=surface(0xd3ddcd,.39,{transparent:true,opacity:.40,depthWrite:false});
    const handleMetal = surface(0xb9b7a5,.33,{metalness:.65});
    const pushPad = surface(0x909e8d,.42,{metalness:.62});
    const mat = surface(0x263c37,.89,{map:concreteMap});
    const bracket = (x,w,y,h) => box(iron,[w,h,.111],[x,y,z]);
    bracket(left,.076,.32+height/2,height);
    bracket(right,.076,.32+height/2,height);
    bracket((right+left)/2,right-left+.07,top,.073);
    box(silver,[right-left,.038,.21],[(right+left)/2,.298,z+.043]);
    box(mat,[1.86,.025,.76],[(right+left)/2,.281,z-.51]);
    box(pearl,[right-left+.12,.044,.71],[(right+left)/2,.16,z+.36],[-.27,0,0]);
    for(let d=.13;d<.58;d+=.12) box(silver,[right-left+.12,.011,.016],[(right+left)/2,.252-d*.255,z+d]);
    for(const direction of [1,-1]) {
      const group = new T.Group();
      group.name = direction === 1 ? 'Left inward entrance leaf' : 'Right inward entrance leaf';
      group.position.set(direction===1?left+.042:right-.042,.334,z+.017);
      staticGroup.add(group);
      const place=(material,sx,sy,sz,x,y,offset=0)=>{
        const part=new T.Mesh(boxGeo,material);
        part.scale.set(sx,sy,sz);part.position.set(x*direction,y,offset);
        part.receiveShadow=true;group.add(part);
      };
      const h = height-.055;
      place(iron,.051,h,.054,.027,h/2);
      place(iron,.051,h,.054,width-.027,h/2);
      place(iron,width,.063,.054,width/2,.031);
      place(iron,width,.056,.054,width/2,h-.028);
      place(reflectedPane,width-.104,h-.117,.015,width/2,h/2);
      for(const y of [.97,1.56]) place(safetyEtch,width-.108,.012,.002,width/2,y,.01);
      // Present a flush push plate to the street and a handle to reception.
      // The street reads +z, so the hinge must carry the plate away from it.
      place(pushPad,.107,.245,.013,width-.149,1.035,.024);
      place(handleMetal,.033,.31,.041,width-.149,1.035,-.072);
      for (const y of [.922,1.154]) place(silver,.027,.041,.067,width-.149,y,-.036);
      place(iron,width-.074,.075,.027,width/2,.046);
      for (const y of [.17,h-.19]) place(silver,.043,.092,.064,.014,y,-.018);
      for (const y of [.56,h-.558]) {
        const axis=group.position.x;
        rod(handleMetal,[axis,y+.293,z+.006],[axis,y+.375,z+.006],.020);
      }
      entryLeaves.push({ group, direction, delay: direction === 1 ? 0 : .092 });
    }
  }
  function tank(x,z,variant) {
    const h=2.55+variant*.055, r=.61;
    tankCoordinates.push([x,z,h,r]);
    mesh(new T.CylinderGeometry(r+.087,r+.112,.18,28),iron,x,.23,z);
    mesh(new T.CylinderGeometry(r+.039,r+.039,.12,28),silver,x,.38,z);
    mesh(new T.CylinderGeometry(r+.02,r+.02,h,32,1,true),tankShell,x,.47+h/2,z,false);
    mesh(new T.CylinderGeometry(r*.94,r*.94,h*.77,32),tankWater,x,.47+h*.385,z,false);
    mesh(new T.CylinderGeometry(r*.94,r*.94,.012,32),tankTop,x,.47+h*.771,z,false);
    mesh(new T.CylinderGeometry(r+.061,r+.059,.078,32),silver,x,.47+h,z);
    for(const y of [.62,1.37,h+.30]) mesh(new T.CylinderGeometry(r+.034,r+.034,.017,32,1,true),silver,x,y,z);
    for(let a=0;a<Math.PI*2-.05;a+=Math.PI/2)rod(silver,[x+Math.cos(a)*r,.41,z+Math.sin(a)*r],[x+Math.cos(a)*r,h+.42,z+Math.sin(a)*r],.013);
    rod(silver,[x-.21,h+.48,z],[x-.21,h+.96,z],.044);
    rod(silver,[x-.21,h+.96,z],[x-.21,h+.96,z-.78],.037);
    rod(enamel,[x+.20,h+.47,z],[x+.20,h+.74,z],.024);
    rod(iron,[x+.20,h+.74,z],[x+.44,h+.74,z-.18],.022);
    rod(silver,[x+.44,h+.74,z-.18],[x+.44,h+.74,z-.78],.034);
    sign(["EV–0"+(variant+1),variant===2?"Standby bay":"Live culture"],x,.68,z+r+.034,.77,.22,{bg:"#dce1ce"});
  }

  function roundedIntake(front) {
    const center=4.96, deskZ=front-2.47;
    const brass=surface(0xa2825d,.39,{metalness:.59});
    const greenGlaze=surface(0x41584c,.32,{metalness:.21});
    const base=surface(0x23342f,.76);
    const oak=surface(0x9b744f,.78,{map:concreteMap});
    const bronze=surface(0x4f3f2c,.47,{metalness:.36});
    const cable=surface(0x2f3d38,.8);
    const flecks=canvasTexture(512,512,(ctx,w,h)=>{
      ctx.fillStyle='#c2bba6';ctx.fillRect(0,0,w,h);
      for(let i=0;i<2850;i++){
        const x=random()*w,y=random()*h;
        ctx.fillStyle=i%3===0?'#5f655148':i%3===1?'#eee8ce78':'#8e74635f';
        ctx.beginPath();ctx.ellipse(x,y,.24+random()*1.63,.19+random()*.88,random()*6.28,0,6.28);ctx.fill();
      }
    });
    const composite=surface(0xe4e0d2,.56,{map:flecks,bumpMap:flecks,bumpScale:.0031});
    const felt=surface(0x6f7162,.93,{map:concreteMap});
    const chalk=surface(0xd7c7a7,.36);
    const creamLight=surface(0xe6dbbe,.38,{emissive:0xffd7a6,emissiveIntensity:.84});
    const cylinder=(m,a,b,h,x,y,z)=>mesh(new T.CylinderGeometry(a,b,h,32),m,x,y,z);
    function joinery(m,w,d,h,r,x,y,z,bevel) {
      const l=-w/2, rr=w/2, b=-d/2, top=d/2;
      const contour=new T.Shape();
      contour.moveTo(l+r,b);contour.lineTo(rr-r,b);
      contour.quadraticCurveTo(rr,b,rr,b+r);contour.lineTo(rr,top-r);
      contour.quadraticCurveTo(rr,top,rr-r,top);contour.lineTo(l+r,top);
      contour.quadraticCurveTo(l,top,l,top-r);contour.lineTo(l,b+r);
      contour.quadraticCurveTo(l,b,l+r,b);
      const slab=mesh(new T.ExtrudeGeometry(contour,{depth:h,bevelEnabled:true,bevelSize:bevel,bevelThickness:bevel,bevelSegments:4,curveSegments:15}),m,x,y,z);
      slab.rotation.x=-Math.PI/2;
      return slab;
    }
    joinery(base,3.26,.79,.108,.21,center,.294,deskZ,.011);
    joinery(greenGlaze,3.42,.97,.81,.28,center,.39,deskZ,.012);
    const faceZ=deskZ+.486;
    for(let i=0;i<27;i++){
      const x=center+(i-13)*.105;
      rod(i%3===0?oak:greenGlaze,[x,.411,faceZ-.002],[x,1.20,faceZ-.002],.027);
    }
    joinery(composite,3.57,1.09,.084,.31,center,1.224,deskZ,.017);
    rod(brass,[center-1.24,1.207,faceZ+.036],[center+1.27,1.207,faceZ+.036],.008);

    // These are the objects a person sees across the counter, at real desk scale.
    const screenX=center+.74,screenZ=deskZ-.18, topY=1.324;
    joinery(bronze,.43,.26,.019,.08,screenX,topY,screenZ,.005);
    rod(bronze,[screenX,topY+.017,screenZ],[screenX,1.565,screenZ-.057],.022);
    box(base,[.51,.322,.026],[screenX,1.665,screenZ-.082],[-.08,.05,0]);
    box(brass,[.312,.009,.028],[screenX,1.499,screenZ-.069],.05);
    rod(cable,[screenX,topY+.009,screenZ-.125],[screenX+.106,topY+.009,screenZ-.252],.004);
    const notebookX=center-.17, notebookZ=deskZ+.23;
    joinery(greenGlaze,.45,.32,.017,.024,notebookX,topY,notebookZ,.008);
    joinery(chalk,.422,.297,.013,.013,notebookX-.007,topY+.016,notebookZ+.004,.005);
    for(let index=0;index<5;index++){
      const z=notebookZ-.095+index*.039;
      rod(oak,[notebookX-.153,topY+.033,z],[notebookX+.146,topY+.033,z],.0016);
    }
    rod(bronze,[notebookX+.096,topY+.040,notebookZ-.063],[notebookX+.235,topY+.043,notebookZ+.093],.006);
    cylinder(brass,.077,.091,.020,center+.31,topY+.006,deskZ+.25);
    const bell=mesh(new T.SphereGeometry(.061,20,10,0,Math.PI*2,0,Math.PI*.5),brass,center+.31,topY+.014,deskZ+.25);
    bell.scale.y=.69;
    cylinder(brass,.016,.016,.011,center+.31,topY+.062,deskZ+.25);

    const plantX=center-1.29, plantZ=deskZ-.052;
    const vesselProfile=[new T.Vector2(.002,0),new T.Vector2(.087,0),new T.Vector2(.135,.029),new T.Vector2(.154,.125),new T.Vector2(.153,.18),new T.Vector2(.141,.203),new T.Vector2(.129,.203),new T.Vector2(.131,.148),new T.Vector2(.096,.036),new T.Vector2(.002,.035)];
    mesh(new T.LatheGeometry(vesselProfile,32),chalk,plantX,topY,plantZ);
    cylinder(soil,.123,.123,.012,plantX,topY+.17,plantZ);
    const leaf=surface(0x52694f,.64,{side:T.DoubleSide});
    const leafShape=new T.BufferGeometry();
    const vertices=[], indices=[];
    for (let i=0;i<=16;i++) {
      const progress=i/16;
      const blade=Math.sin(progress*Math.PI)**.74;
      for (const side of [-1,0,1]) {
        vertices.push(side*blade, .33*blade-Math.abs(side)*.37*blade, progress*1.83);
      }
      if (i>0) for(const j of [0,1]) {
        const a=(i-1)*3+j, b=i*3+j;
        indices.push(a,b,a+1,b,b+1,a+1);
      }
    }
    leafShape.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    leafShape.setIndex(indices);
    leafShape.computeVertexNormals();
    for(let i=0;i<8;i++){
      const angle=i*2.39996, dx=Math.cos(angle), dz=Math.sin(angle);
      const rise=.28+(i%5)*.044, reach=.116+(i%3)*.041;
      rod(oak,[plantX,topY+.177,plantZ],[plantX+dx*reach,topY+.175+rise,plantZ+dz*reach],.004);
      const blade=mesh(leafShape,leaf,plantX+dx*reach,topY+.182+rise,plantZ+dz*reach);
      blade.scale.set(.053+(i%3)*.009,.029,.105+(i%2)*.023);
      blade.rotation.set(-.31+i*.061,Math.atan2(dx,dz),.19);
    }

    // A low wall bench and a runner leave the glass-door approach clear.
    joinery(base,1.82,.49,.078,.09,6.46,.307,front-.83,.013);
    joinery(oak,1.87,.54,.23,.13,6.46,.39,front-.83,.013);
    joinery(felt,1.82,.52,.086,.13,6.46,.63,front-.83,.024);
    joinery(felt,2.68,1.62,.013,.16,4.97,.273,front-1.39,.003);
    const lampX=4.93, lampZ=front-2.64;
    for(const x of [lampX-.63,lampX+.63]) {
      box(bronze,[.114,.035,.122],[x,3.57,lampZ]);
      rod(brass,[x,3.553,lampZ],[x,3.074,lampZ],.0065);
      cylinder(brass,.017,.021,.030,x,3.072,lampZ);
    }
    joinery(bronze,1.71,.128,.051,.055,lampX,3.020,lampZ,.009);
    joinery(brass,1.697,.124,.012,.051,lampX,3.010,lampZ,.004);
    joinery(creamLight,1.582,.094,.009,.043,lampX,2.994,lampZ,.003);
    const task=new T.PointLight(0xffdcaa,9.5,4.25,2);
    task.position.set(lampX,2.976,lampZ);staticGroup.add(task);
  }

  function receptionManifold(z) {
    const copper = surface(0xaa7951, .36, {metalness:.71});
    const verdigris = surface(0x567b70, .34, {metalness:.58});
    const porcelain = surface(0xd2c5a9, .37, {metalness:.12});
    const cast = surface(0x1c3230, .58, {metalness:.35});
    const glass = new T.MeshPhysicalMaterial({color:0xafd9c3, transparent:true,
      opacity:.20, depthWrite:false, roughness:.16, metalness:.14, clearcoat:.74, side:T.DoubleSide});
    const medium = surface(0x679366, .48, {emissive:0x6e9b69, emissiveIntensity:.28});
    const core = surface(0xb9c892, .52, {emissive:0x96b18b, emissiveIntensity:.36});
    const face = z + .369;
    const course = (points, material, radius) => {
      const path = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)), false, 'centripetal');
      mesh(new T.TubeGeometry(path,32,radius,10,false),material,0,0,0);
    };
    for (const [height, material] of [[3.10,verdigris],[3.26,copper]]) {
      rod(material,[2.19,height,face],[7.69,height,face],.027);
      for (const x of [2.32,3.17,4.05,5.8,6.67,7.55]) {
        rod(porcelain,[x-.025,height,face],[x+.025,height,face],.046);
        box(cast,[.075,.118,.157],[x,height,face-.081]);
      }
    }
    for (const [center, accent] of [[2.92,copper],[6.91,verdigris]]) {
      box(cast,[1.02,1.85,.126],[center,2.094,face-.074]);
      box(porcelain,[.927,1.66,.060],[center,2.095,face+.01]);
      box(cast,[.863,1.53,.048],[center,2.095,face+.047]);
      for (const [offset, fill] of [[-.266,.67],[0,.87],[.266,.73]]) {
        const x=center+offset, depth=face+.16, low=1.47, high=2.70;
        const loop=mesh(new T.CylinderGeometry(.094,.094,high-low,24,1,true),glass,x,(high+low)/2,depth,false);
        loop.renderOrder=4;
        mesh(new T.CylinderGeometry(.075,.075,fill,22),medium,x,low+fill/2,depth,false);
        mesh(new T.CylinderGeometry(.076,.076,.012,22),core,x,low+fill,depth,false);
        for(const y of [low,high]) mesh(new T.CylinderGeometry(.107,.107,.077,20),accent,x,y,depth);
        rod(porcelain,[x,high+.037,depth],[x,high+.14,depth],.031);
        for (const y of [1.60,1.75,1.90,2.05,2.2,2.35,2.5]) {
          box(porcelain,[.049,.007,.008],[x+.105,y,depth+.12],0,false);
        }
      }
      course([[center,2.82,face+.16],[center,2.94,face+.16],
        [center+.13,3.044,face+.07],[center+.28,3.10,face]],verdigris,.025);
      course([[center+.264,2.82,face+.16],[center+.33,2.93,face+.16],
        [center+.48,3.09,face+.09],[center+.47,3.26,face]],copper,.024);
      const spill = new T.PointLight(0xbdc39b,.78,1.38,2);
      spill.position.set(center,2.1,face+.34);
      staticGroup.add(spill);
    }
  }

  function clinic() {
    const x=8.52,z=2.49,w=13.63,d=7.35,front=z+d/2;
    const opening=walkThrough?{left:2.06,right:4.18,top:2.93}:undefined;
    box(limestone,[w+.08,.21,d+.03],[x,.16,z]);
    box(iron,[w,.16,d],[x,4.82,z]);
    box(iron,[w,.21,.18],[x,.24,front-.05]);
    box(pearl,[w,4.48,.21],[x,2.37,z-d/2+.105]);
    box(pearl,[.18,4.52,d],[x-w/2+.08,2.38,z]);
    const wallX=x+w/2;
    box(pearl,[.17,1.04,d],[wallX-.093,.6,z]);
    for(let q=z-d/2+.28;q<front;q+=.92){
      box(glass,[.029,3.13,.85],[wallX,2.67,q+.31],0,false);
      box(silver,[.11,3.45,.036],[wallX,2.65,q-.12]);
    }
    box(silver,[.11,.069,d],[wallX,2.15,z]);
    box(silver,[.11,.069,d],[wallX,4.22,z]);
    glazedFront(x,front,13.48,3.92,1.12,opening);
    cladFront(x,front-.019,w,4.48,.47);
    cladFront(x,front-.08,w,.18,.22);
    sign(["Human Rewilding Clinic","Warren Court"],4.95,4.45,front+.147,5.65,.46,{bg:"#e4e8d5"});
    sign(["Algae bay","Environmental variability"],11.83,4.46,front+.147,3.92,.40,{bg:"#cedcc5"});
    canopySpan(1.25,8.2,3.36,front+.01,front+1.1);
    if (opening) hingedEntry(front,opening);
    else {
      box(silver,[2.25,2.67,.09],[3.12,1.56,front-.002]);
      box(glass,[1.99,2.39,.071],[3.12,1.55,front+.066],0,false);
      for(const x of [2.12,3.10,4.101])box(dark,[.046,2.63,.099],[x,1.56,front+.105]);
      rod(silver,[2.95,1.27,front+.19],[2.95,1.57,front+.19],.029);
      rod(silver,[3.27,1.27,front+.19],[3.27,1.57,front+.19],.029);
    }
    // Separate intake joinery and lounge furniture stay visible through the facade.
    if(opening) roundedIntake(front);
    else {
      box(green,[3.07,.89,.74],[5.07,.76,front-1.63]);
      box(wood,[3.22,.072,.84],[5.07,1.24,front-1.63]);
      box(dark,[.44,.24,.044],[5.64,1.42,front-1.72],[.12,0,0]);
      for(let i=0;i<8;i++)box(pearl,[.035,.23,.17],[3.8+i*.09,1.38,front-1.59],.10);
      for(const x of [3.76,5.28,6.24])box(lamp,[.76,.021,.069],[x,3.37,front-1.61],0,false);
      box(wood,[2.9,.079,.51],[5.27,.74,front-.64]);
      for(const x of [4.01,6.49]) box(iron,[.058,.55,.41],[x,.46,front-.64]);
    }
    box(silver,[.12,3.94,d-.14],[8.0,2.33,z]);
    box(iron,[13.9,.09,.09],[8.52,4.13,z-1.16]);
    for(const index of [0,1,2])tank(9.34+index*2.06,front-1.43,index);
    const boardMap = opening ? canvasTexture(192,384,(ctx,w,h)=>{
      ctx.fillStyle='#99816c';ctx.fillRect(0,0,w,h);
      for(let i=0;i<212;i++) {
        const x=random()*w, phase=random(), tone=i%3===0?'#4a332e35':'#d1b39d39';
        ctx.lineWidth=.24+random()*1.21;ctx.strokeStyle=tone;
        ctx.beginPath();ctx.moveTo(x,0);
        ctx.bezierCurveTo(x+phase*7,h*.28,x-phase*5,h*.63,x+phase*6,h);
        ctx.stroke();
      }
    }):concreteMap;
    const copperScreen = surface(0xb39b7c, .60, { map:boardMap,bumpMap:boardMap,bumpScale:.0032,metalness: .10 });
    const timber = surface(0x674d41, .79, { map:boardMap });
    const edgeGlow = surface(0xe0ba86, .47, { emissive: 0xf7ad64, emissiveIntensity: 1.35 });
    // The clinic facade has two inhabited parts: a warm intake and a cooler tank hall.
    const screenZ=front-(opening?3.72:3.17);
    box(timber,[6.15,3.83,.09],[4.88,2.23,screenZ]);
    for(let u=2.02;u<=7.84;u+=.135)box(copperScreen,[.036,3.70,.061],[u,2.245,screenZ+.058]);
    box(iron,[5.31,.105,.33],[4.88,3.52,screenZ+.34]);
    box(edgeGlow,[5.09,.022,.053],[4.88,3.46,screenZ+.46],0,false);
    if (opening) {
      box(iron,[1.58,.316,.034],[4.93,2.33,screenZ+.110]);
      sign(["Reception"],4.93,2.33,screenZ+.134,1.54,.274,{bg:"#e8e6cc",ink:"#263d31",enamel:true});
      box(wood,[5.49,.114,.49],[4.92,.954,screenZ+.28]);
      for(let i=0;i<6;i++) {
        box(green,[.859,.573,.071],[2.66+i*.909,.619,screenZ+.504]);
        rod(silver,[2.5+i*.909,.797,screenZ+.547],[2.66+i*.909,.797,screenZ+.547],.012);
      }
      receptionManifold(screenZ);
    }
    for(const x of [2.65,4.88,7.11]){
      box(iron,[.35,.073,.34],[x,3.48,front-1.08]);
      box(edgeGlow,[.238,.029,.228],[x,3.425,front-1.08],0,false);
      const pool = new T.PointLight(0xffdbad, opening?6.8:18, 5.18, 2);
      pool.position.set(x,3.31,front-1.11);staticGroup.add(pool);
    }
    const tankKey=new T.PointLight(0x82c5ac,22,7.31,2);
    tankKey.position.set(11.52,3.77,front-2.9);staticGroup.add(tankKey);
    for(let x=9;x<14.98;x+=.51)box(lamp,[.32,.017,.026],[x,3.86,front-.09],0,false);
    box(lamp,[5.81,.017,.055],[11.82,4.24,front-2.16],0,false);

    const sx=opening?7.18:7.14;
    const standZ=front+(opening?.68:.52);
    const standHeight=opening?.99:1.28;
    box(dark,[opening?1.06:.89,standHeight,.07],[sx,.89,standZ]);
    box(silver,[opening?1.11:1.0,standHeight+.07,.041],[sx,.89,standZ-.035]);
    sign(opening?["Openings","Thursday","appointments"]:["Openings","Thursday appointments"],sx,.90,standZ+.037,opening?.94:.79,opening?.85:.78,{bg:"#e4e8d4",ink:"#18362a",enamel:opening!==undefined});
    for(const side of [-1,1]) {
      const x=sx+side*(opening?.47:.39);
      rod(iron,[x,.07,standZ+.09],[x,.44,standZ+.008],.028);
      if(opening)rod(iron,[x,.07,standZ-.25],[x,.89,standZ-.035],.022);
    }
  }
  clinic();
  const updateGallery = installHeatGallery(T, { parent: staticGroup, box, rod, mesh, sign, surface, canvasTexture, random, walkThrough });

  function courtyardBuildings() {
    const kz=-9.83,kx=.45,nx=10.52,nz=-9.72;
    box(limestone,[8.5,.17,4.86],[kx,.15,kz]);
    box(matKitchen,[8.5,3.04,.21],[kx,1.63,kz-2.26]);
    box(matKitchen,[.17,3.2,4.74],[kx-4.19,1.69,kz]);
    box(matKitchen,[.17,3.2,4.74],[kx+4.19,1.69,kz]);
    box(iron,[8.67,.14,4.96],[kx,3.31,kz]);
    cladFront(kx,kz+2.39,8.55,2.94,.44);
    glazedFront(kx,kz+2.415,8.36,2.34,1.04);
    sign(["Shared kitchen","Starter library"],kx+1.77,2.91,kz+2.54,3.82,.38);
    canopySpan(kx-4.33,kx+4.34,2.61,kz+2.37,kz+3.30);
    for(let i=0;i<11;i++)box(lamp,[.44,.023,.054],[kx-3.63+i*.73,2.72,kz+.68],0,false);
    box(wood,[1.64,.055,.83],[-1.65,.92,-6.18]);
    for(const x of [-2.32,-.98])rod(iron,[x,.12,-6.18],[x,.90,-6.18],.047);
    for(let x=-2.33;x<-.96;x+=.45)box(green,[.38,.65,.039],[x,.48,-6.76]);
    // Living Environments service wing; the ward section opens as a separate study.
    box(limestone,[9.6,.13,4.93],[nx,.13,nz]);
    box(iron,[9.45,.11,4.81],[nx,3.33,nz]);
    box(pearl,[9.52,3.14,.14],[nx,1.78,nz-2.32]);
    glazedFront(nx,nz+2.426,9.31,2.43,1.04);
    cladFront(nx,nz+2.449,9.61,2.95,.47);
    sign(["Living Environments","Environmental services"],nx,2.97,nz+2.575,4.79,.40);
    for(let x=nx-4.60;x<nx-2.23;x+=.31)box(silver,[.021,.06,4.66],[x,3.47,nz]);
    for(let x=nx-4.62;x<=nx+4.66;x+=.78)box(green,[.092,3.2,.09],[x,1.69,nz-1.25]);
    for(let k=0;k<6;k++) {
      const x=nx-4.31+k*.66;
      box(enamel,[.31,.27,.30],[x,.32,nz+1.59]);
      for(let j=0;j<5;j++) {
        const tip=[x+(random()-.5)*.42,.5+random()*.40,nz+1.59+(random()-.5)*.39];
        rod(green,[x,.45,nz+1.59],tip,.018);
      }
    }
    // A shared utility passage sits between the buildings. Its closed service
    // gate opens into the yard, leaving the public threshold unobstructed.
    for(let z=-11.81;z<=-7.65;z+=.63)box(courtyardStone,[.97,.023,.615],[5.22,.057,z],0,false);
    box(iron,[1.00,2.26,.065],[5.22,1.20,-11.37]);
    for(let i=0;i<10;i++)box(silver,[.061,2.15,.011],[4.78+i*.098,1.22,-11.327]);
    for(const x of [4.726,5.721]){
      box(iron,[.086,2.42,.11],[x,1.275,-11.366]);
      box(silver,[.15,.045,.17],[x,.088,-11.366]);
    }
    box(iron,[.94,.065,.18],[5.221,2.471,-11.366]);
    rod(silver,[5.54,.988,-11.29],[5.54,1.143,-11.29],.017);
    sign(["Service yard"],5.219,1.56,-11.31,.49,.135,{bg:"#bdc8b5"});
  }
  const matKitchen=brickSurface([151,114,87],"#c0ad94",[3.1,1.5]);
  courtyardBuildings();
  const interiors=installNeighborhoodInteriors(T,{parent:staticGroup,box,rod,sign,lamp,silver,iron,wood,soil,deepWood,canvasTexture,random});
  interiors.update({},.016);

  // Public furniture, canopies, gardens and civic wayfinding.
  function bench(x,z,yaw=0,back=true) {
    const put=(m,size,u,y,v)=>box(m,size,[x+u*Math.cos(yaw)+v*Math.sin(yaw),y,z-u*Math.sin(yaw)+v*Math.cos(yaw)],yaw);
    for(let j=0;j<5;j++)put(wood,[1.66,.041,.077],0,.56,-.22+j*.09);
    for(const a of [-.65,.65]){
      put(iron,[.060,.48,.042],a,.30,-.18);
      put(iron,[.060,.48,.042],a,.30,.18);
      put(iron,[.055,.041,.435],a,.51,0);
      if(back)put(iron,[.049,.48,.049],a,.76,-.22);
    }
    if(back)for(let j=0;j<4;j++)put(wood,[1.66,.057,.051],0,.69+j*.092,-.245);
  }
  function planter(x,z,w,d) {
    box(iron,[w,.39,d],[x,.28,z]);
    box(soil,[w-.17,.021,d-.17],[x,.482,z],0,false);
    for(const side of [-1,1]){
      box(silver,[w+.055,.038,.049],[x,.5,z+side*d/2]);
      box(silver,[.049,.038,d+.052],[x+side*w/2,.5,z]);
    }
  }
  function lamppost(x,z,h=4.0) {
    rod(iron,[x,.09,z],[x,h,z],.043);
    rod(iron,[x,h,z],[x+.57,h,z+.025],.035);
    box(silver,[.28,.048,.22],[x+.62,h-.07,z+.03]);
    box(lamp,[.22,.014,.17],[x+.62,h-.098,z+.03],0,false);
    box(dark,[.19,.16,.19],[x,.146,z]);
  }
  function bollard(x,z) {
    rod(iron,[x,.069,z],[x,.92,z],.057);
    rod(silver,[x,.80,z],[x,.843,z],.060);
  }
  function shrub(x,y,z,s) {
    const k = Math.floor(random()*foliage.length);
    const n=12+Math.floor(random()*10);
    for(let i=0;i<n;i++){
      const a=random()*Math.PI*2,d=Math.sqrt(random())*s;
      leaf(k,[x+Math.cos(a)*d,y+.13+random()*s*.8,z+Math.sin(a)*d],[.075+s*.35,.055+s*.19,.15+s*.23],random()*Math.PI);
    }
  }
  const clusterTexture=canvasTexture(256,256,(c,w,h)=>{
    // A narrow branch with individual asymmetric leaves. The alpha preserves the gaps.
    for(let k=0;k<29;k++){
      const a=k*2.399963+(random()-.5)*.6;
      const distance=Math.pow(random(),.8)*w*.46;
      const x=w*.5+Math.cos(a)*distance,y=h*.50+Math.sin(a)*distance;
      const len=11+random()*29,half=3.6+random()*7.6;
      c.save();c.translate(x,y);c.rotate(a+Math.PI/2+(random()-.5)*.83);
      const tone=39+Math.floor(random()*46);
      c.fillStyle='rgb('+String(tone+13)+','+String(tone+29)+','+String(tone-6)+')';
      c.beginPath();c.moveTo(0,len*.48);
      c.quadraticCurveTo(-half*1.10,len*.16,-half*.83,-len*.15);
      c.quadraticCurveTo(-half*.51,-len*.44,0,-len*.56);
      c.quadraticCurveTo(half*.58,-len*.46,half*.82,-len*.15);
      c.quadraticCurveTo(half*1.13,len*.23,0,len*.48);
      c.fill();
      c.strokeStyle="#bcc29560";c.lineWidth=.63;c.beginPath();c.moveTo(0,len*.46);c.lineTo(.38,-len*.45);c.stroke();
      for(let k=0;k<4;k++){
        const kY=-len*.21+k*len*.16;
        c.beginPath();c.moveTo(0,kY+len*.12);c.lineTo(-half*.47,kY);c.moveTo(.17,kY+len*.12);c.lineTo(half*.50,kY-len*.038);c.stroke();
      }
      c.restore();
    }
  });
  const foliage = [0xcdd9ad,0xe1e3b8,0xdeedc5,0xb7c5a1,0xe0d3a4,0xc3cfac].map(c=>surface(c,.79,{
    map:clusterTexture,side:T.DoubleSide,alphaTest:.40,emissive:0x46553b,emissiveIntensity:.12
  }));
  const leafGeo=clusterTexture?new T.PlaneGeometry(2.29,2.09):new T.IcosahedronGeometry(1,1);
  const leaves=foliage.map(()=>[]);
  function leaf(idx,pos,size,yaw) {
    dummy.position.set(...pos);
    dummy.scale.set(...size);
    dummy.rotation.set((random()-.46)*1.9,yaw,(random()-.5)*1.65);
    dummy.updateMatrix();
    leaves[idx].push(dummy.matrix.clone());
  }
  function tree(x,z,height,crown,start=.18) {
    const trunk=deepWood,top=[x+.32,height*.80,z-.19],center=[x+.21,height*.55,z-.11];
    rod(trunk,[x,start,z],center,height*.026);
    rod(trunk,center,top,height*.019);
    rod(wood,top,[x+.19,height*.97,z-.25],height*.010);
    for(let b=0;b<16;b++){
      const a=b*2.399+random()*.25, baseY=height*(.46+random()*.30),r=crown*(.26+random()*.68);
      const yy=Math.min(height*.99,baseY+.33+random()*.83);
      const tx=x+Math.cos(a)*r,tz=z+Math.sin(a)*r;
      rod(trunk,[x+.23,baseY,z-.11],[tx,yy-.18,tz],.015+height*.004);
      for(let i=0;i<18;i++){
        const theta=random()*Math.PI*2, rd=Math.sqrt(random())*crown*.36;
        const sc=height*(.052+random()*.05);
        leaf(Math.floor(random()*foliage.length),[tx+Math.cos(theta)*rd,yy+(random()-.4)*1.46,tz+Math.sin(theta)*rd],[sc,sc*.93,sc*.95],theta);
      }
    }
  }

  planter(9.32,-3.85,5.57,1.74);
  planter(2.56,-4.14,3.04,1.68);
  planter(-2.59,1.0,1.17,2.42);
  for(let i=0;i<15;i++){shrub(6.89+i*.336,.51,-3.91,.35);if(i<8)shrub(1.2+i*.32,.56,-4.15,.37);}
  for(let i=0;i<7;i++)shrub(-2.6,.50,-.09+i*.34,.27);
  const streetTrees=[[-15.86,7.43,5.5],[-3.27,7.61,4.47],[15.24,7.57,4.88]];
  for(const [x,z,h] of streetTrees){
    box(iron,[1.21,.027,1.05],[x,.08,z],0,false);
    box(soil,[.85,.021,.73],[x,.10,z],0,false);
    tree(x,z,h,h*.32,.13);
    for(const a of [-.48,.48])rod(silver,[x+a,.107,z-.4],[x+a,.107,z+.4],.015);
  }
  tree(1.96,-4.0,5.1,1.62,.50);
  tree(10.43,-3.83,5.68,1.93,.50);
  for(const [x,z,yaw] of [[-.4,-3.38,Math.PI/2],[2.8,-2.91,0],[8.2,-5.17,Math.PI],[11.65,-2.84,0],[-10.3,7.10,.01],[13,7.5,0]])bench(x,z,yaw);
  for(const [x,z] of [[-16.2,8.53],[-1.03,8.57],[14.65,8.56],[-.11,-5.86],[7.4,-5.67],[14.26,-4.8]])lamppost(x,z,z<0?3.25:4.06);
  for(let i=0;i<4;i++)bollard(-2.88+i*.92,8.54);
  const fixture = (x,y,z,color,intensity,dist) => {
    const light=new T.PointLight(color,intensity,dist,2);light.position.set(x,y,z);staticGroup.add(light);
  };
  fixture(0xffbe82,18,7,4.7,2.86,5.32);
  fixture(0xf1b36c,11,5.6,11.7,3.46,5.40);
  fixture(0xffb879,7,4.2,-13.48,2.68,6.60);
  fixture(0xffbe81,12,7.1,-1.07,3.90,8.37);
  // The signs and services have the sizes of the places they belong to.
  const sx=-3.97, sz=8.44;
  rod(iron,[sx,.078,sz],[sx,3.63,sz],.032);
  rod(iron,[sx-.43,3.55,sz],[sx+.47,3.55,sz],.018);
  sign(["Warren Ct"],sx,3.58,sz+.029,.94,.181,{bg:"#476052",ink:"#f0e8cc"});
  sign(["Shared courtyard"],sx,2.88,sz+.022,.76,.19,{bg:"#d3d8c8"});
  box(iron,[.61,.72,.37],[-3.63,.444,7.60]);
  box(green,[.55,.49,.031],[-3.63,.47,7.805]);
  box(silver,[.426,.035,.043],[-3.63,.626,7.829]);
  box(limestone,[.72,.035,.43],[-3.63,.817,7.60]);
  for(let i=0;i<7;i++) box(iron,[.014,.13,.018],[-3.85+i*.071,.401,7.828]);
  if(!walkThrough) {
    const entryNoticeX=2.13,entryNoticeZ=6.78;
    box(dark,[.59,.81,.044],[entryNoticeX,1.43,entryNoticeZ]);
    sign(["Appointments","Reception inside"],entryNoticeX,1.56,entryNoticeZ+.027,.49,.25,{bg:"#e4d9bc"});
    sign(["Shared hours","Ask at the desk"],entryNoticeX,1.255,entryNoticeZ+.027,.445,.198,{bg:"#b8c4ac"});
    for(const d of [-.278,.278])rod(silver,[entryNoticeX+d,.11,entryNoticeZ],[entryNoticeX+d,1.86,entryNoticeZ],.011);
  }


  function bicycle(x,z,yaw) {
    const group=new T.Group();group.position.set(x,.07,z);group.rotation.y=yaw;staticGroup.add(group);
    for(const p of [-.57,.57]){
      const o=new T.Mesh(new T.TorusGeometry(.33,.025,8,26),iron);o.position.set(p,.345,0);group.add(o);
      const r=new T.Mesh(new T.TorusGeometry(.308,.009,6,24),silver);r.position.copy(o.position);group.add(r);
      for(let j=0;j<10;j++) {
        const a=j*Math.PI/5;
        const geo=new T.BufferGeometry().setFromPoints([new T.Vector3(p,.345,0),new T.Vector3(p+Math.cos(a)*.308,.345+Math.sin(a)*.308,0)]);
        group.add(new T.Line(geo,new T.LineBasicMaterial({color:0x899792})));
      }
    }
    group.updateMatrixWorld(true);
    const pts=(p)=>new T.Vector3(...p).applyMatrix4(group.matrixWorld).toArray();
    const bridge=(m,a,b,r)=>rod(m,pts(a),pts(b),r);
    for(const [a,b] of [
      [[-.57,.345,0],[-.14,.79,0]],[[.07,.344,0],[-.57,.345,0]],
      [[-.14,.79,0],[.07,.344,0]],[[.07,.344,0],[.43,.79,0]],
      [[-.14,.79,0],[.43,.79,0]],[[.43,.79,0],[.57,.345,0]],[[.43,.79,0],[.38,.95,0]]
    ]) bridge(enamel,a,b,.018);
    bridge(iron,[.38,.95,-.20],[.38,.95,.20],.015);
    bridge(iron,[-.29,.84,0],[-.013,.84,0],.026);
  }
  bicycle(-1.37,3.71,Math.PI/2);
  bicycle(12.59,-6.05,.49);

  // Mesh instances keep the architectural detail usable on notebook GPUs.
  for(const {m,cast,items} of groups.values()) {
    if(m.transparent) {
      // Transparent panes need independent sorting with respect to tanks.
      for (const matrix of items) {
        const o=new T.Mesh(boxGeo,m);
        o.matrixAutoUpdate=false;o.matrix.copy(matrix);o.receiveShadow=true;staticGroup.add(o);
      }
    } else {
      const o=new T.InstancedMesh(boxGeo,m,items.length);
      items.forEach((item,i)=>o.setMatrixAt(i,item));
      o.instanceMatrix.needsUpdate=true;
      o.castShadow=cast;o.receiveShadow=true;o.computeBoundingSphere();
      staticGroup.add(o);
    }
  }
  for(const [m,items] of roundGroups){
    const o=new T.InstancedMesh(cyl,m,items.length);
    items.forEach((item,i)=>o.setMatrixAt(i,item));
    o.instanceMatrix.needsUpdate=true;o.castShadow=true;o.receiveShadow=true;o.computeBoundingSphere();
    staticGroup.add(o);
  }
  leaves.forEach((items,i)=>{
    const o=new T.InstancedMesh(leafGeo,foliage[i],items.length);
    items.forEach((item,j)=>o.setMatrixAt(j,item));
    o.instanceMatrix.needsUpdate=true;o.castShadow=true;o.receiveShadow=true;o.computeBoundingSphere();
    staticGroup.add(o);
  });

  const bubbles=[];
  const bubbleMaterial=surface(0xb7c783,.30,{emissive:0x819954,emissiveIntensity:.46});
  const bubbleGeo=new T.SphereGeometry(.018,7,5);
  tankCoordinates.forEach(([x,z,h,r],i)=>{
    for(let num=0;num<8;num++){
      const a=random()*Math.PI*2;
      const d=random()*r*.46;
      const o=mesh(bubbleGeo,bubbleMaterial,x+Math.cos(a)*d,.52,z+Math.sin(a)*d,false);
      bubbles.push({o,x:o.position.x,z:o.position.z,h:h*.71,pace:.12+random()*.21,phase:random()+i*.05});
    }
  });
  let elapsed=0;
  return {
    root,
    views: {
      overview:{position:[27.5,22.3,32.5],target:[.0,3.35,-.45]},
      street:{position:[12.9,2.12,28.35],target:[1.8,3.97,4.1],fov:46},
      courtyard:{position:[4.75,2.04,-1.40],target:[5.34,1.61,-7.67],fov:63},
      kitchen:{position:[2.22,1.67,-7.68],target:[.62,1.06,-9.10]},
      starter:{position:[.59,1.54,-7.94],target:[-.42,1.16,-9.06]},
      living:{position:[13.31,1.86,-7.51],target:[10.03,.91,-9.39]},
      kitchenExterior:{position:[-1.7,2.65,-2.1],target:[.66,1.83,-8.75]},
      livingExterior:{position:[13.75,3.25,-1.6],target:[10.25,1.7,-8.72]},
      frontage:{position:[17.25,2.87,15.25],target:[7.92,4.47,4.25],fov:46},
      gallery:{position:[13.45,7.15,11.49],target:[8.04,6.44,3.98],fov:47}
    },
    hotspots:[
      {id:"room",label:"Room 001",position:[-10.78,3.52,6.32]},
      {id:"clinic",label:"Human Rewilding Clinic",position:[5.05,3.25,7.31]},
      {id:"kitchen",label:"Shared kitchen",position:[.60,3.25,-7.14]},
      {id:"living",label:"Living Environments",position:[10.70,3.41,-7.02]},
      {id:"booking",label:"Appointment board",position:[7.23,1.72,6.99]}
    ],
    update(state,dt){
      interiors.update(state,dt);
      updateGallery(dt);
      streetContext.visible=["street","frontage","gallery"].includes(state?.camera);
      for (const {group,direction,delay} of entryLeaves) {
        const travel=T.MathUtils.smoothstep(state?.doorOpen ?? 0,delay,1);
        group.rotation.y=direction*1.49*travel;
      }
      elapsed += Math.min(.06,Number.isFinite(dt)?dt:0);
      const shade=(state?.weather==="cloud"||state?.weather==="cloudy");
      tankTop.emissiveIntensity = shade ? .17:.29;
      for(const b of bubbles){
        const p=(b.phase+elapsed*b.pace)%1;
        b.o.position.set(b.x+Math.sin(p*9+b.phase)*.029,.53+p*b.h,b.z+Math.cos(p*7+b.phase)*.023);
      }
    }
  };
}
