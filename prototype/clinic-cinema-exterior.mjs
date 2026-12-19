/* Walk-through details tied to the Warren Court heat gallery's existing geometry. */
export function addCinemaExterior(T, scene, root) {
  const facade = new T.Group();
  facade.name = 'Glazed heat riser and service gallery fittings';
  root.add(facade);

  const standard = (color, roughness, metalness, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const dark = standard(0x203531, .45, .74);
  const nickel = standard(0x87938a, .31, .78);
  const copper = standard(0xbc6d47, .36, .69);
  const warmCopper = standard(0xe3ae70, .29, .56, {
    emissive: 0x6e2311, emissiveIntensity: .22,
  });
  const teal = standard(0x527e71, .36, .69);
  const porcelain = standard(0xdacead, .39, .14);
  const emitter = new T.MeshBasicMaterial({ color: 0xbbebaf, toneMapped: false });
  const amber = new T.MeshBasicMaterial({ color: 0xffbd84, toneMapped: false });
  const tubeGlass = new T.MeshPhysicalMaterial({
    color: 0xb5d9c9, roughness: .13, metalness: .12,
    opacity: .20, transparent: true, depthWrite: false, side: T.DoubleSide,
    clearcoat: .82,
  });

  const batches = new Map();
  const unitBox = new T.BoxGeometry();
  const round = new T.CylinderGeometry(1, 1, 1, 12, 1);
  const nut = new T.CylinderGeometry(1, 1, 1, 6, 1);
  const ring = new T.TorusGeometry(1, .046, 6, 28);
  const dummy = new T.Object3D();
  const up = new T.Vector3(0, 1, 0);
  const center = new T.Vector3();
  const end = new T.Vector3();
  const difference = new T.Vector3();

  function instance(geometry, material) {
    const key = geometry.id + ':' + material.id;
    let batch = batches.get(key);
    if (!batch) {
      batch = { geometry, material, transforms: [] };
      batches.set(key, batch);
    }
    dummy.updateMatrix();
    batch.transforms.push(dummy.matrix.clone());
  }

  function shape(geometry, material, size, pos, rotation = [0, 0, 0]) {
    dummy.position.set(...pos);
    dummy.scale.set(...size);
    dummy.rotation.set(...rotation);
    instance(geometry, material);
  }

  function box(material, size, pos, yaw = 0) {
    shape(unitBox, material, size, pos, [0, yaw, 0]);
  }

  function rod(material, start, finish, radius, geometry = round) {
    center.set(...start);
    end.set(...finish);
    difference.subVectors(end, center);
    const length = difference.length();
    if (length < 1e-5) return;
    dummy.position.copy(center).addScaledVector(difference, .5);
    dummy.quaternion.setFromUnitVectors(up, difference.divideScalar(length));
    dummy.scale.set(radius, length, radius);
    instance(geometry, material);
  }

  function tube(material, points, radius, segments = 52) {
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)));
    const mesh = new T.Mesh(new T.TubeGeometry(curve, segments, radius, 9, false), material);
    facade.add(mesh);
    return mesh;
  }

  function flange(material, x, y, z, radius) {
    shape(round, dark, [radius, .044, radius], [x, y, z]);
    shape(round, material, [radius * .976, .029, radius * .976], [x, y + .032, z]);
    for (let i = 0; i < 6; i++) {
      const t = i * Math.PI / 3;
      shape(nut, nickel, [.015, .027, .015], [
        x + radius * .80 * Math.cos(t), y + .052, z + radius * .80 * Math.sin(t),
      ], [0, t, 0]);
    }
  }

  // The warm and cool lines pass through the one pilaster between the two
  // ground-floor signs, with a serviceable sight chamber behind the glass.
  const riserX = 8.55, riserZ = 5.58;
  const serviceFoot = .53, serviceTop = 3.85;
  box(dark, [.894, .125, .709], [riserX, serviceFoot - .19, riserZ]);
  box(nickel, [.749, .052, .601], [riserX, serviceFoot - .115, riserZ]);
  for (const x of [riserX - .34, riserX + .34]) {
    for (const z of [riserZ - .23, riserZ + .23]) {
      rod(nickel, [x, serviceFoot - .11, z], [x, serviceTop + .14, z], .020);
    }
  }
  const sight = new T.Mesh(new T.CylinderGeometry(.23, .23, 3.21, 36, 1, true), tubeGlass);
  sight.position.set(riserX, (serviceFoot + serviceTop) / 2, riserZ);
  sight.renderOrder = 2;
  facade.add(sight);
  const innerCylinder = standard(0x283e36, .25, .51);
  rod(innerCylinder, [riserX, serviceFoot, riserZ], [riserX, serviceTop, riserZ], .178);
  const serviceLight = new T.PointLight(0xc9e9bf, 4.2, 2.7, 2.2);
  serviceLight.position.set(riserX + .43, serviceTop - .54, riserZ + .26);
  facade.add(serviceLight);
  for (const y of [serviceFoot + .037, 1.58, 2.66, serviceTop - .062]) {
    flange(copper, riserX, y, riserZ, .275);
    for (const x of [riserX - .33, riserX + .33]) {
      box(dark, [.09, .148, .258], [x, y, riserZ]);
    }
  }
  for (const [index, material] of [warmCopper, teal].entries()) {
    const twist = Array.from({ length: 82 }, (_, i) => {
      const f = i / 81;
      const angle = Math.PI * (f * 8.36 + index);
      const radius = .265;
      return [riserX + Math.cos(angle) * radius, serviceFoot + .22 + f * 2.85, riserZ + Math.sin(angle) * radius];
    });
    tube(material, twist, .031, 105);
    const x = riserX + [-.19, .18][index];
    tube(material, [
      [x, 3.61, riserZ], [x, 3.83, riserZ], [x, 3.98, 6.19],
      [x, 4.61, 6.29], [x, 4.88, 6.14], [x, 5.17, 5.75],
      [x, 5.20, 5.32],
    ], .045);
    for (const y of [4.10, 4.53, 4.76]) {
      rod(porcelain, [x, y - .038, 6.25], [x, y + .032, 6.25], .066);
      box(dark, [.163, .088, .087], [x, y, 6.19]);
    }
    tube(material, [
      [x, .55, riserZ], [x, .42, riserZ - .10], [x, .35, 5.32],
      [9.16, .35, 5.19], [9.35, .50, 5.04],
    ], .034);
  }

  const finsZ = 5.11;
  for (const x of [4.33, 7.17, 10.01, 12.85, 14.27]) {
    box(dark, [.72, .31, .40], [x, 5.29, finsZ]);
    for (let i = 0; i < 13; i++) {
      box(i % 4 === 0 ? copper : nickel, [.019, .167, .273], [
        x + (i - 6) * .047, 5.32, finsZ + .167,
      ]);
    }
    for (const z of [finsZ - .16, finsZ + .31]) {
      box(teal, [.70, .044, .071], [x, 5.42, z]);
      box(teal, [.70, .038, .062], [x, 5.21, z]);
    }
    rod(copper, [x - .39, 5.29, finsZ], [x + .39, 5.29, finsZ], .037);
    for (const dx of [-.382, .382]) {
      rod(nickel, [x + dx, 5.26, finsZ], [x + dx, 5.34, finsZ], .063, nut);
      box(dark, [.14, .045, .44], [x + dx * .69, 5.105, finsZ]);
    }
  }

  // Translucent instrumentation on the front of each actual algae jacket.
  // Fluid height and the reserve cell remain those of the original model.
  const cellZ = 3.72, baseY = 5.28, topY = 7.57;
  const bubbles = [];
  let seed = 428806;
  const random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < 9; i++) {
    const x = 2.92 + i * 1.42;
    const reserve = i === 7;
    const fluidDepth = .96 + (i % 3) * .31 + (reserve ? -.19 : .28);
    const rimY = baseY + .045 + fluidDepth;
    shape(ring, reserve ? amber : emitter, [.358, .358, .085], [x, rimY, cellZ], [Math.PI / 2, 0, 0]);
    for (const y of [baseY + .116, topY - .154]) {
      for (const factor of [-1, 1]) {
        const dx = factor * .25;
        box(dark, [.11, .111, .070], [x + dx, y, cellZ + .323]);
        rod(nickel, [x + dx, y, cellZ + .335], [x + dx, y, cellZ + .372], .027, nut);
      }
    }
    for (const y of [5.55, 5.75, 5.95, 6.15, 6.35, 6.55, 6.75, 6.95, 7.15, 7.35]) {
      box(porcelain, [y === 6.35 || y === 7.35 ? .089 : .045, .009, .01], [
        x + .185, y, cellZ + .330,
      ]);
    }
    for (const height of [baseY + .054, topY + .054]) {
      for (const dx of [-.177, 0, .177]) {
        const z = cellZ + Math.sqrt(.408 ** 2 - dx ** 2);
        rod(nickel, [x + dx, height - .03, z], [x + dx, height + .018, z], .017, nut);
      }
    }
    // A faint set of pockets runs along the front of the visible solution,
    // behind the vessel glazing and clear of its calibration ticks.
    for (let j = 0; j < (reserve ? 16 : 39); j++) {
      const dx = (random() - .5) * .48;
      const dy = random();
      const r = .005 + random() * .012;
      bubbles.push({ x: x + dx, y: baseY + .097, dy, depth: fluidDepth - .07, r,
        z: cellZ + Math.sqrt(.352 ** 2 - dx ** 2) + .006, speed: .12 + random() * .24 });
    }
  }

  // Narrow glazing mullions, bolted conductors and tie rods carry the thin
  // optical profile of the building rather than attaching a graphic overlay.
  for (let i = 0; i < 10; i++) {
    const x0 = 1.76 + i * 1.35, x1 = x0 + 1.35;
    for (const t of [.225, .54, .87]) {
      const y = 4.91 + 3.285 * Math.sin(t), z = 2.43 + 3.553 * Math.cos(t);
      box(nickel, [.074, .044, .052], [x0 + .065, y, z]);
      rod(dark, [x0 + .1, y + .011, z + .008], [x1 - .065, y + .011, z + .008], .012);
      rod(nickel, [x0 + .052, y, z], [x0 + .052, y, z + .035], .016, nut);
    }
    const centerX = (x0 + x1) / 2;
    const frontZ = 5.88;
    box(teal, [1.104, .070, .067], [centerX, 5.001, frontZ]);
    for (const dx of [-.44, -.22, 0, .22, .44]) {
      box(nickel, [.09, .011, .018], [centerX + dx, 5.016, frontZ + .035]);
    }
  }

  // The dry cooler stands off the glazing on its own service structure.
  // Staggered removable fin cassettes leave an air gap between the two banks.
  const coolerDepth = 4.55;
  const coolerDeck = 7.77;
  for (const x of [8.33, 10.52, 12.71, 14.90]) {
    box(dark, [.21,.10,.43], [x,4.98,coolerDepth]);
    rod(dark, [x,5.02,coolerDepth], [x,coolerDeck,coolerDepth], .055);
    rod(nickel, [x - .40,coolerDeck-.35,coolerDepth+.13], [x,coolerDeck,coolerDepth], .026);
  }
  box(dark, [6.88,.14,.69], [11.61,coolerDeck,coolerDepth]);
  box(nickel, [6.89,.038,.77], [11.61,coolerDeck+.077,coolerDepth]);
  for (const [bank, base, count, lean] of [[0,8.49,15,.29],[1,11.91,18,-.26]]) {
    const end = base + (count - 1) * .174;
    rod(copper, [base-.16,8.00,coolerDepth-.12], [end+.17,8.00,coolerDepth-.12], .057);
    rod(teal, [base-.16,7.92,coolerDepth+.23], [end+.17,7.92,coolerDepth+.23], .048);
    for (let i = 0; i < count; i++) {
      const x = base + i * .174;
      const height = .70 + .87 * Math.sin(Math.PI*(i+.55)/(count+1)) + bank*.12;
      const y = 7.94 + height * .5;
      const yaw = lean + (i/(count-1)-.5)*.24;
      box(dark, [.106,height,.75], [x,y,coolerDepth], yaw);
      box(i % 3 === 1 ? nickel : copper, [.096,height-.078,.72], [x,y,coolerDepth+.026], yaw);
      for(let j=0;j<9;j++) {
        const layer = 8.03 + j*(height-.22)/8;
        box(i%3===1 ? teal : warmCopper, [.112,.014,.028], [x,layer,coolerDepth+.395], yaw);
      }
      if (i % 4 === 0) box(amber,[.052,.015,.037],[x,y+height*.43,coolerDepth+.398],yaw);
    }
    for (const x of [base-.16,end+.17]) {
      rod(nickel,[x,7.93,coolerDepth-.12],[x,8.05,coolerDepth-.12],.077,nut);
      rod(nickel,[x,7.85,coolerDepth+.23],[x,7.97,coolerDepth+.23],.071,nut);
    }
  }
  tube(warmCopper,[[8.49,5.22,5.31],[8.49,5.42,4.9],[8.32,5.62,4.42],
    [8.29,6.23,4.39],[8.32,7.62,coolerDepth-.12],[8.33,8.0,coolerDepth-.12]],.053,64);
  tube(teal,[[8.75,5.18,5.32],[8.76,5.55,4.98],[8.64,5.62,4.78],
    [8.47,6.24,4.78],[8.37,7.62,coolerDepth+.23],[8.33,7.92,coolerDepth+.23]],.045,64);

  for (const { geometry, material, transforms } of batches.values()) {
    const mesh = new T.InstancedMesh(geometry, material, transforms.length);
    for (let i = 0; i < transforms.length; i++) mesh.setMatrixAt(i, transforms[i]);
    mesh.receiveShadow = true;
    facade.add(mesh);
  }

  const droplets = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4),
    new T.MeshBasicMaterial({
      color: 0xdaefaf, opacity: .49, transparent: true, depthWrite: false, toneMapped: false,
    }), bubbles.length);
  droplets.instanceMatrix.setUsage(T.DynamicDrawUsage);
  droplets.frustumCulled = false;
  droplets.renderOrder = 2;
  facade.add(droplets);

  function update(seconds = 0) {
    dummy.rotation.set(0, 0, 0);
    for (let i = 0; i < bubbles.length; i++) {
      const b = bubbles[i];
      const phase = (b.dy + seconds * b.speed) % 1;
      dummy.position.set(b.x + Math.sin(seconds * 1.4 + i) * .011, b.y + phase * b.depth, b.z);
      dummy.scale.set(b.r, b.r * 1.31, b.r);
      dummy.updateMatrix();
      droplets.setMatrixAt(i, dummy.matrix);
    }
    droplets.instanceMatrix.needsUpdate = true;
  }
  update();
  return update;
}
