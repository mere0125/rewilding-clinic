import * as THREE from './prototype/vendor/three.module.js';
import { buildNeighborhood } from './prototype/neighborhood.js?v=15';
import { buildRoom } from './prototype/room.js?v=11';
import { buildInteriorReflections, buildStreetSky } from './prototype/atmosphere.js';
import { projectDiary, roomNotebook } from './tabletop-diary.mjs';
import { addCinemaExterior } from './prototype/clinic-cinema-exterior.mjs?v=3';
import { addCinemaReception } from './prototype/clinic-cinema-reception.mjs?v=7';
import { installClinicEnvelope } from './prototype/clinic-cinema-envelope.mjs?v=3';

const modelBase = /^https?:$/.test(location.protocol) ? new URL('./prototype/', location.href) : null;
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
const smooth = (low,high,t) => THREE.MathUtils.smoothstep(t,low,high);
const vector = values => new THREE.Vector3(...values);

const streetEye = [1.22,2.0,12.5];
const streetLook = vector([6.2,3.58,5.2]);
const sillEye = vector([3.12,1.94,8.40]);
const receptionNorth = vector([.311,.034,-1]);
const levelUp = vector([0,1,0]);
const receptionOrientation = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().lookAt(vector([0,0,0]),receptionNorth,levelUp)
);
const arrivalDuration = 4050;
const roomWindow = { position:[1.43,1.55,1.10], target:[-.39,1.27,-2.03], fov:47 };
const roomDesk = { position:[-.398,1.337,-1.168], target:[-.377,.8585,-1.276], fov:53 };
const roomApproach = new THREE.CatmullRomCurve3([
  roomWindow.position,[.962,1.58,.18],[.26,1.54,-.61],roomDesk.position
].map(vector),false,'centripetal');

let renderer, camera, street, home, active;
let raf = 0;
let sceneResize;

function makeRenderer() {
  renderer = new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.setAttribute('aria-hidden','true');
  renderer.domElement.className = 'visit-canvas';
  renderer.domElement.addEventListener('webglcontextlost', () => {
    active?.layer.classList.remove('visit-ready');
    active?.view.classList.remove('visit-travel');
    active?.view.classList.remove('desk-projected');
    cancelAnimationFrame(raf);
  });
  camera = new THREE.PerspectiveCamera(50, 1, .032, 230);
}

function streetScene() {
  const loadingManager = new THREE.LoadingManager();
  loadingManager.onLoad = () => {
    if (!active?.settled || !active.view.matches('.at-01,.at-02')) return;
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(active.repaint);
  };
  const model = buildNeighborhood(THREE,{walkThrough:true,assetRoot:modelBase,loadingManager});
  const scene = new THREE.Scene();
  scene.background = buildStreetSky(THREE);
  scene.environment = scene.background;
  scene.backgroundIntensity = .57;
  scene.environmentIntensity = .41;
  scene.fog = new THREE.FogExp2(0x52677b,.013);
  const key = new THREE.DirectionalLight(0xc6d1df,.94);
  key.position.set(-14,19,12);
  key.target.position.set(4,1,5);
  key.castShadow = true;
  key.shadow.mapSize.set(1536,1536);
  Object.assign(key.shadow.camera,{left:-17,right:17,top:16,bottom:-15,near:1,far:62});
  key.shadow.normalBias = .035;
  const fill = new THREE.DirectionalLight(0xa3d1df,.32);
  fill.position.set(15,10,-9);
  const awning = new THREE.SpotLight(0xffd3a0,28,10,.65,.79,1.82);
  awning.position.set(3.2,3.57,6.96);
  awning.target.position.set(3.55,.02,8.3);
  const verticalGlass = new THREE.PointLight(0xa9e9c7,12,7,1.95);
  verticalGlass.position.set(7.32,2.13,5.64);
  scene.add(model.root, new THREE.HemisphereLight(0xa7c8e2,0x5a5149,.72),
    key,key.target,fill,awning,awning.target,verticalGlass);
  const circulate = addCinemaExterior(THREE,scene,model.root);
  const {glazing,entryPlaque} = installClinicEnvelope(THREE,scene,model.root);
  return {scene, model, circulate, glazing, entryPlaque};
}

