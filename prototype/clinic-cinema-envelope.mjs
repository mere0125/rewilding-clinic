import { sourceSlides } from '../source-slides.mjs';

const glazingLine = 6.165;
const entryPier = 1.307;

export function installClinicEnvelope(THREE, scene, parent) {
  const envelope = new THREE.Group();
  envelope.name = 'Glazed envelope, entry pier and gallery connections';
  parent.add(envelope);

  const metal = (color, roughness, metalness) =>
    new THREE.MeshStandardMaterial({color, roughness, metalness});
  const iron = metal(0x2a3835,.43,.60);
  const zinc = metal(0x8a9f96,.48,.55);
  const bronze = metal(0x997953,.43,.70);
  const flashing = metal(0x54675e,.37,.68);
  const cork = metal(0x484537,.76,.07);
  const pale = metal(0xdccdb0,.59,.12);
  const terracotta = metal(0x785647,.73,.12);
  const solder = metal(0xc28d5c,.42,.61);
  const verdigris = metal(0x47776a,.38,.61);
  const diffuser = new THREE.MeshStandardMaterial({
    color:0xe8cd98, emissive:0xffd6a1, emissiveIntensity:1.54, roughness:.52,
  });
  const boxUnit = new THREE.BoxGeometry(1,1,1);
  const round = new THREE.CylinderGeometry(1,1,1,12);
  const hex = new THREE.CylinderGeometry(1,1,1,6);
  const up = new THREE.Vector3(0,1,0);

  function solid(geometry, material, position, scale, rotation = 0) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(...position);
    mesh.scale.set(...scale);
    mesh.rotation.y = rotation;
    mesh.receiveShadow = true;
    envelope.add(mesh);
    return mesh;
  }

  function box(material, size, position) {
    return solid(boxUnit,material,position,size);
  }

  function rod(material, from, to, radius, geometry = round) {
    const start = new THREE.Vector3(...from);
    const toward = new THREE.Vector3(...to).sub(start);
    const length = toward.length();
    const mesh = solid(geometry,material,start.addScaledVector(toward,.5).toArray(),[radius,length,radius]);
    mesh.quaternion.setFromUnitVectors(up,toward.normalize());
    return mesh;
  }

  const pierZ = 7.076;
  const pierFront = 7.292;
  // The enamel directory is fastened through a limestone weather screen that
  // carries the western end of the canopy. The walk-through path stays clear.
  box(terracotta,[1.305,3.30,.385],[entryPier,1.68,pierZ]).castShadow = true;
  box(pale,[1.35,.223,.433],[entryPier,.142,pierZ]);
  box(flashing,[1.38,.080,.455],[entryPier,3.31,pierZ]);
  for (let i = 0; i < 5; i++) {
    box(cork,[1.308,.013,.396],[entryPier,.43+i*.57,pierZ]);
  }
  for (const x of [entryPier - .585,entryPier + .585]) {
    rod(bronze,[x,.304,pierFront],[x,3.29,pierFront],.018);
    rod(iron,[x,.34,pierZ+.145],[x,3.27,pierZ+.145],.026);
  }
  const plaque = document.createElement('canvas');
  plaque.width = 1536;
  plaque.height = 1512;
  const ink = plaque.getContext('2d');
  const finish = ink.createLinearGradient(0, 0, plaque.width, plaque.height);
  finish.addColorStop(0,'#30463e');
  finish.addColorStop(.6,'#202f29');
  finish.addColorStop(1,'#182823');
  ink.fillStyle = finish;
  ink.fillRect(0,0,plaque.width,plaque.height);
  const [header,subtitle,credit] = sourceSlides['01'].lines;
  function print(copy, size, family, initialY, leading, color) {
    const lines = copy.split('\n');
    ink.font = `${size}px ${family}`;
    const widest = Math.max(...lines.map(line => ink.measureText(line).width));
    ink.font = `${Math.floor(size * Math.min(1,1320 / widest))}px ${family}`;
    ink.fillStyle = color;
    lines.forEach((line,i) => ink.fillText(line,100,initialY+i*leading));
  }
  print(header,262,'Baskerville, Georgia, serif',291,226,'#f5eedb');
  print(subtitle,95,'Helvetica Neue, Arial, sans-serif',970,115,'#eee9d3');
  print(credit,91,'Helvetica Neue, Arial, sans-serif',1260,112,'#d1d9c5');
  const type = new THREE.CanvasTexture(plaque);
  type.colorSpace = THREE.SRGBColorSpace;
  type.anisotropy = 8;
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1.267, 1.265),
    new THREE.MeshBasicMaterial({map:type,toneMapped:false}));
  plane.name = 'Title set into the entrance wayfinding pier';
  plane.position.set(entryPier,1.938,pierFront+.031);
  envelope.add(plane);
  box(iron,[1.302,1.301,.050],[entryPier,1.938,pierFront+.001]);
  for (const dx of [-.61,.61]) {
    for (const y of [1.333,2.545]) {
      rod(zinc,[entryPier+dx,y,pierFront+.033],[entryPier+dx,y,pierFront+.048],.013,hex);
    }
  }

  // The lit head is recessed under the existing canopy. Each carriage has
  // two connections to the slab, with a separate drainage channel above.
  box(flashing,[6.975,.146,.144],[4.716,3.382,7.292]);
  box(bronze,[6.98,.032,.082],[4.716,3.304,7.294]);
  box(iron,[6.94,.061,.082],[4.716,3.252,7.265]);
  box(flashing,[6.98,.033,.258],[4.716,3.45,7.275]);
  for (let i = 0; i < 7; i++) {
    const x = 1.75+i*.90;
    box(iron,[.058,.090,1.08],[x,3.303,6.679]);
    box(zinc,[.142,.047,.105],[x,3.303,6.224]);
    box(diffuser,[.68,.021,.076],[x,3.246,7.203]);
    for (const z of [6.24,7.22]) rod(zinc,[x,3.265,z],[x,3.285,z],.025,hex);
  }
  const drainX = entryPier - .67;
  rod(flashing,[drainX,3.442,7.294],[drainX,.38,7.236],.044);
  for (const y of [.68,1.625,2.71]) {
    rod(iron,[drainX,y,7.260],[entryPier-.594,y,7.260],.025);
  }
  const vestibuleLight = new THREE.PointLight(0xffd3a0,13,4.05,2);
  vestibuleLight.position.set(4.12,3.163,7.08);
  scene.add(vestibuleLight);

  // Two fittings bridge the actual riser and existing distribution rails.
  // Endpoints share coordinates with the front riser and the gallery pipes.
  for (const [material,points] of [
    [solder,[[8.36,5.20,5.32],[8.365,5.20,4.86],[8.35,5.36,4.40],
      [8.34,7.48,3.24],[8.34,7.72,2.84],[8.34,7.78,2.59]]],
    [verdigris,[[8.73,5.20,5.32],[8.73,5.142,5.32],[8.73,5.072,5.30]]],
  ]) {
    const curve = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    envelope.add(new THREE.Mesh(new THREE.TubeGeometry(curve,48,.046,10),material));
  }
  for (const [x,y,z] of [[8.359,4.53,6.24],[8.729,4.53,6.24],[8.35,5.18,5.31],[8.73,5.14,5.31]]) {
    box(iron,[.28,.21,.122],[x,y,z-.052]);
    for (const ax of [-.095,.095]) {
      for (const ay of [-.07,.07]) rod(bronze,[x+ax,y+ay,z+.008],[x+ax,y+ay,z+.027],.019,hex);
    }
    rod(zinc,[x,y-.044,z],[x,y+.044,z],.065);
  }

  const glazing = createFacadeReflection(THREE,parent);
  return {glazing, entryPlaque:plane};
}

