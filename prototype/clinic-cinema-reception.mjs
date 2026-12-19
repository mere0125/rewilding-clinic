/* Sight-glass at the intake counter. The wall cutaway is a serviceable sample
   of the planted return-air branch, at the scale of a clinic fixture. */
export function addCinemaReception(T, scene, root) {
  const bay = new T.Group();
  bay.name = 'Reception return-air specimen and counter hardware';
  root.add(bay);

  let state = 67141;
  function random() {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  }
  const metal = (color, roughness, metalness = .55) =>
    new T.MeshStandardMaterial({ color, roughness, metalness });
  const enamel = metal(0x2c4e44, .47, .26);
  const iron = metal(0x1b2925, .39, .55);
  const copper = metal(0xb98a57, .28, .72);
  const ceramic = metal(0xe5dcc7, .43, .06);
  const casing = metal(0x97a89c, .31, .56);
  const tray = metal(0x40382d, .89, .03);
  const rootFiber = metal(0xb6a285, .81, .03);
  const actualLeaf = new T.MeshStandardMaterial({
    color: 0xffffff, roughness: .62, side: T.DoubleSide,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0xc4e5dc, metalness: .03, roughness: .23, clearcoat: .25,
    transparent: true, opacity: .09, depthWrite: false,
  });
  const gasket = metal(0x263531, .87, .04);
  const workLight = new T.MeshStandardMaterial({
    color: 0xffe9b4, roughness: .3, emissive: 0xffd886, emissiveIntensity: .87,
  });
  const greenStatus = new T.MeshStandardMaterial({
    color: 0xafd8ab, roughness: .48, emissive: 0xa1d4a5, emissiveIntensity: .78,
  });
  const laminatedGlass = new T.MeshPhysicalMaterial({
    color: 0xb4cabe, metalness: .14, roughness: .18, clearcoat: .72,
    clearcoatRoughness: .24, transparent: true, opacity: .23, depthWrite: false,
  });
  const smokedBronze = metal(0x54442d,.37,.67);
  const paleLight = new T.MeshStandardMaterial({
    color: 0xf4e4c7, roughness: .44, emissive: 0xffdba6, emissiveIntensity: 1.07,
  });

  // Abrasive passes leave a fine directional grain in the exposed metal.
  // A data texture keeps the fixture self-contained at first load.
  const roughnessSamples = new Uint8Array(128 * 32 * 4);
  for (let y = 0; y < 32; y++) {
    const pass = .41 + random() * .55;
    for (let x = 0; x < 128; x++) {
      const offset = (y * 128 + x) * 4;
      roughnessSamples[offset + 1] = Math.round(255 * (pass * .73 + random() * .27));
      roughnessSamples[offset + 3] = 255;
    }
  }
  const grain = new T.DataTexture(roughnessSamples, 128, 32);
  grain.wrapS = grain.wrapT = T.RepeatWrapping;
  grain.repeat.set(1, 2.5);
  grain.minFilter = T.LinearMipmapLinearFilter;
  grain.magFilter = T.LinearFilter;
  grain.generateMipmaps = true;
  grain.needsUpdate = true;
  casing.roughnessMap = grain;
  casing.roughness = .49;
  copper.roughnessMap = grain;
  smokedBronze.roughnessMap = grain;

  const veneer = document.createElement('canvas');
  veneer.width = 128;
  veneer.height = 256;
  const woodStroke = veneer.getContext('2d');
  woodStroke.fillStyle = '#78614e';
  woodStroke.fillRect(0, 0, 128, 256);
  for (let x = 0; x < 128; x++) {
    const shade = random();
    woodStroke.strokeStyle = shade > .50 ? 'rgba(230,189,139,.21)' : 'rgba(37,24,23,.24)';
    woodStroke.lineWidth = .33 + shade * .71;
    woodStroke.beginPath();
    woodStroke.moveTo(x,0);
    woodStroke.bezierCurveTo(x+shade*4,74,x-shade*3,164,x+shade*2,256);
    woodStroke.stroke();
  }
  const finish = new T.CanvasTexture(veneer);
  finish.colorSpace = T.SRGBColorSpace;
  finish.anisotropy = 4;
  const wood = new T.MeshStandardMaterial({
    map: finish, roughness: .62, bumpMap: finish, bumpScale: .006, color: 0xd1bfae,
  });

  function add(geometry, material, x, y, z, shadows = false) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    mesh.castShadow = shadows;
    mesh.receiveShadow = true;
    bay.add(mesh);
    return mesh;
  }
  function box(w, h, d, material, x, y, z, shadows = false) {
    return add(new T.BoxGeometry(w, h, d), material, x, y, z, shadows);
  }
  function path(points, radius, material, segments = 18) {
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    return add(new T.TubeGeometry(curve, segments, radius, 8, false), material, 0, 0, 0);
  }
  function bricks(transforms, material) {
    const instances = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), material, transforms.length);
    const pose = new T.Object3D();
    transforms.forEach(([x, y, z, w, h, d, rotation = 0], i) => {
      pose.position.set(x, y, z);
      pose.rotation.set(0, 0, rotation);
      pose.scale.set(w, h, d);
      pose.updateMatrix();
      instances.setMatrixAt(i, pose.matrix);
    });
    instances.receiveShadow = true;
    bay.add(instances);
  }
  const fixtures = new T.BoxGeometry();
  const hex = new T.CylinderGeometry(1,1,1,6);
  const round = new T.CylinderGeometry(1,1,1,18);
  function fitting(position,radius,length,material,front=false,squared=false) {
    const part = add(squared?hex:round,material,...position);
    part.scale.set(radius,length,radius);
    if (front) part.rotation.x=Math.PI*.5;
    return part;
  }

  // A continuous acoustic drop preserves the actual viewport beneath the
  // ceiling. Slot diffusers run on the same aluminum carrier as the timber.
  for (const x of [3.08,4.47,5.86,7.38]) {
    box(.072,.077,2.022,iron,x,3.575,4.16);
    box(.051,.083,1.94,casing,x,3.523,4.16);
    box(.030,.013,1.71,paleLight,x,3.478,4.13);
    for (const z of [3.38,4.92]) box(.088,.037,.105,smokedBronze,x,3.536,z);
  }
  bricks(Array.from({length:23},(_,i)=>[2.78+i*.227,3.576,4.16,.138,.108,2.055]),wood);
  for (const z of [3.088,5.214]) box(5.47,.077,.102,iron,4.99,3.572,z);

  // The center fixture is set beneath the sign and inside the two side racks.
  const center = 4.92;
  const sill = 1.315;
  const head = 2.066;
  const face = 3.031;
  const left = 3.60;
  const right = 6.24;
  box(2.64, .763, .046, iron, center, (sill + head) / 2, face - .241, true);
  const beadwashed = metal(0x394c43,.58,.25);
  beadwashed.roughnessMap = grain;
  box(2.47, .646, .017, beadwashed, center, 1.700, face - .206);
  for (const y of [sill + .042, head - .039]) box(2.53, .039, .035, gasket, center, y, face - .019);
  for (const x of [left + .069, right - .069]) box(.037, .66, .035, gasket, x, 1.692, face - .019);

  const housing = [
    [center, sill, face - .09, 2.68, .066, .241],
    [center, head, face - .09, 2.68, .060, .241],
    [left, 1.693, face - .09, .071, .771, .241],
    [right, 1.693, face - .09, .071, .771, .241],
  ];
  bricks(housing, casing);
  bricks([
    [center, sill + .035, face + .017, 2.56, .017, .019],
    [center, head - .036, face + .017, 2.56, .017, .019],
    [left + .052, 1.694, face + .017, .015, .689, .019],
    [right - .052, 1.694, face + .017, .015, .689, .019],
  ], copper);

  // Light reveals the layered growth medium and the fine root bed below it.
  box(2.267, .087, .092, tray, center, 1.815, face - .066);
  box(2.275, .035, .111, ceramic, center, 1.774, face - .061);
  box(2.41, .052, .090, iron, center, 2.021, face - .075);
  box(2.34, .012, .056, paleLight, center, 1.990, face - .076);
  box(2.38, .026, .079, smokedBronze, center, 2.027, face - .026);
  box(2.35, .034, .123, iron, center, 1.417, face - .086);
  box(2.35, .015, .039, casing, center, 1.439, face - .033);
  box(2.31, .011, .072, tray, center, 1.436, face - .094);
  for (const x of [3.77,6.07]) box(.028,.049,.112,smokedBronze,x,1.422,face-.085);

  // The porous face is built behind the glass, between the top loam and the
  // aerated root gallery. Its chips have real depth instead of a flat decal.
  const scoria = new T.InstancedMesh(new T.IcosahedronGeometry(1,0),actualLeaf,770);
  const stonePose = new T.Object3D();
  const stoneColors=[0x403649,0x8c6b55,0x6c614a,0xab8c6b,0x786957,0x55463c];
  for (let i=0;i<scoria.count;i++) {
    const x=3.791+random()*2.261;
    const y=1.8+random()*.053;
    const z=face-.024-random()*.061;
    const scale=.002+random()*.007;
    stonePose.position.set(x,y,z);
    stonePose.scale.set(scale*1.63,scale*.84,scale);
    stonePose.rotation.set(random()*3,random()*3,random()*3);
    stonePose.updateMatrix();
    scoria.setMatrixAt(i,stonePose.matrix);
    scoria.setColorAt(i,new T.Color(stoneColors[(i+(y>1.834?1:0))%stoneColors.length]));
  }
  scoria.receiveShadow=true;
  bay.add(scoria);
  const moss = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), actualLeaf, 117);
  const leafVertices=[],leafIndices=[];
  const rootLeaf=new T.BufferGeometry();
  for(let i=0;i<=9;i++) {
    const t=i/9, fleshy=Math.sin(Math.PI*t)**.79;
    for (const side of [-1,0,1]) leafVertices.push(side*.75*fleshy,1.61*t,.54*t*t+.27*fleshy*(1-Math.abs(side)));
    if(i>0) for(const j of [0,1]) {
      const cursor=(i-1)*3+j, ahead=i*3+j;
      leafIndices.push(cursor,ahead,cursor+1,ahead,ahead+1,cursor+1);
    }
  }
  rootLeaf.setAttribute('position',new T.Float32BufferAttribute(leafVertices,3));
  rootLeaf.setIndex(leafIndices);
  rootLeaf.computeVertexNormals();
  const sprouts = new T.InstancedMesh(rootLeaf, actualLeaf, 111);
  const green = [0x546a3c, 0x5e7948, 0x749052, 0x87975a, 0x8a9858, 0x9aa369];
  const coord = new T.Object3D();
  function plantMatrix(target, index, x, y, z, scale, rotation) {
    coord.position.set(x, y, z);
    coord.scale.set(...scale);
    coord.rotation.set(...rotation);
    coord.updateMatrix();
    target.setMatrixAt(index, coord.matrix);
    target.setColorAt(index, new T.Color(green[Math.floor(random() * green.length)]));
  }
  for (let i = 0; i < moss.count; i++) {
    plantMatrix(moss, i, 3.80 + random() * 2.23, 1.851 + random() * .018, face - .053 - random() * .06,
      [.014 + random() * .022, .010 + random() * .012, .016 + random() * .022],
      [random() * 3, random() * 3, random() * 3]);
  }

  const rootSegments = [];
  function segment(x, y, z, a, b, c, radius) {
    rootSegments.push([x, y, z, a, b, c, radius]);
  }
  for (let bunch = 0; bunch < 37; bunch++) {
    const stemX = 3.835 + bunch * .059 + (random() - .5) * .026;
    const stemZ = face - .053 - random() * .05;
    const tipY = 1.888 + random() * .087;
    segment(stemX, 1.84, stemZ, stemX + .01, tipY, stemZ, .0035);
    for (let leaf = 0; leaf < 3; leaf++) {
      const side = leaf % 2 ? -1 : 1;
      plantMatrix(sprouts, bunch * 3 + leaf,
        stemX + side * (.012 + random() * .025), tipY - .023 * leaf, stemZ + random() * .017,
        [.012 + random() * .015, .023 + random() * .023, .006],
        [.1 + random() * .9, (random() - .5) * .8, side * (.54 + random() * .65)]);
    }
    for (let strand = 0; strand < 3; strand++) {
      let x = stemX, y = 1.771, z = stemZ;
      const depth = .175 + random() * .096;
      for (let j = 0; j < 6; j++) {
        const a = x + (random() - .49) * .052;
        const b = y - depth / 6 - random() * .018;
        const c = z + (random() - .5) * .029;
        segment(x, y, z, a, b, c, .002 + (5 - j) * .0004);
        if (j > 1 && random() > .48) {
          segment(a, b, c, a + (random() - .5) * .088, b - .029, c + random() * .024, .00125);
        }
        x = a;
        y = b;
        z = c;
      }
    }
  }
  const fibers = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 5), rootFiber, rootSegments.length);
  const a = new T.Vector3();
  const b = new T.Vector3();
  const up = new T.Vector3(0, 1, 0);
  const end = new T.Vector3();
  rootSegments.forEach(([x, y, z, u, v, w, radius], i) => {
    a.set(x, y, z);
    b.set(u, v, w);
    end.subVectors(b, a);
    coord.position.addVectors(a, b).multiplyScalar(.5);
    coord.quaternion.setFromUnitVectors(up, end.clone().normalize());
    coord.scale.set(radius, end.length(), radius);
    coord.updateMatrix();
    fibers.setMatrixAt(i, coord.matrix);
    fibers.setColorAt(i, new T.Color().setScalar(.75 + random() * .52));
  });
  bay.add(moss, sprouts, fibers);

  bricks(Array.from({ length: 31 }, (_, i) =>
    [3.85 + i * .071, 1.373, face - .05, .042, .008, .07]), copper);
  const sight = add(new T.PlaneGeometry(2.466, .641), glass, center, 1.695, face + .007);
  sight.renderOrder = 5;
  const optics = document.createElement('canvas');
  optics.width=256;optics.height=96;
  const ink=optics.getContext('2d');
  const glare=ink.createLinearGradient(5,12,89,49);
  glare.addColorStop(0,'rgba(232,240,211,0)');
  glare.addColorStop(.28,'rgba(232,240,211,.1)');
  glare.addColorStop(.58,'rgba(232,240,211,.12)');
  glare.addColorStop(1,'rgba(232,240,211,0)');
  ink.fillStyle=glare;
  ink.fillRect(0,0,256,96);
  ink.fillStyle='rgba(224,239,224,.16)';
  for(let i=0;i<84;i++) {
    const x=random()*256, y=66+random()*30;
    const size=.23+random()*.74;
    ink.beginPath();ink.ellipse(x,y,size,size*1.66,random(),0,Math.PI*2);ink.fill();
  }
  const sheenMap=new T.CanvasTexture(optics);
  sheenMap.colorSpace=T.SRGBColorSpace;
  const sheen=new T.MeshBasicMaterial({
    map:sheenMap, transparent:true, depthWrite:false, opacity:.49,
  });
  const opticalLayer=add(new T.PlaneGeometry(2.413,.608),sheen,center,1.698,face+.014);
  opticalLayer.renderOrder=6;
  // Narrow blue-green polished edges expose the insulating glass laminate.
  for (const y of [sill+.043,head-.037]) {
    box(2.536,.012,.021,laminatedGlass,center,y,face+.028);
    box(2.538,.009,.017,smokedBronze,center,y-.016,face+.025);
  }
  for (const x of [left+.061,right-.061]) {
    box(.012,.677,.022,laminatedGlass,x,1.695,face+.028);
    for (const y of [1.391,1.691,1.991]) {
      box(.039,.055,.025,iron,x,y,face+.024);
      fitting([x,y,face+.041],.0086,.011,smokedBronze,true,true);
    }
  }
  // Glancing streaks represent reflections in the glass rather than a screen.
  const reflected = new T.MeshBasicMaterial({
    color: 0xd3efe4, transparent: true, opacity: .11, depthWrite: false,
  });
  const flecks = [
    [3.741, 1.73, face + .008, .031, .601, .001, -.07],
    [5.63, 1.71, face + .008, .014, .596, .001, -.21],
    [5.707, 1.72, face + .008, .039, .593, .001, -.21],
  ];
  bricks(flecks, reflected);
  bricks(
    [left + .069, right - .069].flatMap(x =>
      [sill + .065, head - .064].map(y => [x, y, face + .034, .023, .021, .008, Math.PI / 4])),
    iron
  );

  // Intake terminals stop at the unit's own rough-in behind the cabinet wall.
  path([[3.733, 2.079, 2.875], [3.733, 2.172, 2.875], [3.663, 2.195, 2.838], [3.533, 2.195, 2.63]], .026, copper);
  path([[6.10, 2.079, 2.875], [6.10, 2.194, 2.875], [6.187, 2.214, 2.827], [6.315, 2.214, 2.629]], .025, enamel);
  for (const x of [3.733, 6.10]) {
    add(new T.CylinderGeometry(.041, .041, .05, 12), iron, x, 2.085, 2.875);
  }
  // The short connections behind the sample housing meet a glazed
  // manifold above the counter, held clear of the display lamps.
  const headerDepth = 2.64;
  const headerHeight = 3.365;
  const headerFace = headerDepth + .091;
  box(3.29,.169,.181,iron,5.055,headerHeight,headerDepth - .084);
  box(3.252,.043,.198,casing,5.055,headerHeight+.062,headerDepth - .019);
  box(3.252,.043,.198,casing,5.055,headerHeight-.062,headerDepth - .019);
  for (const [x, inlet, material, turn] of [[3.533,2.195,copper,-1],[6.315,2.214,enamel,1]]) {
    path([[x,inlet,2.63],[x+.01*turn,inlet+.18,2.575],[x,2.96,2.57],
      [x,3.245,2.57],[x,headerHeight,2.613],[5.055,headerHeight,2.613]],
      .026,material,30);
    for (const y of [2.384,2.793,3.055]) {
      box(.123,.054,.114,iron,x,y,2.539);
      const connector = add(new T.CylinderGeometry(.037,.037,.045,12),
        casing,x,y,2.575);
      connector.rotation.y = Math.PI*.17;
    }
  }
  for (const x of [3.52,4.255,4.992,5.725,6.465]) {
    box(.031,.132,.108,iron,x,headerHeight,headerDepth);
    for (const y of [headerHeight-.064,headerHeight+.064]) {
      const bolt=add(new T.CylinderGeometry(.009,.009,.010,6),copper,x,y,headerFace);
      bolt.rotation.x=Math.PI/2;
    }
  }
  const headerGlaze = add(new T.PlaneGeometry(3.21,.121),glass,5.055,headerHeight,headerFace-.009);
  headerGlaze.renderOrder = 5;
  box(2.573,.012,.022,workLight,5.055,headerHeight-.077,headerFace-.002);

  // Pressure and temperature are read on mechanical faces set into the
  // manifold rough-in. Each tap starts on the pipe seen behind the gauge.
  for (const [x,upper,angle,accent] of [[4.16,3.26,-.597,copper],[5.73,3.10,.51,enamel]]) {
    const gaugeY = 2.787;
    const wall = 2.661;
    const front = 2.825;
    path([[x,upper,2.814],[x,upper-.08,2.814],[x,gaugeY+.166,2.785],
      [x,gaugeY+.091,2.782]],.023,accent);
    box(.302,.319,.139,iron,x,gaugeY,wall);
    for (const side of [-1,1]) {
      fitting([x+side*.107,gaugeY-.098,front-.078],.014,.014,casing,true,true);
      fitting([x+side*.107,gaugeY+.098,front-.078],.014,.014,casing,true,true);
    }
    fitting([x,gaugeY+.151,2.788],.033,.073,casing,false,true);
    fitting([x,gaugeY+.120,2.788],.035,.025,smokedBronze,false,true);
    fitting([x,gaugeY,front-.049],.123,.096,smokedBronze,true);
    fitting([x,gaugeY,front+.004],.113,.017,ceramic,true);
    const bezel=add(new T.TorusGeometry(.113,.010,8,36),casing,x,gaugeY,front+.019);
    bezel.name = 'Canted analog service gauge bezel';
    bricks(Array.from({length:17},(_,i)=>{
      const a=-2.17+i*.272;
      return [x+.085*Math.sin(a),gaugeY+.085*Math.cos(a),front+.018,
        i%4===0?.0042:.0026,i%4===0?.014:.007,.003,-a];
    }),iron);
    const needle=add(fixtures,accent,x+.029*Math.sin(angle),gaugeY+.029*Math.cos(angle),front+.028);
    needle.scale.set(.0055,.071,.003);
    needle.rotation.z=-angle;
    fitting([x,gaugeY,front+.033],.012,.009,smokedBronze,true);
    const lens=add(new T.CircleGeometry(.110,30),laminatedGlass,x,gaugeY,front+.035);
    lens.renderOrder=6;
  }

  // A palm-size return-air sampler sits clear of Lin's notebook and the bell.
  const instrumentX = 6.09;
  const instrumentZ = 3.94;
  box(.433, .029, .277, gasket, instrumentX, 1.342, instrumentZ, true);
  box(.414, .128, .253, enamel, instrumentX, 1.407, instrumentZ, true);
  box(.411, .009, .252, casing, instrumentX, 1.472, instrumentZ);
  box(.214, .064, .009, gasket, instrumentX - .065, 1.416, instrumentZ + .13);
  box(.191, .040, .006, iron, instrumentX - .065, 1.416, instrumentZ + .136);
  bricks(Array.from({ length: 12 }, (_, i) =>
    [instrumentX - .144 + i * .0142, 1.410 + Math.sin(i * .78) * .009,
      instrumentZ + .141, .009, .014, .004]), greenStatus);
  for (const [offset, material] of [[.092, copper], [.151, ceramic]]) {
    const button = add(new T.CylinderGeometry(.022, .022, .014, 12), material,
      instrumentX + offset, 1.411, instrumentZ + .134);
    button.rotation.x = Math.PI / 2;
  }
  const sampleTop = add(new T.CylinderGeometry(.049, .055, .045, 18), copper,
    instrumentX + .111, 1.493, instrumentZ - .014);
  sampleTop.rotation.y = .4;
  box(.125, .014, .145, ceramic, instrumentX - .071, 1.481, instrumentZ + .003);
  box(.105, .007, .112, gasket, instrumentX - .071, 1.49, instrumentZ + .001);
  box(2.25, .016, .017, workLight, 4.96, 1.166, 4.183);
  // The desk task shade is seated in a real counter footprint, beside the
  // appointment book. Its warm underside is revealed as the doors pass.
  const lampX=4.11, lampZ=3.857, desktop=1.328;
  fitting([lampX,desktop+.012,lampZ],.079,.022,smokedBronze);
  fitting([lampX,desktop+.041,lampZ],.032,.044,casing);
  path([[lampX,desktop+.038,lampZ],[lampX,desktop+.271,lampZ],
    [lampX+.033,desktop+.391,lampZ],[lampX+.114,desktop+.433,lampZ+.014],
    [lampX+.181,desktop+.398,lampZ+.025]],.013,smokedBronze);
  const shade = add(new T.LatheGeometry([
    new T.Vector2(.010,.075),new T.Vector2(.037,.072),new T.Vector2(.065,.039),
    new T.Vector2(.093,.006),new T.Vector2(.088,.0),new T.Vector2(.069,.006)
  ],25),ceramic,lampX+.183,desktop+.342,lampZ+.025);
  shade.rotation.z=-.32;
  const lampLens = fitting([lampX+.184,desktop+.350,lampZ+.025],.080,.008,paleLight);
  lampLens.rotation.z=-.32;

  // A stitched pull and edge piping mark a repairable upholstered seat.
  const thread=metal(0xac9572,.94,.03);
  for (const z of [5.105,5.557]) {
    path([[5.64,.720,z],[5.80,.732,z],[7.12,.732,z],[7.28,.717,z]],.0033,thread,17);
  }
  box(.099,.013,.066,wood,6.45,.53,5.59);
  for(const d of [-.038,.038]) fitting([6.45+d,.53,5.626],.006,.009,smokedBronze,true);

  const bayLight = new T.PointLight(0xffe4b7, 3.35, 1.72, 2);
  bayLight.position.set(center, 1.943, face + .233);
  bay.add(bayLight);
  return bay;
}
