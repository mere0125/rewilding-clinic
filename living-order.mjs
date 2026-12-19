import * as T from './prototype/vendor/three.module.js';
import { buildInteriorReflections } from './prototype/atmosphere.js';

const panel = {
  instructions: { x: -.506, y: .112, width: 1.18, height: .895, z: .18, pixels: [920, 698] },
  wake: { x: .674, y: .396, width: .866, height: .333, z: .18, pixels: [760, 292] },
};

function surfaceMap() {
  const layer = document.createElement('canvas');
  layer.width = 512;
  layer.height = 512;
  const ctx = layer.getContext('2d');
  ctx.fillStyle = '#a9ada8';
  ctx.fillRect(0, 0, 512, 512);
  let seed = 7214;
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let i = 0; i < 6900; i++) {
    ctx.fillStyle = rand() < .5 ? `rgba(44,61,58,${.025 + rand() * .22})` : `rgba(236,242,223,${.032 + rand() * .20})`;
    const x = rand() * 512, y = rand() * 512;
    ctx.fillRect(x, y, i % 6 === 0 ? 3 + rand() * 49 : .2 + rand() * 1.5, .45 + rand());
  }
  const texture = new T.CanvasTexture(layer);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createStation() {
  const scene = new T.Scene();
  scene.background = new T.Color('#172521');
  scene.environment = buildInteriorReflections(T);
  scene.environmentIntensity = .57;
  const texture = surfaceMap();
  const mat = (color, roughness = .45, metalness = .2, extra = {}) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, ...extra });
  const wall = mat('#475756', .90, .04, { bumpMap: texture, bumpScale: .014 });
  const rear = mat('#222f31', .79, .34, { bumpMap: texture, bumpScale: .007 });
  const polished = mat('#838f90', .36, .85, { bumpMap: texture, bumpScale: .003 });
  const caseMetal = mat('#667170', .43, .66, { bumpMap: texture, bumpScale: .004 });
  const dark = mat('#192927', .60, .43);
  const seal = mat('#182221', .93, .02);
  const warmMetal = mat('#976e51', .40, .76, { bumpMap: texture, bumpScale: .005 });
  const cableGreen = mat('#547a6d', .37, .14, { bumpMap: texture, bumpScale: .002 });
  const cableCopper = mat('#8f5c45', .44, .19, { bumpMap: texture, bumpScale: .002 });
  const glass = new T.MeshPhysicalMaterial({ color: '#a9c8b2', roughness: .18,
    metalness: .17, clearcoat: .82, clearcoatRoughness: .24, transparent: true, opacity: .25, depthWrite: false });
  const deepGlass = glass.clone();
  deepGlass.color.set('#306253');
  deepGlass.opacity = .42;
  const whiteLamp = mat('#d8e7d6', .72, .03, { emissive: '#90c4a2', emissiveIntensity: .84 });
  const needLamp = mat('#b1d0b0', .32, .17, { emissive: '#7eba9b', emissiveIntensity: .74 });
  const bluePane = mat('#173c3a', .54, .19, { emissive: '#14332b', emissiveIntensity: .38, bumpMap: texture, bumpScale: .002 });
  const copperPane = mat('#352e29', .62, .30, { emissive: '#261812', emissiveIntensity: .31, bumpMap: texture, bumpScale: .001 });
  const lampLine = mat('#ffd8a6', .54, .03, { emissive: '#e8a76b', emissiveIntensity: .93 });

  function add(geometry, material, position, parent = scene) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.castShadow = !material.transparent;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }
  function box(material, dimensions, at, parent) {
    return add(new T.BoxGeometry(...dimensions), material, at, parent);
  }
  function rounded(material, w, h, d, radius, at, parent) {
    const x = -w / 2, y = -h / 2;
    const s = new T.Shape();
    s.moveTo(x + radius, y);
    s.lineTo(x + w - radius, y); s.quadraticCurveTo(x + w, y, x + w, y + radius);
    s.lineTo(x + w, y + h - radius); s.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    s.lineTo(x + radius, y + h); s.quadraticCurveTo(x, y + h, x, y + h - radius);
    s.lineTo(x, y + radius); s.quadraticCurveTo(x, y, x + radius, y);
    const b = Math.min(.009, radius * .32);
    const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSegments: 2, steps: 1,
      bevelSize: b, bevelThickness: b, curveSegments: 5 });
    g.translate(0, 0, -d / 2);
    return add(g, material, at, parent);
  }
  function cylinder(material, rad, length, at, parent, segments = 36) {
    return add(new T.CylinderGeometry(rad, rad, length, segments), material, at, parent);
  }
  function tube(material, points, radius) {
    const curve = new T.CatmullRomCurve3(points.map(point => new T.Vector3(...point)), false, 'centripetal');
    add(new T.TubeGeometry(curve, 76, radius, 14), material, [0, 0, 0]);
    return curve;
  }
  function screw(x, y, z, angle = .4, parent = scene) {
    cylinder(polished, .0076, .0031, [x, y, z], parent, 14).rotation.x = Math.PI / 2;
    box(seal, [.008, .0016, .001], [x, y, z + .002], parent).rotation.z = angle;
  }
  function ring(material, width, height, border, z, parent) {
    const outer = new T.Shape();
    outer.moveTo(0, 0);
    outer.lineTo(0, height);
    outer.lineTo(width, height);
    outer.lineTo(width, 0);
    outer.closePath();
    const inner = new T.Path();
    inner.moveTo(border, border);
    inner.lineTo(width - border, border);
    inner.lineTo(width - border, height - border);
    inner.lineTo(border, height - border);
    inner.closePath();
    outer.holes.push(inner);
    return add(new T.ExtrudeGeometry(outer, {depth:.007, bevelEnabled:true,
      bevelThickness:.002, bevelSize:.002, bevelSegments:2, steps:1}), material, [0,0,z], parent);
  }

  box(wall, [6, 3.3, .12], [0, 0, -.30]);
  for (const x of [-2.26, -1.47, 1.47, 2.26]) {
    box(rear, [.022, 3, .017], [x, 0, -.225]);
    box(caseMetal, [.011, 3, .010], [x+.01, 0, -.215]);
  }
  rounded(seal, 2.45, 1.29, .16, .06, [.053, .10, -.109]);
  rounded(caseMetal, 2.43, 1.27, .212, .057, [.053, .10, -.011]);
  rounded(rear, 2.344, 1.19, .040, .036, [.053, .10, .102]);
  box(dark, [2.34, .022, .038], [.053, .689, .139]);
  box(polished, [2.36, .013, .038], [.053, -.505, .135]);
  for (const x of [-1.091, 1.197]) for (const y of [ -.459, .659]) {
    screw(x, y, .143, x * 2);
  }
  for (const p of Object.values(panel)) {
    rounded(seal, p.width+.041, p.height+.041, .018, .026, [p.x, p.y, .132]);
    rounded(polished, p.width+.021, p.height+.021, .017, .025, [p.x, p.y, .149]);
  }
  rounded(bluePane, panel.instructions.width, panel.instructions.height, .012, .025, [-.506, .112, .168]);
  rounded(copperPane, panel.wake.width, panel.wake.height, .013, .025, [.674, .396, .168]);
  rounded(glass, panel.instructions.width+.004, panel.instructions.height+.004, .004, .026, [-.506, .112, .177]);
  rounded(glass, panel.wake.width+.004, panel.wake.height+.004, .004, .026, [.674, .396, .177]);
  rounded(whiteLamp, .997, .006, .001, .002, [-.507, .517, .181]);
  rounded(lampLine, .687, .006, .001, .002, [.674, .520, .181]);

  // The cover grants service access. Its rotary latch is independent of the
  // two heat circuits, which remain connected throughout the demonstration.
  rounded(seal, .905, .522, .017, .026, [.674, -.085, .135]);
  rounded(dark, .861, .488, .014, .022, [.674, -.085, .153]);
  box(polished, [.854, .021, .029], [.675, -.287, .198]);
  box(polished, [.854, .016, .025], [.675, .097, .197]);

  const sparks = [];
  for (const [i, material] of [cableGreen, cableCopper].entries()) {
    const y = .038 - i * .119, x = .55 + i * .024;
    const route = tube(material, [[.276, y, .190], [.366, y, .223], [x, y, .231], [.751, y - .003, .231],
      [.825, y - .017, .226], [.881, y - .054, .215], [.944, y - .063, .207]], .0127);
    for (const t of [.19, .70, .91]) {
      const p = route.getPointAt(t);
      cylinder(i === 0 ? polished : warmMetal, .024, .026, [p.x, p.y, p.z], scene, 12).quaternion.setFromUnitVectors(
        new T.Vector3(0, 1, 0), route.getTangentAt(t));
    }
    const source = rounded(seal, .048, .054, .042, .009, [.266, y, .181]);
    source.castShadow = false;
    const feed = cylinder(polished, .020, .043, [.271, y, .193], scene, 12);
    feed.rotation.z = Math.PI / 2;
    const materialMount = i === 0 ? polished : warmMetal;
    rounded(caseMetal, .079, .075, .047, .011, [.965, y - .063,.177]);
    const port = cylinder(materialMount, .019, .036, [.950,y - .063,.207], scene, 12);
    port.rotation.z = Math.PI / 2;
    const portSeal = cylinder(seal, .020, .005, [.934,y - .063,.207], scene, 20);
    portSeal.rotation.z = Math.PI / 2;
    const indicator = add(new T.SphereGeometry(.0065, 14, 9), needLamp.clone(), [.31, y, .214]);
    sparks.push(indicator);
    for (let j=0; j<9; j++) box(caseMetal, [.0038, .019, .008], [.36 + j * .026, y - .032, .179]);
  }
  const coverWidth = .883, coverHeight = .478;
  const hingeX = .233, sillY = -.321, hingeZ = .283;
  const door = new T.Group();
  door.position.set(hingeX, sillY, hingeZ);
  scene.add(door);
  const cover = rounded(deepGlass, coverWidth - .025, coverHeight - .025, .006, .013,
    [coverWidth / 2, coverHeight / 2, .009], door);
  cover.renderOrder = 4;
  deepGlass.opacity = .21;
  ring(seal, coverWidth, coverHeight, .017, -.007, door);
  ring(caseMetal, coverWidth, coverHeight, .012, .009, door);
  ring(polished, coverWidth - .01, coverHeight - .01, .0038, .018, door)
    .position.set(.005, .005, .018);
  for (const x of [.033, coverWidth - .027]) {
    for (const y of [.028, coverHeight - .028]) screw(x, y, .025, x + y, door);
  }

  // Two fixed leaves sandwich door-side knuckles around a common vertical pin.
  for (const y of [.082, .386]) {
    rounded(caseMetal, .056, .086, .018, .007, [hingeX - .023, sillY + y, hingeZ - .028]);
    for (const offset of [-.025, .025]) {
      screw(hingeX - .034, sillY + y + offset, hingeZ - .014, 1.5);
      cylinder(warmMetal, .012, .015, [hingeX, sillY + y + offset, hingeZ], scene, 18);
    }
    cylinder(polished, .0077, .080, [hingeX, sillY + y, hingeZ], scene, 24);
    rounded(polished, .046, .048, .008, .005, [.026, y, .012], door);
    cylinder(caseMetal, .0128, .030, [0, y, 0], door, 22);
    for (const offset of [-.041, .041]) {
      cylinder(seal, .012, .004, [hingeX, sillY + y + offset, hingeZ], scene, 24);
    }
  }

  // A cam on the back of the same shaft catches the fixed keeper when closed.
  const lockX = .786, lockY = .139;
  const keeperX = hingeX + lockX + .088, keeperY = sillY + lockY;
  rounded(caseMetal, .044, .073, .025, .005, [keeperX, keeperY, hingeZ - .054]);
  box(polished, [.022, .046, .043], [keeperX + .006, keeperY, hingeZ - .031]);
  screw(keeperX, keeperY + .024, hingeZ - .014, -.62);
  screw(keeperX, keeperY - .024, hingeZ - .014, -.62);
  rounded(caseMetal, .136, .113, .023, .018, [lockX, lockY, .027], door);
  rounded(seal, .114, .093, .012, .015, [lockX, lockY, .041], door);
  const bearing = cylinder(polished, .041, .012, [lockX, lockY, .052], door, 56);
  bearing.rotation.x = Math.PI / 2;
  const dial = new T.Group();
  dial.position.set(lockX, lockY, 0);
  door.add(dial);
  cylinder(caseMetal, .011, .080, [0,0,.016], dial, 28).rotation.x = Math.PI / 2;
  cylinder(warmMetal, .036, .021, [0,0,.065], dial, 48).rotation.x = Math.PI / 2;
  rounded(warmMetal, .105, .018, .021, .008, [0,0,.080], dial).rotation.z = .33;
  rounded(polished, .022, .005, .003, .002, [.032,.010,.093], dial).rotation.z = .33;
  rounded(warmMetal, .084, .019, .009, .005, [.045,0,-.026], dial);
  box(polished, [.013,.020,.006], [.083,0,-.021], dial);
  for (const angle of [0, Math.PI / 4, Math.PI / 2]) {
    const tick = box(polished, [.010,.003,.001], [
      lockX + .050 * Math.cos(angle), lockY - .050 * Math.sin(angle), .050
    ], door);
    tick.rotation.z = -angle;
  }
  for (const x of [.263, 1.088]) for (const y of [-.300, .111]) screw(x, y, .182, .34 + x);

  const bayLight = rounded(lampLine.clone(), .736, .005, .004, .002, [.675, .118, .208]);
  const taskLight = new T.PointLight('#ffe2b3', 0, .84, 1.7);
  taskLight.position.set(.69, .116, .305);
  scene.add(taskLight);
  box(dark, [2.40, .106, .1], [.053, -.582, .017]);
  for (let i = 0; i < 58; i++) {
    rounded(seal, .017, .035, .006, .006, [-1.068 + i * .038, -.577, .072]);
  }

  // Protective metal canopy and practical fixture outside the device.
  box(dark, [3.15, .112, .425], [.045, .862, -.032]);
  box(polished, [3.15, .012, .024], [.045, .807, .175]);
  rounded(lampLine, 2.80, .007, .022, .003, [.045, .798, .122]);
  for (const x of [-1.35, 1.42]) box(caseMetal, [.028, .29, .086], [x, .685, -.135]);
  const ambient = new T.HemisphereLight('#b8d4d2','#26322c', .64);
  const key = new T.DirectionalLight('#ffe0b5', 1.75);
  key.position.set(-2.7, 2.90, 2.8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: .1, far: 9 });
  key.shadow.normalBias = .003;
  const rim = new T.DirectionalLight('#a5d8d3', 1.06);
  rim.position.set(2.6, 1.5, 3.0);
  const practical = new T.PointLight('#ffbe8a', 3.2, 2.2, 2.0);
  practical.position.set(.34,.704,.373);
  scene.add(ambient, key, rim, practical);
  return { scene, animate(seconds) {
    const release = T.MathUtils.smootherstep(seconds, .83, 1.48);
    const opening = T.MathUtils.smootherstep(seconds, 1.65, 3.34);
    dial.rotation.z = -Math.PI / 2 * release;
    door.rotation.y = -Math.PI * .386 * opening;
    bayLight.material.emissiveIntensity = .15 + opening * 1.26;
    taskLight.intensity = opening * .44;
    sparks.forEach((spark, index) => {
      spark.material.emissiveIntensity = .56 + Math.sin(seconds * 1.9 + index * .59) * .12;
    });
  } };
}

