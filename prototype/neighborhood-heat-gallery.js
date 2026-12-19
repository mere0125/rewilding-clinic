const roof = {
  left: 1.76,
  right: 15.26,
  floor: 4.91,
  centerZ: 2.43,
  halfWidth: 3.53,
  rise: 3.26
};

// Clinic loads and the courtyard loop meet above the publicly visible algae bay.
export function installHeatGallery(Three, tools) {
  const { parent, box, rod, mesh, sign, surface, canvasTexture, random, walkThrough } = tools;
  const frame = surface(0x465955, .54, { metalness: .57 });
  const edge = surface(0x98ada3, .38, { metalness: .51 });
  const copper = surface(0xb57b50, .43, { metalness: .60 });
  const insulation = surface(0x536766, .67, { metalness: .15 });
  const gasket = surface(0x25352e, .79);
  const floor = surface(0x393b35, .76, { metalness: .26 });
  const practical = surface(0xf1cb8e, .46, { emissive: 0xffb06c, emissiveIntensity: 2.25 });
  const lampShade = surface(0xe4d3ac, .37, { emissive: 0xd68a43, emissiveIntensity: .66 });
  const nickel = surface(0x8e9e92, .38, { metalness: .63 });
  const centerX = (roof.left + roof.right) / 2;
  const length = roof.right - roof.left;
  const front = roof.centerZ + roof.halfWidth;
  const rear = roof.centerZ - roof.halfWidth;

  function shellPoint(x, t, raise = 0) {
    return new Three.Vector3(x, roof.floor + (roof.rise + raise) * Math.sin(t), roof.centerZ + roof.halfWidth * Math.cos(t));
  }

  function tube(points, diameter, material, radial = 8) {
    const path = new Three.CatmullRomCurve3(points.map(point => point.isVector3 ? point : new Three.Vector3(...point)));
    return mesh(new Three.TubeGeometry(path, Math.max(20, points.length * 3), diameter / 2, radial, false), material, 0, 0, 0);
  }

  function shellPanel(x0, x1, a, b, material) {
    const vertices = [], uvs = [], faces = [];
    const strips = 12;
    for (let i = 0; i <= strips; i++) {
      const fraction = i / strips;
      const angle = a + (b - a) * fraction;
      for (const x of [x0, x1]) {
        const p = shellPoint(x, angle);
        vertices.push(p.x, p.y, p.z);
        uvs.push(x === x0 ? 0 : 1, fraction);
      }
      if (i < strips) {
        const n = 2 * i;
        faces.push(n, n + 2, n + 1, n + 2, n + 3, n + 1);
      }
    }
    const geometry = new Three.BufferGeometry();
    geometry.setAttribute("position", new Three.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute("uv", new Three.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(faces);
    geometry.computeVertexNormals();
    const panel = mesh(geometry, material, 0, 0, 0, false);
    panel.renderOrder = 4;
    return panel;
  }

  const flutes = canvasTexture(256, 128, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    for (let i = 0; i < w; i++) {
      const edge = Math.pow(Math.cos(i * Math.PI / 9), 12);
      ctx.fillStyle = `rgba(212,234,216,${.12 + edge * .55})`;
      ctx.fillRect(i, 0, 1, h);
    }
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#c9e6dd22" : "#87998e25";
      ctx.fillRect(random() * w, random() * h, .6 + random(), .8 + random() * 10);
    }
  });
  const roofGlass = new Three.MeshPhysicalMaterial({
    color: 0xb9d7c5, map: flutes, roughness: .33, metalness: .12,
    clearcoat: .85, clearcoatRoughness: .18,
    opacity: flutes ? .46 : .18, transparent: true, depthWrite: false, side: Three.DoubleSide
  });
  const roofSheet = surface(0x69817a, .53, { metalness: .48, side: Three.DoubleSide });
  const roofMesh = surface(0x83a399, .48, { metalness: .38, side: Three.DoubleSide });
  const ribs = 10;

  box(frame, [length + .22, .23, roof.halfWidth * 2 + .13], [centerX, roof.floor - .035, roof.centerZ]);
  box(floor, [length - .14, .063, roof.halfWidth * 2 - .12], [centerX, roof.floor + .10, roof.centerZ]);
  for (const z of [front, rear]) {
    box(edge, [length + .18, .15, .21], [centerX, roof.floor + .12, z]);
    box(frame, [length + .20, .25, .115], [centerX, roof.floor - .075, z + .03]);
    for (let x = roof.left + .22; x < roof.right; x += .42) {
      box(nickel, [.046, .046, .030], [x, roof.floor - .064, z + .098]);
    }
  }

  for (let i = 0; i <= ribs; i++) {
    const x = roof.left + (length * i) / ribs;
    const arch = Array.from({ length: 29 }, (_, j) => shellPoint(x, Math.PI * j / 28, .042));
    tube(arch, i === 0 || i === ribs ? .123 : .069, frame, 8);
    for (const z of [front, rear]) box(nickel, [.2, .112, .21], [x, roof.floor + .118, z]);
    if (i < ribs) {
      const nextX = x + length / ribs;
      shellPanel(x + .04, nextX - .04, .016, 1.43, roofGlass);
      shellPanel(x + .04, nextX - .04, 1.45, 2.15, i % 3 === 1 ? roofGlass : roofSheet);
      shellPanel(x + .04, nextX - .04, 2.17, 3.128, roofMesh);
      box(practical, [length / ribs - .26, .022, .053], [(x + nextX) / 2, roof.floor + .25, front - .19], 0, false);
    }
  }
  for (const t of [.23, .53, .87, 1.42, 1.75, 2.18, 2.68]) {
    const p0 = shellPoint(roof.left, t, .055), p1 = shellPoint(roof.right, t, .055);
    rod(nickel, p0.toArray(), p1.toArray(), .02);
  }

  // Each end has its own frame and condensation glazing under the arched ribs.
  for (const x of [roof.left, roof.right]) {
    const shape = new Three.Shape();
    const samples = 28;
    for (let i = 0; i <= samples; i++) {
      const angle = Math.PI * i / samples;
      const u = roof.halfWidth * Math.cos(angle), v = roof.rise * Math.sin(angle);
      if (i === 0) shape.moveTo(u, v);
      else shape.lineTo(u, v);
    }
    shape.closePath();
    const material = roofGlass.clone();
    material.map = null;
    material.opacity = .16;
    const panel = mesh(new Three.ShapeGeometry(shape, 28), material, x, roof.floor, roof.centerZ, false);
    panel.rotation.y = -Math.PI / 2;
    panel.renderOrder = 4;
    for (let z = rear + .72; z < front - .42; z += .99) {
      const peak = roof.rise * Math.sqrt(1 - ((z - roof.centerZ) / roof.halfWidth) ** 2);
      rod(frame, [x, roof.floor, z], [x, roof.floor + peak, z], .032);
    }
  }

  // Colonnade follows the structural grid. It leaves the main threshold and curb clear.
  for (const x of [1.83, 5.22, 8.57, 11.91, 15.13]) {
    const z = front - .13;
    box(frame, [.184, 4.60, .225], [x, 2.53, z]);
    box(edge, [.295, .13, .35], [x, .30, z]);
    box(nickel, [.31, .10, .36], [x, 4.72, z]);
    for (const dx of [-.086, .086]) box(nickel, [.027, .027, .026], [x + dx, .377, z + .106]);
  }

  const algaeTexture = canvasTexture(512, 384, (ctx, w, h) => {
    const gradient = ctx.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#afd197");
    gradient.addColorStop(.33, "#8cae68");
    gradient.addColorStop(.73, "#477e59");
    gradient.addColorStop(1, "#1c4b47");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 13000; i++) {
      const x = random() * w, y = random() * h;
      const alpha = .025 + random() * .15;
      ctx.fillStyle = i % 3 === 0 ? `rgba(198,232,147,${alpha})` : `rgba(27,67,45,${alpha})`;
      ctx.fillRect(x, y, .3 + random() * 2, .2 + random() * 3);
    }
    for (let i = 0; i < 122; i++) {
      ctx.strokeStyle = i % 3 === 0 ? "#c6e4b138" : "#234e4938";
      ctx.lineWidth = .9 + random() * 3;
      ctx.beginPath();
      ctx.moveTo(random() * w, random() * h);
      ctx.bezierCurveTo(random() * w, random() * h, random() * w, random() * h, random() * w, random() * h);
      ctx.stroke();
    }
  });
  const culture = surface(0x59906a, .29, {
    map: algaeTexture, emissiveMap: algaeTexture, emissive: walkThrough ? 0xacf275 : 0x92c379,
    emissiveIntensity: walkThrough ? 1.28 : .84,
    metalness: .13
  });
  const railClear = new Three.MeshPhysicalMaterial({
    color: 0xd0e5d2, roughness: .12, clearcoat: .92, metalness: .26, transparent: true,
    opacity: .22, depthWrite: false, side: Three.DoubleSide
  });
  const cellZ = 3.72;
  const baseY = 5.28;
  const topY = 7.57;
  const volume = new Three.CylinderGeometry(.352, .352, 1, 32, 1);
  const glassCylinder = new Three.CylinderGeometry(.372, .372, 1, 36, 1, true);
  const bracketCap = new Three.CylinderGeometry(.44, .44, .106, 32, 1);
  const clampRing = new Three.TorusGeometry(.374, .018, 8, 32);
  const exchangerRib = new Three.TorusGeometry(.395, .013, 7, 30);
  const ceramic = surface(0xe1d1a9, .43, {metalness:.16});
  const coolantLamp = surface(0xb7e58d, .32, {emissive:0xa7ed84,emissiveIntensity:1.35});
  const cellLocations = [];
  let flowingCulture;
  for (let i = 0; i < 9; i++) {
    const x = 2.92 + i * 1.42;
    const reserve = i === 7;
    const liquidHeight = .96 + (i % 3) * .31 + (reserve ? -.19 : .28);
    const cultureHeight = baseY + .045 + liquidHeight;
    cellLocations.push({ x, z: cellZ, high: cultureHeight });
    const fill = mesh(volume, reserve ? culture.clone() : culture, x, baseY + .045 + liquidHeight / 2, cellZ, false);
    fill.scale.y = liquidHeight;
    if (reserve) {
      fill.material.color.set(0x70927f);
      fill.material.emissiveIntensity = .19;
    }
    const clear = mesh(glassCylinder, railClear, x, (baseY + topY) / 2, cellZ, false);
    clear.scale.y = topY - baseY;
    clear.renderOrder = 3;
    for (const y of [baseY, topY]) {
      mesh(bracketCap, frame, x, y, cellZ);
      const ring = mesh(clampRing, nickel, x, y + (y === topY ? -.065 : .065), cellZ);
      ring.rotation.x = Math.PI / 2;
    }
    for (const dx of [-.31, .31]) rod(edge, [x + dx, baseY, cellZ + .248], [x + dx, topY, cellZ + .248], .017);
    box(practical, [.51, .065, .036], [x, baseY - .066, cellZ + .365], 0, false);
    box(frame, [.72, .165, .75], [x, baseY - .13, cellZ]);
    tube([[x, topY + .045, cellZ], [x, 7.73, cellZ], [x, 7.78, cellZ - .16], [x, 7.78, 2.59]], .085, copper);
    tube([[x, baseY - .17, cellZ], [x, 5.065, cellZ + .22], [x, 5.072, 5.30]], .11, insulation);
    box(nickel, [.43, .20, .60], [x, 5.09, 4.26]);
    if (walkThrough) {
      // Five copper transfer ribs clamp around the outside of each jacket.
      for (const y of [baseY+.23,baseY+.34,baseY+.46,topY-.36,topY-.25]) {
        const rib = mesh(exchangerRib, copper, x, y, cellZ, false);
        rib.rotation.x = Math.PI / 2;
      }
      for (const dx of [-.392,.392]) {
        rod(nickel,[x+dx,baseY+.12,cellZ],[x+dx,topY-.08,cellZ],.021);
        for (const y of [baseY+.15,topY-.11]) {
          rod(ceramic,[x+dx,y-.028,cellZ],[x+dx,y+.028,cellZ],.037);
        }
      }
      const loop = mesh(clampRing, reserve ? lampShade : coolantLamp, x, baseY+.19, cellZ, false);
      loop.rotation.x = Math.PI / 2;
      const takeoffZ = cellZ + .58;
      tube([[x,topY-.085,cellZ+.32],[x,topY-.085,takeoffZ],
        [x,topY-.18,takeoffZ+.12],[x,topY-.57,takeoffZ+.12]], .056, copper);
      rod(ceramic,[x,topY-.47,takeoffZ+.12],[x,topY-.60,takeoffZ+.12],.043);
    }
    if (i === 2) flowingCulture = fill;
  }

  // Isolated supply and return: the insulated run remains outside the treatment rooms.
  rod(copper, [2.31, 7.78, 2.59], [14.81, 7.78, 2.59], .073);
  rod(insulation, [2.31, 5.072, 5.30], [14.81, 5.072, 5.30], .094);
  for (let x = 2.61; x < 14.85; x += 1.42) {
    rod(edge, [x - .045, 7.78, 2.59], [x + .045, 7.78, 2.59], .093);
    rod(edge, [x - .055, 5.072, 5.30], [x + .055, 5.072, 5.30], .117);
  }
  tube([[14.78, 7.78, 2.59], [15.42, 7.78, 2.59], [15.719, 7.50, 2.59],
    [15.72, 5.77, 2.59], [15.72, 5.50, 2.32], [15.72, 5.50, -2.60],
    [15.48, 5.50, -2.96], [14.02, 5.50, -2.98], [13.71, 5.16, -2.98],
    [13.71, 2.15, -2.98]], .198, copper, 14);
  tube([[14.78, 5.072, 5.30], [15.75, 5.16, 5.30], [16.09, 5.19, 4.95],
    [16.09, 5.19, -2.62], [15.84, 5.19, -2.97], [14.38, 5.19, -2.98],
    [14.08, 4.87, -2.98], [14.08, 2.15, -2.98]], .225, insulation, 14);
  rod(edge, [15.19, 7.77, 2.59], [15.31, 7.76, 2.59], .143);
  rod(edge, [14.58, 5.072, 5.30], [14.65, 5.072, 5.30], .144);
  for (const z of [4.63, 2.14, -.34, -2.97]) {
    for (const x of [15.36, 16.33]) {
      box(frame, [.108, 5.32, .108], [x, 2.75, z]);
      box(edge, [.24, .09, .22], [x, .14, z]);
    }
    box(frame, [1.25, .11, .22], [15.845, 5.00, z]);
    box(frame, [1.25, .085, .18], [15.845, 5.54, z]);
  }
  for (const z of [3.55, 1.15, -1.28]) {
    if (z < 2) rod(edge, [15.72, 5.5, z - .036], [15.72, 5.5, z + .036], .144);
    rod(edge, [16.09, 5.19, z - .036], [16.09, 5.19, z + .036], .144);
  }
  box(frame, [1.16, 2.04, .74], [13.9, 1.13, -2.98]);
  box(edge, [1.04, 1.82, .053], [13.9, 1.16, -2.581]);
  sign(["Exchange plant", "Isolated courtyard loop"], 13.9, 1.33, -2.55, .85, .34, { bg: "#c8d5b8" });
  for (let i = 0; i < 9; i++) box(frame, [.61, .022, .018], [13.9, .46 + i * .048, -2.537]);

  // Under the eaves, warm grazing light makes the narrow service deck legible.
  for (const x of [4.23, 8.57, 12.89]) {
    const light = new Three.PointLight(0xffc189, 24, 5, 2);
    light.position.set(x, 5.34, 5.04);
    parent.add(light);
    box(lampShade, [.95, .047, .081], [x, 5.52, 5.11], 0, false);
  }
  const tagLine = sign(["Warren Court", "Living thermal exchange"], 8.72, 4.88, front + .145, 2.42, .32, {
    bg: "#ced8bd", ink: "#293c31"
  });
  tagLine.material.emissiveIntensity = .29;

  // One batched field of suspended, rising specks inside the visible culture.
  const pointsPerVessel = 33;
  const positions = new Float32Array(cellLocations.length * pointsPerVessel * 3);
  const seeds = Array.from({ length: positions.length / 3 }, (_, i) => {
    const center = cellLocations[Math.floor(i / pointsPerVessel)];
    const angle = random() * Math.PI * 2;
    const distance = .27 * Math.sqrt(random());
    return { x: center.x + Math.sin(angle) * distance, z: center.z + Math.cos(angle) * distance,
      height: center.high - baseY, speed: .06 + random() * .06, offset: random() };
  });
  const particles = new Three.BufferGeometry();
  particles.setAttribute("position", new Three.BufferAttribute(positions, 3).setUsage(Three.DynamicDrawUsage));
  const flecks = new Three.Points(particles, new Three.PointsMaterial({
    color: 0xc6e6b1, size: .015, transparent: true, opacity: .41, depthWrite: false
  }));
  flecks.frustumCulled = false;
  parent.add(flecks);
  let time = 0;
  return dt => {
    time += Math.max(0, Math.min(Number(dt) || 0, .05));
    for (let i = 0; i < seeds.length; i++) {
      const seed = seeds[i];
      positions[3 * i] = seed.x + .016 * Math.sin(time + seed.offset * Math.PI * 2);
      positions[3 * i + 1] = baseY + .021 + ((seed.offset + time * seed.speed) % 1) * seed.height;
      positions[3 * i + 2] = seed.z;
    }
    particles.attributes.position.needsUpdate = true;
    if (flowingCulture) flowingCulture.material.emissiveIntensity = .84 + .017 * Math.sin(time * .55);
  };
}
