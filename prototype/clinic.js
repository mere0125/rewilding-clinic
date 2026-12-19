import { buildPatient } from './clinic-patient.js?v=3';

export function buildClinic(T) {
  const root = new T.Group();
  root.name = 'Human Rewilding Clinic interior';
  const M = (color, options = {}) => new T.MeshStandardMaterial({ color, roughness: .65, ...options });
  const seeded = (start) => {
    let seed = start;
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  };
  const rand = seeded(81341);
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const materials = {
    plaster: M('#c8c6b5'), backWall: M('#9caa97'), pale: M('#cdd0bf'), sill: M('#a8ae9f'),
    charcoal: M('#222f2b'), seal: M('#273b32'), floor: M('#a6a897'),
    alloy: M('#aeb5af', { metalness: .55, roughness: .31 }),
    darkAlloy: M('#535f59', { metalness: .49, roughness: .35 }),
    ivory: M('#d2ccb4'), moss: M('#495e4b'), mossLight: M('#798976'),
    timber: M('#816d51'), cork: M('#716750'), fabric: M('#a4ad9f'), sheet: M('#d4d7c2'),
    darkGlass: M('#8bb4a4', { transparent: true, opacity: .18, depthWrite: false, roughness: .16, metalness: .1 }),
    clearGlass: M('#cae6ca', { transparent: true, opacity: .17, depthWrite: false, roughness: .12, metalness: .1 }),
    acrylic: M('#c3d5c7', { transparent: true, opacity: .31, depthWrite: false, roughness: .34, side: T.DoubleSide }),
    screen: M('#101e17', { emissive: '#2b5243', emissiveIntensity: .38 }),
    light: M('#ead9a0', { emissive: '#e4d298', emissiveIntensity: .66 }),
    paper: M('#d4cbb2'), brass: M('#ffcc90', { metalness: .28, roughness: .39 }),
    tubeShoulder: M('#79b9a5', { emissive: '#346b5b', emissiveIntensity: .20, metalness: .09, roughness: .4 }),
    tubeBack: M('#c68755', { emissive: '#8f4c2b', emissiveIntensity: .28, metalness: .10, roughness: .39 }),
    inactive: M('#4c5a54', { roughness: .55, metalness: .1 }),
  };

  function texture(width, height, draw, repeats = [1, 1]) {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'), width, height);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    if (repeats[0] !== 1 || repeats[1] !== 1) {
      map.wrapS = T.RepeatWrapping;
      map.wrapT = T.RepeatWrapping;
      map.repeat.set(repeats[0], repeats[1]);
    }
    return map;
  }

  const floorTexture = texture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#b5b7a4';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 8300; i++) {
      const a = rand() * .24;
      const light = rand() > .47;
      ctx.fillStyle = light ? `rgba(247,238,208,${a})` : `rgba(56,68,62,${a})`;
      const dot = .2 + rand() * 2.0;
      ctx.fillRect(rand() * w, rand() * h, dot, dot * .65);
    }
    ctx.strokeStyle = 'rgba(81,91,78,.37)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(.75, .75, w - 1.5, h - 1.5);
  }, [16, 10]);
  if (floorTexture) {
    materials.floor.color.set('#ffffff');
    materials.floor.map = floorTexture;
    materials.floor.roughness = .47;
  }

  const plasterTexture = texture(384, 384, (ctx, w, h) => {
    const grain = seeded(18170);
    ctx.fillStyle = '#e7e3d5';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 17000; i++) {
      const toned = grain() < .57;
      const alpha = grain() * .075;
      ctx.fillStyle = toned ? `rgba(94,103,85,${alpha})` : `rgba(255,251,235,${alpha})`;
      const radius = .25 + grain() * 2;
      ctx.fillRect(grain() * w, grain() * h, radius, radius);
    }
    for (let i = 0; i < 46; i++) {
      const x = grain() * w, y = grain() * h, r = 9 + grain() * 50;
      const tint = ctx.createRadialGradient(x,y,0,x,y,r);
      tint.addColorStop(0, 'rgba(103,123,104,.075)');
      tint.addColorStop(1, 'rgba(103,123,104,0)');
      ctx.fillStyle = tint;
      ctx.fillRect(x-r,y-r,r*2,r*2);
    }
  }, [3, 2]);
  const brushedTexture = texture(512, 256, (ctx, w, h) => {
    const grain = seeded(48394);
    const base = ctx.createLinearGradient(0, 0, 0, h);
    base.addColorStop(0, '#929b96'); base.addColorStop(.48, '#d7d9cf'); base.addColorStop(1, '#a9b1aa');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 3700; i++) {
      const x = grain() * w, y = grain() * h;
      ctx.fillStyle = grain() < .67 ? 'rgba(44,57,51,.13)' : 'rgba(255,252,229,.15)';
      ctx.fillRect(x, y, grain() * 83 + 2, grain() * .82 + .18);
    }
  });
  if (plasterTexture) {
    materials.plaster.map = plasterTexture;
    materials.plaster.color.set('#e3e2d4');
    materials.plaster.bumpMap = plasterTexture;
    materials.plaster.bumpScale = .007;
    materials.backWall.map = plasterTexture;
    materials.backWall.roughness = .86;
  }
  if (brushedTexture) {
    materials.alloy.map = brushedTexture;
    materials.alloy.roughness = .36;
    materials.darkAlloy.map = brushedTexture;
    materials.darkAlloy.roughness = .40;
  }
  const linenTexture = texture(256, 256, (ctx, w, h) => {
    const grain = seeded(6229);
    ctx.fillStyle = '#c8c5b0';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < w; i += 2) {
      ctx.fillStyle = i % 8 ? 'rgba(91,90,73,.095)' : 'rgba(247,242,214,.20)';
      ctx.fillRect(i, 0, .7, h);
      ctx.fillRect(0, i, w, .67);
    }
    for (let i = 0; i < 2000; i++) {
      ctx.fillStyle = grain() > .5 ? 'rgba(236,221,192,.105)' : 'rgba(84,93,77,.08)';
      ctx.fillRect(grain() * w, grain() * h, 2 + grain() * 2, .8);
    }
  }, [3, 4]);
  if (linenTexture) {
    materials.sheet.map = linenTexture;
    materials.sheet.color.set('#e5e2d3');
    materials.sheet.bumpMap = linenTexture;
    materials.sheet.bumpScale = .012;
    materials.sheet.roughness = .86;
  }

  function mesh(geometry, material, x, y, z, parent = root, cast = true) {
    const object = new T.Mesh(geometry, material);
    object.position.set(x, y, z);
    object.castShadow = cast;
    object.receiveShadow = true;
    parent.add(object);
    return object;
  }
  const unit = new T.BoxGeometry(1, 1, 1);
  function box(x, y, z, w, h, d, material, parent = root, cast = true) {
    const o = mesh(unit, material, x, y, z, parent, cast);
    o.scale.set(w, h, d);
    return o;
  }

  function edgeBox(x, y, z, w, h, d, r, material, parent = root) {
    const shape = new T.Shape();
    const a = w / 2, b = h / 2;
    shape.moveTo(-a + r, -b);
    shape.lineTo(a - r, -b); shape.quadraticCurveTo(a, -b, a, -b + r);
    shape.lineTo(a, b - r); shape.quadraticCurveTo(a, b, a - r, b);
    shape.lineTo(-a + r, b); shape.quadraticCurveTo(-a, b, -a, b - r);
    shape.lineTo(-a, -b + r); shape.quadraticCurveTo(-a, -b, -a + r, -b);
    const bevel = Math.min(r * .19, .035);
    const geom = new T.ExtrudeGeometry(shape, {
      depth: d, steps: 1, curveSegments: 5, bevelEnabled: true,
      bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
    });
    geom.translate(0, 0, -d / 2);
    return mesh(geom, material, x, y, z, parent);
  }

  function cylinder(x, y, z, radius, length, material, parent = root, options = {}) {
    return mesh(new T.CylinderGeometry(options.rTop ?? radius, radius, length, options.segments ?? 22, 1, options.open ?? false),
      material, x, y, z, parent, options.cast ?? true);
  }
  function sphere(x, y, z, sx, sy, sz, material, parent = root) {
    const o = mesh(new T.SphereGeometry(1, 20, 12), material, x, y, z, parent);
    o.scale.set(sx, sy, sz);
    return o;
  }
  function pipe(points, radius, material, parent = root, cast = true) {
    const curve = new T.CatmullRomCurve3(points.map(p => Array.isArray(p) ? V(...p) : p));
    const object = mesh(new T.TubeGeometry(curve, Math.max(14, points.length * 7), radius, 7), material, 0, 0, 0, parent, cast);
    return { object, curve };
  }
  function rod(start, end, radius, material, parent = root) {
    const a = V(...start), b = V(...end), mid = a.clone().add(b).multiplyScalar(.5);
    const o = cylinder(mid.x, mid.y, mid.z, radius, a.distanceTo(b), material, parent, { segments: 8 });
    o.quaternion.setFromUnitVectors(V(0, 1, 0), b.sub(a).normalize());
    return o;
  }
  function print({ x, y, z, width, height, rows, ground = '#23382d', type = '#e0e8d5', angle = 0, accent = '#96ba99', parent = root }) {
    const map = texture(512, Math.max(96, Math.ceil(512 * height / width)), (ctx, w, h) => {
      ctx.fillStyle = ground;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = accent;
      ctx.fillRect(0, 0, 8, h);
      ctx.textBaseline = 'middle';
      if (rows.length === 1) {
        ctx.fillStyle = type;
        ctx.font = '500 29px system-ui';
        ctx.fillText(rows[0], 28, h * .51, w - 50);
      } else {
        ctx.fillStyle = accent;
        ctx.font = '500 22px system-ui';
        ctx.fillText(rows[0], 28, h * .32, w - 50);
        ctx.fillStyle = type;
        ctx.font = '600 34px system-ui';
        ctx.fillText(rows[1], 27, h * .67, w - 50);
      }
    });
    const material = map ? new T.MeshBasicMaterial({ map }) : materials.seal;
    const sign = mesh(new T.PlaneGeometry(width, height), material, x, y, z, parent, false);
    sign.rotation.y = angle;
    return sign;
  }

  // These upper surfaces are hidden in the overview cutaway and present from
  // inside the building. They keep eye-level shots inside the same clinic shell.
  const innerRoof=new T.Group();
  innerRoof.name='Clinic ceiling and window light wells';
  root.add(innerRoof);
  const ceilingTone=M('#574e3e',{map:plasterTexture,roughness:.94});
  const recessedTrim=M('#4b5149',{map:brushedTexture,metalness:.43,roughness:.65});
  box(0,3.247,.25,16.53,.257,10.64,ceilingTone,innerRoof);
  for(const z of [-3.83,-2.14,-.427,1.31,3.049,4.76]) {
    box(0,3.098,z,16.417,.058,.049,recessedTrim,innerRoof);
    for(const x of [-4.52,1.18,6.11])box(x,3.066,z,1.13,.012,.024,materials.light,innerRoof,false);
  }
  for(const x of [-7.7,-2.806,2.879,7.73]) box(x,3.092,.236,.064,.060,10.38,recessedTrim,innerRoof);
  const exterior = new T.Group();
  exterior.name='Adjacent housing seen through the clinic windows';
  root.add(exterior);
  const rearMasonry=M('#515e5e',{roughness:.92,map:plasterTexture});
  const darkReveal=M('#2e3a39',{roughness:.84});
  const amberWindow=M('#af9980',{emissive:'#aa7d4e',emissiveIntensity:.48,roughness:.68});
  const windowGlow=M('#6c8795',{emissive:'#546e85',emissiveIntensity:.40,roughness:.67});
  box(-1.60,1.33,-7.282,17.0,4.76,.33,rearMasonry,exterior,false);
  box(3.017,1.24,-6.637,.47,4.63,.48,darkReveal,exterior,false);
  for(let i=0;i<12;i++) {
    const x=-8.63+i*1.17;
    for(let row=0;row<3;row++) {
      const y=.387+row*1.32;
      box(x,y,-7.104,.782,1.051,.025,darkReveal,exterior,false);
      box(x,y,-7.081,.697,.93,.021,(i+row*5)%7===3?amberWindow:windowGlow,exterior,false);
      box(x,y,-7.063,.033,.981,.021,darkReveal,exterior,false);
      box(x,y-.20,-7.061,.728,.036,.021,darkReveal,exterior,false);
      box(x,y-.522,-7.068,.830,.06,.071,rearMasonry,exterior,false);
    }
  }
  // The section cut leaves the front and most of the ceiling open.
  box(0, -.23, 0, 16.4, .46, 9.2, materials.charcoal);
  box(0, .008, 0, 16.17, .016, 8.99, materials.floor, root, false);
  box(0, -.077, 4.58, 16.12, .038, .04, materials.alloy);
  box(0, -.38, 4.58, 16.20, .013, .04, materials.alloy);
  box(-8.05, .56, .0, .16, 1.13, 9, materials.plaster);
  box(-8.05, 1.125, .0, .215, .041, 9, materials.alloy);
  box(0, .19, -4.44, 16.12, .38, .185, materials.plaster);
  const rearPierXs = [-8, -6.65, -5.15, -3.65, -2.15, -.65, .85, 2.35, 3.85, 5.35, 6.85, 8];
  for (const x of rearPierXs) {
    box(x, 1.66, -4.42, .085, 2.88, .16, materials.darkAlloy);
    box(x, .24, -4.35, .12, .09, .07, materials.alloy);
  }
  box(0, 2.93, -4.43, 16.11, .115, .18, materials.charcoal);
  box(0, 2.22, -4.42, 16.11, .055, .135, materials.darkAlloy);
  box(0, .385, -4.39, 16.11, .052, .13, materials.darkAlloy);
  for (let i = 0; i < rearPierXs.length - 1; i++) {
    const x = (rearPierXs[i] + rearPierXs[i + 1]) / 2;
    const width = rearPierXs[i + 1] - rearPierXs[i] - .055;
    box(x, 1.29, -4.45, width, 1.75, .032, materials.darkGlass, root, false);
    box(x, 2.56, -4.45, width, .61, .032, materials.clearGlass, root, false);
  }
  box(-5.6, 1.48, -4.36, 4.51, 2.18, .064, materials.backWall);
  box(-5.6, 2.66, -4.32, 4.55, .14, .10, materials.darkAlloy);
  box(-5.6, .394, -4.31, 4.55, .07, .10, materials.alloy);
  for (let n = 0; n < 9; n++) box(-7.67 + n * .517, 1.51, -4.325, .012, 2.13, .024, materials.sill);

  for (let i = 0; i < 7; i++) {
    const z = -4.42 + i * 1.46;
    box(8.06, 1.53, z, .12, 3.06, .083, materials.darkAlloy);
    if (i < 6) box(8.06, 1.68, z + .73, .021, 2.7, 1.4, materials.clearGlass, root, false);
  }
  box(8.06, 2.92, -.065, .12, .10, 8.9, materials.darkAlloy);
  box(8.06, .245, -.065, .14, .10, 8.9, materials.darkAlloy);
  box(8.06, 2.21, -.065, .09, .055, 8.9, materials.darkAlloy);

  for (let i = 0; i < 3; i++) {
    const x = -5.5 + i * 5.45;
    box(x, 3.03, -2.68, 5.18, .17, 3.55, materials.plaster);
    box(x, 2.931, -1.23, 4.34, .025, .07, materials.light);
    box(x, 2.933, -3.94, 4.72, .023, .11, materials.light);
    for (let j = 0; j < 12; j++) {
      box(x - 1.99 + j * .168, 2.938, -3.05, .068, .013, .39, materials.darkAlloy);
    }
  }
  for (const x of [-7.6, -2.75, 2.94, 7.75]) {
    box(x, 3.04, -1.24, .14, .13, 3.82, materials.darkAlloy);
  }
  // A recessed side-wing window and glazing frame show where afternoon light arrives.
  for (let j = 0; j < 6; j++) {
    box(7.95, .027, -.61 + j * .12, .095, .013, .043, materials.darkAlloy);
  }
  for (let i = 0; i < 4; i++) box(6.395 + i * .22, .025, 3.18, .145, .015, .021, materials.light);

  function wallSign(x, y, z, top, title, w = 2.53) {
    box(x, y, z - .031, w + .035, .57, .055, materials.charcoal);
    return print({ x, y, z, width: w, height: .55, rows: [top, title] });
  }
  wallSign(-5.7, 2.32, -4.22, 'Human Rewilding Clinic', 'Consultation');
  wallSign(.12, 2.34, -4.25, 'Environmental Variability', 'Garment and rest');
  wallSign(5.62, 2.34, -4.23, 'Environmental Variability', 'Algae service bay', 2.58);

  // Intake desk. Chairs face the work surface on opposing sides.
  edgeBox(-5.82, .79, -.87, 2.67, .09, .98, .034, materials.ivory);
  edgeBox(-5.82, .414, -.97, 2.61, .71, .8, .027, materials.moss);
  box(-5.82, .09, -.98, 2.44, .13, .74, materials.seal);
  for (let i = 0; i < 7; i++) box(-6.94 + i * .37, .435, -.548, .011, .67, .019, materials.mossLight);
  box(-5.82, .67, -.53, 2.49, .012, .014, materials.brass);
  const intakeLabel = print({ x: -5.84, y: .42, z: -.54, width: 1.85, height: .20, rows: ['Appointments and intake'], ground: '#445744', accent: '#8f9c82' });
  intakeLabel.position.z += .004;
  const terminal = new T.Group();
  terminal.position.set(-6.36, .96, -1.23);
  terminal.rotation.y = -.14;
  root.add(terminal);
  edgeBox(0, .03, 0, .42, .052, .31, .019, materials.alloy, terminal);
  box(0, .115, -.032, .066, .19, .083, materials.darkAlloy, terminal);
  edgeBox(0, .29, -.029, .71, .386, .055, .028, materials.charcoal, terminal);
  print({ x: 0, y: .29, z: .004, width: .649, height: .323, rows: ['Intake desk', 'Thursday released'], ground: '#1e3228', parent: terminal });
  box(-5.21, .858, -1.1, .335, .027, .23, materials.paper);
  const pad = box(-5.01, .883, -1.03, .23, .011, .015, materials.seal);
  pad.rotation.y = .22;
  box(-6.39, .854, -.83, .362, .02, .122, materials.darkAlloy);
  for (let i = 0; i < 10; i++) box(-6.54 + i * .032, .866, -.834, .019, .005, .075, materials.alloy);

  function chair(x, z, rotation = 0, parent = root) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = rotation;
    parent.add(g);
    const cushion = edgeBox(0, .49, 0, .57, .094, .49, .049, materials.moss, g);
    cushion.rotation.x = -.035;
    const back = edgeBox(0, .82, .225, .55, .37, .065, .043, materials.fabric, g);
    back.rotation.x = -.13;
    for (const side of [-1, 1]) {
      pipe([[side * .233, .03, .204], [side * .244, .421, .204], [side * .244, .70, .20], [side * .242, .96, .219]],
        .018, materials.darkAlloy, g);
      pipe([[side * .217, .457, -.23], [side * .224, .408, -.217], [side * .241, .022, -.25]], .019, materials.alloy, g);
      rod([side * .231, .16, -.235], [side * .233, .16, .20], .013, materials.darkAlloy, g);
    }
    return g;
  }
  chair(-5.32, .02, 0);
  chair(-6.23, -1.97, Math.PI);
  chair(-7.34, 2.05, -Math.PI / 2);
  chair(-7.34, 3.0, -Math.PI / 2);
  print({ x: -7.8, y: .95, z: 2.59, width: 1.25, height: .18, rows: ['Please wait here'], angle: Math.PI / 2, ground: '#344237' });
  box(-4.03, .773, -3.77, 1.55, .072, .64, materials.ivory);
  box(-4.03, .381, -3.77, 1.51, .74, .62, materials.sill);
  for (let j = 0; j < 3; j++) {
    box(-4.51 + j * .48, .40, -3.445, .441, .61, .03, materials.pale);
    box(-4.51 + j * .48, .646, -3.421, .205, .021, .027, materials.darkAlloy);
  }

  // Sliding textile screens hang from exposed rails and leave the circulation open.
  function foldedCurtain(x, startZ, endZ, material) {
    const pos = [], uv = [], index = [];
    const N = 99, span = endZ - startZ, top = 2.695, bottom = .281;
    for (let i = 0; i <= N; i++) {
      const ratio = i / N;
      const z = startZ + span * ratio;
      const wave = Math.sin(ratio * Math.PI * 26) * .043;
      pos.push(x + wave, bottom + Math.cos(ratio * Math.PI * 14) * .016, z, x + wave * .77, top, z);
      uv.push(ratio, 0, ratio, 1);
      if (i > 0) { const k = i * 2; index.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    mesh(geo, material, 0, 0, 0, root, false);
    rod([x, top + .06, startZ - .08], [x, top + .06, endZ + .09], .024, materials.darkAlloy);
    for (let j = 0; j < 15; j++) {
      const z = startZ + j / 14 * span;
      rod([x, top + .065, z], [x + Math.sin((j / 14) * Math.PI * 26) * .03, top - .005, z], .010, materials.alloy);
    }
  }
  foldedCurtain(-2.42, -3.8, -1.02, materials.acrylic);
  foldedCurtain(2.85, -3.88, -3.01, materials.acrylic);
  for (const z of [-3.86, -1.02, -2.94]) {
    const x = z === -2.94 ? 2.85 : -2.42;
    cylinder(x, 1.46, z, .022, 2.90, materials.darkAlloy);
    cylinder(x, .017, z, .098, .03, materials.alloy);
  }

  // Opposing finishes keep the intervention distinct from the intake bay.
  box(.25, .029, .69, 3.59, .019, 5.72, materials.cork, root, false);
  for (const x of [-1.54, 2.04]) box(x, .043, .69, .03, .013, 5.72, materials.alloy, root, false);
  for (const z of [-2.14, 3.53]) box(.25, .043, z, 3.58, .013, .03, materials.alloy, root, false);
  const bedX = .20, bedZ = .35, mattressTop = .982;
  const paddedTop = M('#a2aa99', { roughness: .88, bumpMap: linenTexture, bumpScale: .003 });
  const bedSeam = M('#b7c1ae', { roughness: .83 });
  edgeBox(bedX, .231, bedZ, 1.13, .24, 2.19, .082, materials.darkAlloy);
  box(bedX, .128, bedZ, .96, .092, 2.05, materials.charcoal);
  edgeBox(bedX, .525, bedZ, .84, .43, 1.33, .076, materials.pale);
  for (const x of [bedX-.425,bedX+.425]) {
    box(x,.460,bedZ,.028,.194,.614,materials.seal);
    for (let k=0;k<9;k++) box(x,.405+k*.012,bedZ,.029,.002,.448,materials.darkAlloy);
  }
  edgeBox(bedX, .774, bedZ, 1.26, .151, 2.24, .067, materials.alloy);
  edgeBox(bedX, .905, bedZ, 1.18, .142, 2.17, .063, paddedTop);
  pipe([[bedX-.564,.923,-.65],[bedX-.593,.923,-.595],[bedX-.598,.920,.30],
    [bedX-.593,.923,1.339],[bedX-.549,.923,1.408],[bedX,.923,1.437],[bedX+.549,.923,1.408],
    [bedX+.593,.923,1.339],[bedX+.598,.920,.30],[bedX+.593,.923,-.595],[bedX+.564,.923,-.65]],
    .0024,bedSeam,root,false);
  // The bed wings leave both arms free. The low foot rail is fixed to the deck.
  for (const x of [bedX-.628,bedX+.628]) {
    pipe([[x,.83,1.190],[x,.911,1.306],[x,.913,1.408],[x,.826,1.451]], .019, materials.darkAlloy);
    for(const z of [bedZ-.89,bedZ+.89]){
      rod([x*.70+.06,.204,z],[x*.70+.06,.143,z],.033,materials.darkAlloy);
      const wheel = cylinder(x*.70+.06,.077,z,.062,.047,materials.charcoal);
      wheel.rotation.z = Math.PI / 2;
      const axle = cylinder(x*.72+.06,.077,z,.022,.055,materials.alloy);
      axle.rotation.z = Math.PI / 2;
    }
  }

  function sewnPillow() {
    const positions = [], uvs = [], indices = [], resolution=36;
    const xRadius=.325,zRadius=.190,zCenter=-.460;
    function point(u,v) {
      const inside=(1-u*u)*(1-v*v);
      const sink=.017*Math.exp(-((u+.04)**2/.085+(v+.02)**2/.27));
      const gather=.003*Math.sin(u*36+v*4)*Math.abs(v)**5;
      return [bedX+u*xRadius*(.91+.09*Math.sqrt(1-v*v)),
        mattressTop+.005+.072*Math.max(0,inside)**.47-sink+gather,
        zCenter+v*zRadius*(.89+.11*Math.sqrt(1-u*u))];
    }
    for(let i=0;i<=resolution;i++) for(let j=0;j<=resolution;j++){
      positions.push(...point(j/resolution*2-1,i/resolution*2-1));
      uvs.push(j/resolution,i/resolution);
      const n=i*(resolution+1)+j, previous=n-resolution-1;
      if(i&&j)indices.push(n,previous,n-1,n-1,previous,previous-1);
    }
    const geometry=new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geometry.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);geometry.computeVertexNormals();
    mesh(geometry,materials.sheet,0,0,0,root);
    for(const side of [-1,1]) {
      pipe(Array.from({length:17},(_,i)=>point(side,i/8-1)),.0024,bedSeam,root,false);
      pipe(Array.from({length:17},(_,i)=>point(i/8-1,side)),.0024,bedSeam,root,false);
    }
  }
  sewnPillow();

  // Existing furniture has small signs of repeated use: uneven textile seams,
  // a movable light and indexed finish marks at the service rail.
  const readingLampY = 1.55;
  box(-1.09, .664, -1.01, .57, .06, .51, materials.ivory);
  edgeBox(-1.09,.354,-1.01,.51,.571,.485,.040,materials.moss);
  box(-1.09,.406,-.759,.43,.014,.021,materials.darkAlloy);
  const lampSeat = cylinder(-1.10,.721,-.99,.104,.05,materials.darkAlloy);
  lampSeat.rotation.y=.20;
  pipe([[-1.10,.73,-.99],[-1.13,1.20,-.99],[-1.10,1.47,-.99],[-.986,1.64,-.95],[-.78,1.632,-.82]],.022,materials.darkAlloy);
  const shade = cylinder(-.748,readingLampY,-.786,.123,.17,materials.ivory,root,{rTop:.095,open:true,segments:24});
  shade.rotation.z=-.30;
  const lampDiffuser=cylinder(-.714,readingLampY-.079,-.786,.114,.011,materials.light,root,{segments:24});
  lampDiffuser.rotation.z=-.30;
  const bedsideGlow = new T.PointLight('#ffd2a0',2.45,2.1,2.05);
  bedsideGlow.position.set(-.714,readingLampY-.133,-.786);
  root.add(bedsideGlow);

  const { lin, ports: suitPorts } = buildPatient(T,{ root, bedX, mattressTop, materials, M, mesh, sphere, pipe, rod, texture, seeded });

  // The manifold is bolted to the bed deck. Its two patient hoses stay in
  // restrained loops immediately above the upper arm and bedside casing.
  const manifoldX=1.056, manifoldY=1.101, manifoldZ=-.111;
  const manifoldHoseZ = [-.243,.032];
  edgeBox(manifoldX,manifoldY,manifoldZ,.284,.183,.487,.022,materials.charcoal);
  edgeBox(manifoldX,manifoldY+.096,manifoldZ,.270,.012,.475,.015,materials.darkAlloy);
  for (const z of [-.265,.055]) {
    box(.907,.865,z,.226,.049,.076,materials.darkAlloy);
    box(1.027,.951,z,.046,.18,.076,materials.alloy);
    const bolt=cylinder(.844,.895,z,.013,.011,materials.brass,root,{segments:8});
    bolt.name='Deck bracket fixing';
  }
  const lineColors = [materials.tubeShoulder,materials.tubeBack];
  const patientHoses = new T.Group();
  root.add(patientHoses);
  for (const [i, color] of lineColors.entries()) {
    const z = manifoldHoseZ[i], y=manifoldY+.018;
    const feedFace = manifoldX-.141;
    rod([feedFace+.009,y,z],[feedFace-.032,y,z],.025,materials.darkAlloy);
    rod([feedFace-.025,y,z],[feedFace-.065,y,z],.020,materials.alloy);
    rod([feedFace-.062,y,z],[feedFace-.077,y,z],.017,color);
    const p=suitPorts[i];
    const hose = pipe([p,[p[0]+.035,p[1]+.065,p[2]],[.614,1.253,z+.024],
      [.717,1.189,z+.012],[feedFace-.075,y,z]],.0093,color,patientHoses);
    hose.object.name=i===0 ? 'Suit shoulder fitting to the bed manifold' : 'Suit back fitting to the bed manifold';
    print({x: manifoldX+.144,y:y+.068,z,width:.094,height:.05,rows:[i===0?'S':'B'],
      ground:'#172820',accent:i===0?'#91b7a9':'#d2a77a', angle:Math.PI/2});
    const outputFace=manifoldX+.141;
    rod([outputFace-.004,y,z],[outputFace+.034,y,z],.025,materials.darkAlloy);
    rod([outputFace+.027,y,z],[outputFace+.074,y,z],.018,materials.alloy);
    rod([outputFace+.071,y,z],[outputFace+.082,y,z],.015,color);
  }

  function mechanicalCart() {
    const x = 2.11, z = 1.58;
    edgeBox(x, .55, z, .91, .82, .70, .059, materials.ivory);
    edgeBox(x, .966, z, .937, .07, .742, .027, materials.darkAlloy);
    edgeBox(x, .758, z + .36, .66, .20, .026, .023, materials.screen);
    print({ x, y: .755, z: z + .376, width: .604, height: .158, rows: ['Clinic loop', 'Circulation available'], ground: '#1a2c24' });
    for (let i = 0; i < 6; i++) box(x, .27 + i * .047, z + .359, .685, .012, .022, materials.darkAlloy);
    for (const dx of [-.342, .342]) {
      for (const dz of [-.28, .28]) {
        const wheel = cylinder(x + dx, .081, z + dz, .072, .069, materials.charcoal);
        wheel.rotation.z = Math.PI / 2;
      }
    }
    pipe([[x - .35, .961, z + .39], [x - .35, 1.119, z + .39], [x + .35, 1.119, z + .39], [x + .35, .961, z + .39]], .024, materials.alloy);
    // Both hoses end at accessible fittings on the left face. The latch plate
    // and dust collars remain visible even when the cart is in standby.
    for(const [i,zOffset] of [[0,-.17],[1,.026]]) {
      const side=x-.469,y=.765+i*.121,zIn=z+zOffset;
      rod([side+.026,y,zIn],[side-.018,y,zIn],.039,materials.darkAlloy);
      rod([side-.012,y,zIn],[side-.046,y,zIn],.025,materials.alloy);
      rod([side-.037,y,zIn],[side-.058,y,zIn],.020,lineColors[i]);
    }
  }
  mechanicalCart();

  // Two culture vessels and bench. The water column stays visibly distinct from the clinical equipment.
  const bubbles = [];
  const liquidMaterial = new T.MeshPhysicalMaterial({color:'#416e36',transparent:true,opacity:.69,roughness:.39,
    metalness:.02,clearcoat:.24,clearcoatRoughness:.46,emissive:'#223e1c',emissiveIntensity:.18,depthWrite:false});
  const reserveMaterial = liquidMaterial.clone();
  reserveMaterial.color.set('#5f8050');
  reserveMaterial.opacity=.61;
  const waterHighlight=M('#8fa963',{metalness:.08,roughness:.42,transparent:true,opacity:.52,depthWrite:false});
  const condensate=M('#cbe0c8',{metalness:.25,roughness:.16,transparent:true,opacity:.43,depthWrite:false});
  const coilMetal=[M('#9daf98',{metalness:.65,roughness:.41}), M('#aa8155',{metalness:.63,roughness:.46})];
  const bubbleMat = new T.MeshBasicMaterial({ color: '#c3d3a6', transparent: true, opacity: .30, depthWrite:false });
  const cultureGrain = texture(32,32,(ctx,w,h) => {
    const r=w/2;
    const grad=ctx.createRadialGradient(r,r,1,r,r,r);
    grad.addColorStop(0,'rgba(255,255,255,.91)');
    grad.addColorStop(.39,'rgba(255,255,255,.57)');
    grad.addColorStop(1,'rgba(255,255,255,0)');
    ctx.fillStyle=grad;
    ctx.fillRect(0,0,w,h);
  });
  const warmGlow = materials.light.clone();
  const activePucks = [];
  function tank(cx, cz, caption, index, liquid) {
    const base = edgeBox(cx, .24, cz, 1.69, .34, 1.47, .072, materials.charcoal);
    base.receiveShadow = true;
    edgeBox(cx, .451, cz, 1.76, .133, 1.54, .048, materials.alloy);
    cylinder(cx, .553, cz, .646, .235, materials.darkAlloy);
    cylinder(cx, 2.125, cz, .657, .139, materials.alloy);
    cylinder(cx, 2.212, cz, .568, .098, materials.darkAlloy);
    const shell=cylinder(cx, 1.338, cz, .6, 1.49, materials.clearGlass, root, { open: true, cast: false, segments: 64 });
    shell.renderOrder=8;
    const culture = cylinder(cx, 1.17, cz, .552, 1.13, liquid, root, { cast: false, segments: 56 });
    culture.name='Suspended green microalgae culture';
    culture.renderOrder=4;
    cylinder(cx, 1.736, cz, .552, .009, waterHighlight, root, { cast: false, segments: 56 }).renderOrder=5;
    cylinder(cx, 1.741, cz, .554, .005, waterHighlight, root, { cast: false, open: true, segments: 56 }).renderOrder=5;
    // A sealed shoulder coil and a sealed back coil terminate through the tank base.
    for (const [line,base] of [[0,1.187],[1,.742]]) {
      const a0=Math.PI*.64+line*.43, a1=a0+4.43*Math.PI;
      const radius=.348-line*.034;
      const start=[cx+radius*Math.cos(a0),base,cz+radius*Math.sin(a0)];
      const end=[cx+radius*Math.cos(a1),base+.335,cz+radius*Math.sin(a1)];
      const bend=Array.from({length:76},(_,j)=>{
        const t=j/75, a=T.MathUtils.lerp(a0,a1,t);
        return [cx+radius*Math.cos(a),base+.335*t,cz+radius*Math.sin(a)];
      });
      const passages = [[start[0],.59,start[2]],[end[0],.59,end[2]]];
      for (const port of passages) cylinder(...port,.024,.04,materials.alloy,root,{segments:10});
      pipe([passages[0],[start[0],base-.033,start[2]],...bend,[end[0],end[1]-.054,end[2]],passages[1]],
        .0098,coilMetal[line],root,false).object.name=line===0?'Sealed shoulder heat exchanger':'Sealed back heat exchanger';
    }
    const sample=seeded(9633+index*317);
    const vertices=[];
    for (let n=0;n<415;n++) {
      const angle=sample()*Math.PI*2;
      const radius=Math.sqrt(sample())*.532;
      const height=.652+sample()*1.052;
      vertices.push(cx+radius*Math.cos(angle),height,cz+radius*Math.sin(angle));
    }
    const cultureGeometry=new T.BufferGeometry();
    cultureGeometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    const cells=new T.Points(cultureGeometry,new T.PointsMaterial({color:'#bed48b',map:cultureGrain,transparent:true,
      size:.017,sizeAttenuation:true,opacity:.37,depthWrite:false}));
    cells.name='Fine suspended microalgae inside the liquid level';
    cells.renderOrder=6;
    root.add(cells);
    const xyz = new T.Object3D();
    const drops = new T.InstancedMesh(new T.SphereGeometry(1,6,4),condensate,72);
    for(let k=0;k<drops.count;k++){
      const a=rand()*Math.PI*2, height=1.790+rand()*.232, radius=.0025+rand()*.0075;
      xyz.position.set(cx+Math.cos(a)*.598,height,cz+Math.sin(a)*.598);
      xyz.scale.set(radius,.004+radius*.93,radius);
      xyz.updateMatrix();drops.setMatrixAt(k,xyz.matrix);
    }
    drops.instanceMatrix.needsUpdate=true;
    root.add(drops);
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * 2 / 5 + .44;
      const x = cx + Math.cos(a) * .610, z = cz + Math.sin(a) * .610;
      cylinder(x, 1.348, z, .019, 1.542, materials.alloy, root, { segments: 9 });
      cylinder(x, 2.183, z, .028, .039, materials.seal, root, { segments: 10 });
    }
    for (let i = 0; i < 16; i++) {
      const a = i * Math.PI * 2 / 16;
      cylinder(cx + Math.cos(a) * .590, 2.20, cz + Math.sin(a) * .590, .018, .024, materials.darkAlloy, root, { segments: 7 });
    }
    const port = cylinder(cx - .235, 2.285, cz - .155, .077, .107, materials.darkAlloy);
    const cap = cylinder(port.position.x, 2.348, port.position.z, .095, .042, materials.brass);
    cap.rotation.y = index * .2;
    pipe([[cx + .266, 2.215, cz + .183], [cx + .266, 2.44, cz + .183], [cx + .155, 2.51, cz + .183], [cx + .062, 2.47, cz + .183]], .036, materials.alloy);
    for (let i = 0; i < 22; i++) {
      const a = rand() * Math.PI * 2;
      const radius = rand() * .44;
      const center = [cx + Math.cos(a) * radius, cz + Math.sin(a) * radius];
      const scale = .004 + rand() * .009;
      const b = mesh(new T.SphereGeometry(scale, 5, 4), bubbleMat, center[0], .65 + rand(), center[1], root, false);
      b.renderOrder=6;
      bubbles.push({ b, center, velocity: .025 + rand() * .095, phase: rand() * (Math.PI * 2) });
    }
    print({ x: cx, y: .290, z: cz + .742, width: 1.16, height: .185, rows: [caption],
      ground: '#253329', type: '#e2e7cd', accent: '#8b9f70' });
    const gauge = cylinder(cx + .618, 1.91, cz + .36, .11, .085, materials.darkAlloy, root, { segments: 22 });
    gauge.rotation.x = Math.PI / 2;
    const gaugeFace = cylinder(cx + .618, 1.91, cz + .411, .085, .018, materials.paper, root, { segments: 24 });
    gaugeFace.rotation.x = Math.PI / 2;
    const needle = box(cx + .618, 1.934, cz + .424, .013, .072, .006, materials.seal);
    needle.rotation.z = -.62 + index * .5;
    const puck = sphere(cx + .65, .312, cz + .738, .04, .04, .02, warmGlow.clone());
    activePucks.push(puck);
  }
  tank(4.68, -2.46, 'A1  Primary culture', 0, liquidMaterial);
  tank(6.81, -2.58, 'A2  Shared reserve', 1, reserveMaterial);
  box(5.74, .036, -2.53, 4.08, .05, 2.17, materials.darkAlloy, root, false);
  for (let i = 0; i < 9; i++) box(4.08 + i * .411, .071, -1.61, .061, .018, .205, materials.alloy, root, false);
  // The tank bay is a retrofit service frame inside the original building.
  // Its ribs carry addressable lights, ventilation and the rigid culture lines.
  const bronzed = M('#746750',{metalness:.54,roughness:.51,map:brushedTexture});
  const amberLight = M('#f1cea0',{emissive:'#fbc47b',emissiveIntensity:1.54,roughness:.46});
  const smokedCeramic=M('#333e35',{metalness:.14,roughness:.83,map:plasterTexture,bumpMap:plasterTexture,bumpScale:.014});
  for(const x of [3.36,7.79]) {
    edgeBox(x,1.23,-3.87,.114,2.43,.143,.018,materials.darkAlloy);
    box(x,.021,-3.87,.24,.041,.283,materials.charcoal);
    for(const offset of [-.079,.079]) cylinder(x+offset,.051,-3.87,.013,.018,materials.brass,root,{segments:8});
  }
  box(5.58,2.677,-3.90,4.53,.183,.103,materials.darkAlloy);
  for(let i=0;i<8;i++) {
    const z=-3.84+i*.352;
    const a=[[3.37,2.704,z],[3.56,2.803,z],[4.24,2.872,z],[5.64,2.832,z],[6.94,2.80,z],[7.79,2.691,z]];
    pipe(a,.024,bronzed);
    for(const x of [3.37,7.79]) rod([x,2.938,z],[x,2.707,z],.020,materials.darkAlloy);
    for(const x of [4.69,6.8]) box(x,2.735,z,.768,.016,.046,amberLight,root,false);
  }
  for(const [x,z] of [[4.68,-2.46],[6.81,-2.58]]){
    const canopyGlow=new T.PointLight('#ffcc8d',10.3,3.5,1.95);
    canopyGlow.position.set(x,2.60,z+.25);
    root.add(canopyGlow);
    pipe([[x+.236,2.511,z+.183],[x+.238,2.55,z-.121],[x+.237,2.59,-3.11],[x+.144,2.58,-3.40],
      [x-.262,2.563,-3.61]],.020,materials.alloy);
  }
  for(let i=0;i<5;i++) {
    const x=3.77+i*.764;
    edgeBox(x,.775,-4.181,.703,.748,.252,.020,smokedCeramic);
    box(x,.576,-4.04,.529,.019,.044,bronzed);
    for(let k=0;k<7;k++) box(x-.205+k*.067,.688,-4.044,.029,.259,.027,bronzed);
    print({x,y:1.024,z:-4.039,width:.570,height:.104,rows:[i%2?'Sampling return':'Culture service'],ground:'#1a2823',accent:'#a7946e'});
  }
  for(let i=0;i<3;i++){
    const x=3.99+i*1.54;
    pipe([[x,.049,-4.13],[x,.58,-4.125],[x,.878,-4.12],[x+.06,1.152,-4.126],
      [x+.08,2.233,-4.125],[x+.086,2.56,-4.046]],.017,materials.alloy);
    for(const height of [1.334,2.025]) rod([x+.065,height,-4.178],[x+.066,height,-4.119],.022,bronzed);
  }
  // Canisters and real clearance for an operator walking around the bench.
  box(5.65, .782, 1.88, 3.68, .081, 1.02, materials.ivory);
  box(5.65, .385, 1.88, 3.61, .731, .91, materials.mossLight);
  for (let i = 0; i < 6; i++) {
    const x = 4.16 + i * .593;
    box(x, .440, 2.345, .539, .582, .042, materials.pale);
    box(x, .654, 2.376, .205, .019, .033, materials.darkAlloy);
  }
  for (let i = 0; i < 3; i++) {
    const x = 4.24 + i * .43;
    cylinder(x, .939, 1.73, .125, .22, i % 2 ? materials.moss : materials.clearGlass, root, { cast: i % 2 > 0 });
    cylinder(x, 1.08, 1.73, .112, .052, materials.alloy);
  }
  edgeBox(6.4, .865, 1.66, .86, .069, .58, .019, materials.darkAlloy);
  edgeBox(6.4, 1.194, 1.57, .91, .61, .063, .024, materials.charcoal);
  print({ x: 6.4, y: 1.194, z: 1.604, width: .84, height: .535, rows: ['Care record', 'Afternoon handover'], ground: '#182c22' });
  box(5.35, .842, 2.04, .57, .016, .285, materials.paper);
  for (let i = 0; i < 5; i++) box(5.35, .852, 1.968 + i * .035, .448 - i * .022, .002, .005, materials.cork, root, false);

  // All three destinations are physically plumbed. A solenoid block chooses
  // which branch circulates; the visible tubes do not teleport between states.
  const states = ['algae', 'clinic', 'standby'];
  const pulses = [];
  const fixedTube = M('#465653',{roughness:.58,metalness:.28});
  const wetGuard=M('#64736c',{roughness:.29,metalness:.55});
  for (const x of [4.2,6.34]) {
    const z=-1.62;
    edgeBox(x,.527,z,.412,.365,.27,.028,materials.darkAlloy);
    edgeBox(x,.525,z+.146,.359,.309,.023,.014,materials.alloy);
    print({x,y:.591,z:z+.160,width:.29,height:.084,rows:['Heat exchanger'],ground:'#23372e'});
    for(let i=0;i<6;i++)box(x-.132+i*.053,.454,z+.166,.013,.068,.012,materials.charcoal);
    for(let i=0;i<2;i++) {
      const ht=.478+i*.103;
      rod([x-.223,ht,z],[x-.160,ht,z],.025,materials.alloy);
      rod([x+.118,ht,z-.117],[x+.118,ht,z-.237],.025,materials.alloy);
      pipe([[x+.118,ht,z-.231],[x+.118,ht+.04,z-.346],[x+.420,ht+.10,z-.413],
        [x+.468,ht+.181,z-.431]],.014,wetGuard,root);
    }
    box(x,.303,z,.324,.098,.235,materials.charcoal);
  }
  box(1.382,.238,-.109,.238,.318,.453,materials.darkAlloy);
  box(1.395,.411,-.109,.239,.035,.454,materials.alloy);
  for (const x of [1.36,2.77,3.76,5.12,5.91]) {
    const z=x>4?-1.29:-1.18;
    box(x,.031,z,.101,.035,.332,materials.darkAlloy);
    for (const dz of [-.12,.12]) cylinder(x,.056,z+dz,.012,.012,materials.alloy,root,{segments:8});
  }
  for(let i=0;i<14;i++)box(2.81+i*.105,.052,-1.17,.076,.019,.318,materials.darkAlloy);

  function branch(panel, color, index) {
    const z=manifoldHoseZ[index], y=manifoldY+.018;
    const offset=index*.102;
    const junctionX=1.498, junctionY=.287+index*.041;
    const start=[manifoldX+.222,y,z];
    const toValve=[start,[1.377,y-.013,z],[1.419,.786,z],[1.419,.490,z],[1.358,.360,z]];
    pipe(toValve,.012,color,root,true);
    for(const clampY of [.503,.763]){
      rod([1.418,clampY,z],[1.403,clampY+.004,z],.020,materials.alloy);
    }
    const primary = [3.975,.478+offset,-1.62];
    const standby = [6.115,.478+offset,-1.62];
    const backup = [1.583,.765+index*.121,1.58+(index===0?-.17:.026)];
    const bodies = {
      algae: [[junctionX,junctionY,z-.042],[1.625,.144,z-.121],[1.842,.071,-.95-offset],
        [2.181,.071,-1.266-offset],[3.727,.072,-1.266-offset],[3.891,.126,-1.399-offset],
        [3.888,.430+offset,-1.597],primary],
      clinic: [[junctionX,junctionY,z+.005],[1.557,.193+offset,z+.176],[1.539,.070+offset,.735],
        [1.522,.103+offset,1.082],[1.498,.439+offset,1.305],
        [backup[0]-.045,backup[1]-.018,backup[2]],backup],
      standby: [[junctionX,junctionY,z+.051],[1.671,.145,z+.11],[2.101,.078,-.934-offset],
        [2.326,.072,-1.115-offset],[4.115,.072,-1.115-offset],[5.861,.072,-1.115-offset],
        [6.020,.130,-1.235-offset],[6.020,.415+offset,-1.543],standby],
    };
    const paths = {};
    for (const [k,type] of states.entries()) {
      const entry=bodies[type][0];
      rod([entry[0]-.017,entry[1],entry[2]],[entry[0]+.019,entry[1],entry[2]],.018,materials.alloy);
      const path=pipe(bodies[type],.0115,materials.inactive,root,true);
      path.object.name=`${panel} route to ${type}`;
      path.object.userData={panel,type,index,active:false};
      const puck = mesh(new T.SphereGeometry(.016,9,7),
        new T.MeshBasicMaterial({color:color.color.clone().multiplyScalar(1.24)}),0,0,0,root,false);
      paths[type]=path;
      pulses.push({puck,type,path:path.curve,routes:paths,phase:k*.13+index*.21});
    }
    return paths;
  }
  const shoulders = branch('Shoulder', materials.tubeShoulder, 0);
  const back = branch('Back', materials.tubeBack, 1);

  const warmKey = new T.SpotLight('#ffd58f', 82, 13, .57, .53, 1.7);
  warmKey.position.set(8, 5.2, -3);
  warmKey.target.position.set(4.7, .6, -1.63);
  root.add(warmKey, warmKey.target);
  const bedLight=new T.SpotLight('#ffe2b7',24,6.0,.47,.72,1.80);
  bedLight.position.set(.41,2.693,-.621);
  bedLight.target.position.set(.11,.919,-.055);
  edgeBox(.410,2.745,-.611,.86,.125,.253,.042,materials.darkAlloy);
  box(.410,2.673,-.611,.725,.014,.118,amberLight,root,false);
  for(const x of [.085,.748])rod([x,2.96,-.617],[x,2.791,-.617],.018,materials.darkAlloy);
  root.add(bedLight,bedLight.target);
  const fill = new T.PointLight('#ffd6a2', 13, 7.6, 1.95);
  fill.position.set(-.58, 2.58, -1.16);
  root.add(fill);
  const coolWindow = new T.PointLight('#9dc9ce', 19, 12, 1.90);
  coolWindow.position.set(3.51, 2.94, -3.81);
  root.add(coolWindow);
  const reflectedGreen = new T.PointLight('#91b774', 12, 6.1, 1.9);
  reflectedGreen.position.set(4.7, 1.43, -1.62);
  root.add(reflectedGreen);

  // Visible dust occupies only the upper window-side light pocket.
  const moteCount = 72, motePositions = new Float32Array(moteCount * 3);
  const moteSeed = seeded(703), motes = [];
  for(let i=0;i<moteCount;i++){
    const x=2.6+moteSeed()*5.1, y=.8+moteSeed()*1.9, z=-4.23+moteSeed()*3.0;
    motes.push({x,y,z,phase:moteSeed()*6.28,rate:.12+moteSeed()*.11});
    motePositions.set([x,y,z],i*3);
  }
  const dustGeometry = new T.BufferGeometry();
  dustGeometry.setAttribute('position',new T.BufferAttribute(motePositions,3).setUsage(T.DynamicDrawUsage));
  const dustMap = texture(64,64,(ctx,w,h)=>{
    const r=w/2, grad=ctx.createRadialGradient(r,r,0,r,r,r);
    grad.addColorStop(0,'rgba(250,236,205,.94)');
    grad.addColorStop(.29,'rgba(250,236,205,.49)');
    grad.addColorStop(1,'rgba(250,236,205,0)');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
  });
  const dustMaterial = new T.PointsMaterial({ color:'#f6d8a6',map:dustMap,size:.034,sizeAttenuation:true,transparent:true,opacity:.40,depthWrite:false });
  const dust = new T.Points(dustGeometry,dustMaterial);
  dust.name='Window light dust';
  dust.frustumCulled=false;
  root.add(dust);

  let seconds = 0;
  function update(state = {}, dt = 0) {
    seconds += Math.min(.05, dt > 1 ? dt / 1000 : Math.max(0, dt));
    innerRoof.visible=state.camera!==undefined&&state.camera!=='overview';
    exterior.visible=innerRoof.visible;
    lin.visible = state.phase !== 'return';
    patientHoses.visible = lin.visible;
    const shoulder = state.shoulderDestination ?? 'algae';
    const backDestination = state.backDestination ?? 'algae';
    for (const type of states) {
      const shoulderPipe = shoulders[type].object, backPipe = back[type].object;
      shoulderPipe.userData.active = type === shoulder;
      backPipe.userData.active = type === backDestination;
      shoulderPipe.material = shoulderPipe.userData.active ? materials.tubeShoulder : fixedTube;
      backPipe.material = backPipe.userData.active ? materials.tubeBack : fixedTube;
    }
    for (const { puck, type, path, routes, phase } of pulses) {
      puck.visible = routes[type].object.userData.active;
      if (puck.visible) puck.position.copy(path.getPointAt((seconds * .46 + phase) % 1));
    }
    for (const { b, center, velocity, phase } of bubbles) {
      b.position.x = center[0] + Math.sin(seconds * .27 + phase) * .047;
      b.position.z = center[1] + Math.cos(seconds * .27 + phase) * .031;
      b.position.y += dt > 1 ? Math.min(.05, dt / 1000) * velocity : Math.max(0, dt) * velocity;
      if (b.position.y > 1.727) b.position.y = .625;
    }
    const h = typeof state.hour === 'number' ? ((state.hour % 24) + 24) % 24 : 14.5;
    const lit = Math.max(.22, 1 - Math.abs(h - 14.5) / 8);
    warmKey.intensity = (state.weather === 'cloud' ? 22 : 82) * lit;
    coolWindow.intensity = state.weather === 'cloud' ? 25 : 19;
    reflectedGreen.intensity = state.weather === 'cloud' ? 9 : 12;
    dustMaterial.opacity = (state.weather === 'cloud' ? .13 : .45) * lit;
    for (const [i,mote] of motes.entries()) {
      const offset = 3*i;
      motePositions[offset] = mote.x + Math.sin(seconds*mote.rate+mote.phase)*.20;
      motePositions[offset+1] = mote.y + Math.cos(seconds*mote.rate*.84+mote.phase)*.12;
      motePositions[offset+2] = mote.z + Math.sin(seconds*mote.rate*.48+mote.phase)*.19;
    }
    dustGeometry.getAttribute('position').needsUpdate=true;
    activePucks[0].material.emissiveIntensity = shoulder === 'algae' || backDestination === 'algae' ? .89 : .11;
    activePucks[1].material.emissiveIntensity = shoulder === 'standby' || backDestination === 'standby' ? .98 : .10;
  }
  update();

  return {
    root,
    views: {
      overview: { position: [13.4, 8.55, 15.9], target: [0, .59, -.24] },
      intake: { position: [-2.71, 2.55, 4.9], target: [-5.66, 1.04, -1.2] },
      bay: { position: [1.96, 2.95, 3.05], target: [5.69, 1.34, -2.06] },
      culture: { position: [5.98, 1.56, -.31], target: [4.79, 1.37, -2.28], fov: 34 },
      suit: { position: [-1.36, 2.65, 3.28], target: [1.2, .97, .10] },
      records: { position: [7.17, 2.52, 4.15], target: [6.14, 1.19, 1.59] },
      hero: { position: [-1.76, 2.30, 4.47], target: [2.29, 1.27, -1.00], fov: 41 },
      cooling: { position: [-.79, 2.19, 1.73], target: [.43, 1.103, .119], fov: 44 },
      handover: { position: [.23, 2.70, 5.51], target: [1.49, 1.19, -.66], fov: 48 },
      exchange: { position: [.23, 2.70, 5.51], target: [1.49, 1.19, -.66], fov: 48 }
    },
    hotspots: [
      { id: 'intake', label: 'Intake desk', position: [-5.81, 1.34, -.7] },
      { id: 'suit', label: 'Skin suit', position: [.29, 1.38, .21] },
      { id: 'tank', label: 'Algae service bay', position: [5.71, 2.30, -2.04] },
      { id: 'records', label: 'Care record', position: [6.39, 1.63, 1.65] }
    ],
    update,
  };
}
