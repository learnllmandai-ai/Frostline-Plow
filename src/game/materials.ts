import * as THREE from 'three';

export interface ProceduralTextures {
  cobbleMap: THREE.CanvasTexture;
  cobbleNormalMap: THREE.DataTexture;
  snowSparkleMap: THREE.CanvasTexture;
  snowNormalMap: THREE.DataTexture;
  woodMap: THREE.CanvasTexture;
  woodNormalMap: THREE.DataTexture;
  woodRoughnessMap: THREE.DataTexture;
  roofShingleMap: THREE.CanvasTexture;
  roofShingleNormalMap: THREE.DataTexture;
  roofShingleRoughnessMap: THREE.DataTexture;
  barkMap: THREE.CanvasTexture;
  barkNormalMap: THREE.DataTexture;
  barkRoughnessMap: THREE.DataTexture;
  pineNeedleMap: THREE.CanvasTexture;
  pineNeedleNormalMap: THREE.DataTexture;
  pineNeedleRoughnessMap: THREE.DataTexture;
  rockMap: THREE.CanvasTexture;
  rockNormalMap: THREE.DataTexture;
  rockRoughnessMap: THREE.DataTexture;
  contactShadowMap: THREE.CanvasTexture;
}

function hash2d(x: number, y: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function heightCanvasToNormalMap(
  heightCanvas: HTMLCanvasElement,
  strength: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  const sample = (x: number, y: number): number => {
    const wx = ((x % w) + w) % w;
    const wy = ((y % h) + h) % h;
    return src[(wy * w + wx) * 4] / 255;
  };

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const hL = sample(x - 1, y);
      const hR = sample(x + 1, y);
      const hU = sample(x, y - 1);
      const hD = sample(x, y + 1);

      let nx = (hL - hR) * strength;
      let ny = (hU - hD) * strength;
      let nz = 1.0;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;

      const idx = (y * w + x) * 4;
      out[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      out[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      out[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      out[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

// Derives a linear grayscale PBR roughness map from a height canvas (recesses rougher, ridges smoother)
function heightCanvasToRoughnessMap(
  heightCanvas: HTMLCanvasElement,
  minRough: number,
  maxRough: number,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.DataTexture {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const ctx = heightCanvas.getContext('2d')!;
  const src = ctx.getImageData(0, 0, w, h).data;
  const out = new Uint8Array(w * h * 4);

  for (let i = 0; i < w * h; i++) {
    const heightNorm = src[i * 4] / 255;
    const rough = THREE.MathUtils.lerp(maxRough, minRough, heightNorm);
    const val = Math.max(0, Math.min(255, Math.round(rough * 255)));
    out[i * 4] = val;
    out[i * 4 + 1] = val;
    out[i * 4 + 2] = val;
    out[i * 4 + 3] = 255;
  }

  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextures {
  // 1. High-Res 1024x1024 Cobblestone Albedo + Normal Map
  const cobbleSize = 1024;
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = cobbleSize;
  cobbleCanvas.height = cobbleSize;
  const cctx = cobbleCanvas.getContext('2d')!;

  const cobbleHeightCanvas = document.createElement('canvas');
  cobbleHeightCanvas.width = cobbleSize;
  cobbleHeightCanvas.height = cobbleSize;
  const chctx = cobbleHeightCanvas.getContext('2d')!;

  cctx.fillStyle = '#293240';
  cctx.fillRect(0, 0, cobbleSize, cobbleSize);
  chctx.fillStyle = '#242424';
  chctx.fillRect(0, 0, cobbleSize, cobbleSize);

  const rows = 16;
  const cols = 14;
  const cellH = cobbleSize / rows;
  const cellW = cobbleSize / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const jitter = (hash2d(r + 11, c + 23) - 0.5) * 6;
      const x = c * cellW + offset + 4 + jitter;
      const y = r * cellH + 4;
      const w = cellW - 8;
      const h = cellH - 8;
      const shade = 60 + Math.floor(hash2d(r * 7, c * 13) * 38);
      cctx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 18})`;
      cctx.beginPath();
      cctx.roundRect(x, y, w, h, 12);
      cctx.fill();

      cctx.fillStyle = 'rgba(218, 234, 250, 0.16)';
      cctx.fillRect(x + 6, y + 3, w - 12, 4);

      const hVal = 175 + Math.floor(hash2d(r * 3, c * 19) * 65);
      chctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      chctx.beginPath();
      chctx.roundRect(x + 2, y + 2, w - 4, h - 4, 10);
      chctx.fill();
    }
  }
  const cobbleMap = new THREE.CanvasTexture(cobbleCanvas);
  cobbleMap.colorSpace = THREE.SRGBColorSpace;
  cobbleMap.wrapS = THREE.RepeatWrapping;
  cobbleMap.wrapT = THREE.RepeatWrapping;
  cobbleMap.repeat.set(14, 14);
  cobbleMap.anisotropy = maxAnisotropy;

  const cobbleNormalMap = heightCanvasToNormalMap(cobbleHeightCanvas, 3.6, maxAnisotropy, 14, 14);

  // 2. High-Res 512x512 Wind-Rippled Snow Sparkle + Normal Map
  const snowSize = 512;
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = snowSize;
  snowCanvas.height = snowSize;
  const sctx = snowCanvas.getContext('2d')!;
  const snowHeightCanvas = document.createElement('canvas');
  snowHeightCanvas.width = snowSize;
  snowHeightCanvas.height = snowSize;
  const shctx = snowHeightCanvas.getContext('2d')!;

  sctx.fillStyle = '#f3f8fd';
  sctx.fillRect(0, 0, snowSize, snowSize);
  shctx.fillStyle = '#808080';
  shctx.fillRect(0, 0, snowSize, snowSize);

  for (let y = 0; y < snowSize; y += 2) {
    const wave = Math.sin((y / snowSize) * Math.PI * 12) * 16;
    const gVal = Math.max(0, Math.min(255, Math.round(128 + wave)));
    shctx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    shctx.fillRect(0, y, snowSize, 2);
  }
  for (let i = 0; i < 3200; i++) {
    const sx = hash2d(i, 1) * snowSize;
    const sy = hash2d(i, 2) * snowSize;
    const bright = hash2d(i, 3) > 0.45;
    sctx.fillStyle = bright ? 'rgba(255,255,255,0.92)' : 'rgba(192,216,242,0.38)';
    sctx.fillRect(sx, sy, 2, 2);
    const hv = bright ? 172 : 104;
    shctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    shctx.fillRect(sx, sy, 2, 2);
  }
  const snowSparkleMap = new THREE.CanvasTexture(snowCanvas);
  snowSparkleMap.colorSpace = THREE.SRGBColorSpace;
  snowSparkleMap.wrapS = THREE.RepeatWrapping;
  snowSparkleMap.wrapT = THREE.RepeatWrapping;
  snowSparkleMap.repeat.set(12, 12);
  snowSparkleMap.anisotropy = maxAnisotropy;

  const snowNormalMap = heightCanvasToNormalMap(snowHeightCanvas, 1.5, maxAnisotropy, 12, 12);

  // 3. High-Res 512x512 Alpine Timber Logs + Wood Grain Normal & Roughness Maps
  const texSize = 512;
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = texSize;
  woodCanvas.height = texSize;
  const wctx = woodCanvas.getContext('2d')!;
  const woodHeightCanvas = document.createElement('canvas');
  woodHeightCanvas.width = texSize;
  woodHeightCanvas.height = texSize;
  const whctx = woodHeightCanvas.getContext('2d')!;

  wctx.fillStyle = '#8b5739';
  wctx.fillRect(0, 0, texSize, texSize);
  whctx.fillStyle = '#909090';
  whctx.fillRect(0, 0, texSize, texSize);

  const plankH = 64;
  for (let y = 0; y < texSize; y += plankH) {
    const grad = wctx.createLinearGradient(0, y, 0, y + plankH);
    grad.addColorStop(0, '#4f2c19');
    grad.addColorStop(0.18, '#a06946');
    grad.addColorStop(0.55, '#895638');
    grad.addColorStop(0.9, '#57311c');
    grad.addColorStop(1, '#321a0d');
    wctx.fillStyle = grad;
    wctx.fillRect(0, y, texSize, plankH);

    // Chinking mortar highlights along log seam
    wctx.fillStyle = 'rgba(220, 212, 198, 0.25)';
    wctx.fillRect(0, y + plankH - 4, texSize, 2);

    const hGrad = whctx.createLinearGradient(0, y, 0, y + plankH);
    hGrad.addColorStop(0, '#363636');
    hGrad.addColorStop(0.5, '#ebebeb');
    hGrad.addColorStop(1, '#2a2a2a');
    whctx.fillStyle = hGrad;
    whctx.fillRect(0, y, texSize, plankH);

    for (let g = 0; g < 46; g++) {
      const gy = y + 6 + hash2d(y, g) * (plankH - 12);
      wctx.fillStyle = g % 2 === 0 ? 'rgba(48,24,12,0.24)' : 'rgba(215,172,126,0.13)';
      wctx.fillRect(0, gy, texSize, 1.5);
      whctx.fillStyle = g % 2 === 0 ? 'rgba(95,95,95,0.22)' : 'rgba(230,230,230,0.18)';
      whctx.fillRect(0, gy, texSize, 1.5);
    }

    // Occasional timber knots
    const knotX = (hash2d(y, 99) * 0.7 + 0.15) * texSize;
    const knotY = y + plankH * 0.5;
    wctx.fillStyle = 'rgba(48, 24, 12, 0.55)';
    wctx.beginPath();
    wctx.ellipse(knotX, knotY, 14, 7, 0.1, 0, Math.PI * 2);
    wctx.fill();
  }
  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.anisotropy = maxAnisotropy;

  const woodNormalMap = heightCanvasToNormalMap(woodHeightCanvas, 3.2, maxAnisotropy, 1, 1);
  const woodRoughnessMap = heightCanvasToRoughnessMap(woodHeightCanvas, 0.62, 0.92, maxAnisotropy, 1, 1);

  // 4. High-Res 512x512 Overlapping Slate/Cedar Roof Shingles + Normal & Roughness Maps
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = texSize;
  roofCanvas.height = texSize;
  const rfctx = roofCanvas.getContext('2d')!;
  const roofHeightCanvas = document.createElement('canvas');
  roofHeightCanvas.width = texSize;
  roofHeightCanvas.height = texSize;
  const rfhctx = roofHeightCanvas.getContext('2d')!;

  rfctx.fillStyle = '#332928';
  rfctx.fillRect(0, 0, texSize, texSize);
  rfhctx.fillStyle = '#505050';
  rfhctx.fillRect(0, 0, texSize, texSize);

  const shingleRows = 12;
  const shingleCols = 10;
  const shH = texSize / shingleRows;
  const shW = texSize / shingleCols;
  for (let r = 0; r < shingleRows; r++) {
    const off = (r % 2) * (shW * 0.5);
    for (let c = -1; c <= shingleCols; c++) {
      const sx = c * shW + off + 2;
      const sy = r * shH + 2;
      const sw = shW - 4;
      const sh = shH - 3;
      const tone = 44 + Math.floor(hash2d(r * 13, c * 17) * 28);
      rfctx.fillStyle = `rgb(${tone + 10}, ${tone + 2}, ${tone})`;
      rfctx.fillRect(sx, sy, sw, sh);

      // Shadow overlap lip
      rfctx.fillStyle = 'rgba(15, 12, 14, 0.48)';
      rfctx.fillRect(sx, sy + sh - 4, sw, 4);

      const hv = 155 + Math.floor(hash2d(r * 5, c * 11) * 75);
      rfhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
      rfhctx.fillRect(sx, sy, sw, sh);
    }
  }
  const roofShingleMap = new THREE.CanvasTexture(roofCanvas);
  roofShingleMap.colorSpace = THREE.SRGBColorSpace;
  roofShingleMap.wrapS = THREE.RepeatWrapping;
  roofShingleMap.wrapT = THREE.RepeatWrapping;
  roofShingleMap.repeat.set(2, 2);
  roofShingleMap.anisotropy = maxAnisotropy;

  const roofShingleNormalMap = heightCanvasToNormalMap(roofHeightCanvas, 3.8, maxAnisotropy, 2, 2);
  const roofShingleRoughnessMap = heightCanvasToRoughnessMap(
    roofHeightCanvas,
    0.58,
    0.9,
    maxAnisotropy,
    2,
    2,
  );

  // 5. High-Res 512x512 Furrowed Spruce Bark + Normal & Roughness Maps
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = texSize;
  barkCanvas.height = texSize;
  const bctx = barkCanvas.getContext('2d')!;
  const barkHeightCanvas = document.createElement('canvas');
  barkHeightCanvas.width = texSize;
  barkHeightCanvas.height = texSize;
  const bhctx = barkHeightCanvas.getContext('2d')!;

  bctx.fillStyle = '#4a3122';
  bctx.fillRect(0, 0, texSize, texSize);
  bhctx.fillStyle = '#606060';
  bhctx.fillRect(0, 0, texSize, texSize);

  for (let i = 0; i < 650; i++) {
    const bx = hash2d(i, 7) * texSize;
    const by = hash2d(i, 13) * texSize;
    const bw = 4 + hash2d(i, 17) * 11;
    const bh = 32 + hash2d(i, 19) * 86;
    const isRidge = hash2d(i, 29) > 0.36;
    bctx.fillStyle = isRidge
      ? `rgb(${78 + Math.floor(hash2d(i, 31) * 34)}, ${52 + Math.floor(hash2d(i, 37) * 20)}, 34)`
      : '#261710';
    bctx.fillRect(bx, by, bw, bh);
    const hv = isRidge ? 185 + Math.floor(hash2d(i, 41) * 65) : 38;
    bhctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    bhctx.fillRect(bx, by, bw, bh);
  }
  for (let i = 0; i < 220; i++) {
    bctx.fillStyle = i % 3 === 0 ? 'rgba(214,230,242,0.18)' : 'rgba(84,116,80,0.24)';
    bctx.fillRect(hash2d(i, 51) * texSize, hash2d(i, 53) * texSize, 7, 5);
  }

  const barkMap = new THREE.CanvasTexture(barkCanvas);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = THREE.RepeatWrapping;
  barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(2, 2);
  barkMap.anisotropy = maxAnisotropy;

  const barkNormalMap = heightCanvasToNormalMap(barkHeightCanvas, 4.4, maxAnisotropy, 2, 2);
  const barkRoughnessMap = heightCanvasToRoughnessMap(barkHeightCanvas, 0.72, 0.98, maxAnisotropy, 2, 2);

  // 6. High-Res 512x512 Evergreen Pine Needle Boughs + Normal & Roughness Maps
  const pineCanvas = document.createElement('canvas');
  pineCanvas.width = texSize;
  pineCanvas.height = texSize;
  const pctx = pineCanvas.getContext('2d')!;
  const pineHeightCanvas = document.createElement('canvas');
  pineHeightCanvas.width = texSize;
  pineHeightCanvas.height = texSize;
  const phctx = pineHeightCanvas.getContext('2d')!;

  pctx.fillStyle = '#1f412f';
  pctx.fillRect(0, 0, texSize, texSize);
  phctx.fillStyle = '#4e4e4e';
  phctx.fillRect(0, 0, texSize, texSize);

  for (let i = 0; i < 4200; i++) {
    const px = hash2d(i, 61) * texSize;
    const py = hash2d(i, 67) * texSize;
    const ang = (hash2d(i, 71) - 0.5) * 1.15 + Math.PI * 0.5;
    const len = 8 + hash2d(i, 73) * 14;
    const dx = Math.cos(ang) * len;
    const dy = Math.sin(ang) * len;

    const shade = hash2d(i, 79);
    if (shade > 0.87) {
      pctx.strokeStyle = 'rgba(222, 238, 246, 0.78)';
      phctx.strokeStyle = '#f2f2f2';
    } else if (shade > 0.4) {
      pctx.strokeStyle = '#33694c';
      phctx.strokeStyle = '#cfcfcf';
    } else {
      pctx.strokeStyle = '#152e20';
      phctx.strokeStyle = '#585858';
    }

    pctx.lineWidth = 2.0;
    pctx.beginPath();
    pctx.moveTo(px, py);
    pctx.lineTo(px + dx, py + dy);
    pctx.stroke();

    phctx.lineWidth = 2.0;
    phctx.beginPath();
    phctx.moveTo(px, py);
    phctx.lineTo(px + dx, py + dy);
    phctx.stroke();
  }

  const pineNeedleMap = new THREE.CanvasTexture(pineCanvas);
  pineNeedleMap.colorSpace = THREE.SRGBColorSpace;
  pineNeedleMap.wrapS = THREE.RepeatWrapping;
  pineNeedleMap.wrapT = THREE.RepeatWrapping;
  pineNeedleMap.repeat.set(3, 2);
  pineNeedleMap.anisotropy = maxAnisotropy;

  const pineNeedleNormalMap = heightCanvasToNormalMap(pineHeightCanvas, 4.0, maxAnisotropy, 3, 2);
  const pineNeedleRoughnessMap = heightCanvasToRoughnessMap(
    pineHeightCanvas,
    0.58,
    0.94,
    maxAnisotropy,
    3,
    2,
  );

  // 7. High-Res 512x512 Craggy Granite Rock + Normal & Roughness Maps
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = texSize;
  rockCanvas.height = texSize;
  const rctx = rockCanvas.getContext('2d')!;
  const rockHeightCanvas = document.createElement('canvas');
  rockHeightCanvas.width = texSize;
  rockHeightCanvas.height = texSize;
  const rhctx = rockHeightCanvas.getContext('2d')!;

  rctx.fillStyle = '#657180';
  rctx.fillRect(0, 0, texSize, texSize);
  rhctx.fillStyle = '#808080';
  rhctx.fillRect(0, 0, texSize, texSize);

  for (let i = 0; i < 1600; i++) {
    const rx = hash2d(i, 83) * texSize;
    const ry = hash2d(i, 89) * texSize;
    const rw = 5 + hash2d(i, 97) * 24;
    const rh = 5 + hash2d(i, 101) * 22;
    const tone = 68 + Math.floor(hash2d(i, 103) * 76);
    rctx.fillStyle = `rgba(${tone}, ${tone + 6}, ${tone + 14}, 0.56)`;
    rctx.fillRect(rx, ry, rw, rh);

    const hv = 55 + Math.floor(hash2d(i, 107) * 175);
    rhctx.fillStyle = `rgba(${hv},${hv},${hv},0.68)`;
    rhctx.fillRect(rx, ry, rw, rh);
  }
  const rockMap = new THREE.CanvasTexture(rockCanvas);
  rockMap.colorSpace = THREE.SRGBColorSpace;
  rockMap.wrapS = THREE.RepeatWrapping;
  rockMap.wrapT = THREE.RepeatWrapping;
  rockMap.repeat.set(2, 2);
  rockMap.anisotropy = maxAnisotropy;

  const rockNormalMap = heightCanvasToNormalMap(rockHeightCanvas, 4.0, maxAnisotropy, 2, 2);
  const rockRoughnessMap = heightCanvasToRoughnessMap(rockHeightCanvas, 0.66, 0.96, maxAnisotropy, 2, 2);

  // 8. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(12, 22, 38, 0.54)');
  grad.addColorStop(0.55, 'rgba(12, 22, 38, 0.25)');
  grad.addColorStop(1, 'rgba(12, 22, 38, 0)');
  shCtx.fillStyle = grad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadowMap = new THREE.CanvasTexture(shadowCanvas);

  return {
    cobbleMap,
    cobbleNormalMap,
    snowSparkleMap,
    snowNormalMap,
    woodMap,
    woodNormalMap,
    woodRoughnessMap,
    roofShingleMap,
    roofShingleNormalMap,
    roofShingleRoughnessMap,
    barkMap,
    barkNormalMap,
    barkRoughnessMap,
    pineNeedleMap,
    pineNeedleNormalMap,
    pineNeedleRoughnessMap,
    rockMap,
    rockNormalMap,
    rockRoughnessMap,
    contactShadowMap,
  };
}
