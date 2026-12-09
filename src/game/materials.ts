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
  towerFacadeMap: THREE.CanvasTexture;
  towerFacadeNormalMap: THREE.DataTexture;
  towerFacadeRoughnessMap: THREE.DataTexture;
  busPanelNormalMap: THREE.DataTexture;
  speedBreakerMap: THREE.CanvasTexture;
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
  // 1. Clean Light Coastal Sidewalk Pavers (cobbleMap / cobbleNormalMap)
  const cobbleSize = 512;
  const cobbleCanvas = document.createElement('canvas');
  cobbleCanvas.width = cobbleSize;
  cobbleCanvas.height = cobbleSize;
  const cctx = cobbleCanvas.getContext('2d')!;

  const cobbleHeightCanvas = document.createElement('canvas');
  cobbleHeightCanvas.width = cobbleSize;
  cobbleHeightCanvas.height = cobbleSize;
  const chctx = cobbleHeightCanvas.getContext('2d')!;

  cctx.fillStyle = '#9ea8b6';
  cctx.fillRect(0, 0, cobbleSize, cobbleSize);
  chctx.fillStyle = '#404040';
  chctx.fillRect(0, 0, cobbleSize, cobbleSize);

  const rows = 8;
  const cols = 8;
  const cellH = cobbleSize / rows;
  const cellW = cobbleSize / cols;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cellW * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * cellW + offset + 3;
      const y = r * cellH + 3;
      const w = cellW - 6;
      const h = cellH - 6;
      const warm = Math.floor(hash2d(r * 7, c * 13) * 16);
      cctx.fillStyle = `rgb(${204 + warm}, ${200 + warm}, ${194 + warm})`;
      cctx.fillRect(x, y, w, h);

      cctx.fillStyle = 'rgba(255, 252, 245, 0.28)';
      cctx.fillRect(x + 2, y + 2, w - 4, 3);

      const hVal = 195 + Math.floor(hash2d(r * 3, c * 19) * 35);
      chctx.fillStyle = `rgb(${hVal},${hVal},${hVal})`;
      chctx.fillRect(x + 1, y + 1, w - 2, h - 2);
    }
  }
  const cobbleMap = new THREE.CanvasTexture(cobbleCanvas);
  cobbleMap.colorSpace = THREE.SRGBColorSpace;
  cobbleMap.wrapS = THREE.RepeatWrapping;
  cobbleMap.wrapT = THREE.RepeatWrapping;
  cobbleMap.repeat.set(16, 16);
  cobbleMap.anisotropy = maxAnisotropy;

  const cobbleNormalMap = heightCanvasToNormalMap(cobbleHeightCanvas, 2.1, maxAnisotropy, 16, 16);

  // 2. Dark Weathered Coastal Asphalt Aggregate (snowSparkleMap / snowNormalMap)
  const roadSize = 512;
  const snowCanvas = document.createElement('canvas');
  snowCanvas.width = roadSize;
  snowCanvas.height = roadSize;
  const sctx = snowCanvas.getContext('2d')!;
  const snowHeightCanvas = document.createElement('canvas');
  snowHeightCanvas.width = roadSize;
  snowHeightCanvas.height = roadSize;
  const shctx = snowHeightCanvas.getContext('2d')!;

  sctx.fillStyle = '#262c38';
  sctx.fillRect(0, 0, roadSize, roadSize);
  shctx.fillStyle = '#7e7e7e';
  shctx.fillRect(0, 0, roadSize, roadSize);

  for (let i = 0; i < 6500; i++) {
    const sx = hash2d(i, 1) * roadSize;
    const sy = hash2d(i, 2) * roadSize;
    const tone = hash2d(i, 3);
    if (tone > 0.78) {
      sctx.fillStyle = 'rgba(130, 142, 162, 0.35)';
      shctx.fillStyle = '#b4b4b4';
    } else if (tone > 0.35) {
      sctx.fillStyle = 'rgba(56, 64, 78, 0.52)';
      shctx.fillStyle = '#8e8e8e';
    } else {
      sctx.fillStyle = 'rgba(18, 22, 30, 0.55)';
      shctx.fillStyle = '#525252';
    }
    sctx.fillRect(sx, sy, 2, 2);
    shctx.fillRect(sx, sy, 2, 2);
  }

  const snowSparkleMap = new THREE.CanvasTexture(snowCanvas);
  snowSparkleMap.colorSpace = THREE.SRGBColorSpace;
  snowSparkleMap.wrapS = THREE.RepeatWrapping;
  snowSparkleMap.wrapT = THREE.RepeatWrapping;
  snowSparkleMap.repeat.set(3, 3);
  snowSparkleMap.anisotropy = maxAnisotropy;

  const snowNormalMap = heightCanvasToNormalMap(snowHeightCanvas, 1.9, maxAnisotropy, 3, 3);

  // 3. Pastel Art Deco Stucco Facade + Architectural Relief (woodMap / woodNormalMap / woodRoughnessMap)
  const texSize = 512;
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = texSize;
  woodCanvas.height = texSize;
  const wctx = woodCanvas.getContext('2d')!;
  const woodHeightCanvas = document.createElement('canvas');
  woodHeightCanvas.width = texSize;
  woodHeightCanvas.height = texSize;
  const whctx = woodHeightCanvas.getContext('2d')!;

  wctx.fillStyle = '#f3ece4';
  wctx.fillRect(0, 0, texSize, texSize);
  whctx.fillStyle = '#989898';
  whctx.fillRect(0, 0, texSize, texSize);

  const bandH = 64;
  for (let y = 0; y < texSize; y += bandH) {
    wctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
    wctx.fillRect(0, y + 4, texSize, 4);
    wctx.fillStyle = 'rgba(120, 110, 128, 0.16)';
    wctx.fillRect(0, y + bandH - 4, texSize, 4);

    whctx.fillStyle = '#d4d4d4';
    whctx.fillRect(0, y + 2, texSize, 6);
    whctx.fillStyle = '#565656';
    whctx.fillRect(0, y + bandH - 4, texSize, 4);
  }
  for (let i = 0; i < 2400; i++) {
    const sx = hash2d(i, 19) * texSize;
    const sy = hash2d(i, 23) * texSize;
    wctx.fillStyle = hash2d(i, 29) > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(130,120,130,0.08)';
    wctx.fillRect(sx, sy, 3, 3);
    const hv = 135 + Math.floor(hash2d(i, 31) * 40);
    whctx.fillStyle = `rgb(${hv},${hv},${hv})`;
    whctx.fillRect(sx, sy, 3, 3);
  }

  const woodMap = new THREE.CanvasTexture(woodCanvas);
  woodMap.colorSpace = THREE.SRGBColorSpace;
  woodMap.wrapS = THREE.RepeatWrapping;
  woodMap.wrapT = THREE.RepeatWrapping;
  woodMap.anisotropy = maxAnisotropy;

  const woodNormalMap = heightCanvasToNormalMap(woodHeightCanvas, 2.2, maxAnisotropy, 1, 1);
  const woodRoughnessMap = heightCanvasToRoughnessMap(woodHeightCanvas, 0.65, 0.9, maxAnisotropy, 1, 1);

  // 4. Art Deco Rooftop Paneling & Trim (roofShingleMap / Normal / Roughness)
  const roofCanvas = document.createElement('canvas');
  roofCanvas.width = texSize;
  roofCanvas.height = texSize;
  const rfctx = roofCanvas.getContext('2d')!;
  const roofHeightCanvas = document.createElement('canvas');
  roofHeightCanvas.width = texSize;
  roofHeightCanvas.height = texSize;
  const rfhctx = roofHeightCanvas.getContext('2d')!;

  rfctx.fillStyle = '#e5e7eb';
  rfctx.fillRect(0, 0, texSize, texSize);
  rfhctx.fillStyle = '#8a8a8a';
  rfhctx.fillRect(0, 0, texSize, texSize);

  const panelW = 64;
  for (let x = 0; x < texSize; x += panelW) {
    rfctx.fillStyle = 'rgba(255,255,255,0.35)';
    rfctx.fillRect(x + 2, 0, 5, texSize);
    rfctx.fillStyle = 'rgba(71, 85, 105, 0.28)';
    rfctx.fillRect(x + panelW - 5, 0, 5, texSize);

    rfhctx.fillStyle = '#e0e0e0';
    rfhctx.fillRect(x + 2, 0, 6, texSize);
    rfhctx.fillStyle = '#4c4c4c';
    rfhctx.fillRect(x + panelW - 5, 0, 5, texSize);
  }

  const roofShingleMap = new THREE.CanvasTexture(roofCanvas);
  roofShingleMap.colorSpace = THREE.SRGBColorSpace;
  roofShingleMap.wrapS = THREE.RepeatWrapping;
  roofShingleMap.wrapT = THREE.RepeatWrapping;
  roofShingleMap.repeat.set(2, 2);
  roofShingleMap.anisotropy = maxAnisotropy;

  const roofShingleNormalMap = heightCanvasToNormalMap(roofHeightCanvas, 2.4, maxAnisotropy, 2, 2);
  const roofShingleRoughnessMap = heightCanvasToRoughnessMap(roofHeightCanvas, 0.48, 0.82, maxAnisotropy, 2, 2);

  // 5. Ringed Tropical Palm Bark (barkMap / Normal / Roughness)
  const barkCanvas = document.createElement('canvas');
  barkCanvas.width = texSize;
  barkCanvas.height = texSize;
  const bctx = barkCanvas.getContext('2d')!;
  const barkHeightCanvas = document.createElement('canvas');
  barkHeightCanvas.width = texSize;
  barkHeightCanvas.height = texSize;
  const bhctx = barkHeightCanvas.getContext('2d')!;

  bctx.fillStyle = '#8b6e55';
  bctx.fillRect(0, 0, texSize, texSize);
  bhctx.fillStyle = '#888888';
  bhctx.fillRect(0, 0, texSize, texSize);

  const ringStep = 28;
  for (let y = 0; y < texSize; y += ringStep) {
    const shade = Math.floor((hash2d(y, 7) - 0.5) * 20);
    bctx.fillStyle = `rgb(${138 + shade}, ${110 + shade}, ${84 + shade})`;
    bctx.fillRect(0, y, texSize, ringStep - 5);
    bctx.fillStyle = '#533e2e';
    bctx.fillRect(0, y + ringStep - 5, texSize, 5);

    bhctx.fillStyle = '#d6d6d6';
    bhctx.fillRect(0, y, texSize, ringStep - 6);
    bhctx.fillStyle = '#383838';
    bhctx.fillRect(0, y + ringStep - 6, texSize, 6);
  }

  const barkMap = new THREE.CanvasTexture(barkCanvas);
  barkMap.colorSpace = THREE.SRGBColorSpace;
  barkMap.wrapS = THREE.RepeatWrapping;
  barkMap.wrapT = THREE.RepeatWrapping;
  barkMap.repeat.set(1, 3);
  barkMap.anisotropy = maxAnisotropy;

  const barkNormalMap = heightCanvasToNormalMap(barkHeightCanvas, 3.6, maxAnisotropy, 1, 3);
  const barkRoughnessMap = heightCanvasToRoughnessMap(barkHeightCanvas, 0.72, 0.96, maxAnisotropy, 1, 3);

  // 6. Tropical Lush Palm Frond Leaflets (pineNeedleMap / Normal / Roughness)
  const pineCanvas = document.createElement('canvas');
  pineCanvas.width = texSize;
  pineCanvas.height = texSize;
  const pctx = pineCanvas.getContext('2d')!;
  const pineHeightCanvas = document.createElement('canvas');
  pineHeightCanvas.width = texSize;
  pineHeightCanvas.height = texSize;
  const phctx = pineHeightCanvas.getContext('2d')!;

  pctx.fillStyle = '#1d7a46';
  pctx.fillRect(0, 0, texSize, texSize);
  phctx.fillStyle = '#707070';
  phctx.fillRect(0, 0, texSize, texSize);

  for (let y = 0; y < texSize; y += 16) {
    pctx.fillStyle = (y / 16) % 2 === 0 ? '#249454' : '#176638';
    pctx.fillRect(0, y, texSize, 12);
    pctx.fillStyle = '#4ad17c';
    pctx.fillRect(0, y + 4, texSize, 2);

    phctx.fillStyle = '#d4d4d4';
    phctx.fillRect(0, y, texSize, 10);
    phctx.fillStyle = '#454545';
    phctx.fillRect(0, y + 10, texSize, 6);
  }

  const pineNeedleMap = new THREE.CanvasTexture(pineCanvas);
  pineNeedleMap.colorSpace = THREE.SRGBColorSpace;
  pineNeedleMap.wrapS = THREE.RepeatWrapping;
  pineNeedleMap.wrapT = THREE.RepeatWrapping;
  pineNeedleMap.repeat.set(2, 2);
  pineNeedleMap.anisotropy = maxAnisotropy;

  const pineNeedleNormalMap = heightCanvasToNormalMap(pineHeightCanvas, 3.0, maxAnisotropy, 2, 2);
  const pineNeedleRoughnessMap = heightCanvasToRoughnessMap(pineHeightCanvas, 0.42, 0.78, maxAnisotropy, 2, 2);

  // 7. Coastal Limestone & Coral Planter Stone (rockMap / Normal / Roughness)
  const rockCanvas = document.createElement('canvas');
  rockCanvas.width = texSize;
  rockCanvas.height = texSize;
  const rctx = rockCanvas.getContext('2d')!;
  const rockHeightCanvas = document.createElement('canvas');
  rockHeightCanvas.width = texSize;
  rockHeightCanvas.height = texSize;
  const rhctx = rockHeightCanvas.getContext('2d')!;

  rctx.fillStyle = '#cbbca6';
  rctx.fillRect(0, 0, texSize, texSize);
  rhctx.fillStyle = '#808080';
  rhctx.fillRect(0, 0, texSize, texSize);

  for (let i = 0; i < 1400; i++) {
    const rx = hash2d(i, 83) * texSize;
    const ry = hash2d(i, 89) * texSize;
    const rw = 5 + hash2d(i, 97) * 20;
    const rh = 5 + hash2d(i, 101) * 18;
    const tone = 165 + Math.floor(hash2d(i, 103) * 55);
    rctx.fillStyle = `rgba(${tone + 12}, ${tone + 4}, ${tone - 12}, 0.45)`;
    rctx.fillRect(rx, ry, rw, rh);

    const hv = 85 + Math.floor(hash2d(i, 107) * 145);
    rhctx.fillStyle = `rgba(${hv},${hv},${hv},0.55)`;
    rhctx.fillRect(rx, ry, rw, rh);
  }
  const rockMap = new THREE.CanvasTexture(rockCanvas);
  rockMap.colorSpace = THREE.SRGBColorSpace;
  rockMap.wrapS = THREE.RepeatWrapping;
  rockMap.wrapT = THREE.RepeatWrapping;
  rockMap.repeat.set(2, 2);
  rockMap.anisotropy = maxAnisotropy;

  const rockNormalMap = heightCanvasToNormalMap(rockHeightCanvas, 3.0, maxAnisotropy, 2, 2);
  const rockRoughnessMap = heightCanvasToRoughnessMap(rockHeightCanvas, 0.65, 0.94, maxAnisotropy, 2, 2);

  // 8. Ultra-Realistic Glass Curtain-Wall Skyscraper Facade (Albedo, Normal, Roughness)
  const towerW = 256;
  const towerH = 512;
  const towerCanvas = document.createElement('canvas');
  towerCanvas.width = towerW;
  towerCanvas.height = towerH;
  const tctx = towerCanvas.getContext('2d')!;
  const towerHeightCanvas = document.createElement('canvas');
  towerHeightCanvas.width = towerW;
  towerHeightCanvas.height = towerH;
  const thctx = towerHeightCanvas.getContext('2d')!;

  tctx.fillStyle = '#182232';
  tctx.fillRect(0, 0, towerW, towerH);
  thctx.fillStyle = '#d0d0d0';
  thctx.fillRect(0, 0, towerW, towerH);

  for (let row = 0; row < 28; row++) {
    const y = 6 + row * 18;
    // Aluminum floor spandrel beam (proud of glass)
    tctx.fillStyle = '#334155';
    tctx.fillRect(0, y + 12, towerW, 5);
    tctx.fillStyle = '#475569';
    tctx.fillRect(0, y + 12, towerW, 2);
    thctx.fillStyle = '#eaeaea';
    thctx.fillRect(0, y + 12, towerW, 5);

    for (let col = 0; col < 10; col++) {
      const x = 6 + col * 25;
      const r = hash2d(row * 19.3, col * 7.7);
      // Recessed glass window pane (smooth, low height -> mirror specular)
      thctx.fillStyle = '#383838';
      thctx.fillRect(x, y, 18, 11);

      if (r > 0.68) {
        tctx.fillStyle = '#fef08a';
      } else if (r > 0.44) {
        tctx.fillStyle = '#bae6fd';
      } else if (r > 0.30) {
        tctx.fillStyle = '#fbcfe8';
      } else if (r > 0.14) {
        tctx.fillStyle = '#1e3a5f';
      } else {
        tctx.fillStyle = '#0f172a';
      }
      tctx.fillRect(x, y, 18, 11);

      // Window blind / interior depth gradient
      tctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
      tctx.fillRect(x, y, 18, 3);
    }
  }
  const towerFacadeMap = new THREE.CanvasTexture(towerCanvas);
  towerFacadeMap.colorSpace = THREE.SRGBColorSpace;
  towerFacadeMap.wrapS = THREE.RepeatWrapping;
  towerFacadeMap.wrapT = THREE.RepeatWrapping;
  towerFacadeMap.anisotropy = maxAnisotropy;

  const towerFacadeNormalMap = heightCanvasToNormalMap(towerHeightCanvas, 2.6, maxAnisotropy, 1, 1);
  const towerFacadeRoughnessMap = heightCanvasToRoughnessMap(
    towerHeightCanvas,
    0.08,
    0.58,
    maxAnisotropy,
    1,
    1,
  );

  // 9. Transit Bus Coach Body Sheet-Metal Seam & Panel Relief Normal Map
  const busNormSize = 256;
  const busHeightCanvas = document.createElement('canvas');
  busHeightCanvas.width = busNormSize;
  busHeightCanvas.height = busNormSize;
  const bh2 = busHeightCanvas.getContext('2d')!;
  bh2.fillStyle = '#c8c8c8';
  bh2.fillRect(0, 0, busNormSize, busNormSize);
  for (let x = 0; x < busNormSize; x += 64) {
    bh2.fillStyle = '#585858';
    bh2.fillRect(x, 0, 3, busNormSize);
    bh2.fillStyle = '#ededed';
    for (let y = 12; y < busNormSize; y += 24) {
      bh2.fillRect(x + 6, y, 3, 3);
    }
  }
  bh2.fillStyle = '#606060';
  bh2.fillRect(0, 126, busNormSize, 3);
  const busPanelNormalMap = heightCanvasToNormalMap(busHeightCanvas, 1.8, maxAnisotropy, 3, 1);

  // 10. Hazard Yellow-and-Asphalt Speed Breaker Texture
  const sbW = 256;
  const sbH = 128;
  const sbCanvas = document.createElement('canvas');
  sbCanvas.width = sbW;
  sbCanvas.height = sbH;
  const sbCtx = sbCanvas.getContext('2d')!;
  sbCtx.fillStyle = '#1f2937';
  sbCtx.fillRect(0, 0, sbW, sbH);
  sbCtx.fillStyle = '#facc15';
  const stripeSpan = 32;
  for (let sx = -sbH; sx < sbW + sbH; sx += stripeSpan * 2) {
    sbCtx.beginPath();
    sbCtx.moveTo(sx, sbH);
    sbCtx.lineTo(sx + stripeSpan, sbH);
    sbCtx.lineTo(sx + stripeSpan + sbH * 0.45, 0);
    sbCtx.lineTo(sx + sbH * 0.45, 0);
    sbCtx.closePath();
    sbCtx.fill();
  }
  // Asphalt grit scuff wear across top
  for (let i = 0; i < 420; i++) {
    const gx = hash2d(i, 41) * sbW;
    const gy = hash2d(i, 43) * sbH;
    sbCtx.fillStyle = hash2d(i, 47) > 0.5 ? 'rgba(15, 23, 42, 0.25)' : 'rgba(255, 255, 255, 0.14)';
    sbCtx.fillRect(gx, gy, 3, 2);
  }
  const speedBreakerMap = new THREE.CanvasTexture(sbCanvas);
  speedBreakerMap.colorSpace = THREE.SRGBColorSpace;
  speedBreakerMap.wrapS = THREE.RepeatWrapping;
  speedBreakerMap.wrapT = THREE.ClampToEdgeWrapping;
  speedBreakerMap.anisotropy = maxAnisotropy;

  // 11. Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const shCtx = shadowCanvas.getContext('2d')!;
  const grad = shCtx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(10, 14, 24, 0.56)');
  grad.addColorStop(0.55, 'rgba(10, 14, 24, 0.24)');
  grad.addColorStop(1, 'rgba(10, 14, 24, 0)');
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
    towerFacadeMap,
    towerFacadeNormalMap,
    towerFacadeRoughnessMap,
    busPanelNormalMap,
    speedBreakerMap,
    contactShadowMap,
  };
}
