// A stationary-shot lens pass. The optical spread uses a small linear-light
// buffer; the recorded scene and all in-world lettering stay at full resolution.
export function createClinicCinemaGrade(THREE, renderer) {
  if (!renderer.extensions.has('EXT_color_buffer_float')) {
    return {
      render: (scene, camera) => renderer.render(scene, camera),
      resize() {},
      dispose() {},
    };
  }

  const targetOptions = {
    type: THREE.HalfFloatType,
    minFilter: THREE.LinearFilter,
    magFilter: THREE.LinearFilter,
    generateMipmaps: false,
    depthBuffer: false,
  };
  const capture = new THREE.WebGLRenderTarget(1, 1, { ...targetOptions, depthBuffer: true });
  capture.depthTexture = new THREE.DepthTexture(1, 1, THREE.UnsignedIntType);
  const highlights = new THREE.WebGLRenderTarget(1, 1, targetOptions);
  const horizontal = new THREE.WebGLRenderTarget(1, 1, targetOptions);
  const spread = new THREE.WebGLRenderTarget(1, 1, targetOptions);
  const size = new THREE.Vector2();
  const view = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const stage = new THREE.Scene();
  const surface = new THREE.PlaneGeometry(2, 2);
  const plane = new THREE.Mesh(surface);
  plane.frustumCulled = false;
  stage.add(plane);

  function pass(uniforms, fragmentShader, toneMapped = false) {
    return new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      toneMapped,
      uniforms,
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader,
    });
  }

  const isolate = pass({
    image: { value: capture.texture },
    pixel: { value: new THREE.Vector2() },
  }, /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D image;
    uniform vec2 pixel;
    void main() {
      vec2 d = pixel * 1.25;
      vec3 color = (
        texture2D(image, vUv + vec2(-d.x, -d.y)).rgb +
        texture2D(image, vUv + vec2(-d.x,  d.y)).rgb +
        texture2D(image, vUv + vec2( d.x, -d.y)).rgb +
        texture2D(image, vUv + vec2( d.x,  d.y)).rgb
      ) * 0.25;
      float peak = max(max(color.r, color.g), color.b);
      float strength = smoothstep(0.80, 1.55, peak);
      gl_FragColor = vec4(min(color, vec3(2.0)) * strength, 1.0);
    }
  `);

  const blur = pass({
    image: { value: highlights.texture },
    stride: { value: new THREE.Vector2() },
  }, /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D image;
    uniform vec2 stride;
    void main() {
      vec3 color = texture2D(image, vUv).rgb * 0.227027;
      color += texture2D(image, vUv + stride * 1.384615).rgb * 0.316216;
      color += texture2D(image, vUv - stride * 1.384615).rgb * 0.316216;
      color += texture2D(image, vUv + stride * 3.230769).rgb * 0.070270;
      color += texture2D(image, vUv - stride * 3.230769).rgb * 0.070270;
      gl_FragColor = vec4(color, 1.0);
    }
  `);

  const finish = pass({
    image: { value: capture.texture },
    light: { value: spread.texture },
    depthFilm: { value: capture.depthTexture },
    pixel: { value: new THREE.Vector2() },
    nearClip: { value: .1 },
    farClip: { value: 100 },
  }, /* glsl */ `
    varying vec2 vUv;
    uniform sampler2D image;
    uniform sampler2D light;
    uniform sampler2D depthFilm;
    uniform vec2 pixel;
    uniform float nearClip;
    uniform float farClip;

    float distanceAt(vec2 uv) {
      float depth = texture2D(depthFilm, uv).r;
      return nearClip * farClip / (farClip - depth * (farClip - nearClip));
    }

    void main() {
      vec3 color = texture2D(image, vUv).rgb;
      float depth = distanceAt(vUv);
      vec2 edge = pixel * 3.0;
      float behind = max(max(distanceAt(vUv + vec2(edge.x, 0.0)),
        distanceAt(vUv - vec2(edge.x, 0.0))), max(distanceAt(vUv + vec2(0.0, edge.y)),
        distanceAt(vUv - vec2(0.0, edge.y))));
      // Reduce spill at a sharply nearer silhouette, such as an enamel sign.
      float occlusion = smoothstep(0.11, 0.85, behind - depth);
      color += texture2D(light, vUv).rgb * (0.115 - occlusion * 0.062);
      color *= mix(vec3(0.971, 1.007, 1.019), vec3(1.009, 1.001, 0.989),
        smoothstep(0.18, 0.75, dot(color, vec3(0.2126, 0.7152, 0.0722))));
      vec2 field = 2.0 * vUv - 1.0;
      color *= 1.0 - 0.09 * smoothstep(0.50, 1.95, dot(field, field));
      gl_FragColor = vec4(color, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      // Fixed grain in the developed image. Pixel-anchored means no crawl.
      float grain = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5;
      gl_FragColor.rgb = clamp(gl_FragColor.rgb + grain * 0.010, 0.0, 1.0);
    }
  `, true);

  function resize(pixelWidth, pixelHeight) {
    const width = Math.max(1, Math.floor(pixelWidth));
    const height = Math.max(1, Math.floor(pixelHeight));
    if (capture.width === width && capture.height === height) return;
    const glowWidth = Math.max(1, Math.min(480, Math.ceil(width / 5)));
    const glowHeight = Math.max(1, Math.round(glowWidth * height / width));
    capture.setSize(width, height);
    highlights.setSize(glowWidth, glowHeight);
    horizontal.setSize(glowWidth, glowHeight);
    spread.setSize(glowWidth, glowHeight);
    isolate.uniforms.pixel.value.set(1 / width, 1 / height);
    finish.uniforms.pixel.value.copy(isolate.uniforms.pixel.value);
  }

  function draw(material, target) {
    plane.material = material;
    renderer.setRenderTarget(target);
    renderer.render(stage, view);
  }

  function render(scene, camera) {
    renderer.getDrawingBufferSize(size);
    resize(size.x, size.y);
    const target = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(capture);
      renderer.render(scene, camera);
      draw(isolate, highlights);
      blur.uniforms.image.value = highlights.texture;
      blur.uniforms.stride.value.set(1 / highlights.width, 0);
      draw(blur, horizontal);
      blur.uniforms.image.value = horizontal.texture;
      blur.uniforms.stride.value.set(0, 1 / horizontal.height);
      draw(blur, spread);
      finish.uniforms.nearClip.value = camera.near;
      finish.uniforms.farClip.value = camera.far;
      draw(finish, target);
    } finally {
      renderer.setRenderTarget(target);
    }
  }

  function dispose() {
    for (const buffer of [capture, highlights, horizontal, spread]) buffer.dispose();
    capture.depthTexture.dispose();
    for (const material of [isolate, blur, finish]) material.dispose();
    surface.dispose();
  }

  return { render, resize, dispose };
}
