function mix(a, b, amount) {
  return a + (b - a) * amount;
}

function smooth(a, b, value) {
  const t = Math.min(1, Math.max(0, (value - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y);
  const hx = smooth(0, 1, x - i), hy = smooth(0, 1, y - j);
  const sample = (a, b) => {
    const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
    return s - Math.floor(s);
  };
  return mix(mix(sample(i, j), sample(i + 1, j), hx), mix(sample(i, j + 1), sample(i + 1, j + 1), hx), hy);
}

function cloudNoise(x, y) {
  return noise(x, y) * 0.55 + noise(x * 2.03 + 18, y * 2.03) * 0.26
    + noise(x * 4.1, y * 4.1 + 26) * 0.13 + noise(x * 8.3 + 6, y * 8.3) * 0.06;
}

export function buildStreetSky(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const context = canvas.getContext('2d');
  const sky = context.createImageData(canvas.width, canvas.height);
  const horizon = [122, 151, 157], upperSky = [29, 48, 69];
  const sunDirection = new THREE.Vector3(-0.76, 0.15, -0.63).normalize();
  for (let row = 0; row < canvas.height; row += 1) {
    const elevation = Math.cos((row + 0.5) / canvas.height * Math.PI);
    const radius = Math.sqrt(1 - elevation * elevation);
    const high = smooth(-0.02, 0.75, elevation);
    const ground = smooth(-0.016, -0.34, elevation);
    for (let column = 0; column < canvas.width; column += 1) {
      const azimuth = ((column + 0.5) / canvas.width - 0.5) * 2 * Math.PI;
      const x = Math.cos(azimuth) * radius, z = Math.sin(azimuth) * radius;
      const glow = Math.pow(Math.max(0, x * sunDirection.x + elevation * sunDirection.y + z * sunDirection.z), 5);
      const atmosphericGlow = glow * (1 - high) * (1 - ground);
      const cloudDepth = 1 / (0.115 + Math.max(elevation, 0));
      const u = x * cloudDepth + 43, v = z * cloudDepth + 79;
      const billow = cloudNoise(u * 1.25, v * 1.7);
      const cover = smooth(0.38, 0.68, billow) * smooth(0.01, 0.18, elevation);
      const cloudLight = Math.max(0, billow - cloudNoise(u * 1.25 - .20, v * 1.7 - .16));
      const i = (row * canvas.width + column) * 4;
      for (let c = 0; c < 3; c += 1) {
        const clear = mix(horizon[c], upperSky[c], high) + [63, 33, 11][c] * atmosphericGlow;
        const cloud = clear * .65 + cloudLight * (124 + glow * 130);
        sky.data[i + c] = mix(mix(clear, cloud, cover), [32, 42, 44][c], ground);
      }
      sky.data[i + 3] = 255;
    }
  }
  context.putImageData(sky, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}

export function buildInteriorReflections(THREE) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const context = canvas.getContext('2d');
  const vertical = context.createLinearGradient(0, 0, 0, 256);
  vertical.addColorStop(0, '#414e56');
  vertical.addColorStop(.43, '#899897');
  vertical.addColorStop(.66, '#343c3d');
  vertical.addColorStop(1, '#1a2326');
  context.fillStyle = vertical;
  context.fillRect(0, 0, 512, 256);
  for (const [x, y, w, h, color] of [
    [43, 58, 50, 83, '#c6ddeb'], [99, 58, 53, 83, '#b9cfd4'],
    [207, 96, 102, 12, '#fed6a4'], [380, 88, 38, 73, '#a5c6cd'],
    [434, 74, 32, 80, '#dbe5de']
  ]) {
    context.fillStyle = color;
    context.fillRect(x, y, w, h);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.mapping = THREE.EquirectangularReflectionMapping;
  return texture;
}