function projectAnchor(anchor, camera, width, height) {
  const corners = [[-1,1],[1,1],[1,-1],[-1,-1]].map(([x,y])=>{
    const p = new T.Vector3(anchor.x + x * anchor.width / 2, anchor.y + y * anchor.height / 2, anchor.z);
    p.project(camera);
    return [(p.x + 1) * width / 2, (1 - p.y) * height / 2];
  });
  const [[x0,y0],[x1,y1],[x2,y2],[x3,y3]] = corners;
  const u = x1 - x2, v = x3 - x2, z = x0 - x1 + x2 - x3;
  const p = y1 - y2, q = y3 - y2, r = y0 - y1 + y2 - y3;
  const den = u * q - v * p;
  if (Math.abs(den) < .00001) return;
  const a = (z * q - v * r) / den, b = (u * r - z * p) / den;
  const [w,h] = anchor.pixels;
  return `matrix3d(${[(x1-x0+a*x1)/w,(y1-y0+a*y1)/w,0,a/w,(x3-x0+b*x3)/h,(y3-y0+b*y3)/h,0,b/h,0,0,1,0,x0,y0,0,1].join(',')})`;
}

class CareOrder extends HTMLElement {
  connectedCallback() {
    this.dataset.render = 'loading';
    const slide = this.closest('.living-order');
    const flat = matchMedia('(max-width: 734px), (max-aspect-ratio: 5/4)');
    const steady = matchMedia('(prefers-reduced-motion: reduce)');
    let renderer, station, observer, frame, started, previousWidth, previousHeight;
    const dispose = () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      if (station) {
        const items = new Set([station.scene.environment]);
        station.scene.traverse(object => {
          items.add(object.geometry); items.add(object.shadow?.map);
          items.add(object.material); items.add(object.material?.bumpMap);
        });
        items.forEach(item => item?.dispose());
      }
      renderer?.domElement.remove();
      renderer?.dispose();
      renderer?.forceContextLoss();
      slide.classList.remove('projected-order','order-art-ready');
      this.dispose = undefined;
    };
    this.dispose = dispose;

