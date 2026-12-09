import * as THREE from 'three';
import { ProceduralTextures } from './materials';
import { PaintLiveryDef, RigCustomization, RoadSegment, UpgradeLevels } from './types';

export interface SnowplowRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bladeGroup: THREE.Group;
  exteriorCabGroup: THREE.Group;
  interiorCabGroup: THREE.Group;
  steeringWheelPivot: THREE.Group;
  wiperPivots: THREE.Group[];
  beaconMat: THREE.MeshStandardMaterial;
  taxiSignMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight;
  headlightMat: THREE.MeshStandardMaterial;
  taillightMat: THREE.MeshStandardMaterial;
  headlightLeft: THREE.SpotLight;
  headlightRight: THREE.SpotLight;
  beamMeshLeft: THREE.Mesh;
  beamMeshRight: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  turboGlowMat: THREE.MeshStandardMaterial;
  setInsideCabMode: (inside: boolean) => void;
  setPassengersAboard: (count: number) => void;
  dispose: () => void;
}

function createBusLiveryStripeTexture(baseHex: string, accentHex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 512, 64);

  // Sleek coastal metro racing band + checkered trim
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 8, 512, 48);
  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 12, 512, 6);
  ctx.fillRect(0, 46, 512, 6);

  const sq = 16;
  for (let x = 0; x < 512; x += sq) {
    const isWhite = Math.floor(x / sq) % 2 === 0;
    ctx.fillStyle = isWhite ? '#f8fafc' : '#1e293b';
    ctx.fillRect(x, 22, sq, 20);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBusDestinationTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 512, 96);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, 504, 88);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '900 42px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('01 VICE EXPRESS', 256, 38);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 20px monospace';
  ctx.fillText('OCEAN DRIVE · METRO BUS', 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPlateTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 192;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 192, 96);
  ctx.fillStyle = '#f43f5e';
  ctx.fillRect(0, 0, 192, 20);
  ctx.fillStyle = '#14b8a6';
  ctx.fillRect(0, 76, 192, 20);
  ctx.fillStyle = '#0f172a';
  ctx.font = '800 30px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VICE-BUS', 96, 50);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createBusFareboxTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#06111e';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#2dd4bf';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 120);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 17px monospace';
  ctx.fillText('TRANSIT FAREBOX · GPS', 14, 28);

  ctx.fillStyle = '#34d399';
  ctx.font = '900 38px monospace';
  ctx.fillText('BOARDING OK', 14, 74);

  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 16px monospace';
  ctx.fillText('ROUTE 01 · ON SCHEDULE', 14, 108);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSynthRadioFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 112;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0b0918';
  ctx.fillRect(0, 0, 256, 112);
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 248, 104);

  ctx.fillStyle = '#f472b6';
  ctx.font = '800 18px monospace';
  ctx.fillText('VICE WAVE 98.5 FM', 14, 28);

  ctx.fillStyle = '#38bdf8';
  ctx.font = '700 15px monospace';
  ctx.fillText('LO-FI SYNTHWAVE LIVE', 14, 54);

  // Retro EQ Bars
  const bars = [18, 32, 24, 38, 28, 34, 20, 30, 26, 36, 22, 16];
  bars.forEach((h, idx) => {
    ctx.fillStyle = idx % 2 === 0 ? '#2dd4bf' : '#f472b6';
    ctx.fillRect(16 + idx * 18, 98 - h * 0.85, 11, h * 0.85);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Sculpted curved coconut palm trunk geometry
function createCurvedPalmTrunkGeometry(): THREE.BufferGeometry {
  const geo = new THREE.CylinderGeometry(0.13, 0.28, 6.2, 10, 14);
  geo.translate(0, 3.1, 0);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const t = y / 6.2;
    const bendX = Math.pow(t, 1.8) * 0.86;
    const bendZ = Math.sin(t * Math.PI) * 0.2;
    pos.setXYZ(i, x + bendX, y, pos.getZ(i) + bendZ);
  }
  geo.computeVertexNormals();
  return geo;
}

function createPalmFrondGeometry(length: number, width: number, droop: number): THREE.BufferGeometry {
  const segs = 8;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = t * length;
    const archY = Math.sin(t * Math.PI * 0.65) * 0.4 - Math.pow(t, 2.1) * droop;
    const w = Math.sin(Math.pow(t, 0.7) * Math.PI) * width * 0.5 + 0.03 * (1 - t);
    const edgeDroop = w * 0.26;

    positions.push(-w, archY - edgeDroop, z);
    positions.push(0, archY, z);
    positions.push(w, archY - edgeDroop, z);

    uvs.push(0, t, 0.5, t, 1, t);

    if (i < segs) {
      const row = i * 3;
      const next = (i + 1) * 3;
      indices.push(row, next, row + 1);
      indices.push(row + 1, next, next + 1);
      indices.push(row + 1, next + 1, row + 2);
      indices.push(row + 2, next + 1, next + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createPalmCrownGeometry(): THREE.BufferGeometry {
  const frondCount = 8;
  const allPos: number[] = [];
  const allUvs: number[] = [];
  const allIndices: number[] = [];
  let vertOffset = 0;

  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.14;
    const pitch = f % 2 === 0 ? -0.14 : 0.12;
    const len = f % 2 === 0 ? 2.65 : 2.3;
    const frond = createPalmFrondGeometry(len, 0.85, f % 2 === 0 ? 1.2 : 0.92);

    const m = new THREE.Matrix4()
      .makeTranslation(0.86, 6.08, 0)
      .multiply(new THREE.Matrix4().makeRotationY(yaw))
      .multiply(new THREE.Matrix4().makeRotationX(pitch));

    frond.applyMatrix4(m);
    const pos = frond.attributes.position as THREE.BufferAttribute;
    const uv = frond.attributes.uv as THREE.BufferAttribute;
    const idx = frond.index!;

    for (let i = 0; i < pos.count; i++) {
      allPos.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      allUvs.push(uv.getX(i), uv.getY(i));
    }
    for (let i = 0; i < idx.count; i++) {
      allIndices.push(idx.getX(i) + vertOffset);
    }
    vertOffset += pos.count;
    frond.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(allPos, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(allUvs, 2));
  merged.setIndex(allIndices);
  merged.computeVertexNormals();
  return merged;
}

function createCoastalBoulderGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const n1 = Math.sin(vx * 3.1 + 0.7) * Math.cos(vz * 2.9 - 0.4);
    const disp = 1 + n1 * 0.16;
    pos.setXYZ(i, vx * disp, Math.max(-0.08, vy * disp * 0.65 + 0.3), vz * disp);
  }
  geo.computeVertexNormals();
  return geo;
}

// Ultra-Realistic Full-Size Coastal Transit Bus (7.8m long, 2.38m wide, 2.74m tall)
export function buildSnowplowTruck(
  upgrades: UpgradeLevels,
  textures: ProceduralTextures,
  enableShadows: boolean,
  paint?: PaintLiveryDef,
  customization?: RigCustomization,
): SnowplowRig {
  const bladeStyle = customization?.bladeStyle ?? 'v-blade';
  const roofGear = customization?.roofGear ?? 'none';
  const underglow = customization?.underglow ?? 'off';
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  const exteriorCabGroup = new THREE.Group();
  const interiorCabGroup = new THREE.Group();
  interiorCabGroup.visible = false;
  bodyGroup.add(exteriorCabGroup, interiorCabGroup);
  root.add(bodyGroup);

  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Clearcoated Transit Coach Metallic Paint with subtle sheet-metal seam relief
  const cabPaintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paint?.bodyHex ?? '#f59e0b'),
      normalMap: textures.busPanelNormalMap,
      normalScale: new THREE.Vector2(0.26, 0.26),
      roughness: Math.max(0.14, (paint?.roughness ?? 0.24) * 0.78),
      metalness: paint?.metalness ?? 0.34,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      envMapIntensity: 1.5,
    }),
  );
  const roofWhiteMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf1f5f9,
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.85,
    }),
  );
  const accentTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paint?.accentHex ?? '#fef3c7'),
      emissive: new THREE.Color(paint?.accentHex ?? '#fef3c7'),
      emissiveIntensity: 0.18,
      roughness: 0.2,
      metalness: 0.72,
      clearcoat: 0.8,
    }),
  );
  const stripeTex = track(
    createBusLiveryStripeTexture(paint?.bodyHex ?? '#f59e0b', paint?.accentHex ?? '#fef3c7'),
  );
  const checkerStripeMat = track(
    new THREE.MeshPhysicalMaterial({
      map: stripeTex,
      roughness: 0.24,
      metalness: 0.2,
      clearcoat: 0.9,
      clearcoatRoughness: 0.1,
    }),
  );
  const chassisMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.72,
      metalness: 0.55,
    }),
  );
  const carbonMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1e2430,
      roughness: 0.32,
      metalness: 0.45,
      clearcoat: 0.7,
    }),
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf1f5f9,
      roughness: 0.1,
      metalness: 0.96,
      envMapIntensity: 1.6,
    }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1b334b,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.06,
      roughness: 0.05,
      metalness: 0.12,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      transparent: true,
      opacity: 0.44,
      depthWrite: false,
      envMapIntensity: 1.9,
    }),
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x14161c,
      roughness: 0.92,
      metalness: 0.04,
    }),
  );
  const caliperMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe11d48,
      roughness: 0.32,
      metalness: 0.65,
    }),
  );
  const destTex = track(createBusDestinationTexture());
  const taxiSignMat = track(
    new THREE.MeshStandardMaterial({
      map: destTex,
      color: 0xffffff,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.08,
    }),
  );
  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffdf5,
      emissive: 0xfff1c2,
      emissiveIntensity: 1.45,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  const taillightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff2244,
      emissive: 0xef4444,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.2,
    }),
  );
  const amberSignalMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    }),
  );
  const turboGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.25,
      roughness: 0.25,
      metalness: 0.65,
    }),
  );

  // Ground Contact Shadow sized for full-length Transit Bus
  const shadowGeo = track(new THREE.PlaneGeometry(4.2, 9.4));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    }),
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.04;
  root.add(shadowPlane);

  // 1. Heavy Transit Bus Chassis Floorpan, Side Skirts & Lower Coach Body
  const underbodyGeo = track(new THREE.BoxGeometry(2.26, 0.28, 7.64));
  const underbody = new THREE.Mesh(underbodyGeo, chassisMat);
  underbody.position.set(0, 0.42, 0);
  underbody.castShadow = enableShadows;
  underbody.receiveShadow = enableShadows;
  bodyGroup.add(underbody);

  const skirtGeo = track(new THREE.BoxGeometry(0.14, 0.24, 3.6));
  const skirtL = new THREE.Mesh(skirtGeo, carbonMat);
  skirtL.position.set(-1.14, 0.44, 0);
  const skirtR = new THREE.Mesh(skirtGeo, carbonMat);
  skirtR.position.set(1.14, 0.44, 0);
  bodyGroup.add(skirtL, skirtR);

  // Lower Bus Beltline Body Hull (z = -3.86..+3.86, y = 0.56..1.38)
  const lowerHullGeo = track(new THREE.BoxGeometry(2.38, 0.84, 7.72));
  const lowerHull = new THREE.Mesh(lowerHullGeo, cabPaintMat);
  lowerHull.position.set(0, 0.96, 0);
  lowerHull.castShadow = enableShadows;
  lowerHull.receiveShadow = enableShadows;
  bodyGroup.add(lowerHull);

  // Sculpted Wheel-Well Arch Flares, Rear Rubber Mudflaps & Side Rub-Rail Trim
  const archGeo = track(new THREE.TorusGeometry(0.57, 0.075, 8, 16, Math.PI));
  archGeo.rotateY(Math.PI / 2);
  const mudflapGeo = track(new THREE.BoxGeometry(0.46, 0.28, 0.05));
  const sideLampGeo = track(new THREE.BoxGeometry(0.05, 0.06, 0.16));
  const luggageSeamGeo = track(new THREE.BoxGeometry(0.03, 0.56, 0.03));
  for (const side of [-1, 1]) {
    for (const wz of [-2.42, 2.38]) {
      const arch = new THREE.Mesh(archGeo, carbonMat);
      arch.position.set(side * 1.18, 0.54, wz);
      bodyGroup.add(arch);

      const flap = new THREE.Mesh(mudflapGeo, tireMat);
      flap.position.set(side * 1.08, 0.28, wz + 0.55);
      bodyGroup.add(flap);
    }
    for (const sz of [-2.8, -0.9, 0.9, 2.8]) {
      const sideMarker = new THREE.Mesh(sideLampGeo, sz > 1.5 ? taillightMat : amberSignalMat);
      sideMarker.position.set(side * 1.195, 0.64, sz);
      bodyGroup.add(sideMarker);
    }
    for (const lz of [-1.25, 0.0, 1.25]) {
      const seam = new THREE.Mesh(luggageSeamGeo, chassisMat);
      seam.position.set(side * 1.195, 0.88, lz);
      bodyGroup.add(seam);
    }
  }

  // Checkered Metro Transit Livery Stripe running full bus length
  const doorStripeGeo = track(new THREE.BoxGeometry(2.41, 0.2, 7.2));
  const doorStripe = new THREE.Mesh(doorStripeGeo, checkerStripeMat);
  doorStripe.position.set(0, 1.06, 0);
  bodyGroup.add(doorStripe);

  // Front Recessed Grille, Chrome Badges, Quad Coach Headlights & Amber Clearance Lights
  const grilleSurroundGeo = track(new THREE.BoxGeometry(1.76, 0.36, 0.1));
  const grilleSurround = new THREE.Mesh(grilleSurroundGeo, chromeMat);
  grilleSurround.position.set(0, 0.82, -3.86);
  const grilleMeshGeo = track(new THREE.BoxGeometry(1.62, 0.28, 0.12));
  const grilleMesh = new THREE.Mesh(grilleMeshGeo, chassisMat);
  grilleMesh.position.set(0, 0.82, -3.87);
  bodyGroup.add(grilleSurround, grilleMesh);

  const lampGeo = track(new THREE.BoxGeometry(0.32, 0.16, 0.08));
  const blinkerGeo = track(new THREE.BoxGeometry(0.12, 0.16, 0.09));
  for (const side of [-1, 1]) {
    const hLamp = new THREE.Mesh(lampGeo, headlightMat);
    hLamp.position.set(side * 0.84, 0.84, -3.86);
    const blinker = new THREE.Mesh(blinkerGeo, amberSignalMat);
    blinker.position.set(side * 1.07, 0.84, -3.85);
    bodyGroup.add(hLamp, blinker);
  }

  // Twin Articulated Windshield Wipers
  const wiperPivots: THREE.Group[] = [];
  const wiperArmGeo = track(new THREE.BoxGeometry(0.035, 0.56, 0.03));
  const wiperBladeGeo = track(new THREE.BoxGeometry(0.045, 0.42, 0.04));
  for (const wx of [-0.52, 0.52]) {
    const wp = new THREE.Group();
    wp.position.set(wx, 1.38, -3.86);
    const arm = new THREE.Mesh(wiperArmGeo, chassisMat);
    arm.position.set(0.12, 0.24, 0);
    arm.rotation.z = -0.35;
    const blade = new THREE.Mesh(wiperBladeGeo, carbonMat);
    blade.position.set(0.24, 0.44, 0);
    blade.rotation.z = -0.15;
    wp.add(arm, blade);
    exteriorCabGroup.add(wp);
    wiperPivots.push(wp);
  }

  // Rear Coach Engine Louvers, Wraparound Taillights & VICE-BUS Plate
  const rearVentGeo = track(new THREE.BoxGeometry(1.68, 0.56, 0.08));
  const rearVent = new THREE.Mesh(rearVentGeo, carbonMat);
  rearVent.position.set(0, 0.96, 3.86);
  const tailGeo = track(new THREE.BoxGeometry(0.24, 0.56, 0.1));
  const tailL = new THREE.Mesh(tailGeo, taillightMat);
  tailL.position.set(-1.02, 1.02, 3.86);
  const tailR = new THREE.Mesh(tailGeo, taillightMat);
  tailR.position.set(1.02, 1.02, 3.86);

  const rearDiffuserGeo = track(new THREE.BoxGeometry(2.26, 0.24, 0.16));
  const rearDiffuser = new THREE.Mesh(rearDiffuserGeo, carbonMat);
  rearDiffuser.position.set(0, 0.44, 3.84);

  const plateTex = track(createPlateTexture());
  const plateMat = track(new THREE.MeshBasicMaterial({ map: plateTex }));
  const plateGeo = track(new THREE.PlaneGeometry(0.56, 0.26));
  const rearPlate = new THREE.Mesh(plateGeo, plateMat);
  rearPlate.position.set(0, 0.68, 3.91);
  bodyGroup.add(rearVent, tailL, tailR, rearDiffuser, rearPlate);

  // Dual Rear Coach Exhaust Pipes + Vertical Chrome Stacks & Nitro Glow Rings
  const pipeGeo = track(new THREE.CylinderGeometry(0.085, 0.09, 0.34, 12));
  pipeGeo.rotateX(Math.PI / 2);
  const turboRingGeo = track(new THREE.TorusGeometry(0.08, 0.022, 8, 14));
  const stackGeo = track(new THREE.CylinderGeometry(0.065, 0.075, 1.65, 10));
  for (const side of [-1, 1]) {
    const pipe = new THREE.Mesh(pipeGeo, chromeMat);
    pipe.position.set(side * 0.72, 0.42, 3.94);
    const ring = new THREE.Mesh(turboRingGeo, turboGlowMat);
    ring.position.set(side * 0.72, 0.42, 4.1);
    const stack = new THREE.Mesh(stackGeo, chromeMat);
    stack.position.set(side * 0.96, 2.02, 3.74);
    bodyGroup.add(pipe, ring, stack);
  }

  // Dual Wide Transit Side Wing Mirrors with Reflective Mirror Glass Faces
  const mirrorArmGeo = track(new THREE.BoxGeometry(0.24, 0.045, 0.06));
  const mirrorHeadGeo = track(new THREE.BoxGeometry(0.14, 0.38, 0.16));
  const mirrorFaceExtGeo = track(new THREE.PlaneGeometry(0.11, 0.32));
  for (const side of [-1, 1]) {
    const mArm = new THREE.Mesh(mirrorArmGeo, chromeMat);
    mArm.position.set(side * 1.24, 2.08, -3.72);
    const mHead = new THREE.Mesh(mirrorHeadGeo, carbonMat);
    mHead.position.set(side * 1.35, 1.94, -3.72);
    const mFace = new THREE.Mesh(mirrorFaceExtGeo, chromeMat);
    mFace.position.set(side * 1.35, 1.94, -3.635);
    bodyGroup.add(mArm, mHead, mFace);
  }

  // 2. Exterior Bus Coach Upper Shell: Illuminated Interior Cabin + Tinted Semi-Transparent Window Panes
  const extCabinFloorGeo = track(new THREE.BoxGeometry(2.16, 0.06, 7.2));
  const extCabinFloor = new THREE.Mesh(extCabinFloorGeo, chassisMat);
  extCabinFloor.position.set(0, 1.36, 0);
  const extCeilingGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfde68a,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    }),
  );
  const extCeilingStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.04, 6.6)), extCeilingGlowMat);
  extCeilingStrip.position.set(0, 2.46, 0);
  const extSeatMat = track(new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65 }));
  const extSeatGeo = track(new THREE.BoxGeometry(0.76, 0.36, 0.44));
  const extSeatBackGeo = track(new THREE.BoxGeometry(0.76, 0.56, 0.1));
  const extPoleGeo = track(new THREE.CylinderGeometry(0.02, 0.02, 1.15, 6));
  for (let row = 0; row < 5; row++) {
    const sz = -1.35 + row * 1.05;
    for (const side of [-1, 1]) {
      const sb = new THREE.Mesh(extSeatGeo, extSeatMat);
      sb.position.set(side * 0.64, 1.54, sz);
      const bk = new THREE.Mesh(extSeatBackGeo, extSeatMat);
      bk.position.set(side * 0.64, 1.82, sz + 0.16);
      exteriorCabGroup.add(sb, bk);
    }
    const gp = new THREE.Mesh(extPoleGeo, chromeMat);
    gp.position.set(-0.22, 1.92, sz - 0.16);
    exteriorCabGroup.add(gp);
  }
  exteriorCabGroup.add(extCabinFloor, extCeilingStrip);

  // Visible Seated Onboard Passenger Group inside Cabin (toggled via setPassengersAboard)
  const onboardRiders: THREE.Group[] = [];
  const riderColors = [0x2dd4bf, 0xf472b6, 0xfbbf24, 0x38bdf8];
  const riderSeats: [number, number][] = [
    [-0.64, -1.3],
    [0.64, -0.25],
    [-0.64, 0.8],
    [0.64, 1.85],
  ];
  const onboardSkinMat = track(new THREE.MeshStandardMaterial({ color: 0xe6b89c, roughness: 0.65 }));
  const onboardHairMat = track(new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.75 }));
  const onboardTorsoGeo = track(new THREE.BoxGeometry(0.38, 0.44, 0.24));
  const onboardHeadGeo = track(new THREE.SphereGeometry(0.15, 10, 10));
  const onboardHairGeo = track(new THREE.SphereGeometry(0.16, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55));
  for (let i = 0; i < riderSeats.length; i++) {
    const [sx, sz] = riderSeats[i];
    const rGrp = new THREE.Group();
    rGrp.position.set(sx, 1.72, sz);
    const rShirtMat = track(new THREE.MeshStandardMaterial({ color: riderColors[i], roughness: 0.55 }));
    const rTorso = new THREE.Mesh(onboardTorsoGeo, rShirtMat);
    rTorso.position.y = 0.2;
    const rHead = new THREE.Mesh(onboardHeadGeo, onboardSkinMat);
    rHead.position.y = 0.54;
    const rHair = new THREE.Mesh(onboardHairGeo, onboardHairMat);
    rHair.position.y = 0.56;
    rGrp.add(rTorso, rHead, rHair);
    rGrp.visible = false;
    exteriorCabGroup.add(rGrp);
    onboardRiders.push(rGrp);
  }

  // Semi-Transparent Tinted Glass Side Walls, Panoramic Front Windshield & Rear Glass
  const sideGlassGeo = track(new THREE.BoxGeometry(0.05, 1.14, 7.45));
  const sideGlassL = new THREE.Mesh(sideGlassGeo, glassMat);
  sideGlassL.position.set(-1.14, 1.92, 0);
  const sideGlassR = new THREE.Mesh(sideGlassGeo, glassMat);
  sideGlassR.position.set(1.14, 1.92, 0);
  const endGlassGeo = track(new THREE.BoxGeometry(2.22, 1.14, 0.05));
  const frontGlass = new THREE.Mesh(endGlassGeo, glassMat);
  frontGlass.position.set(0, 1.92, -3.76);
  const rearGlass = new THREE.Mesh(endGlassGeo, glassMat);
  rearGlass.position.set(0, 1.92, 3.76);
  exteriorCabGroup.add(sideGlassL, sideGlassR, frontGlass, rearGlass);

  // Painted Structural Corner Pillars & Window Mullions around bus perimeter
  const cornerPillarGeo = track(new THREE.BoxGeometry(0.18, 1.24, 0.2));
  const pillarPositions: [number, number][] = [
    [-1.12, -3.76],
    [1.12, -3.76],
    [-1.12, 3.76],
    [1.12, 3.76],
  ];
  for (const [px, pz] of pillarPositions) {
    const pil = new THREE.Mesh(cornerPillarGeo, cabPaintMat);
    pil.position.set(px, 1.92, pz);
    pil.castShadow = enableShadows;
    exteriorCabGroup.add(pil);
  }

  const sideMullionGeo = track(new THREE.BoxGeometry(0.1, 1.18, 0.14));
  for (const mz of [-2.4, -1.1, 0.2, 1.5, 2.75]) {
    for (const side of [-1, 1]) {
      const mul = new THREE.Mesh(sideMullionGeo, cabPaintMat);
      mul.position.set(side * 1.15, 1.92, mz);
      exteriorCabGroup.add(mul);
    }
  }

  // Right-Hand Curbside Bi-Fold Glass Entry Door Frame + Warm Entry Step Light
  const doorFrameGeo = track(new THREE.BoxGeometry(0.08, 1.72, 1.12));
  const curbDoor = new THREE.Mesh(doorFrameGeo, carbonMat);
  curbDoor.position.set(1.18, 1.48, -3.02);
  const doorWindowGeo = track(new THREE.BoxGeometry(0.1, 1.32, 0.88));
  const curbDoorGlass = new THREE.Mesh(doorWindowGeo, glassMat);
  curbDoorGlass.position.set(1.19, 1.54, -3.02);
  exteriorCabGroup.add(curbDoor, curbDoorGlass);

  // Painted Roof Crown + White Heat-Reflective Transit Roof Deck
  const extRoofGeo = track(new THREE.BoxGeometry(2.36, 0.2, 7.68));
  const extRoof = new THREE.Mesh(extRoofGeo, roofWhiteMat);
  extRoof.position.set(0, 2.58, 0);
  extRoof.castShadow = enableShadows;
  exteriorCabGroup.add(extRoof);

  // Sloped Illuminated Front Destination LED Brow ("01 VICE EXPRESS")
  const destHousingGeo = track(new THREE.BoxGeometry(1.94, 0.28, 0.18));
  const destHousing = new THREE.Mesh(destHousingGeo, chassisMat);
  destHousing.position.set(0, 2.48, -3.79);
  const destScreenGeo = track(new THREE.PlaneGeometry(1.78, 0.22));
  const destScreen = new THREE.Mesh(destScreenGeo, taxiSignMat);
  destScreen.position.set(0, 2.48, -3.89);
  destScreen.rotation.y = Math.PI;
  exteriorCabGroup.add(destHousing, destScreen);

  // Amber & Red Rooftop Marker Lights
  const markerGeo = track(new THREE.BoxGeometry(0.14, 0.08, 0.08));
  for (const mx of [-0.95, -0.35, 0, 0.35, 0.95]) {
    const fMark = new THREE.Mesh(markerGeo, amberSignalMat);
    fMark.position.set(mx, 2.66, -3.82);
    const rMark = new THREE.Mesh(markerGeo, taillightMat);
    rMark.position.set(mx, 2.66, 3.82);
    exteriorCabGroup.add(fMark, rMark);
  }

  // Twin Rooftop Climate HVAC Units
  const hvacGeo = track(new THREE.BoxGeometry(1.52, 0.22, 1.45));
  const hvacF = new THREE.Mesh(hvacGeo, roofWhiteMat);
  hvacF.position.set(0, 2.76, -1.05);
  hvacF.castShadow = enableShadows;
  const hvacR = new THREE.Mesh(hvacGeo, roofWhiteMat);
  hvacR.position.set(0, 2.76, 1.55);
  hvacR.castShadow = enableShadows;
  exteriorCabGroup.add(hvacF, hvacR);

  const beaconLight = new THREE.PointLight(0xffaa33, 0.8, 12, 2);
  beaconLight.position.set(0, 3.05, -2.8);
  bodyGroup.add(beaconLight);

  // 2b. First-Person Inside Bus Driver Deck (WITH FULL ROOF, HEADLINER, MIRROR, AISLE SEATS, FAREBOX & RADIO)
  const dashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.78,
      metalness: 0.2,
    }),
  );
  const headlinerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1f2937,
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  const seatVinylMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f766e,
      roughness: 0.65,
      metalness: 0.1,
    }),
  );
  const mirrorGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.1,
      metalness: 0.94,
    }),
  );
  const speedDialMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  );
  const turboDialMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  );
  const fareboxTex = track(createBusFareboxTexture());
  const fareboxScreenMat = track(new THREE.MeshBasicMaterial({ map: fareboxTex }));
  const radioTex = track(createSynthRadioFaceTexture());
  const radioScreenMat = track(new THREE.MeshBasicMaterial({ map: radioTex }));

  // Full Bus Interior Roof, Acoustic Headliner, Side Rails & Panoramic Windshield Header
  const intRoofOuterGeo = track(new THREE.BoxGeometry(2.38, 0.1, 7.66));
  const intRoofOuter = new THREE.Mesh(intRoofOuterGeo, roofWhiteMat);
  intRoofOuter.position.set(0, 2.68, 0);
  intRoofOuter.castShadow = enableShadows;

  const headlinerGeo = track(new THREE.BoxGeometry(2.22, 0.06, 7.45));
  const headliner = new THREE.Mesh(headlinerGeo, headlinerMat);
  headliner.position.set(0, 2.6, 0);

  const intPillarGeo = track(new THREE.BoxGeometry(0.11, 1.34, 0.14));
  const intPillarL = new THREE.Mesh(intPillarGeo, cabPaintMat);
  intPillarL.position.set(-1.14, 1.98, -3.72);
  const intPillarR = new THREE.Mesh(intPillarGeo, cabPaintMat);
  intPillarR.position.set(1.14, 1.98, -3.72);

  const visorHeaderGeo = track(new THREE.BoxGeometry(2.32, 0.16, 0.22));
  const visorHeader = new THREE.Mesh(visorHeaderGeo, cabPaintMat);
  visorHeader.position.set(0, 2.54, -3.68);

  // Driver Sun Visor, Wide Overhead Passenger Mirror & Dome Light
  const sunVisorGeo = track(new THREE.BoxGeometry(0.86, 0.04, 0.2));
  const sunVisorL = new THREE.Mesh(sunVisorGeo, dashMat);
  sunVisorL.position.set(-0.46, 2.44, -3.56);
  sunVisorL.rotation.x = 0.24;

  const mirrorStalkGeo = track(new THREE.CylinderGeometry(0.016, 0.016, 0.14, 8));
  const mirrorStalk = new THREE.Mesh(mirrorStalkGeo, chassisMat);
  mirrorStalk.position.set(0.04, 2.46, -3.54);
  const mirrorFrameGeo = track(new THREE.BoxGeometry(0.42, 0.11, 0.035));
  const mirrorFrame = new THREE.Mesh(mirrorFrameGeo, dashMat);
  mirrorFrame.position.set(0.04, 2.38, -3.51);
  mirrorFrame.rotation.y = 0.16;
  const mirrorFaceGeo = track(new THREE.PlaneGeometry(0.37, 0.085));
  const mirrorFace = new THREE.Mesh(mirrorFaceGeo, mirrorGlassMat);
  mirrorFace.position.set(0.04, 2.38, -3.49);
  mirrorFace.rotation.y = 0.16;

  const domeLightGeo = track(new THREE.BoxGeometry(0.32, 0.03, 0.14));
  const domeLight = new THREE.Mesh(domeLightGeo, headlightMat);
  domeLight.position.set(-0.4, 2.55, -2.7);

  // Side Framing & Rear Cabin Aisle Seats + Chrome Stanchion Poles
  const sideWallGeo = track(new THREE.BoxGeometry(0.08, 1.24, 7.4));
  const sideWallL = new THREE.Mesh(sideWallGeo, dashMat);
  sideWallL.position.set(-1.16, 1.0, 0);
  const sideWallR = new THREE.Mesh(sideWallGeo, dashMat);
  sideWallR.position.set(1.16, 1.0, 0);

  const seatBaseGeo = track(new THREE.BoxGeometry(0.84, 0.42, 0.48));
  const seatBackGeo = track(new THREE.BoxGeometry(0.84, 0.62, 0.12));
  const poleGeo = track(new THREE.CylinderGeometry(0.022, 0.022, 1.72, 8));
  for (let row = 0; row < 5; row++) {
    const sz = -1.35 + row * 1.05;
    for (const side of [-1, 1]) {
      const sBase = new THREE.Mesh(seatBaseGeo, seatVinylMat);
      sBase.position.set(side * 0.66, 0.82, sz);
      const sBack = new THREE.Mesh(seatBackGeo, seatVinylMat);
      sBack.position.set(side * 0.66, 1.18, sz + 0.18);
      interiorCabGroup.add(sBase, sBack);
    }
    const grabPole = new THREE.Mesh(poleGeo, chromeMat);
    grabPole.position.set(-0.24, 1.72, sz - 0.18);
    interiorCabGroup.add(grabPole);
  }
  const rearBulkheadGeo = track(new THREE.BoxGeometry(2.26, 1.9, 0.12));
  const rearBulkhead = new THREE.Mesh(rearBulkheadGeo, dashMat);
  rearBulkhead.position.set(0, 1.65, 3.74);

  // Wraparound Bus Driver Dashboard, Binnacle, Digital Farebox & Lo-Fi Synthwave Radio Deck
  const dashBoardGeo = track(new THREE.BoxGeometry(2.22, 0.36, 0.62));
  const dashBoard = new THREE.Mesh(dashBoardGeo, dashMat);
  dashBoard.position.set(0, 1.24, -3.54);

  const binnacleGeo = track(new THREE.BoxGeometry(0.76, 0.22, 0.22));
  const binnacle = new THREE.Mesh(binnacleGeo, dashMat);
  binnacle.position.set(-0.44, 1.47, -3.45);

  const dialGeo = track(new THREE.CylinderGeometry(0.075, 0.075, 0.024, 16));
  dialGeo.rotateX(Math.PI / 2);
  const speedDial = new THREE.Mesh(dialGeo, speedDialMat);
  speedDial.position.set(-0.58, 1.48, -3.33);
  const turboDial = new THREE.Mesh(dialGeo, turboDialMat);
  turboDial.position.set(-0.3, 1.48, -3.33);

  // Digital Farebox Console (center-right)
  const fareboxPodGeo = track(new THREE.BoxGeometry(0.42, 0.24, 0.14));
  const fareboxPod = new THREE.Mesh(fareboxPodGeo, dashMat);
  fareboxPod.position.set(0.12, 1.48, -3.42);
  fareboxPod.rotation.y = -0.22;
  const fareboxFaceGeo = track(new THREE.PlaneGeometry(0.38, 0.19));
  const fareboxFace = new THREE.Mesh(fareboxFaceGeo, fareboxScreenMat);
  fareboxFace.position.set(0.1, 1.48, -3.345);
  fareboxFace.rotation.y = -0.22;

  // Lo-Fi Synthwave Radio Deck Screen (right side of driver dash)
  const radioPodGeo = track(new THREE.BoxGeometry(0.42, 0.21, 0.14));
  const radioPod = new THREE.Mesh(radioPodGeo, carbonMat);
  radioPod.position.set(0.58, 1.46, -3.38);
  radioPod.rotation.y = -0.34;
  const radioFaceGeo = track(new THREE.PlaneGeometry(0.38, 0.17));
  const radioFace = new THREE.Mesh(radioFaceGeo, radioScreenMat);
  radioFace.position.set(0.56, 1.46, -3.305);
  radioFace.rotation.y = -0.34;

  // Large Flat-Angled Commercial Transit Steering Wheel (centered on driver seat x = -0.44)
  const colGeo = track(new THREE.CylinderGeometry(0.05, 0.058, 0.34, 10));
  colGeo.rotateX(Math.PI / 2 - 0.62);
  const steerCol = new THREE.Mesh(colGeo, chassisMat);
  steerCol.position.set(-0.44, 1.36, -3.34);

  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.position.set(-0.44, 1.5, -3.19);
  steeringWheelPivot.rotation.x = 0.62;

  const wheelRimGeo = track(new THREE.TorusGeometry(0.24, 0.025, 10, 26));
  const wheelRim = new THREE.Mesh(wheelRimGeo, dashMat);
  const wheelHubGeo = track(new THREE.CylinderGeometry(0.068, 0.068, 0.036, 12));
  wheelHubGeo.rotateX(Math.PI / 2);
  const wheelHub = new THREE.Mesh(wheelHubGeo, accentTrimMat);
  const spokeHGeo = track(new THREE.BoxGeometry(0.44, 0.032, 0.024));
  const spokeH = new THREE.Mesh(spokeHGeo, chromeMat);
  const spokeVGeo = track(new THREE.BoxGeometry(0.032, 0.21, 0.024));
  const spokeV = new THREE.Mesh(spokeVGeo, chromeMat);
  spokeV.position.y = -0.105;
  steeringWheelPivot.add(wheelRim, wheelHub, spokeH, spokeV);

  // Pneumatic Curb Door Lever beside driver
  const leverStemGeo = track(new THREE.CylinderGeometry(0.015, 0.02, 0.22, 8));
  const doorLever = new THREE.Mesh(leverStemGeo, chromeMat);
  doorLever.position.set(-0.84, 1.38, -3.3);
  doorLever.rotation.x = 0.2;
  const leverKnobGeo = track(new THREE.SphereGeometry(0.034, 10, 10));
  const doorKnob = new THREE.Mesh(leverKnobGeo, taillightMat);
  doorKnob.position.set(-0.84, 1.49, -3.27);

  interiorCabGroup.add(
    intRoofOuter,
    headliner,
    intPillarL,
    intPillarR,
    visorHeader,
    sunVisorL,
    mirrorStalk,
    mirrorFrame,
    mirrorFace,
    domeLight,
    sideWallL,
    sideWallR,
    rearBulkhead,
    dashBoard,
    binnacle,
    speedDial,
    turboDial,
    fareboxPod,
    fareboxFace,
    radioPod,
    radioFace,
    steerCol,
    steeringWheelPivot,
    doorLever,
    doorKnob,
  );

  // 3. Optional Roof & Rear Bus Aero Upgrades
  if (roofGear === 'strobe-bar') {
    const barGeo = track(new THREE.BoxGeometry(1.96, 0.14, 0.34));
    const barFrame = new THREE.Mesh(barGeo, chassisMat);
    barFrame.position.set(0, 2.74, -2.75);
    const podGeo = track(new THREE.BoxGeometry(0.48, 0.16, 0.36));
    const cyanStrobeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x2dd4bf,
        emissiveIntensity: 1.55,
        roughness: 0.14,
      }),
    );
    const podL = new THREE.Mesh(podGeo, cyanStrobeMat);
    podL.position.set(-0.68, 2.75, -2.75);
    const podR = new THREE.Mesh(podGeo, beaconMat);
    podR.position.set(0.68, 2.75, -2.75);
    exteriorCabGroup.add(barFrame, podL, podR);
  } else if (roofGear === 'alpine-rack') {
    const railGeo = track(new THREE.BoxGeometry(0.08, 0.1, 3.2));
    const railL = new THREE.Mesh(railGeo, chromeMat);
    railL.position.set(-0.92, 2.73, 0.25);
    const railR = new THREE.Mesh(railGeo, chromeMat);
    railR.position.set(0.92, 2.73, 0.25);

    const boardGeo = track(new THREE.BoxGeometry(0.48, 0.06, 2.85));
    const boardAMat = track(
      new THREE.MeshPhysicalMaterial({ color: 0x2dd4bf, roughness: 0.2, clearcoat: 0.9 }),
    );
    const boardBMat = track(
      new THREE.MeshPhysicalMaterial({ color: 0xf472b6, roughness: 0.2, clearcoat: 0.9 }),
    );
    const boardL = new THREE.Mesh(boardGeo, boardAMat);
    boardL.position.set(-0.52, 2.82, 0.25);
    const boardR = new THREE.Mesh(boardGeo, boardBMat);
    boardR.position.set(0.52, 2.82, 0.25);
    exteriorCabGroup.add(railL, railR, boardL, boardR);
  } else if (roofGear === 'salt-spreader') {
    const wingBladeGeo = track(new THREE.BoxGeometry(2.28, 0.08, 0.42));
    const wingBlade = new THREE.Mesh(wingBladeGeo, carbonMat);
    wingBlade.position.set(0, 2.78, 3.55);
    wingBlade.rotation.x = 0.12;
    wingBlade.castShadow = enableShadows;
    const pylonGeo = track(new THREE.BoxGeometry(0.08, 0.26, 0.24));
    const pylonL = new THREE.Mesh(pylonGeo, chassisMat);
    pylonL.position.set(-0.76, 2.66, 3.55);
    const pylonR = new THREE.Mesh(pylonGeo, chassisMat);
    pylonR.position.set(0.76, 2.66, 3.55);
    const whipGeo = track(new THREE.CylinderGeometry(0.012, 0.02, 0.95, 6));
    const whip = new THREE.Mesh(whipGeo, chromeMat);
    whip.position.set(-1.02, 2.95, 3.45);
    whip.rotation.x = -0.18;
    bodyGroup.add(wingBlade, pylonL, pylonR, whip);
  }

  // 4. Full-Length Underglow Neon LEDs
  const underglowHex =
    underglow === 'aurora-teal'
      ? 0x2dd4bf
      : underglow === 'hearth-amber'
        ? 0xf59e0b
        : underglow === 'alpine-cyan'
          ? 0x38bdf8
          : null;
  let underglowLight: THREE.PointLight | null = null;
  if (underglowHex !== null) {
    const glowBarMat = track(
      new THREE.MeshStandardMaterial({
        color: underglowHex,
        emissive: underglowHex,
        emissiveIntensity: 2.1,
        roughness: 0.2,
      }),
    );
    const sideBarGeo = track(new THREE.BoxGeometry(0.08, 0.05, 5.4));
    const barL = new THREE.Mesh(sideBarGeo, glowBarMat);
    barL.position.set(-1.1, 0.28, 0);
    const barR = new THREE.Mesh(sideBarGeo, glowBarMat);
    barR.position.set(1.1, 0.28, 0);
    bodyGroup.add(barL, barR);

    underglowLight = new THREE.PointLight(underglowHex, 2.2, 12.0, 2);
    underglowLight.position.set(0, 0.34, 0);
    bodyGroup.add(underglowLight);
  }

  // 5. HID Coach Headlight Beams & Volumetric Glow Cones
  const lampLvl = upgrades.alpineLamps ?? 0;
  const beamGeo = track(new THREE.ConeGeometry(1.65 + lampLvl * 0.28, 9.2 + lampLvl * 1.4, 12, 1, true));
  beamGeo.translate(0, -(9.2 + lampLvl * 1.4) / 2, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe9b0,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beamMeshLeft = new THREE.Mesh(beamGeo, beamMat);
  beamMeshLeft.position.set(-0.84, 0.84, -3.9);
  const beamMeshRight = new THREE.Mesh(beamGeo, beamMat);
  beamMeshRight.position.set(0.84, 0.84, -3.9);
  bodyGroup.add(beamMeshLeft, beamMeshRight);

  const headlightLeft = new THREE.SpotLight(0xffe7a8, 0, 28 + lampLvl * 4, Math.PI / 4.8, 0.55, 1.4);
  headlightLeft.position.set(-0.84, 0.88, -3.84);
  headlightLeft.target.position.set(-0.9, 0.0, -14.5);
  bodyGroup.add(headlightLeft, headlightLeft.target);

  const headlightRight = new THREE.SpotLight(0xffe7a8, 0, 28 + lampLvl * 4, Math.PI / 4.8, 0.55, 1.4);
  headlightRight.position.set(0.84, 0.88, -3.84);
  headlightRight.target.position.set(0.9, 0.0, -14.5);
  bodyGroup.add(headlightRight, headlightRight.target);

  // 6. Front Bus Bumper / Aero Splitter / Cowcatcher Assembly
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.48, -3.92);
  bodyGroup.add(bladeGroup);

  const rearBumperGeo = track(new THREE.BoxGeometry(2.36, 0.22, 0.18));
  const rearBumper = new THREE.Mesh(rearBumperGeo, bladeStyle === 'dozer-wing' ? carbonMat : chromeMat);
  rearBumper.position.set(0, 0.5, 3.9);
  bodyGroup.add(rearBumper);

  if (bladeStyle === 'v-blade') {
    const frontBarGeo = track(new THREE.BoxGeometry(2.38, 0.22, 0.18));
    const frontBar = new THREE.Mesh(frontBarGeo, chromeMat);
    const guardGeo = track(new THREE.BoxGeometry(0.1, 0.3, 0.2));
    const guardL = new THREE.Mesh(guardGeo, carbonMat);
    guardL.position.set(-0.56, 0.04, -0.06);
    const guardR = new THREE.Mesh(guardGeo, carbonMat);
    guardR.position.set(0.56, 0.04, -0.06);
    bladeGroup.add(frontBar, guardL, guardR);
  } else if (bladeStyle === 'dozer-wing') {
    const splitterGeo = track(new THREE.BoxGeometry(2.48, 0.07, 0.42));
    const splitter = new THREE.Mesh(splitterGeo, carbonMat);
    splitter.position.set(0, -0.1, -0.1);
    const canardGeo = track(new THREE.BoxGeometry(0.07, 0.2, 0.3));
    const canardL = new THREE.Mesh(canardGeo, accentTrimMat);
    canardL.position.set(-1.22, 0, -0.04);
    const canardR = new THREE.Mesh(canardGeo, accentTrimMat);
    canardR.position.set(1.22, 0, -0.04);
    bladeGroup.add(splitter, canardL, canardR);
  } else {
    const bullMainGeo = track(new THREE.BoxGeometry(2.02, 0.34, 0.22));
    const bullMain = new THREE.Mesh(bullMainGeo, chassisMat);
    const uprightGeo = track(new THREE.BoxGeometry(0.13, 0.58, 0.22));
    const uprightL = new THREE.Mesh(uprightGeo, carbonMat);
    uprightL.position.set(-0.58, 0.14, -0.06);
    const uprightR = new THREE.Mesh(uprightGeo, carbonMat);
    uprightR.position.set(0.58, 0.14, -0.06);
    const topPipeGeo = track(new THREE.CylinderGeometry(0.04, 0.04, 1.92, 10));
    topPipeGeo.rotateZ(Math.PI / 2);
    const topPipe = new THREE.Mesh(topPipeGeo, chromeMat);
    topPipe.position.set(0, 0.36, -0.06);
    bladeGroup.add(bullMain, uprightL, uprightR, topPipe);
  }

  // 7. Heavy 22.5" Commercial Transit Bus Wheels (long wheelbase: front z=-2.42, rear z=+2.38)
  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const tireLvl = upgrades.studdedTires ?? 0;

  const wheelGeoFront = track(new THREE.CylinderGeometry(0.48, 0.48, 0.38, 22));
  wheelGeoFront.rotateZ(Math.PI / 2);
  const wheelGeoRear = track(new THREE.CylinderGeometry(0.48, 0.48, 0.54, 22));
  wheelGeoRear.rotateZ(Math.PI / 2);
  const rimBarrelFrontGeo = track(new THREE.CylinderGeometry(0.31, 0.31, 0.4, 18));
  rimBarrelFrontGeo.rotateZ(Math.PI / 2);
  const rimBarrelRearGeo = track(new THREE.CylinderGeometry(0.31, 0.31, 0.56, 18));
  rimBarrelRearGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.11, 0.11, 0.58, 12));
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = track(new THREE.BoxGeometry(0.405, 0.06, 0.56));
  const caliperGeo = track(new THREE.BoxGeometry(0.1, 0.16, 0.12));

  const wheelPositions: [number, number, number, boolean][] = [
    [-1.08, 0.48, -2.42, true],
    [1.08, 0.48, -2.42, true],
    [-1.04, 0.48, 2.38, false],
    [1.04, 0.48, 2.38, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    root.add(steerPivot);

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(wx < 0 ? 0.08 : -0.08, 0.1, 0.12);
    steerPivot.add(caliper);

    const tire = new THREE.Mesh(isFront ? wheelGeoFront : wheelGeoRear, tireMat);
    tire.castShadow = enableShadows;

    const rimBarrel = new THREE.Mesh(
      isFront ? rimBarrelFrontGeo : rimBarrelRearGeo,
      tireLvl >= 2 ? chromeMat : carbonMat,
    );
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    tire.add(rimBarrel, hub);

    for (let s = 0; s < 5; s++) {
      const spoke = new THREE.Mesh(spokeGeo, chromeMat);
      spoke.rotation.x = (s / 5) * Math.PI;
      tire.add(spoke);
    }

    steerPivot.add(tire);
    wheels.push(tire);
    if (isFront) frontSteerPivots.push(steerPivot);
  }

  return {
    root,
    bodyGroup,
    bladeGroup,
    exteriorCabGroup,
    interiorCabGroup,
    steeringWheelPivot,
    wiperPivots,
    beaconMat,
    taxiSignMat,
    beaconLight,
    headlightMat,
    taillightMat,
    headlightLeft,
    headlightRight,
    beamMeshLeft,
    beamMeshRight,
    underglowLight,
    wheels,
    frontSteerPivots,
    turboGlowMat,
    setInsideCabMode: (inside: boolean) => {
      exteriorCabGroup.visible = !inside;
      interiorCabGroup.visible = inside;
    },
    setPassengersAboard: (count: number) => {
      const clamped = Math.max(0, Math.min(onboardRiders.length, Math.round(count)));
      onboardRiders.forEach((rider, idx) => {
        rider.visible = idx < clamped;
      });
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export interface VillagePropsBundle {
  group: THREE.Group;
  windowMaterials: THREE.MeshStandardMaterial[];
  lampGlassMaterials: THREE.MeshStandardMaterial[];
  lampLights: THREE.PointLight[];
  colliders: { x: number; z: number; radius: number }[];
  chimneyAnchors: THREE.Vector3[];
  policeStation: { x: number; z: number; entranceX: number; entranceZ: number };
  dispose: () => void;
}

export function buildAlpineVillageProps(
  cabins: { x: number; z: number; rotationY: number; variant: 0 | 1 | 2; scale?: number }[],
  lamps: { x: number; z: number; rotationY: number }[],
  roads: { x1: number; z1: number; x2: number; z2: number; width: number }[],
  textures: ProceduralTextures,
  enableShadows: boolean,
  isSoftwareGl: boolean,
): VillagePropsBundle {
  const group = new THREE.Group();
  const windowMaterials: THREE.MeshStandardMaterial[] = [];
  const lampGlassMaterials: THREE.MeshStandardMaterial[] = [];
  const lampLights: THREE.PointLight[] = [];
  const colliders: { x: number; z: number; radius: number }[] = [];
  const chimneyAnchors: THREE.Vector3[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // 1. Hero Art Deco Stucco Hotels, Clubs & Terminals (scaled for big metropolis blocks)
  const plinthMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormalMap,
      roughnessMap: textures.rockRoughnessMap,
      color: 0xd6cfc2,
      roughness: 0.85,
      metalness: 0.04,
    }),
  );

  const stuccoColors = [0xf8ede3, 0xfcd5ce, 0xd8f3dc];
  const stuccoMats = stuccoColors.map((hex) =>
    track(
      new THREE.MeshStandardMaterial({
        map: textures.woodMap,
        normalMap: textures.woodNormalMap,
        normalScale: new THREE.Vector2(0.75, 0.75),
        roughnessMap: textures.woodRoughnessMap,
        color: hex,
        roughness: 0.85,
        metalness: 0.03,
        envMapIntensity: 0.9,
      }),
    ),
  );

  const trimColors = [0x0ea5e9, 0xf43f5e, 0x10b981];
  const trimMats = trimColors.map((hex) =>
    track(
      new THREE.MeshPhysicalMaterial({
        map: textures.roofShingleMap,
        normalMap: textures.roofShingleNormalMap,
        color: hex,
        roughness: 0.42,
        metalness: 0.14,
        clearcoat: 0.5,
      }),
    ),
  );

  const neonColors = [0x38bdf8, 0xf472b6, 0x2dd4bf];
  const neonTrimMats = neonColors.map((hex) => {
    const m = track(
      new THREE.MeshStandardMaterial({
        color: hex,
        emissive: hex,
        emissiveIntensity: 1.45,
        roughness: 0.18,
      }),
    );
    lampGlassMaterials.push(m);
    return m;
  });

  const storefrontWindowMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.55,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
    }),
  );
  windowMaterials.push(storefrontWindowMat);

  const darkFrameMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.4,
      metalness: 0.78,
    }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.18,
      metalness: 0.92,
    }),
  );

  const plinthGeo = track(new THREE.BoxGeometry(4.65, 0.34, 4.05));
  const bodyGeo = track(new THREE.BoxGeometry(4.2, 3.35, 3.6));
  const upperTierGeo = track(new THREE.BoxGeometry(3.45, 1.15, 2.95));
  const decoCrownGeo = track(new THREE.BoxGeometry(1.5, 0.85, 2.4));
  const pilasterGeo = track(new THREE.BoxGeometry(0.28, 3.55, 0.24));
  const awningGeo = track(new THREE.BoxGeometry(2.45, 0.16, 1.18));
  const neonStripFrontGeo = track(new THREE.BoxGeometry(4.32, 0.09, 0.1));
  const neonCrownStripGeo = track(new THREE.BoxGeometry(1.58, 0.08, 2.48));
  const doorFrameGeo = track(new THREE.BoxGeometry(1.28, 1.85, 0.12));
  const doorGlassGeo = track(new THREE.BoxGeometry(1.06, 1.65, 0.15));
  const winFrameGeo = track(new THREE.BoxGeometry(0.95, 0.98, 0.1));
  const winGlassGeo = track(new THREE.BoxGeometry(0.78, 0.82, 0.14));
  const eyebrowGeo = track(new THREE.BoxGeometry(1.08, 0.08, 0.28));
  const shadowGeo = track(new THREE.PlaneGeometry(6.6, 5.8));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    }),
  );

  for (const c of cabins) {
    const s = (c.scale ?? 1.0) * 1.38;
    const bldg = new THREE.Group();
    bldg.position.set(c.x, 0, c.z);
    bldg.rotation.y = c.rotationY;
    bldg.scale.setScalar(s);

    const contact = new THREE.Mesh(shadowGeo, shadowMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.02;
    bldg.add(contact);

    const plinth = new THREE.Mesh(plinthGeo, plinthMat);
    plinth.position.y = 0.17;
    plinth.castShadow = enableShadows;
    plinth.receiveShadow = enableShadows;

    const mainBody = new THREE.Mesh(bodyGeo, stuccoMats[c.variant]);
    mainBody.position.y = 2.0;
    mainBody.castShadow = enableShadows;
    mainBody.receiveShadow = enableShadows;

    const upperTier = new THREE.Mesh(upperTierGeo, stuccoMats[c.variant]);
    upperTier.position.y = 4.22;
    upperTier.castShadow = enableShadows;

    const decoCrown = new THREE.Mesh(decoCrownGeo, trimMats[c.variant]);
    decoCrown.position.y = 5.18;
    decoCrown.castShadow = enableShadows;

    const neonBar1 = new THREE.Mesh(neonStripFrontGeo, neonTrimMats[c.variant]);
    neonBar1.position.set(0, 3.68, 1.82);
    const neonBar2 = new THREE.Mesh(neonCrownStripGeo, neonTrimMats[(c.variant + 1) % 3]);
    neonBar2.position.set(0, 5.42, 0);

    bldg.add(plinth, mainBody, upperTier, decoCrown, neonBar1, neonBar2);

    for (const px of [-2.06, -0.78, 0.78, 2.06]) {
      const pil = new THREE.Mesh(pilasterGeo, trimMats[c.variant]);
      pil.position.set(px, 2.08, 1.78);
      bldg.add(pil);
    }

    const doorFrame = new THREE.Mesh(doorFrameGeo, darkFrameMat);
    doorFrame.position.set(0, 1.26, 1.81);
    const doorGlass = new THREE.Mesh(doorGlassGeo, storefrontWindowMat);
    doorGlass.position.set(0, 1.24, 1.83);
    const handleBar = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.52, 0.06)),
      brassMat,
    );
    handleBar.position.set(0.14, 1.2, 1.92);

    const awning = new THREE.Mesh(awningGeo, trimMats[c.variant]);
    awning.position.set(0, 2.34, 2.34);
    const awningNeon = new THREE.Mesh(
      track(new THREE.BoxGeometry(2.5, 0.07, 1.22)),
      neonTrimMats[c.variant],
    );
    awningNeon.position.set(0, 2.26, 2.34);
    bldg.add(doorFrame, doorGlass, handleBar, awning, awningNeon);

    const winTransforms: [number, number, number, number][] = [
      [-1.42, 1.56, 1.82, 0],
      [1.42, 1.56, 1.82, 0],
      [-1.42, 2.92, 1.82, 0],
      [0, 2.92, 1.82, 0],
      [1.42, 2.92, 1.82, 0],
      [-2.12, 1.65, 0, Math.PI / 2],
      [2.12, 1.65, 0, Math.PI / 2],
    ];
    for (const [wx, wy, wz, wry] of winTransforms) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = wry;
      const eb = new THREE.Mesh(eyebrowGeo, trimMats[c.variant]);
      eb.position.set(0, 0.5, 0.12);
      wg.add(
        new THREE.Mesh(winFrameGeo, darkFrameMat),
        new THREE.Mesh(winGlassGeo, storefrontWindowMat),
        eb,
      );
      bldg.add(wg);
    }

    group.add(bldg);
    colliders.push({ x: c.x, z: c.z, radius: 3.1 * s });
  }

  // Clearance helper for skyscrapers, streetlamps, coastal palms & coral boulders
  const distToSegment = (px: number, pz: number, x1: number, z1: number, x2: number, z2: number) => {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
    return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
  };

  const isClearSpot = (x: number, z: number, minPad: number) => {
    for (const r of roads) {
      if (distToSegment(x, z, r.x1, r.z1, r.x2, r.z2) < r.width * 0.5 + minPad) return false;
    }
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < c.radius + minPad) return false;
    }
    return true;
  };

  // 1b. Vice PD Police Station Precinct Landmark (placed on clear roadside lot before skyline towers)
  let policeStation = { x: 64, z: 64, entranceX: 64, entranceZ: 56 };
  let stationRotY = Math.PI;
  let stationFound = false;

  for (let rIdx = 0; rIdx < roads.length && !stationFound; rIdx++) {
    const r = roads[rIdx];
    const segLen = Math.hypot(r.x2 - r.x1, r.z2 - r.z1);
    if (segLen < 28) continue;
    const dirX = (r.x2 - r.x1) / segLen;
    const dirZ = (r.z2 - r.z1) / segLen;
    const perpX = -dirZ;
    const perpZ = dirX;
    for (const t of [0.32, 0.68, 0.5]) {
      for (const side of [1, -1]) {
        const roadEdge = r.width * 0.5;
        const bx = r.x1 + (r.x2 - r.x1) * t + perpX * side * (roadEdge + 7.2);
        const bz = r.z1 + (r.z2 - r.z1) * t + perpZ * side * (roadEdge + 7.2);
        if (Math.abs(bx) > 96 || Math.abs(bz) > 96) continue;
        if (isClearSpot(bx, bz, 5.8)) {
          const ex = r.x1 + (r.x2 - r.x1) * t + perpX * side * (roadEdge + 1.4);
          const ez = r.z1 + (r.z2 - r.z1) * t + perpZ * side * (roadEdge + 1.4);
          policeStation = { x: bx, z: bz, entranceX: ex, entranceZ: ez };
          stationRotY = Math.atan2(ex - bx, ez - bz);
          stationFound = true;
          break;
        }
      }
      if (stationFound) break;
    }
  }

  {
    const stationGroup = new THREE.Group();
    stationGroup.position.set(policeStation.x, 0, policeStation.z);
    stationGroup.rotation.y = stationRotY;

    const pdStoneMat = track(
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.72, metalness: 0.08 }),
    );
    const pdNavyMat = track(
      new THREE.MeshStandardMaterial({ color: 0x0f274a, roughness: 0.48, metalness: 0.25 }),
    );
    const pdBlueSignMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 1.5,
        roughness: 0.18,
      }),
    );
    lampGlassMaterials.push(pdBlueSignMat);

    const pdBeaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x60a5fa,
        emissive: 0x2563eb,
        emissiveIntensity: 1.9,
        roughness: 0.12,
      }),
    );
    lampGlassMaterials.push(pdBeaconMat);

    const apron = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.16, 9.6)), plinthMat);
    apron.position.set(0, 0.08, 1.4);
    apron.receiveShadow = enableShadows;

    const mainHall = new THREE.Mesh(track(new THREE.BoxGeometry(7.2, 4.1, 5.2)), pdStoneMat);
    mainHall.position.set(0, 2.15, -0.5);
    mainHall.castShadow = enableShadows;
    mainHall.receiveShadow = enableShadows;

    const upperParapet = new THREE.Mesh(track(new THREE.BoxGeometry(7.5, 0.7, 5.5)), pdNavyMat);
    upperParapet.position.set(0, 4.5, -0.5);
    upperParapet.castShadow = enableShadows;

    const roofNeonBand = new THREE.Mesh(track(new THREE.BoxGeometry(7.62, 0.22, 5.62)), pdBlueSignMat);
    roofNeonBand.position.set(0, 4.18, -0.5);

    const garageBay = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 2.35, 0.35)), darkFrameMat);
    garageBay.position.set(0, 1.32, 2.02);

    const canopy = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.24, 1.85)), pdNavyMat);
    canopy.position.set(0, 2.75, 2.85);
    const canopyStripe = new THREE.Mesh(track(new THREE.BoxGeometry(4.48, 0.1, 1.92)), pdBlueSignMat);
    canopyStripe.position.set(0, 2.88, 2.85);

    const signTower = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.9, 0.35)), pdNavyMat);
    signTower.position.set(0, 5.25, 1.9);
    const signFace = new THREE.Mesh(track(new THREE.BoxGeometry(2.85, 0.52, 0.42)), pdBlueSignMat);
    signFace.position.set(0, 5.25, 1.92);

    const roofBeacon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.42, 0.45, 12)), pdBeaconMat);
    roofBeacon.position.set(0, 5.15, -0.5);

    stationGroup.add(
      apron,
      mainHall,
      upperParapet,
      roofNeonBand,
      garageBay,
      canopy,
      canopyStripe,
      signTower,
      signFace,
      roofBeacon,
    );

    for (const sx of [-2.4, 2.4]) {
      const win = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 1.4, 0.18)), storefrontWindowMat);
      win.position.set(sx, 2.4, 2.08);
      const bollard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.16, 0.9, 8)), pdBlueSignMat);
      bollard.position.set(sx * 0.95, 0.5, 4.15);
      stationGroup.add(win, bollard);
    }

    group.add(stationGroup);
    colliders.push({ x: policeStation.x, z: policeStation.z, radius: 4.55 });
  }

  // 2. Procedural Mega City Skyscraper Skyline (InstancedMesh for smooth 60 FPS!)
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  interface TowerSpot {
    x: number;
    z: number;
    w: number;
    d: number;
    h: number;
    tint: THREE.Color;
    neon: THREE.Color;
  }
  const towers: TowerSpot[] = [];
  const towerTints = [0x93c5fd, 0xfde68a, 0xc4b5fd, 0x99f6e4, 0xfecdd3, 0xe2e8f0];
  const towerNeons = [0x38bdf8, 0xf472b6, 0x2dd4bf, 0xfbbf24];

  for (let gx = -96; gx <= 96; gx += 16) {
    for (let gz = -96; gz <= 96; gz += 16) {
      if (towers.length >= 96) break;
      const jx = gx + (rand() - 0.5) * 6.0;
      const jz = gz + (rand() - 0.5) * 6.0;
      if (Math.abs(jx) > 101 || Math.abs(jz) > 101) continue;
      if (!isClearSpot(jx, jz, 5.4)) continue;

      const w = 6.2 + rand() * 3.8;
      const d = 6.2 + rand() * 3.8;
      // Taller skyscrapers in inner downtown blocks, sleek waterfront condos on outer edge
      const distCenter = Math.hypot(jx, jz);
      const heightTier = distCenter < 55 ? 20 + rand() * 24 : 11 + rand() * 15;
      towers.push({
        x: jx,
        z: jz,
        w,
        d,
        h: heightTier,
        tint: new THREE.Color(towerTints[Math.floor(rand() * towerTints.length)]),
        neon: new THREE.Color(towerNeons[Math.floor(rand() * towerNeons.length)]),
      });
      colliders.push({ x: jx, z: jz, radius: Math.max(w, d) * 0.52 });
    }
  }

  if (towers.length > 0) {
    const towerGeo = track(new THREE.BoxGeometry(1, 1, 1));
    const towerMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.towerFacadeMap,
        normalMap: textures.towerFacadeNormalMap,
        normalScale: new THREE.Vector2(0.8, 0.8),
        roughnessMap: textures.towerFacadeRoughnessMap,
        emissiveMap: textures.towerFacadeMap,
        emissive: 0xfde68a,
        emissiveIntensity: 0.38,
        roughness: 0.45,
        metalness: 0.62,
        clearcoat: 0.45,
        envMapIntensity: 1.45,
      }),
    );
    windowMaterials.push(towerMat as unknown as THREE.MeshStandardMaterial);

    const podiumMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.rockMap,
        normalMap: textures.rockNormalMap,
        color: 0x334155,
        roughness: 0.68,
        metalness: 0.22,
      }),
    );
    const penthouseMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x334155,
        roughness: 0.45,
        metalness: 0.55,
      }),
    );
    const crownNeonMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.45,
        roughness: 0.15,
      }),
    );
    lampGlassMaterials.push(crownNeonMat);

    const shaftInst = new THREE.InstancedMesh(towerGeo, towerMat, towers.length);
    const podiumInst = new THREE.InstancedMesh(towerGeo, podiumMat, towers.length);
    const pentInst = new THREE.InstancedMesh(towerGeo, penthouseMat, towers.length);
    const crownInst = new THREE.InstancedMesh(towerGeo, crownNeonMat, towers.length);
    shaftInst.castShadow = enableShadows;
    shaftInst.receiveShadow = enableShadows;
    podiumInst.castShadow = enableShadows;
    podiumInst.receiveShadow = enableShadows;
    pentInst.receiveShadow = enableShadows;

    const dummy = new THREE.Object3D();
    towers.forEach((tw, i) => {
      dummy.position.set(tw.x, tw.h * 0.5, tw.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(tw.w, tw.h, tw.d);
      dummy.updateMatrix();
      shaftInst.setMatrixAt(i, dummy.matrix);
      shaftInst.setColorAt(i, tw.tint);

      // Architectural ground-floor lobby podium
      dummy.position.set(tw.x, 1.35, tw.z);
      dummy.scale.set(tw.w * 1.12, 2.7, tw.d * 1.12);
      dummy.updateMatrix();
      podiumInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tw.x, tw.h + 1.4, tw.z);
      dummy.scale.set(tw.w * 0.68, 2.8, tw.d * 0.68);
      dummy.updateMatrix();
      pentInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(tw.x, tw.h + 0.18, tw.z);
      dummy.scale.set(tw.w * 1.03, 0.34, tw.d * 1.03);
      dummy.updateMatrix();
      crownInst.setMatrixAt(i, dummy.matrix);
      crownInst.setColorAt(i, tw.neon);
    });

    [shaftInst, podiumInst, pentInst, crownInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 2b. Urban Boulevard Traffic Signal Gantries at Major Intersections
  const signalCandidates: { x: number; z: number; rotY: number; greenPhase: boolean }[] = [];
  const signalGridCoords = [-84, -42, 0, 42, 84];
  for (const ix of signalGridCoords) {
    for (const iz of signalGridCoords) {
      if (signalCandidates.length >= 28) break;
      const sx = ix + 5.6;
      const sz = iz + 5.6;
      if (Math.abs(sx) > 102 || Math.abs(sz) > 102) continue;
      if (!isClearSpot(sx, sz, 1.4)) continue;
      signalCandidates.push({
        x: sx,
        z: sz,
        rotY: Math.PI,
        greenPhase: ((ix + iz) / 42) % 2 === 0,
      });
      colliders.push({ x: sx, z: sz, radius: 0.38 });
    }
  }
  if (signalCandidates.length > 0) {
    const sigPoleMat = track(
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.85 }),
    );
    const sigGreenMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        emissive: 0x34d399,
        emissiveIntensity: 1.75,
      }),
    );
    const sigRedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf43f5e,
        emissive: 0xfb7185,
        emissiveIntensity: 1.6,
      }),
    );
    const sigPostGeo = track(new THREE.CylinderGeometry(0.11, 0.14, 5.2, 8));
    const sigArmGeo = track(new THREE.BoxGeometry(2.8, 0.12, 0.12));
    const sigBoxGeo = track(new THREE.BoxGeometry(0.32, 0.86, 0.28));
    const sigDotGeo = track(new THREE.BoxGeometry(0.18, 0.18, 0.31));

    const sigPostInst = new THREE.InstancedMesh(sigPostGeo, sigPoleMat, signalCandidates.length);
    const sigArmInst = new THREE.InstancedMesh(sigArmGeo, sigPoleMat, signalCandidates.length);
    const sigBoxInst = new THREE.InstancedMesh(sigBoxGeo, sigPoleMat, signalCandidates.length);
    const sigGreenInst = new THREE.InstancedMesh(
      sigDotGeo,
      sigGreenMat,
      Math.max(1, signalCandidates.filter((s) => s.greenPhase).length),
    );
    const sigRedInst = new THREE.InstancedMesh(
      sigDotGeo,
      sigRedMat,
      Math.max(1, signalCandidates.filter((s) => !s.greenPhase).length),
    );

    const sDummy = new THREE.Object3D();
    let gIdx = 0;
    let rIdx = 0;
    signalCandidates.forEach((sc, idx) => {
      sDummy.position.set(sc.x, 2.6, sc.z);
      sDummy.rotation.set(0, sc.rotY, 0);
      sDummy.scale.set(1, 1, 1);
      sDummy.updateMatrix();
      sigPostInst.setMatrixAt(idx, sDummy.matrix);

      sDummy.position.set(sc.x - 1.35, 5.05, sc.z);
      sDummy.updateMatrix();
      sigArmInst.setMatrixAt(idx, sDummy.matrix);

      sDummy.position.set(sc.x - 2.35, 4.72, sc.z);
      sDummy.updateMatrix();
      sigBoxInst.setMatrixAt(idx, sDummy.matrix);

      if (sc.greenPhase) {
        sDummy.position.set(sc.x - 2.35, 4.48, sc.z);
        sDummy.updateMatrix();
        sigGreenInst.setMatrixAt(gIdx++, sDummy.matrix);
      } else {
        sDummy.position.set(sc.x - 2.35, 4.94, sc.z);
        sDummy.updateMatrix();
        sigRedInst.setMatrixAt(rIdx++, sDummy.matrix);
      }
    });

    [sigPostInst, sigArmInst, sigBoxInst, sigGreenInst, sigRedInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 3. Sleek Coastal Boulevard Davit Streetlamps
  const poleMat = track(
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.35, metalness: 0.85 }),
  );
  const lampGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfffbeb,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.65,
      roughness: 0.12,
      metalness: 0.1,
    }),
  );
  lampGlassMaterials.push(lampGlassMat);

  const lampBaseGeo = track(new THREE.CylinderGeometry(0.16, 0.25, 0.44, 10));
  const postGeo = track(new THREE.CylinderGeometry(0.08, 0.12, 4.6, 10));
  const armGeo = track(new THREE.BoxGeometry(1.25, 0.09, 0.1));
  const cobraHeadGeo = track(new THREE.BoxGeometry(0.56, 0.11, 0.28));
  const ledLensGeo = track(new THREE.PlaneGeometry(0.46, 0.22));
  ledLensGeo.rotateX(Math.PI / 2);

  lamps.forEach((l, idx) => {
    const lamp = new THREE.Group();
    lamp.position.set(l.x, 0, l.z);
    lamp.rotation.y = l.rotationY;

    const lBase = new THREE.Mesh(lampBaseGeo, plinthMat);
    lBase.position.y = 0.22;
    const post = new THREE.Mesh(postGeo, poleMat);
    post.position.y = 2.5;
    post.castShadow = enableShadows;

    const arm = new THREE.Mesh(armGeo, poleMat);
    arm.position.set(0.54, 4.72, 0);
    arm.rotation.z = 0.12;

    const head = new THREE.Mesh(cobraHeadGeo, poleMat);
    head.position.set(1.12, 4.8, 0);
    const lens = new THREE.Mesh(ledLensGeo, lampGlassMat);
    lens.position.set(1.12, 4.72, 0);
    lamp.add(lBase, post, arm, head, lens);

    if (!isSoftwareGl && idx % 2 === 0) {
      const pt = new THREE.PointLight(0xffcf70, 0.0, 22, 1.7);
      pt.position.set(1.12, 4.5, 0);
      lamp.add(pt);
      lampLights.push(pt);
    }

    group.add(lamp);
    colliders.push({ x: l.x, z: l.z, radius: 0.48 });
  });

  // 4. Ultra-Realistic Curved Tropical Palm Trees across Metropolis & Beaches (InstancedMesh)
  const palmPositions: { x: number; z: number; scale: number; rot: number }[] = [];
  for (let i = 0; i < 420; i++) {
    const isBeach = i > 260;
    let px: number;
    let pz: number;
    if (isBeach) {
      const angle = rand() * Math.PI * 2;
      const radius = 111.5 + rand() * 14.5;
      px = Math.cos(angle) * radius;
      pz = Math.sin(angle) * radius;
    } else {
      px = (rand() - 0.5) * 210;
      pz = (rand() - 0.5) * 210;
    }

    if (isClearSpot(px, pz, 2.35)) {
      const sc = 0.9 + rand() * 0.55;
      palmPositions.push({ x: px, z: pz, scale: sc, rot: rand() * Math.PI * 2 });
      if (Math.abs(px) < 106 && Math.abs(pz) < 106) {
        colliders.push({ x: px, z: pz, radius: 0.45 * sc });
      }
    }
  }

  const palmCount = palmPositions.length;
  if (palmCount > 0) {
    const trunkGeo = track(createCurvedPalmTrunkGeometry());
    const crownGeo = track(createPalmCrownGeometry());
    const coconutGeo = track(new THREE.SphereGeometry(0.16, 8, 8));
    coconutGeo.translate(0.84, 5.88, 0.14);

    const palmTrunkMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        normalMap: textures.barkNormalMap,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.barkRoughnessMap,
        color: 0xa6896f,
        roughness: 1.0,
        metalness: 0.02,
      }),
    );
    const frondMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.pineNeedleMap,
        normalMap: textures.pineNeedleNormalMap,
        normalScale: new THREE.Vector2(0.85, 0.85),
        roughnessMap: textures.pineNeedleRoughnessMap,
        color: 0x2ca35a,
        roughness: 0.72,
        metalness: 0.02,
        side: THREE.DoubleSide,
        sheen: 0.25,
        sheenColor: new THREE.Color(0x86efac),
      }),
    );
    const coconutMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x5c3d24,
        roughness: 0.85,
      }),
    );

    const trunkInst = new THREE.InstancedMesh(trunkGeo, palmTrunkMat, palmCount);
    const crownInst = new THREE.InstancedMesh(crownGeo, frondMat, palmCount);
    const coconutInst = new THREE.InstancedMesh(coconutGeo, coconutMat, palmCount);
    trunkInst.castShadow = enableShadows;
    trunkInst.receiveShadow = enableShadows;
    crownInst.castShadow = enableShadows;
    crownInst.receiveShadow = enableShadows;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < palmCount; i++) {
      const p = palmPositions[i];
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
      crownInst.setMatrixAt(i, dummy.matrix);
      coconutInst.setMatrixAt(i, dummy.matrix);

      tint.setHSL(0.37 + (rand() - 0.5) * 0.05, 0.52 + rand() * 0.16, 0.42 + rand() * 0.12);
      crownInst.setColorAt(i, tint);
    }

    [trunkInst, crownInst, coconutInst].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // 5. Coastal Coral Limestone Boulders along beach perimeter
  const boulderPositions: { x: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [];
  for (let i = 0; i < 64; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 113 + rand() * 14;
    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius;
    const sc = 0.8 + rand() * 1.1;
    boulderPositions.push({
      x: bx,
      z: bz,
      sx: sc * (0.9 + rand() * 0.4),
      sy: sc * (0.55 + rand() * 0.25),
      sz: sc * (0.9 + rand() * 0.4),
      rot: rand() * Math.PI * 2,
    });
  }

  if (boulderPositions.length > 0) {
    const rockGeo = track(createCoastalBoulderGeometry());
    const rockMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.rockMap,
        normalMap: textures.rockNormalMap,
        roughnessMap: textures.rockRoughnessMap,
        color: 0xd4c7b4,
        roughness: 0.9,
        metalness: 0.04,
      }),
    );
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, boulderPositions.length);
    rockInst.castShadow = enableShadows;
    rockInst.receiveShadow = enableShadows;
    const dummy = new THREE.Object3D();
    boulderPositions.forEach((b, i) => {
      dummy.position.set(b.x, -0.2, b.z);
      dummy.rotation.set(0, b.rot, 0);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
    });
    rockInst.instanceMatrix.needsUpdate = true;
    rockInst.computeBoundingSphere();
    group.add(rockInst);
  }

  return {
    group,
    windowMaterials,
    lampGlassMaterials,
    lampLights,
    colliders,
    chimneyAnchors,
    policeStation,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

// ---------------------------------------------------------------------------
// 3D Bus Gameplay Rigs: Waiting Passengers, Destination Drop-off Beacon & GPS
// ---------------------------------------------------------------------------

export interface WaitingPassengerMemberSpec {
  outfitHex: string;
  skinHex: number;
  hairHex: number;
  scale: number;
  hasBackpack: boolean;
  hasSuitcase: boolean;
}

export interface WaitingPassengerRig {
  root: THREE.Group;
  waveArmPivots: THREE.Group[];
  bodyPivots: THREE.Group[];
  ringMesh: THREE.Mesh;
  diamondMesh: THREE.Mesh;
  dispose: () => void;
}

export function createWaitingPassengerRig(
  members: WaitingPassengerMemberSpec[],
): WaitingPassengerRig {
  const root = new THREE.Group();
  const waveArmPivots: THREE.Group[] = [];
  const bodyPivots: THREE.Group[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Glowing Emerald Bus Curb Boarding Halo sized for group stops
  const ringGeo = track(new THREE.RingGeometry(2.45, 3.05, 36));
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.065;
  root.add(ringMesh);

  // Modern Miami Brushed-Aluminum & Tinted-Glass Transit Bus Shelter behind group (z = -0.88)
  const metalMat = track(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.84, roughness: 0.28 }),
  );
  const darkTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.4 }),
  );
  const shelterGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  const shelterLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
  );

  const shelterPostGeo = track(new THREE.CylinderGeometry(0.045, 0.055, 2.55, 8));
  for (const sx of [-1.45, 1.45]) {
    const post = new THREE.Mesh(shelterPostGeo, metalMat);
    post.position.set(sx, 1.28, -0.95);
    root.add(post);
  }
  const shelterBackGeo = track(new THREE.BoxGeometry(2.9, 2.15, 0.04));
  const shelterBack = new THREE.Mesh(shelterBackGeo, shelterGlassMat);
  shelterBack.position.set(0, 1.25, -0.96);
  const shelterRoofGeo = track(new THREE.BoxGeometry(3.15, 0.1, 1.28));
  const shelterRoof = new THREE.Mesh(shelterRoofGeo, darkTrimMat);
  shelterRoof.position.set(0, 2.56, -0.45);
  shelterRoof.rotation.x = 0.06;
  const shelterNeonGeo = track(new THREE.BoxGeometry(2.85, 0.06, 0.1));
  const shelterNeon = new THREE.Mesh(shelterNeonGeo, shelterLightMat);
  shelterNeon.position.set(0, 2.48, 0.16);
  const benchSeatGeo = track(new THREE.BoxGeometry(2.2, 0.08, 0.44));
  const benchSeat = new THREE.Mesh(benchSeatGeo, metalMat);
  benchSeat.position.set(0, 0.54, -0.68);
  const benchLegGeo = track(new THREE.BoxGeometry(0.08, 0.52, 0.36));
  for (const bx of [-0.9, 0.9]) {
    const leg = new THREE.Mesh(benchLegGeo, darkTrimMat);
    leg.position.set(bx, 0.26, -0.68);
    root.add(leg);
  }
  root.add(shelterBack, shelterRoof, shelterNeon, benchSeat);

  // Illuminated Bus Route Totem Pole beside shelter
  const poleGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 2.85, 8));
  const stopPole = new THREE.Mesh(poleGeo, metalMat);
  stopPole.position.set(1.78, 1.42, -0.2);
  const signGeo = track(new THREE.BoxGeometry(0.48, 0.56, 0.08));
  const signMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.22,
    }),
  );
  const stopSign = new THREE.Mesh(signGeo, signMat);
  stopSign.position.set(1.78, 2.65, -0.2);
  root.add(stopPole, stopSign);

  // Shared Geometries for Group of Waiting Passengers
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }));
  const jeansMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 }));
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
  const glassesMat = track(
    new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.12, metalness: 0.85 }),
  );
  const bagMat = track(new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5 }));
  const backpackMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.65 }));

  const legGeo = track(new THREE.CylinderGeometry(0.09, 0.08, 0.78, 8));
  const shoeGeo = track(new THREE.BoxGeometry(0.15, 0.1, 0.26));
  const torsoGeo = track(new THREE.BoxGeometry(0.46, 0.62, 0.26));
  const armGeo = track(new THREE.CylinderGeometry(0.065, 0.058, 0.55, 8));
  const handGeo = track(new THREE.SphereGeometry(0.07, 8, 8));
  const headGeo = track(new THREE.SphereGeometry(0.185, 12, 12));
  const hairGeo = track(new THREE.SphereGeometry(0.195, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const shadesGeo = track(new THREE.BoxGeometry(0.25, 0.07, 0.06));
  const bagGeo = track(new THREE.BoxGeometry(0.24, 0.36, 0.18));
  const packGeo = track(new THREE.BoxGeometry(0.32, 0.44, 0.16));

  const count = Math.max(1, members.length);
  const spread = count === 1 ? 0 : Math.min(2.2, (count - 1) * 0.72);

  members.forEach((m, idx) => {
    const paxPivot = new THREE.Group();
    const offsetX = count === 1 ? 0 : -spread * 0.5 + (idx / (count - 1)) * spread;
    const offsetZ = (idx % 2 === 0 ? 0.14 : -0.14) + 0.06;
    paxPivot.position.set(offsetX, 0, offsetZ);
    paxPivot.rotation.y = (idx - (count - 1) * 0.5) * 0.16;
    paxPivot.scale.setScalar(m.scale);

    const skinMat = track(new THREE.MeshStandardMaterial({ color: m.skinHex, roughness: 0.65 }));
    const shirtMat = track(
      new THREE.MeshStandardMaterial({ color: new THREE.Color(m.outfitHex), roughness: 0.55 }),
    );
    const hairMat = track(new THREE.MeshStandardMaterial({ color: m.hairHex, roughness: 0.75 }));
    const lowerMat = idx % 2 === 0 ? pantsMat : jeansMat;

    for (const side of [-1, 1]) {
      const leg = new THREE.Mesh(legGeo, lowerMat);
      leg.position.set(side * 0.13, 0.42, 0);
      const shoe = new THREE.Mesh(shoeGeo, shoeMat);
      shoe.position.set(side * 0.13, 0.05, 0.04);
      paxPivot.add(leg, shoe);
    }

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.set(0, 1.08, 0);
    paxPivot.add(torso);

    const armL = new THREE.Mesh(armGeo, shirtMat);
    armL.position.set(-0.3, 1.05, 0);
    armL.rotation.z = 0.12;
    paxPivot.add(armL);

    const waveArmPivot = new THREE.Group();
    waveArmPivot.position.set(0.3, 1.28, 0);
    const upperArm = new THREE.Mesh(armGeo, shirtMat);
    upperArm.position.set(0.06, 0.18, 0);
    upperArm.rotation.z = -0.35;
    const hand = new THREE.Mesh(handGeo, skinMat);
    hand.position.set(0.14, 0.46, 0);
    waveArmPivot.add(upperArm, hand);
    paxPivot.add(waveArmPivot);
    waveArmPivots.push(waveArmPivot);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.58, 0);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.6, -0.02);
    const shades = new THREE.Mesh(shadesGeo, glassesMat);
    shades.position.set(0, 1.59, 0.165);
    paxPivot.add(head, hair, shades);

    if (m.hasBackpack) {
      const pack = new THREE.Mesh(packGeo, backpackMat);
      pack.position.set(0, 1.08, -0.19);
      paxPivot.add(pack);
    }
    if (m.hasSuitcase) {
      const bag = new THREE.Mesh(bagGeo, bagMat);
      bag.position.set(-0.44, 0.19, 0.05);
      paxPivot.add(bag);
    }

    root.add(paxPivot);
    bodyPivots.push(paxPivot);
  });

  // Floating Emerald Hail Diamond above the Group (visible over tall bus)
  const diamondGeo = track(new THREE.OctahedronGeometry(0.38, 0));
  const diamondMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 1.55,
      roughness: 0.15,
    }),
  );
  const diamondMesh = new THREE.Mesh(diamondGeo, diamondMat);
  diamondMesh.position.set(0, 3.55, 0);
  root.add(diamondMesh);

  return {
    root,
    waveArmPivots,
    bodyPivots,
    ringMesh,
    diamondMesh,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export interface DropoffBeaconRig {
  root: THREE.Group;
  ringMesh: THREE.Mesh;
  columnMesh: THREE.Mesh;
  dispose: () => void;
}

export function createDropoffBeacon(): DropoffBeaconRig {
  const root = new THREE.Group();
  root.visible = false;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Tall Translucent GTA-Style Vertical Dropoff Beam visible across the mega skyline
  const colGeo = track(new THREE.CylinderGeometry(1.5, 1.8, 26, 24, 1, true));
  colGeo.translate(0, 13, 0);
  const colMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf43f5e,
      transparent: true,
      opacity: 0.26,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  const columnMesh = new THREE.Mesh(colGeo, colMat);
  root.add(columnMesh);

  const ringGeo = track(new THREE.RingGeometry(3.4, 4.1, 36));
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.07;
  root.add(ringMesh);

  const padGeo = track(new THREE.CircleGeometry(3.3, 32));
  padGeo.rotateX(-Math.PI / 2);
  const padMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    }),
  );
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.y = 0.06;
  root.add(padMesh);

  return {
    root,
    ringMesh,
    columnMesh,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

export interface GpsArrowRig {
  root: THREE.Group;
  dispose: () => void;
}

export function createGpsArrowRig(): GpsArrowRig {
  const root = new THREE.Group();
  root.visible = false;
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const arrowShape = new THREE.Shape();
  arrowShape.moveTo(0, 0.8);
  arrowShape.lineTo(0.54, -0.28);
  arrowShape.lineTo(0.2, -0.14);
  arrowShape.lineTo(0.2, -0.74);
  arrowShape.lineTo(-0.2, -0.74);
  arrowShape.lineTo(-0.2, -0.14);
  arrowShape.lineTo(-0.54, -0.28);
  arrowShape.closePath();

  const geo = track(
    new THREE.ExtrudeGeometry(arrowShape, {
      depth: 0.18,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -0.09, 0);

  const mat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.5,
      roughness: 0.18,
      metalness: 0.55,
    }),
  );

  const mesh = new THREE.Mesh(geo, mat);
  root.add(mesh);

  return {
    root,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

// ---------------------------------------------------------------------------
// Ambient City Pedestrians (Sidewalks & Crosswalks)
// ---------------------------------------------------------------------------

export interface CityPedestrianAgent {
  x: number;
  z: number;
  startX: number;
  startZ: number;
  endX: number;
  endZ: number;
  progress: number;
  dir: number;
  speed: number;
  phase: number;
  knockedTimer: number;
  callingTimer: number;
  knockVx: number;
  knockVy: number;
  knockVz: number;
  knockY: number;
  spinVel: number;
  meshRoot: THREE.Group;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  phoneMesh: THREE.Group;
  callBeaconMesh: THREE.Mesh;
}

export interface CityPedestriansSystem {
  group: THREE.Group;
  agents: CityPedestrianAgent[];
  update: (dt: number, totalTimeSec: number) => void;
  hitByBus: (index: number, busVx: number, busVz: number) => void;
  dispose: () => void;
}

export function createCityPedestrians(
  stageIndex: number,
  roads: RoadSegment[],
  colliders: { x: number; z: number; radius: number }[],
  spawnX: number,
  spawnZ: number,
): CityPedestriansSystem {
  const group = new THREE.Group();
  const agents: CityPedestrianAgent[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const seeded = (n: number): number => {
    const v = Math.sin(n * 73.17 + stageIndex * 29.53) * 43758.5453;
    return v - Math.floor(v);
  };

  const isSpotFree = (x: number, z: number): boolean => {
    if (Math.abs(x) > 100 || Math.abs(z) > 100) return false;
    if (Math.hypot(x - spawnX, z - spawnZ) < 11.5) return false;
    for (const c of colliders) {
      if (Math.hypot(x - c.x, z - c.z) < c.radius + 0.85) return false;
    }
    return true;
  };

  // Shared Geometries & Palette Materials
  const legGeo = track(new THREE.CylinderGeometry(0.085, 0.075, 0.72, 7));
  legGeo.translate(0, -0.36, 0);
  const armGeo = track(new THREE.CylinderGeometry(0.06, 0.052, 0.5, 7));
  armGeo.translate(0, -0.24, 0);
  const torsoGeo = track(new THREE.BoxGeometry(0.42, 0.58, 0.24));
  const headGeo = track(new THREE.SphereGeometry(0.175, 10, 10));
  const hairGeo = track(new THREE.SphereGeometry(0.185, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56));
  const shoeGeo = track(new THREE.BoxGeometry(0.14, 0.09, 0.23));
  const phoneBodyGeo = track(new THREE.BoxGeometry(0.06, 0.14, 0.022));
  const phoneScreenGeo = track(new THREE.PlaneGeometry(0.048, 0.11));
  const callBeaconGeo = track(new THREE.TorusGeometry(0.24, 0.045, 8, 18));

  const pantsMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78 })),
    track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })),
    track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 })),
  ];
  const shirtHexes = [0x2dd4bf, 0xf472b6, 0xfbbf24, 0x38bdf8, 0xfb7185, 0xa78bfa, 0xf8fafc, 0x34d399];
  const shirtMats = shirtHexes.map((hex) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.6 })),
  );
  const skinMats = [
    track(new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.68 })),
    track(new THREE.MeshStandardMaterial({ color: 0xd99b78, roughness: 0.68 })),
    track(new THREE.MeshStandardMaterial({ color: 0xa66e46, roughness: 0.68 })),
  ];
  const hairMats = [
    track(new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.8 })),
    track(new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.8 })),
  ];
  const shoeMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 }));
  const phoneBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.4, metalness: 0.5 }));
  const phoneScreenMat = track(
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  const callBeaconMat = track(
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.92 }),
  );

  const candidates: { startX: number; startZ: number; endX: number; endZ: number; speed: number }[] = [];

  for (let rIdx = 0; rIdx < roads.length; rIdx++) {
    const r = roads[rIdx];
    if (r.isDriveway || r.width < 5.2 || r.width >= 11.8) continue;
    const dx = r.x2 - r.x1;
    const dz = r.z2 - r.z1;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 24) continue;

    const cx = (r.x1 + r.x2) * 0.5;
    const cz = (r.z1 + r.z2) * 0.5;
    const angle = Math.atan2(dx, dz);
    const dirX = dx / segLen;
    const dirZ = dz / segLen;
    const rightX = Math.cos(angle);
    const rightZ = -Math.sin(angle);

    // 1. Crosswalk pedestrian crossing near boulevard intersection
    if (seeded(rIdx * 11 + 2.3) > 0.35) {
      const endSign = seeded(rIdx * 17 + 4.1) > 0.5 ? 1 : -1;
      const along = endSign * (segLen * 0.5 - 3.6);
      const latSpan = r.width * 0.5 + 1.05;
      const sx = cx + dirX * along - rightX * latSpan;
      const sz = cz + dirZ * along - rightZ * latSpan;
      const ex = cx + dirX * along + rightX * latSpan;
      const ez = cz + dirZ * along + rightZ * latSpan;
      if (isSpotFree(sx, sz) && isSpotFree(ex, ez)) {
        candidates.push({
          startX: sx,
          startZ: sz,
          endX: ex,
          endZ: ez,
          speed: 1.45 + seeded(rIdx * 23) * 0.65,
        });
      }
    }

    // 2. Sidewalk curb stroller along boulevard edge (just inside curb zone so close swerves risk hitting them!)
    if (seeded(rIdx * 19 + 7.7) > 0.25) {
      const side = seeded(rIdx * 29 + 1.9) > 0.5 ? 1 : -1;
      const lateralOffset = side * (r.width * 0.5 + 0.55);
      const walkHalf = Math.min(13, segLen * 0.28);
      const centerAlong = (seeded(rIdx * 37 + 3.1) - 0.5) * (segLen * 0.25);
      const sx = cx + dirX * (centerAlong - walkHalf) + rightX * lateralOffset;
      const sz = cz + dirZ * (centerAlong - walkHalf) + rightZ * lateralOffset;
      const ex = cx + dirX * (centerAlong + walkHalf) + rightX * lateralOffset;
      const ez = cz + dirZ * (centerAlong + walkHalf) + rightZ * lateralOffset;
      if (isSpotFree(sx, sz) && isSpotFree(ex, ez)) {
        candidates.push({
          startX: sx,
          startZ: sz,
          endX: ex,
          endZ: ez,
          speed: 1.3 + seeded(rIdx * 41) * 0.65,
        });
      }
    }
  }

  const maxPeds = 24;
  for (let i = 0; i < candidates.length && agents.length < maxPeds; i++) {
    const c = candidates[i];
    const meshRoot = new THREE.Group();
    const shirtMat = shirtMats[i % shirtMats.length];
    const pantsMat = pantsMats[i % pantsMats.length];
    const skinMat = skinMats[i % skinMats.length];
    const hairMat = hairMats[i % hairMats.length];

    const legLPivot = new THREE.Group();
    legLPivot.position.set(-0.12, 0.76, 0);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(0, -0.71, 0.04);
    legLPivot.add(legL, shoeL);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0.12, 0.76, 0);
    const legR = new THREE.Mesh(legGeo, pantsMat);
    const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
    shoeR.position.set(0, -0.71, 0.04);
    legRPivot.add(legR, shoeR);

    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.set(0, 1.06, 0);

    const armLPivot = new THREE.Group();
    armLPivot.position.set(-0.28, 1.28, 0);
    const armL = new THREE.Mesh(armGeo, shirtMat);
    armLPivot.add(armL);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(0.28, 1.28, 0);
    const armR = new THREE.Mesh(armGeo, shirtMat);
    armRPivot.add(armR);

    // Smartphone held up to ear when injured pedestrian calls 911
    const phoneMesh = new THREE.Group();
    const phoneBody = new THREE.Mesh(phoneBodyGeo, phoneBodyMat);
    const phoneScreen = new THREE.Mesh(phoneScreenGeo, phoneScreenMat);
    phoneScreen.position.z = 0.013;
    phoneMesh.add(phoneBody, phoneScreen);
    phoneMesh.position.set(0, -0.49, 0.06);
    phoneMesh.rotation.set(0.2, -0.35, 0);
    phoneMesh.visible = false;
    armRPivot.add(phoneMesh);

    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.set(0, 1.54, 0);
    const hair = new THREE.Mesh(hairGeo, hairMat);
    hair.position.set(0, 1.56, -0.015);

    // Overhead glowing signal ring while calling police
    const callBeaconMesh = new THREE.Mesh(callBeaconGeo, callBeaconMat);
    callBeaconMesh.position.set(0, 2.02, 0);
    callBeaconMesh.visible = false;

    meshRoot.add(
      legLPivot,
      legRPivot,
      torso,
      armLPivot,
      armRPivot,
      head,
      hair,
      callBeaconMesh,
    );
    const scale = 0.92 + seeded(i * 53 + 9.2) * 0.14;
    meshRoot.scale.setScalar(scale);

    const initProgress = seeded(i * 61 + 2.7);
    const px = THREE.MathUtils.lerp(c.startX, c.endX, initProgress);
    const pz = THREE.MathUtils.lerp(c.startZ, c.endZ, initProgress);
    if (Math.hypot(px - spawnX, pz - spawnZ) < 10.5) continue;

    meshRoot.position.set(px, 0.02, pz);
    group.add(meshRoot);

    agents.push({
      x: px,
      z: pz,
      startX: c.startX,
      startZ: c.startZ,
      endX: c.endX,
      endZ: c.endZ,
      progress: initProgress,
      dir: i % 2 === 0 ? 1 : -1,
      speed: c.speed,
      phase: seeded(i * 17) * Math.PI * 2,
      knockedTimer: 0,
      callingTimer: 0,
      knockVx: 0,
      knockVy: 0,
      knockVz: 0,
      knockY: 0,
      spinVel: 0,
      meshRoot,
      legLPivot,
      legRPivot,
      armLPivot,
      armRPivot,
      phoneMesh,
      callBeaconMesh,
    });
  }

  const update = (dt: number, totalTimeSec: number): void => {
    for (let i = 0; i < agents.length; i++) {
      const a = agents[i];
      if (a.knockedTimer > 0) {
        a.knockedTimer = Math.max(0, a.knockedTimer - dt);
        a.x += a.knockVx * dt;
        a.z += a.knockVz * dt;
        a.knockVx *= Math.exp(-3.2 * dt);
        a.knockVz *= Math.exp(-3.2 * dt);
        a.knockVy -= 18 * dt;
        a.knockY = Math.max(0, a.knockY + a.knockVy * dt);
        if (a.knockY === 0) {
          a.knockVy = Math.abs(a.knockVy) * 0.25;
        }
        a.meshRoot.position.set(a.x, 0.02 + a.knockY, a.z);
        a.meshRoot.rotation.x = Math.min(Math.PI / 2, a.meshRoot.rotation.x + dt * 7.5);
        a.meshRoot.rotation.y += a.spinVel * dt;
        a.phoneMesh.visible = false;
        a.callBeaconMesh.visible = false;

        // Stand up hurt and begin calling 911 once impact tumble ends
        if (a.knockedTimer <= 0.001) {
          a.knockedTimer = 0;
          a.knockY = 0;
          a.meshRoot.position.set(a.x, 0.02, a.z);
          if (a.callingTimer > 0) {
            a.meshRoot.rotation.set(0.14, a.meshRoot.rotation.y, 0);
            a.phoneMesh.visible = true;
            a.callBeaconMesh.visible = true;
          } else {
            a.meshRoot.rotation.set(0, 0, 0);
          }
        }
        continue;
      }

      if (a.callingTimer > 0) {
        a.callingTimer = Math.max(0, a.callingTimer - dt);
        a.meshRoot.position.set(a.x, 0.02, a.z);
        a.meshRoot.rotation.x = 0.14 + Math.sin(totalTimeSec * 4.5 + a.phase) * 0.03;
        a.legLPivot.rotation.x = 0.08;
        a.legRPivot.rotation.x = -0.12;
        // Left arm clutches hurt rib/side, right arm holds glowing smartphone to ear
        a.armLPivot.rotation.set(-0.62, 0, 0.24);
        a.armRPivot.rotation.set(-2.28 + Math.sin(totalTimeSec * 5 + a.phase) * 0.04, 0, -0.34);
        a.phoneMesh.visible = true;
        a.callBeaconMesh.visible = true;
        a.callBeaconMesh.position.y = 2.04 + Math.sin(totalTimeSec * 6) * 0.07;
        a.callBeaconMesh.rotation.y += dt * 3.4;
        const ringPulse = 1 + Math.sin(totalTimeSec * 7.5) * 0.16;
        a.callBeaconMesh.scale.setScalar(ringPulse);

        if (a.callingTimer <= 0.001) {
          a.callingTimer = 0;
          a.phoneMesh.visible = false;
          a.callBeaconMesh.visible = false;
          a.armLPivot.rotation.set(0, 0, 0);
          a.armRPivot.rotation.set(0, 0, 0);
          a.meshRoot.rotation.set(0, 0, 0);
          a.progress = 0.05;
          a.dir = 1;
          a.x = THREE.MathUtils.lerp(a.startX, a.endX, a.progress);
          a.z = THREE.MathUtils.lerp(a.startZ, a.endZ, a.progress);
          a.meshRoot.position.set(a.x, 0.02, a.z);
        }
        continue;
      }

      const pathLen = Math.max(1, Math.hypot(a.endX - a.startX, a.endZ - a.startZ));
      a.progress += (a.dir * a.speed * dt) / pathLen;
      if (a.progress >= 1) {
        a.progress = 1;
        a.dir = -1;
      } else if (a.progress <= 0) {
        a.progress = 0;
        a.dir = 1;
      }

      a.x = THREE.MathUtils.lerp(a.startX, a.endX, a.progress);
      a.z = THREE.MathUtils.lerp(a.startZ, a.endZ, a.progress);
      const moveX = (a.endX - a.startX) * a.dir;
      const moveZ = (a.endZ - a.startZ) * a.dir;

      a.meshRoot.position.set(a.x, 0.02, a.z);
      a.meshRoot.rotation.set(0, Math.atan2(moveX, moveZ), 0);

      const stride = Math.sin(totalTimeSec * a.speed * 4.4 + a.phase) * 0.55;
      a.legLPivot.rotation.x = stride;
      a.legRPivot.rotation.x = -stride;
      a.armLPivot.rotation.x = -stride * 0.8;
      a.armLPivot.rotation.z = 0;
      a.armRPivot.rotation.x = stride * 0.8;
      a.armRPivot.rotation.z = 0;
    }
  };

  const hitByBus = (index: number, busVx: number, busVz: number): void => {
    const a = agents[index];
    if (!a) return;
    const speed = Math.hypot(busVx, busVz) || 1;
    const nx = busVx / speed;
    const nz = busVz / speed;
    // Scatter pedestrian sideways + forward away from bus nose
    const side = (index % 2 === 0 ? 1 : -1) * 4.5;
    a.knockVx = nx * Math.max(5.5, speed * 0.48) - nz * side;
    a.knockVz = nz * Math.max(5.5, speed * 0.48) + nx * side;
    a.knockVy = 4.6;
    a.knockY = 0.12;
    a.spinVel = (index % 2 === 0 ? 1 : -1) * 7.2;
    a.knockedTimer = 1.35;
    a.callingTimer = 3.85;
  };

  return {
    group,
    agents,
    update,
    hitByBus,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}

