// Static planar exposure for the damp road in the opening shot. During the
// dolly the material's ordinary lighting carries the pavement.
export function createWetStreetReflection(THREE, renderer, scene) {
  const pavementY = -.062;
  const target = new THREE.WebGLRenderTarget(720, 405, {
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
  });
  const mirror = new THREE.PerspectiveCamera();
  const direction = new THREE.Vector3();
  const mirrorMatrix = new THREE.Matrix4();
  const aboveRoad = [new THREE.Plane(new THREE.Vector3(0,1,0), -pavementY-.018)];

  const material = new THREE.ShaderMaterial({
    depthWrite: false,
    transparent: true,
    uniforms: {
      wetExposure: { value: target.texture },
      wetProjection: { value: mirrorMatrix },
    },
    vertexShader: /* glsl */ `
      varying vec2 road;
      varying vec4 reflected;
      uniform mat4 wetProjection;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        road = world.xz;
        reflected = wetProjection * world;
        gl_Position = projectionMatrix * viewMatrix * world;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 road;
      varying vec4 reflected;
      uniform sampler2D wetExposure;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
      float noise(vec2 p) {
        vec2 cell = floor(p);
        vec2 f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(cell),hash(cell+vec2(1,0)),f.x),
          mix(hash(cell+vec2(0,1)),hash(cell+1.0),f.x),f.y);
      }
      void main() {
        vec2 uv = reflected.xy / reflected.w * 0.5 + 0.5;
        if (reflected.w <= 0.0 || any(lessThan(uv,vec2(0.002))) ||
            any(greaterThan(uv,vec2(0.998)))) discard;
        float puddles = noise(road*vec2(.73,.45))*.7 + noise(road*vec2(3.9,2.2))*.3;
        float coarse = smoothstep(.29,.76,puddles);
        float edge = smoothstep(8.89,9.57,road.y) * (1.0-smoothstep(15.53,15.86,road.y));
        float ripple = noise(road*vec2(14.0,57.0))-.5;
        uv += vec2(ripple*.007, ripple*.0014);
        vec3 capture = texture2D(wetExposure,uv).rgb * .53;
        capture += texture2D(wetExposure,uv+vec2(.0035,0.0)).rgb * .235;
        capture += texture2D(wetExposure,uv-vec2(.0035,0.0)).rgb * .235;
        gl_FragColor = vec4(capture*vec3(.77,.9,.89), edge*coarse*.61);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  });

  const surface = new THREE.Mesh(new THREE.PlaneGeometry(31,6.98), material);
  surface.rotation.x = -Math.PI/2;
  surface.position.set(5,pavementY,12.33);
  surface.renderOrder = 1;
  surface.visible = false;
  scene.add(surface);

  function capture(camera) {
    surface.visible = false;
    mirror.copy(camera, false);
    mirror.position.y = 2*pavementY-camera.position.y;
    camera.getWorldDirection(direction);
    direction.y *= -1;
    mirror.up.set(0,-1,0);
    mirror.lookAt(direction.add(mirror.position));
    mirror.updateMatrixWorld();
    mirrorMatrix.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
    const previousTarget = renderer.getRenderTarget();
    const previousPlanes = renderer.clippingPlanes;
    const refreshShadows = renderer.shadowMap.autoUpdate;
    try {
      renderer.setRenderTarget(target);
      renderer.clippingPlanes = aboveRoad;
      renderer.shadowMap.autoUpdate = false;
      renderer.render(scene,mirror);
      surface.visible = true;
    } finally {
      renderer.shadowMap.autoUpdate = refreshShadows;
      renderer.clippingPlanes = previousPlanes;
      renderer.setRenderTarget(previousTarget);
    }
  }

  return {capture, surface};
}