function createFacadeReflection(THREE, parent) {
  const wallZ = glazingLine + .019;
  // A distant elevation is sufficient at the glass' modest fresnel level.
  // Project it along the reflected view ray so drag still produces parallax.
  const elevation = document.createElement('canvas');
  elevation.width = 512;
  elevation.height = 256;
  const brush = elevation.getContext('2d');
  const sky = brush.createLinearGradient(0,0,0,256);
  sky.addColorStop(0,'#344a55');
  sky.addColorStop(.72,'#667778');
  sky.addColorStop(1,'#505f60');
  brush.fillStyle = sky;
  brush.fillRect(0,0,512,256);
  const blocks = [
    [0,120,68,'#625c53'],[65,97,62,'#39464b'],[126,127,82,'#5b4b47'],
    [208,91,67,'#424b48'],[275,119,67,'#655347'],[342,106,76,'#434b4a'],
    [418,81,48,'#554940'],[465,114,47,'#465052'],
  ];
  for (const [block,[x,y,wide,color]] of blocks.entries()) {
    brush.fillStyle = color;
    brush.fillRect(x,y,wide,248-y);
    brush.fillStyle = '#797a68';
    brush.fillRect(x,y-1,wide,3);
    for (let row = 0;  y+row*21+19 < 241; row++) {
      for (let col = 0; col < Math.floor((wide-11)/15); col++) {
        const west = x+8+col*15;
        const high = y+7+row*21;
        brush.fillStyle = (row*7+col*3+block)%11 < 2 ? '#b59a73' : '#33474e';
        brush.fillRect(west,high,7,12);
        brush.fillStyle = '#8d8877';
        brush.fillRect(west-1,high+12,9,1.5);
      }
    }
  }
  brush.fillStyle = '#4b5755';
  brush.fillRect(0,247,512,9);
  const streetMap = new THREE.CanvasTexture(elevation);
  streetMap.colorSpace = THREE.SRGBColorSpace;
  streetMap.wrapS = THREE.RepeatWrapping;
  const glaze = new THREE.ShaderMaterial({
    transparent:true,
    depthWrite:false,
    uniforms:{reflectedStreet:{value:streetMap}},
    vertexShader:`
      varying vec3 worldPosition;
      void main() {
        vec4 world = modelMatrix * vec4(position,1.);
        worldPosition = world.xyz;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader:`
      varying vec3 worldPosition;
      uniform sampler2D reflectedStreet;
      void main() {
        vec3 direction = normalize(cameraPosition - worldPosition);
        vec2 travel = -direction.xy * (12. / max(.20,direction.z));
        vec2 onStreet = worldPosition.xy + travel;
        vec2 uv = vec2(onStreet.x / 53. + .27,clamp(onStreet.y / 22. + .035,.005,.995));
        float fresnel = pow(1.-clamp(direction.z,0.,1.),2.75);
        vec3 reflected = texture2D(reflectedStreet,uv).rgb;
        float opacity = .15 + .37 * fresnel;
        gl_FragColor = vec4(reflected * vec3(.81,.96,.90),opacity);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });
  const surface = new THREE.Group();
  surface.name = 'Reflected street in the fixed insulating glass';
  const pane = (x,y,width,height) => {
    const leaf = new THREE.Mesh(new THREE.PlaneGeometry(width,height),glaze);
    leaf.position.set(x,y,wallZ);
    leaf.renderOrder = 6;
    surface.add(leaf);
  };
  // The door never acquires a fixed reflection plane across its moving leaves.
  pane(1.93,2.29,.23,3.86);
  pane(3.12,3.599,2.08,1.25);
  for (let x = 4.195; x < 15.22; x += 1.11) {
    const right = Math.min(15.24,x+1.11);
    pane((x+right)/2,2.29,right-x-.039,3.86);
  }
  parent.add(surface);
  return surface;
}