    frame = requestAnimationFrame(() => {
      if (!this.isConnected) return;
      try {
        renderer = new T.WebGLRenderer({ antialias:true, powerPreference:'low-power' });
        renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.35));
        renderer.outputColorSpace = T.SRGBColorSpace;
        renderer.toneMapping = T.ACESFilmicToneMapping;
        renderer.toneMappingExposure = .99;
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = T.PCFSoftShadowMap;
        renderer.shadowMap.autoUpdate = false;
        this.append(renderer.domElement);
        station = createStation();
        const camera = new T.PerspectiveCamera(35, 1, .04, 15);
        const draw = now => {
          if (!this.isConnected || !this.dispose) return;
          const width = this.clientWidth, height = this.clientHeight;
          if (!width || !height) return;
          if (width !== previousWidth || height !== previousHeight) {
            renderer.setSize(width, height, false);
            renderer.shadowMap.needsUpdate = true;
            previousWidth = width; previousHeight = height;
          }
          started ??= now;
          const seconds = steady.matches ? 0 : (now - started) / 1000;
          const aspect = width / height;
          camera.aspect = aspect;
          const distance = Math.max(2.60, 4.39 / aspect);
          if (flat.matches) {
            camera.position.set(.756,-.041,Math.max(1.91,2.62 / aspect));
            camera.lookAt(.661,-.083,.26);
          } else {
            camera.position.set(.175,.230,distance);
            camera.lookAt(.051,.119,.075);
          }
          camera.updateProjectionMatrix();
          camera.updateMatrixWorld();
          station.animate(seconds);
          if (seconds < 3.45) renderer.shadowMap.needsUpdate = true;
          renderer.render(station.scene,camera);
          if (!flat.matches) {
            for (const [name, anchor] of Object.entries(panel)) {
              const placement = projectAnchor(anchor, camera, width, height);
              if (placement) slide.style.setProperty(`--order-${name}`,placement);
            }
          }
          slide.classList.toggle('projected-order', !flat.matches);
          slide.classList.add('order-art-ready');
          this.dataset.render = 'ready';
          if (!steady.matches && seconds < 4.2) frame=requestAnimationFrame(draw);
        };
        observer = new ResizeObserver(() => {
          cancelAnimationFrame(frame);
          draw(performance.now());
        });
        observer.observe(this);
        renderer.domElement.addEventListener('webglcontextlost', () => {
          if (!this.dispose) return;
          this.dataset.render = 'fallback';
          dispose();
        }, {once:true});
        draw(performance.now());
      } catch (error) {
        this.dataset.render = 'fallback';
        console.debug('The handover station is shown as a static prescription.', error);
        dispose();
      }
    });
  }
  disconnectedCallback() { this.dispose?.(); }
}
if (!customElements.get('clinic-care-order')) customElements.define('clinic-care-order', CareOrder);