function homeScene() {
  const model = buildRoom(THREE,{assetRoot:modelBase,deskDiary:true});
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x566c7a);
  scene.environment = buildInteriorReflections(THREE);
  scene.environmentIntensity = .37;
  const notebook = roomNotebook(THREE);
  model.root.add(notebook);
  scene.add(model.root,new THREE.HemisphereLight(0xcbdad7,0x7d6050,.32));
  model.update({phase:'visit',weather:'cloud',booking:'waitlist',hour:11.13},0);
  return { scene, model, notebook };
}

function takeLens(maxWidth, width, height) {
  renderer.setPixelRatio(Math.min(2, maxWidth/width, devicePixelRatio || 1));
  renderer.setSize(width,height,false);
  camera.aspect = width/height;
}

function aimStreet(t, reception, orbit, fromPavement) {
  const exteriorFov = 61 + Math.max(0,1.71-camera.aspect) * 20;
  if (reception) {
    const approach = THREE.MathUtils.smootherstep(t,0,.45);
    const passage = THREE.MathUtils.smootherstep(t,.66,1);
    const frame = THREE.MathUtils.smootherstep(t,0,.32);
    camera.position.copy(fromPavement?.eye ?? sillEye).lerp(sillEye,approach);
    camera.position.z -= 3.09 * passage;
    camera.quaternion.copy(fromPavement?.heading ?? receptionOrientation)
      .slerp(receptionOrientation,frame);
    camera.fov = mix(fromPavement?.fov ?? exteriorFov,exteriorFov-3,frame);
  } else {
    const [x,y,z] = streetEye;
    const yaw = orbit?.yaw ?? 0;
    const pitch = orbit?.pitch ?? 0;
    const dx = x - streetLook.x;
    const dz = z - streetLook.z;
    camera.position.set(streetLook.x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
      y + pitch * 10, streetLook.z + dz * Math.cos(yaw) - dx * Math.sin(yaw));
    camera.fov = exteriorFov;
    camera.lookAt(streetLook);
  }
  street.model.update({camera:'street',weather:'sun',doorOpen:reception ? clamp((t-.386)/.247,0,1) : 0},.016);
  street.circulate(t * arrivalDuration / 1000);
  renderer.toneMappingExposure = reception ? 1.08 : 1.13;
}

function readablePlaque(layer, plaque, viewportWidth) {
  const low = plaque.localToWorld(new THREE.Vector3(-.633,-.631,0)).project(camera);
  const high = plaque.localToWorld(new THREE.Vector3(.633,.631,0)).project(camera);
  const contained = low.x > -.99 && low.y > -.98 && high.x < .99 && high.y < .98;
  layer.classList.toggle('objects-include-title', contained && (high.x-low.x)*viewportWidth*.5 > 100);
}

function allowStreetLook(layer, view, frame) {
  const orbit = {yaw:0,pitch:0,moving:false};
  let pointer;
  layer.dataset.orbit = '';
  function redraw() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(frame);
  }
  layer.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || active?.view !== view || !layer.classList.contains('visit-ready')) return;
    pointer = {id:event.pointerId,x:event.clientX,y:event.clientY};
    orbit.moving = true;
    layer.dataset.dragging = '';
    layer.setPointerCapture(event.pointerId);
  });
  layer.addEventListener('pointermove', event => {
    if (pointer?.id !== event.pointerId || active?.view !== view) return;
    orbit.yaw = clamp(orbit.yaw - (event.clientX-pointer.x)/layer.clientWidth*.72,-.19,.19);
    orbit.pitch = clamp(orbit.pitch + (event.clientY-pointer.y)/layer.clientHeight*.35,-.078,.105);
    pointer.x = event.clientX;
    pointer.y = event.clientY;
    redraw();
  });
  const settle = event => {
    if (pointer?.id !== event.pointerId) return;
    pointer = undefined;
    orbit.moving = false;
    delete layer.dataset.dragging;
    if (active?.view === view) redraw();
  };
  for (const name of ['pointerup','pointercancel','lostpointercapture']) layer.addEventListener(name,settle);
  layer.addEventListener('dblclick', () => {
    if (active?.view !== view) return;
    orbit.yaw = orbit.pitch = 0;
    redraw();
  });
  return orbit;
}

function aimHome(t) {
  camera.position.copy(roomApproach.getPointAt(t));
  const deskAngle = THREE.MathUtils.degToRad(roomDesk.fov / 2);
  const fit = Math.max(1,1.525/camera.aspect);
  const deskFov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(deskAngle) * fit));
  camera.fov = mix(roomWindow.fov,deskFov,t);
  camera.lookAt(vector(roomWindow.target).lerp(vector(roomDesk.target),smooth(.12,1,t)));
  renderer.toneMappingExposure = 1.12;
}

