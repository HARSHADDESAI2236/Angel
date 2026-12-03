import * as THREE from 'three';

export interface SculptedAsset {
  geometry: THREE.BufferGeometry;
  colorMap: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  alphaMap: THREE.CanvasTexture;
}

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Builds a closed front+back 3D volumetric relief sculpture mesh from the
 * verified RGBA cutout (`angel-statue.png`) and smooth depth map (`angel-depth.png`).
 */
export async function buildSculptedReliefFromAssets(
  rgbaUrl: string,
  depthUrl: string,
  worldWidth: number,
  worldHeight: number
): Promise<SculptedAsset> {
  const [rgbaImg, depthImg] = await Promise.all([
    loadImage(rgbaUrl),
    loadImage(depthUrl),
  ]);

  const w = rgbaImg.naturalWidth;
  const h = rgbaImg.naturalHeight;

  // Color & Alpha canvas at full resolution
  const colorCan = document.createElement('canvas');
  colorCan.width = w;
  colorCan.height = h;
  const colorCtx = colorCan.getContext('2d')!;
  colorCtx.drawImage(rgbaImg, 0, 0, w, h);
  const rgbaData = colorCtx.getImageData(0, 0, w, h).data;

  // Processing resolution for fast normal/roughness generation & geometry sampling
  const pw = 448;
  const ph = Math.round((pw * h) / w);

  const pColorCan = document.createElement('canvas');
  pColorCan.width = pw;
  pColorCan.height = ph;
  const pColorCtx = pColorCan.getContext('2d')!;
  pColorCtx.drawImage(rgbaImg, 0, 0, pw, ph);
  const pRgba = pColorCtx.getImageData(0, 0, pw, ph).data;

  const pDepthCan = document.createElement('canvas');
  pDepthCan.width = pw;
  pDepthCan.height = ph;
  const pDepthCtx = pDepthCan.getContext('2d')!;
  pDepthCtx.drawImage(depthImg, 0, 0, pw, ph);
  const pDepth = pDepthCtx.getImageData(0, 0, pw, ph).data;

  // Extract full-res Alpha texture
  const alphaCan = document.createElement('canvas');
  alphaCan.width = w;
  alphaCan.height = h;
  const alphaCtx = alphaCan.getContext('2d')!;
  const alphaImg = alphaCtx.createImageData(w, h);
  for (let i = 0; i < w * h; i++) {
    const a = rgbaData[i * 4 + 3];
    alphaImg.data[i * 4] = a;
    alphaImg.data[i * 4 + 1] = a;
    alphaImg.data[i * 4 + 2] = a;
    alphaImg.data[i * 4 + 3] = 255;
  }
  alphaCtx.putImageData(alphaImg, 0, 0);

  // Build Sobel Normal Map + Roughness Map from depth + luminance
  const normCan = document.createElement('canvas');
  normCan.width = pw;
  normCan.height = ph;
  const normCtx = normCan.getContext('2d')!;
  const normImg = normCtx.createImageData(pw, ph);

  const roughCan = document.createElement('canvas');
  roughCan.width = pw;
  roughCan.height = ph;
  const roughCtx = roughCan.getContext('2d')!;
  const roughImg = roughCtx.createImageData(pw, ph);

  const count = pw * ph;
  const lum = new Float32Array(count);
  const depthArr = new Float32Array(count);
  const alphaProc = new Uint8Array(count);

  for (let i = 0; i < count; i++) {
    const r = pRgba[i * 4];
    const g = pRgba[i * 4 + 1];
    const b = pRgba[i * 4 + 2];
    alphaProc[i] = pRgba[i * 4 + 3];
    lum[i] = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    depthArr[i] = pDepth[i * 4] / 255;
  }

  const heightAt = (x: number, y: number) => {
    const cx = Math.min(pw - 1, Math.max(0, x));
    const cy = Math.min(ph - 1, Math.max(0, y));
    const idx = cy * pw + cx;
    return depthArr[idx] * 0.55 + lum[idx] * 0.45;
  };

  for (let y = 0; y < ph; y++) {
    for (let x = 0; x < pw; x++) {
      const i = y * pw + x;
      const pIdx = i * 4;

      const dx = (heightAt(x - 1, y) - heightAt(x + 1, y)) * 2.1;
      const dy = (heightAt(x, y - 1) - heightAt(x, y + 1)) * 2.1;
      const dz = 1.0;
      const inv = 1 / Math.hypot(dx, dy, dz);

      normImg.data[pIdx] = Math.round((dx * inv * 0.5 + 0.5) * 255);
      normImg.data[pIdx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
      normImg.data[pIdx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255);
      normImg.data[pIdx + 3] = 255;

      const rVal = Math.round(
        Math.min(1, Math.max(0.28, 0.64 - lum[i] * 0.34)) * 255
      );
      roughImg.data[pIdx] = roughImg.data[pIdx + 1] = roughImg.data[pIdx + 2] = rVal;
      roughImg.data[pIdx + 3] = 255;
    }
  }
  normCtx.putImageData(normImg, 0, 0);
  roughCtx.putImageData(roughImg, 0, 0);

  // Build closed double-sided 3D relief grid geometry
  const gx = 240;
  const gy = 320;
  const vertsX = gx + 1;
  const vertsY = gy + 1;
  const gridCount = vertsX * vertsY;

  const frontIdxMap = new Int32Array(gridCount).fill(-1);
  const backIdxMap = new Int32Array(gridCount).fill(-1);
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const sampleAlpha = (u: number, vBottomUp: number): number => {
    const sx = Math.min(pw - 1, Math.max(0, Math.round(u * (pw - 1))));
    const sy = Math.min(
      ph - 1,
      Math.max(0, Math.round((1 - vBottomUp) * (ph - 1)))
    );
    return alphaProc[sy * pw + sx];
  };

  const sampleDepth = (u: number, vBottomUp: number): number => {
    const sx = Math.min(pw - 1, Math.max(0, Math.round(u * (pw - 1))));
    const sy = Math.min(
      ph - 1,
      Math.max(0, Math.round((1 - vBottomUp) * (ph - 1)))
    );
    return depthArr[sy * pw + sx];
  };

  const activeVert = new Uint8Array(gridCount);
  for (let iy = 0; iy < vertsY; iy++) {
    const v = 1 - iy / gy;
    for (let ix = 0; ix < vertsX; ix++) {
      const u = ix / gx;
      if (sampleAlpha(u, v) > 8) {
        activeVert[iy * vertsX + ix] = 1;
      }
    }
  }

  // Dilate active grid by 1 ring so silhouette edge alpha fades cleanly
  const dilatedVert = new Uint8Array(activeVert);
  for (let iy = 1; iy < gy; iy++) {
    for (let ix = 1; ix < gx; ix++) {
      const gIdx = iy * vertsX + ix;
      if (
        activeVert[gIdx] ||
        activeVert[gIdx - 1] ||
        activeVert[gIdx + 1] ||
        activeVert[gIdx - vertsX] ||
        activeVert[gIdx + vertsX]
      ) {
        dilatedVert[gIdx] = 1;
      }
    }
  }

  for (let iy = 0; iy < vertsY; iy++) {
    const v = 1 - iy / gy;
    const wy = (v - 0.5) * worldHeight;
    for (let ix = 0; ix < vertsX; ix++) {
      const u = ix / gx;
      const wx = (u - 0.5) * worldWidth;
      const gIdx = iy * vertsX + ix;
      if (!dilatedVert[gIdx]) continue;

      const d = sampleDepth(u, v);
      const zFront = d * 0.72;
      const zBack = -Math.max(0.03, d * 0.42) - 0.03;

      const fIdx = positions.length / 3;
      positions.push(wx, wy, zFront);
      uvs.push(u, v);
      frontIdxMap[gIdx] = fIdx;

      const bIdx = positions.length / 3;
      positions.push(wx, wy, zBack);
      uvs.push(u, v);
      backIdxMap[gIdx] = bIdx;
    }
  }

  for (let iy = 0; iy < gy; iy++) {
    for (let ix = 0; ix < gx; ix++) {
      const g00 = iy * vertsX + ix;
      const g10 = g00 + 1;
      const g01 = g00 + vertsX;
      const g11 = g01 + 1;

      if (
        dilatedVert[g00] &&
        dilatedVert[g10] &&
        dilatedVert[g01] &&
        dilatedVert[g11]
      ) {
        const f00 = frontIdxMap[g00];
        const f10 = frontIdxMap[g10];
        const f01 = frontIdxMap[g01];
        const f11 = frontIdxMap[g11];
        indices.push(f00, f01, f10);
        indices.push(f10, f01, f11);

        const b00 = backIdxMap[g00];
        const b10 = backIdxMap[g10];
        const b01 = backIdxMap[g01];
        const b11 = backIdxMap[g11];
        indices.push(b00, b10, b01);
        indices.push(b10, b11, b01);
      }
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(positions, 3)
  );
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  const colorMap = new THREE.CanvasTexture(colorCan);
  colorMap.colorSpace = THREE.SRGBColorSpace;
  colorMap.anisotropy = 8;

  const normalMap = new THREE.CanvasTexture(normCan);
  const roughnessMap = new THREE.CanvasTexture(roughCan);
  const alphaMap = new THREE.CanvasTexture(alphaCan);

  return { geometry, colorMap, normalMap, roughnessMap, alphaMap };
}
