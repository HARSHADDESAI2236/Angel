import * as THREE from 'three';

function hash2D(ix: number, iy: number, seed = 1337): number {
  let n = (ix * 374761393 + iy * 668265263 + seed * 1442695041) | 0;
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise2D(x: number, y: number, period: number, seed: number): number {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);

  const x0 = ((xi % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y0 = ((yi % period) + period) % period;
  const y1 = (y0 + 1) % period;

  const a = hash2D(x0, y0, seed);
  const b = hash2D(x1, y0, seed);
  const c = hash2D(x0, y1, seed);
  const d = hash2D(x1, y1, seed);

  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbmPeriodic(
  u: number,
  v: number,
  basePeriod: number,
  octaves: number,
  seed: number
): number {
  let sum = 0;
  let amp = 0.5;
  let freq = basePeriod;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += amp * valueNoise2D(u * freq, v * freq, freq, seed + i * 97);
    norm += amp;
    amp *= 0.52;
    freq *= 2;
  }
  return sum / norm;
}

function heightToNormalCanvas(
  heightData: Float32Array,
  w: number,
  h: number,
  strength: number
): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(w, h);

  const at = (x: number, y: number) => {
    const cx = ((x % w) + w) % w;
    const cy = ((y % h) + h) % h;
    return heightData[cy * w + cx];
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const dx = (at(x - 1, y) - at(x + 1, y)) * strength;
      const dy = (at(x, y - 1) - at(x, y + 1)) * strength;
      const dz = 1.0;
      const inv = 1.0 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      img.data[idx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      img.data[idx + 1] = Math.round((dy * inv * 0.5 + 0.5) * 255);
      img.data[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      img.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

export interface BronzeMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates cool obsidian-charcoal & silvered pewter bronze PBR maps
 * (color, Sobel normal map, roughness) for the 3D angel sculpture.
 */
export function createBronzeMaps(): BronzeMaps {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  const roughCanvas = document.createElement('canvas');
  colorCanvas.width = roughCanvas.width = size;
  colorCanvas.height = roughCanvas.height = size;

  const cCtx = colorCanvas.getContext('2d')!;
  const rCtx = roughCanvas.getContext('2d')!;
  const cImg = cCtx.createImageData(size, size);
  const rImg = rCtx.createImageData(size, size);
  const height = new Float32Array(size * size);

  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pIdx = y * size + x;
      const idx = pIdx * 4;

      const macro = fbmPeriodic(u, v, 4, 4, 17);
      const grain = fbmPeriodic(u, v, 16, 3, 211);
      const pits = fbmPeriodic(u, v, 36, 2, 733);
      const micro = hash2D(x, y, 71) * 0.14;

      const pat = macro * 0.44 + grain * 0.38 + pits * 0.18;
      height[pIdx] = grain * 0.55 + pits * 0.3 + micro * 0.25;

      // Monochrome cool obsidian-charcoal -> silver pewter tone
      const lum = 46 + pat * 64 - micro * 18;
      cImg.data[idx] = Math.min(255, Math.max(0, lum * 0.96));
      cImg.data[idx + 1] = Math.min(255, Math.max(0, lum * 0.99));
      cImg.data[idx + 2] = Math.min(255, Math.max(0, lum * 1.04));
      cImg.data[idx + 3] = 255;

      // Roughness: 0.20 polished crests .. 0.64 oxidized recesses
      const rough = Math.min(
        255,
        Math.max(0, (0.20 + (1.0 - pat) * 0.40 + micro * 0.12) * 255)
      );
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rough;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = heightToNormalCanvas(height, size, size, 3.2);

  const map = new THREE.CanvasTexture(colorCanvas);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(roughCanvas);

  [map, normalMap, roughnessMap].forEach((tex) => {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    tex.needsUpdate = true;
  });
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, normalMap, roughnessMap };
}

export interface FeatherMaps {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/**
 * Generates crisp carved feather barb maps (albedo, normal, roughness)
 * with raised central quill spine and angled feather barbs.
 */
export function createFeatherMaps(): FeatherMaps {
  const w = 256;
  const h = 512;

  const cCan = document.createElement('canvas');
  const rCan = document.createElement('canvas');
  cCan.width = rCan.width = w;
  cCan.height = rCan.height = h;

  const cCtx = cCan.getContext('2d')!;
  const rCtx = rCan.getContext('2d')!;
  const cImg = cCtx.createImageData(w, h);
  const rImg = rCtx.createImageData(w, h);
  const height = new Float32Array(w * h);

  for (let y = 0; y < h; y++) {
    const v = 1.0 - y / (h - 1); // 0 = base, 1 = tip
    for (let x = 0; x < w; x++) {
      const u = x / w - 0.5;
      const absU = Math.abs(u);
      const pIdx = y * w + x;
      const idx = pIdx * 4;

      const barbCoord = v * 96.0 - absU * 48.0;
      const barbWave = 0.5 + 0.5 * Math.sin(barbCoord * Math.PI * 2.0);
      const fineBarb = 0.5 + 0.5 * Math.sin(barbCoord * Math.PI * 6.0);
      const groove = Math.pow(barbWave, 1.35) * 0.56 + fineBarb * 0.22;

      const rachisW = 0.044 * (1.0 - v * 0.72);
      const rachis = Math.max(0, 1.0 - absU / rachisW);

      const hVal = Math.min(1, rachis * 0.95 + groove * 0.65);
      height[pIdx] = hVal;

      const tipTone = 0.85 + v * 0.25;
      const shade = (44 + hVal * 82) * tipTone;
      cImg.data[idx] = Math.min(255, shade * 0.96);
      cImg.data[idx + 1] = Math.min(255, shade * 0.99);
      cImg.data[idx + 2] = Math.min(255, shade * 1.04);
      cImg.data[idx + 3] = 255;

      const rVal = Math.floor((0.22 + (1 - hVal) * 0.44) * 255);
      rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rVal;
      rImg.data[idx + 3] = 255;
    }
  }

  cCtx.putImageData(cImg, 0, 0);
  rCtx.putImageData(rImg, 0, 0);

  const normalCanvas = heightToNormalCanvas(height, w, h, 4.5);

  const map = new THREE.CanvasTexture(cCan);
  const normalMap = new THREE.CanvasTexture(normalCanvas);
  const roughnessMap = new THREE.CanvasTexture(rCan);
  map.colorSpace = THREE.SRGBColorSpace;

  return { map, normalMap, roughnessMap };
}

/**
 * Generates ornate engraved acanthus scroll normal map for the sword collar & ricasso.
 */
export function createSwordOrnamentNormal(): THREE.CanvasTexture {
  const w = 256;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1f1f1f';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = '#f2f2f2';
  ctx.lineCap = 'round';

  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(w / 2, 18);
  ctx.lineTo(w / 2, h - 18);
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const y = 58 + i * 68;
    const spread = 84 - i * 8;
    for (const dir of [-1, 1]) {
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(w / 2, y);
      ctx.bezierCurveTo(
        w / 2 + dir * spread * 0.65,
        y - 26,
        w / 2 + dir * spread,
        y + 12,
        w / 2 + dir * spread * 0.45,
        y + 34
      );
      ctx.stroke();

      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w / 2 + dir * spread * 0.56, y + 10, 11, 0, Math.PI * 1.5);
      ctx.stroke();
    }
  }

  const px = ctx.getImageData(0, 0, w, h).data;
  const height = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) {
    height[i] = px[i * 4] / 255;
  }
  const normalCanvas = heightToNormalCanvas(height, w, h, 4.8);
  const tex = new THREE.CanvasTexture(normalCanvas);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a high-contrast cold-silver studio environment map for PMREMGenerator
 * so 3D bronze musculature, cloth folds, and feathers gleam against deep obsidian shadows.
 */
export function createStudioEnvMap(renderer: THREE.WebGLRenderer): THREE.Texture {
  const w = 512;
  const h = 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  bgGrad.addColorStop(0.0, '#141b28');
  bgGrad.addColorStop(0.45, '#070a12');
  bgGrad.addColorStop(1.0, '#020306');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  const addGlow = (
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    inner: string,
    outer: string
  ) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    g.addColorStop(0, inner);
    g.addColorStop(0.45, outer);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  };

  addGlow(w * 0.5, h * 0.14, 185, 42, 'rgba(246,249,255,0.98)', 'rgba(182,200,232,0.32)');
  addGlow(w * 0.20, h * 0.34, 100, 74, 'rgba(232,240,255,0.92)', 'rgba(130,152,188,0.24)');
  addGlow(w * 0.80, h * 0.36, 95, 68, 'rgba(238,244,255,0.85)', 'rgba(140,152,175,0.20)');
  addGlow(w * 0.5, h * 0.28, 125, 48, 'rgba(255,250,242,0.75)', 'rgba(155,170,200,0.16)');

  const equirect = new THREE.CanvasTexture(canvas);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envRT = pmrem.fromEquirectangular(equirect);
  equirect.dispose();
  pmrem.dispose();

  return envRT.texture;
}

/**
 * Generates two procedural moody storm-cloud backdrop data URLs for the CSS parallax sky plates.
 */
export function createStormSkyPlates(): { skyA: string; skyB: string } {
  const buildPlate = (
    w: number,
    h: number,
    seed: number,
    contrast: number,
    tint: [number, number, number]
  ): string => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    const img = ctx.createImageData(w, h);

    const sampleCloud = (u: number, v: number) => {
      const warpX = fbmPeriodic(u, v, 3, 4, seed);
      const warpY = fbmPeriodic(u + 0.37, v + 0.21, 3, 4, seed + 41);
      const n = fbmPeriodic(
        u + warpX * 0.16,
        v + warpY * 0.14,
        4,
        6,
        seed + 83
      );
      const fine = fbmPeriodic(u, v, 10, 4, seed + 193);
      return Math.max(0, n * 0.72 + fine * 0.28 - 0.16) / 0.84;
    };

    for (let y = 0; y < h; y++) {
      const v = y / h;
      for (let x = 0; x < w; x++) {
        const u = x / w;
        const idx = (y * w + x) * 4;

        const base = sampleCloud(u, v);
        // Directional-lit cumulus rim towards upper-center glow
        const towardsCenterU = (0.5 - u) * 0.012;
        const towardsCenterV = (0.35 - v) * 0.012;
        const litSample = sampleCloud(u + towardsCenterU, v + towardsCenterV);
        const rimHighlight = Math.max(0, base - litSample) * 4.5;

        const cloud = Math.pow(Math.min(1, base + rimHighlight * 0.55), contrast);
        const verticalMask = Math.sin(v * Math.PI) * 0.86 + 0.14;
        const lum = Math.min(1.15, cloud * verticalMask);

        img.data[idx] = Math.min(255, Math.floor(tint[0] * lum));
        img.data[idx + 1] = Math.min(255, Math.floor(tint[1] * lum));
        img.data[idx + 2] = Math.min(255, Math.floor(tint[2] * lum));
        img.data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.9);
  };

  return {
    skyA: buildPlate(1024, 576, 19, 1.25, [86, 102, 132]),
    skyB: buildPlate(896, 504, 91, 1.55, [142, 162, 196]),
  };
}