// ---------------------------------------------------------------------------
// 3D Vice PD Police Interceptor Cruiser (Chases bus when hitting pedestrians)
// ---------------------------------------------------------------------------

export interface PoliceCarRig {
  root: THREE.Group;
  wheels: THREE.Mesh[];
  redBarMat: THREE.MeshStandardMaterial;
  blueBarMat: THREE.MeshStandardMaterial;
  strobeLight: THREE.PointLight | null;
  updateVisuals: (wheelSpinDelta: number, totalTimeSec: number, lightsActive?: boolean) => void;
  dispose: () => void;
}

export function createPoliceCarRig(enableShadows: boolean, isSoftwareGl: boolean): PoliceCarRig {
  const root = new THREE.Group();
  const wheels: THREE.Mesh[] = [];
  const disposables: { dispose: () => void }[] = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const blackPaintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.24,
      metalness: 0.45,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    }),
  );
  const whitePaintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.26,
      metalness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.16,
    }),
  );
  const bumperMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.08,
      metalness: 0.18,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.76,
    }),
  );
  const tireMat = track(new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.86 }));
  const rimMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 }));
  const headMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: 0xfff7ed,
      emissiveIntensity: 1.85,
      roughness: 0.12,
    }),
  );
  const tailMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf43f5e,
      emissive: 0xe11d48,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    }),
  );
  const redBarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xff2233,
      emissiveIntensity: 2.8,
      roughness: 0.15,
    }),
  );
  const blueBarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b82f6,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.3,
      roughness: 0.15,
    }),
  );

  // Lower Body (Hood & Trunk black; Mid Doors white)
  const frontBodyGeo = track(new THREE.BoxGeometry(1.86, 0.56, 1.55));
  const frontBody = new THREE.Mesh(frontBodyGeo, blackPaintMat);
  frontBody.position.set(0, 0.62, -1.45);
  frontBody.castShadow = enableShadows;

  const midBodyGeo = track(new THREE.BoxGeometry(1.88, 0.58, 1.78));
  const midBody = new THREE.Mesh(midBodyGeo, whitePaintMat);
  midBody.position.set(0, 0.63, 0.18);
  midBody.castShadow = enableShadows;

  const rearBodyGeo = track(new THREE.BoxGeometry(1.86, 0.58, 1.2));
  const rearBody = new THREE.Mesh(rearBodyGeo, blackPaintMat);
  rearBody.position.set(0, 0.64, 1.62);
  rearBody.castShadow = enableShadows;

  // Cabin Greenhouse & White Interceptor Roof
  const cabinGeo = track(new THREE.BoxGeometry(1.56, 0.52, 2.05));
  const cabin = new THREE.Mesh(cabinGeo, glassMat);
  cabin.position.set(0, 1.15, 0.22);

  const roofGeo = track(new THREE.BoxGeometry(1.52, 0.08, 1.68));
  const roof = new THREE.Mesh(roofGeo, whitePaintMat);
  roof.position.set(0, 1.43, 0.24);
  roof.castShadow = enableShadows;

  // Heavy Police Push-Bar Bumper + Bumpers
  const fBumperGeo = track(new THREE.BoxGeometry(1.92, 0.22, 0.22));
  const fBumper = new THREE.Mesh(fBumperGeo, bumperMat);
  fBumper.position.set(0, 0.38, -2.26);
  const pushGuardGeo = track(new THREE.BoxGeometry(1.06, 0.38, 0.12));
  const pushGuard = new THREE.Mesh(pushGuardGeo, bumperMat);
  pushGuard.position.set(0, 0.56, -2.35);

  const rBumper = new THREE.Mesh(fBumperGeo, bumperMat);
  rBumper.position.set(0, 0.38, 2.24);

  // Headlights & Taillights
  const lampGeo = track(new THREE.BoxGeometry(0.38, 0.14, 0.08));
  for (const sx of [-0.66, 0.66]) {
    const hl = new THREE.Mesh(lampGeo, headMat);
    hl.position.set(sx, 0.64, -2.23);
    const tl = new THREE.Mesh(lampGeo, tailMat);
    tl.position.set(sx, 0.68, 2.23);
    root.add(hl, tl);
  }

  // Roof Flashing Red & Blue Lightbar
  const barBaseGeo = track(new THREE.BoxGeometry(1.24, 0.07, 0.26));
  const barBase = new THREE.Mesh(barBaseGeo, bumperMat);
  barBase.position.set(0, 1.5, 0.12);

  const podGeo = track(new THREE.BoxGeometry(0.52, 0.11, 0.24));
  const redPod = new THREE.Mesh(podGeo, redBarMat);
  redPod.position.set(-0.34, 1.55, 0.12);
  const bluePod = new THREE.Mesh(podGeo, blueBarMat);
  bluePod.position.set(0.34, 1.55, 0.12);

  root.add(frontBody, midBody, rearBody, cabin, roof, fBumper, pushGuard, rBumper, barBase, redPod, bluePod);

  let strobeLight: THREE.PointLight | null = null;
  if (!isSoftwareGl) {
    strobeLight = new THREE.PointLight(0xef4444, 2.4, 16, 1.8);
    strobeLight.position.set(0, 1.85, 0.12);
    root.add(strobeLight);
  }

  // 4 Cruiser Wheels
  const wheelGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 0.24, 14));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 10));
  hubGeo.rotateZ(Math.PI / 2);

  const wheelCoords: [number, number][] = [
    [-0.9, -1.42],
    [0.9, -1.42],
    [-0.9, 1.42],
    [0.9, 1.42],
  ];
  for (const [wx, wz] of wheelCoords) {
    const w = new THREE.Mesh(wheelGeo, tireMat);
    w.position.set(wx, 0.36, wz);
    w.castShadow = enableShadows;
    const hub = new THREE.Mesh(hubGeo, rimMat);
    w.add(hub);
    root.add(w);
    wheels.push(w);
  }

  const updateVisuals = (
    wheelSpinDelta: number,
    totalTimeSec: number,
    lightsActive = true,
  ): void => {
    for (const w of wheels) {
      w.rotation.x -= wheelSpinDelta;
    }
    if (!lightsActive) {
      redBarMat.emissiveIntensity = 0.25;
      blueBarMat.emissiveIntensity = 0.25;
      if (strobeLight) {
        strobeLight.intensity = 0;
      }
      return;
    }
    const redPhase = Math.sin(totalTimeSec * 16.0) >= 0;
    redBarMat.emissiveIntensity = redPhase ? 3.2 : 0.25;
    blueBarMat.emissiveIntensity = redPhase ? 0.25 : 3.2;
    if (strobeLight) {
      strobeLight.intensity = 2.4;
      strobeLight.color.setHex(redPhase ? 0xff2233 : 0x2563eb);
    }
  };

  return {
    root,
    wheels,
    redBarMat,
    blueBarMat,
    strobeLight,
    updateVisuals,
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
