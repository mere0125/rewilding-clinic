import * as THREE from './prototype/vendor/three.module.js';
import { buildClinic } from './prototype/clinic.js';
import { buildInteriorReflections } from './prototype/atmosphere.js';
import { PRESETS, visitAt } from './prototype/model.js';

function disposeModel(model) {
  const resources = new Set();
  model.traverse(object => {
    if (object.geometry) resources.add(object.geometry);
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material) continue;
      resources.add(material);
      for (const value of Object.values(material)) {
        if (value?.isTexture) resources.add(value);
      }
    }
  });
  for (const resource of resources) resource.dispose();
}

function markCircuits(model) {
  const colors = {
    Shoulder: 0xa6e6cb,
    Back: 0xffbf85,
  };
  const circuits = [];
  model.traverse(pipe => {
    const color = colors[pipe.userData.panel];
    const path = pipe.geometry?.parameters?.path;
    if (color && path) {
      const trace = new THREE.Group();
      trace.add(new THREE.Mesh(new THREE.TubeGeometry(path, 96, .016, 10),
        new THREE.MeshBasicMaterial({ color, toneMapped: false })));
      const reflection = new THREE.Mesh(new THREE.TubeGeometry(path, 96, .032, 10),
        new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .16,
          depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
      trace.add(reflection);
      circuits.push({ pipe, trace });
    }
  });
  for (const { pipe, trace } of circuits) pipe.add(trace);
  return circuits;
}

export async function createVisitFrames() {
  const width = 1400;
  const height = 840;
  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  let clinic;
  let reflections;
  try {
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.19;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    clinic = buildClinic(THREE);
    const circuits = markCircuits(clinic.root);
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x344a4d);
    reflections = buildInteriorReflections(THREE);
    scene.environment = reflections;
    scene.environmentIntensity = .40;
    scene.add(clinic.root);

    const ambient = new THREE.HemisphereLight(0xc0dbd8, 0x5c4f42, .38);
    const key = new THREE.DirectionalLight(0xffe0bc, .72);
    key.position.set(-9, 13.5, 7);
    key.target.position.set(0, .8, 0);
    key.castShadow = true;
    key.shadow.mapSize.set(1536, 1536);
    Object.assign(key.shadow.camera, { left:-9, right:9, top:9, bottom:-9, near:1, far:60 });
    key.shadow.normalBias = .018;
    const fill = new THREE.DirectionalLight(0xa1d2da, .44);
    fill.position.set(19, 9, -16);
    scene.add(ambient, key, key.target, fill);

    const view = clinic.views.exchange;
    const camera = new THREE.PerspectiveCamera(view.fov, width / height, .045, 320);
    camera.position.set(...view.position);
    camera.lookAt(...view.target);

    const handover = [];
    for (const weather of ['sun', 'cloud']) {
      // Both exposures use the same clock, geometry, camera and two circuit loads.
      const care = visitAt(PRESETS.handover, weather);
      clinic.update({ ...care, camera: 'exchange', mode: 'exchange' });
      for (const { pipe, trace } of circuits) trace.visible = pipe.userData.active;
      key.intensity = weather === 'sun' ? .72 : .39;
      renderer.render(scene, camera);
      handover.push(renderer.domElement.toDataURL('image/webp', .9));
      await new Promise(resolve => requestAnimationFrame(resolve));
    }

    // Thursday at 9 pm. Both lines still lead to the tank. The bed lamp and
    // bay fittings illuminate the front; a cooler, low fill reaches the windows.
    const nightView = clinic.views.hero;
    camera.fov = nightView.fov;
    camera.position.set(...nightView.position);
    camera.lookAt(...nightView.target);
    camera.updateProjectionMatrix();
    clinic.update({ ...visitAt(12), camera: 'hero', mode: 'exchange' });
    for (const { trace } of circuits) trace.visible = false;
    scene.background.set(0x102129);
    scene.environmentIntensity = .22;
    ambient.color.set(0xa6c1da);
    ambient.intensity = .15;
    key.color.set(0xa4c4e5);
    key.intensity = .06;
    fill.intensity = .17;
    renderer.toneMappingExposure = .91;
    clinic.root.traverse(object => {
      if (object.isLight && object.position.x > 2.6) object.intensity *= .30;
    });
    const housing = clinic.root.getObjectByName('Adjacent housing seen through the clinic windows');
    const windowMaterials = new Set();
    housing?.traverse(object => {
      if (object.material?.emissiveIntensity > 0) windowMaterials.add(object.material);
    });
    for (const material of windowMaterials) {
      material.color.multiplyScalar(.46);
      material.emissiveIntensity *= .35;
    }
    renderer.render(scene, camera);
    const firstNight = renderer.domElement.toDataURL('image/webp', .9);
    return { handover, firstNight };
  } finally {
    if (clinic) disposeModel(clinic.root);
    reflections?.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
  }
}