function layerFor(view) {
  if (view.matches('.at-01')) return view.querySelector('.entrance-view');
  if (view.matches('.at-02')) return view.querySelector('.street-image');
  if (view.matches('.at-07')) return view.querySelector('.room-print .photograph');
  if (view.matches('.at-08')) return view.querySelector('.diary-room');
  return null;
}

export function showVisitRoom(view, previousId) {
  cancelAnimationFrame(raf);
  sceneResize?.disconnect();
  const layer = layerFor(view);
  if (!layer) return;
  const isStreet = view.matches('.at-01,.at-02');
  const isReception = view.matches('.at-02');
  const isDiary = view.matches('.at-08');
  const fromStreet = isReception && previousId === '01' && active?.view.matches('.at-01')
    && active.layer.classList.contains('visit-ready');
  const startingView = fromStreet ? {eye:camera.position.clone(),heading:camera.quaternion.clone(),fov:camera.fov} : null;
  const transition = fromStreet || isDiary && previousId === '07';
  try {
    if (!renderer) makeRenderer();
    const model = isStreet ? (street ??= streetScene()) : (home ??= homeScene());
    if (isReception && !model.reception) {
      model.reception = addCinemaReception(THREE,model.scene,model.model.root);
    }
    layer.classList.add('visit-layer');
    layer.append(renderer.domElement);
    const duration = isReception ? arrivalDuration : 1490;
    let start;
    active = {view, layer, repaint:frame, settled:false};
    const orbit = view.matches('.at-01') ? allowStreetLook(layer,view,frame) : null;
    function frame(now) {
      if (!view.isConnected || view.inert) return;
      const width = layer.clientWidth, height = layer.clientHeight;
      if (!width || !height) {
        raf = requestAnimationFrame(frame);
        return;
      }
      const elapsed = start === undefined ? 0 : clamp((now-start)/duration,0,1);
      const moving = transition && elapsed < 1;
      const manipulating = moving || orbit?.moving;
      const resolution = isReception ? 1490 : isStreet ? (manipulating ? 1152 : 2140) : 1460;
      if (active.width !== width || active.height !== height || active.resolution !== resolution) {
        takeLens(resolution,width,height);
        Object.assign(active,{width,height,resolution});
      }
      const progress = transition ? smooth(0,1,elapsed) : Number(isReception || isDiary);
      if (isStreet) aimStreet(transition ? elapsed : progress, isReception, orbit, startingView);
      else aimHome(progress);
      camera.updateProjectionMatrix();
      renderer.shadowMap.autoUpdate = !isReception && (!isStreet || !manipulating);
      if (isReception && start === undefined) renderer.shadowMap.needsUpdate = true;
      if (isStreet) model.glazing.visible = camera.position.z > 6.18;
      renderer.render(model.scene,camera);
      if (isStreet && !isReception) readablePlaque(layer,model.entryPlaque,width);
      start ??= performance.now();
      active.settled = !moving;
      layer.classList.add('visit-ready');
      if (isDiary) {
        const canProject = width >= 744 && height >= 480 && width / height >= 1.25;
        view.classList.toggle('desk-projected',canProject);
        if (canProject) projectDiary(THREE,model.notebook,camera,view,width,height);
      }
      if (transition) {
        const revealStart = isReception ? .88 : .59;
        view.style.setProperty('--record-reveal',String(smooth(revealStart,.99,elapsed)));
        view.classList.add('visit-travel');
      }
      if (transition && elapsed<1) raf = requestAnimationFrame(frame);
      else view.classList.remove('visit-travel');
    }
    frame(performance.now());
    if (typeof ResizeObserver !== 'undefined') {
      sceneResize = new ResizeObserver(() => {
        if (!view.isConnected || view.inert || (active.width === layer.clientWidth && active.height === layer.clientHeight)) return;
        cancelAnimationFrame(raf);
        frame(performance.now());
      });
      sceneResize.observe(layer);
    }
  } catch (error) {
    layer?.classList.remove('visit-ready');
    view.classList.remove('visit-travel');
    view.classList.remove('desk-projected');
    // A still already occupies each frame if a GPU context cannot be created.
    console.warn('Room view falls back to the project still.',error);
  }
}
