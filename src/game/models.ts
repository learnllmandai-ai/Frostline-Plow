import * as THREE from 'three';
import { ProceduralTextures } from './materials';
import { PaintLiveryDef, RigCustomization, UpgradeLevels } from './types';

export interface SnowplowRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bladeGroup: THREE.Group;
  exteriorCabGroup: THREE.Group;
  interiorCabGroup: THREE.Group;
  steeringWheelPivot: THREE.Group;
  beaconMat: THREE.MeshStandardMaterial;
  beaconLight: THREE.PointLight;
  headlightMat: THREE.MeshStandardMaterial;
  headlightLeft: THREE.SpotLight;
  headlightRight: THREE.SpotLight;
  beamMeshLeft: THREE.Mesh;
  beamMeshRight: THREE.Mesh;
  underglowLight: THREE.PointLight | null;
  wheels: THREE.Mesh[];
  frontSteerPivots: THREE.Group[];
  turboGlowMat: THREE.MeshStandardMaterial;
  setInsideCabMode: (inside: boolean) => void;
  dispose: () => void;
}

// Sculpted organic evergreen bough tier (branch lobes + gravity droop)
function createSpruceBoughGeometry(
  radius: number,
  height: number,
  yBase: number,
  lobes: number,
  phase: number,
  droopAmount: number,
): THREE.BufferGeometry {
  const geo = new THREE.ConeGeometry(radius, height, 20, 4, false);
  geo.translate(0, yBase + height * 0.5, 0);

  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const r = Math.hypot(vx, vz);
    if (r > 0.02) {
      const theta = Math.atan2(vz, vx);
      const tNorm = Math.min(1, r / radius);
      // Radial branch-cluster scalloping + subtle asymmetric natural variation
      const branchWave =
        1 +
        0.16 * Math.sin(theta * lobes + phase) +
        0.08 * Math.cos(theta * (lobes + 3) - phase * 1.4);
      const scaleR = branchWave;
      // Outer boughs sag gracefully under snow weight
      const sag = -droopAmount * tNorm * tNorm * (1 + 0.25 * Math.sin(theta * lobes + phase));
      pos.setXYZ(i, vx * scaleR, vy + sag, vz * scaleR);
    }
  }

  geo.computeVertexNormals();
  return geo;
}

// Sculpted organic alpine granite boulder with upward-facing snow dusting
function createSnowyBoulderGeometry(): THREE.BufferGeometry {
  const geo = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = geo.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    let vx = pos.getX(i);
    let vy = pos.getY(i);
    let vz = pos.getZ(i);

    const n1 = Math.sin(vx * 3.1 + 0.7) * Math.cos(vz * 2.9 - 0.4);
    const n2 = Math.sin(vy * 4.3 + vx * 2.1) * 0.5;
    const disp = 1 + n1 * 0.18 + n2 * 0.1;

    vx *= disp;
    vy = vy * disp * 0.78 + 0.36;
    vz *= disp;
    if (vy < 0.0) vy *= 0.25;

    pos.setXYZ(i, vx, vy, vz);
  }

  geo.computeVertexNormals();

  // Vertex colors blend granite rock sides with snowy top crust
  const norm = geo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const ny = norm.getY(i);
    const py = pos.getY(i);
    const snowMix = THREE.MathUtils.clamp((ny - 0.38) * 2.4 + (py - 0.55) * 0.4, 0, 1);
    const r = THREE.MathUtils.lerp(0.48, 0.94, snowMix);
    const g = THREE.MathUtils.lerp(0.52, 0.97, snowMix);
    const b = THREE.MathUtils.lerp(0.58, 1.0, snowMix);
    colors[i * 3] = r;
    colors[i * 3 + 1] = g;
    colors[i * 3 + 2] = b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return geo;
}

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

  // Clearcoated automotive cab paint & PBR steel/rubber contrast
  const cabPaintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paint?.bodyHex ?? '#f59e0b'),
      roughness: paint?.roughness ?? 0.26,
      metalness: paint?.metalness ?? 0.28,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
      envMapIntensity: 1.15,
    }),
  );
  const accentTrimMat = track(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paint?.accentHex ?? '#fef3c7'),
      emissive: new THREE.Color(paint?.accentHex ?? '#fef3c7'),
      emissiveIntensity: 0.16,
      roughness: 0.22,
      metalness: 0.68,
      clearcoat: 0.75,
    }),
  );
  const chassisMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.7,
      metalness: 0.6,
    }),
  );
  const steelBladeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xfbbf24,
      roughness: 0.28,
      metalness: 0.5,
      clearcoat: 0.5,
      clearcoatRoughness: 0.22,
    }),
  );
  const darkSteelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4452,
      roughness: 0.42,
      metalness: 0.85,
    }),
  );
  const chromeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe2ecf7,
      roughness: 0.14,
      metalness: 0.95,
    }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffecc2,
      emissive: 0xffb74d,
      emissiveIntensity: 0.34,
      roughness: 0.08,
      metalness: 0.12,
      clearcoat: 0.9,
    }),
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x181c24,
      roughness: 0.94,
      metalness: 0.04,
    }),
  );
  const beaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff9800,
      emissive: 0xff8800,
      emissiveIntensity: 1.4,
      roughness: 0.18,
      metalness: 0.1,
    }),
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe49c,
      emissiveIntensity: 1.3,
      roughness: 0.15,
      metalness: 0.05,
    }),
  );
  const turboGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.1,
      roughness: 0.3,
      metalness: 0.6,
    }),
  );

  // Contact Shadow grounded at bottom-center
  const shadowGeo = track(new THREE.PlaneGeometry(4.4, 5.6));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.56,
    }),
  );
  const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.02;
  root.add(shadowPlane);

  // 1. Lower Chassis Frame & Front Bumper
  const chassisGeo = track(new THREE.BoxGeometry(1.76, 0.34, 3.35));
  const chassis = new THREE.Mesh(chassisGeo, chassisMat);
  chassis.position.set(0, 0.52, 0.05);
  chassis.castShadow = enableShadows;
  chassis.receiveShadow = enableShadows;
  bodyGroup.add(chassis);

  const bumperGeo = track(new THREE.BoxGeometry(1.9, 0.22, 0.22));
  const bumper = new THREE.Mesh(bumperGeo, darkSteelMat);
  bumper.position.set(0, 0.58, -1.52);
  bodyGroup.add(bumper);

  // Wheel Arch Fenders
  const fenderGeo = track(new THREE.BoxGeometry(0.24, 0.22, 0.96));
  for (const [fx, fz] of [
    [-0.92, -0.95],
    [0.92, -0.95],
    [-0.92, 1.02],
    [0.92, 1.02],
  ]) {
    const fender = new THREE.Mesh(fenderGeo, chassisMat);
    fender.position.set(fx, 0.88, fz);
    bodyGroup.add(fender);
  }

  // 2. Front Hood, Slatted Grille & Mirrors
  const hoodGeo = track(new THREE.BoxGeometry(1.64, 0.68, 1.06));
  const hood = new THREE.Mesh(hoodGeo, cabPaintMat);
  hood.position.set(0, 0.96, -0.92);
  hood.castShadow = enableShadows;
  bodyGroup.add(hood);

  const grilleGeo = track(new THREE.BoxGeometry(1.28, 0.44, 0.12));
  const grille = new THREE.Mesh(grilleGeo, chromeMat);
  grille.position.set(0, 0.92, -1.44);
  bodyGroup.add(grille);

  const mirrorArmGeo = track(new THREE.BoxGeometry(0.22, 0.05, 0.05));
  const mirrorHeadGeo = track(new THREE.BoxGeometry(0.08, 0.24, 0.14));
  for (const side of [-1, 1]) {
    const mArm = new THREE.Mesh(mirrorArmGeo, darkSteelMat);
    mArm.position.set(side * 0.98, 1.48, -0.45);
    const mHead = new THREE.Mesh(mirrorHeadGeo, darkSteelMat);
    mHead.position.set(side * 1.08, 1.54, -0.45);
    bodyGroup.add(mArm, mHead);
  }

  // 3. Main Cab, Accent Stripe & Roof (placed in exteriorCabGroup so first-person cab view is unobstructed)
  const cabGeo = track(new THREE.BoxGeometry(1.76, 0.96, 1.28));
  const cab = new THREE.Mesh(cabGeo, cabPaintMat);
  cab.position.set(0, 1.44, -0.05);
  cab.castShadow = enableShadows;
  exteriorCabGroup.add(cab);

  const stripeGeo = track(new THREE.BoxGeometry(1.8, 0.1, 1.22));
  const stripe = new THREE.Mesh(stripeGeo, accentTrimMat);
  stripe.position.set(0, 1.15, -0.05);
  exteriorCabGroup.add(stripe);

  const roofGeo = track(new THREE.BoxGeometry(1.88, 0.14, 1.38));
  const roof = new THREE.Mesh(roofGeo, cabPaintMat);
  roof.position.set(0, 1.96, -0.05);
  roof.castShadow = enableShadows;
  exteriorCabGroup.add(roof);

  // 4. Warm Windshield & Side Windows
  const windshieldGeo = track(new THREE.BoxGeometry(1.48, 0.52, 0.1));
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 1.54, -0.68);
  exteriorCabGroup.add(windshield);

  const sideWinGeo = track(new THREE.BoxGeometry(1.8, 0.44, 0.84));
  const sideWin = new THREE.Mesh(sideWinGeo, glassMat);
  sideWin.position.set(0, 1.56, -0.02);
  exteriorCabGroup.add(sideWin);

  // 4b. Detailed First-Person Cab Cockpit Interior (visible only in 'inside' camera mode)
  const dashMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.82,
      metalness: 0.18,
    }),
  );
  const headlinerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.92,
      metalness: 0.08,
    }),
  );
  const mirrorGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      roughness: 0.12,
      metalness: 0.92,
    }),
  );
  const speedDialMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    }),
  );
  const turboDialMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.15,
      roughness: 0.25,
    }),
  );

  // Front A-Pillars & Sleek Windshield Header
  const pillarGeo = track(new THREE.BoxGeometry(0.1, 0.78, 0.12));
  const pillarL = new THREE.Mesh(pillarGeo, cabPaintMat);
  pillarL.position.set(-0.84, 1.62, -0.64);
  const pillarR = new THREE.Mesh(pillarGeo, cabPaintMat);
  pillarR.position.set(0.84, 1.62, -0.64);
  const visorHeaderGeo = track(new THREE.BoxGeometry(1.78, 0.08, 0.14));
  const visorHeader = new THREE.Mesh(visorHeaderGeo, cabPaintMat);
  visorHeader.position.set(0, 1.98, -0.66);

  // Full Cab Roof & Acoustic Headliner Ceiling
  const intRoofOuterGeo = track(new THREE.BoxGeometry(1.88, 0.08, 1.42));
  const intRoofOuter = new THREE.Mesh(intRoofOuterGeo, cabPaintMat);
  intRoofOuter.position.set(0, 2.05, -0.05);
  intRoofOuter.castShadow = enableShadows;

  const headlinerGeo = track(new THREE.BoxGeometry(1.74, 0.06, 1.34));
  const headliner = new THREE.Mesh(headlinerGeo, headlinerMat);
  headliner.position.set(0, 1.98, -0.05);

  const sideRailGeo = track(new THREE.BoxGeometry(0.1, 0.08, 1.32));
  const sideRailL = new THREE.Mesh(sideRailGeo, cabPaintMat);
  sideRailL.position.set(-0.84, 1.98, -0.05);
  const sideRailR = new THREE.Mesh(sideRailGeo, cabPaintMat);
  sideRailR.position.set(0.84, 1.98, -0.05);

  // Rear B-Pillars & Back Cab Wall
  const bPillarL = new THREE.Mesh(pillarGeo, cabPaintMat);
  bPillarL.position.set(-0.84, 1.62, 0.56);
  const bPillarR = new THREE.Mesh(pillarGeo, cabPaintMat);
  bPillarR.position.set(0.84, 1.62, 0.56);
  const rearWallGeo = track(new THREE.BoxGeometry(1.76, 0.96, 0.1));
  const rearWall = new THREE.Mesh(rearWallGeo, dashMat);
  rearWall.position.set(0, 1.48, 0.6);

  // Sun Visors, Dome Light & Rear-View Mirror
  const sunVisorGeo = track(new THREE.BoxGeometry(0.56, 0.035, 0.16));
  const sunVisorL = new THREE.Mesh(sunVisorGeo, dashMat);
  sunVisorL.position.set(-0.44, 1.92, -0.57);
  sunVisorL.rotation.x = 0.28;
  const sunVisorR = new THREE.Mesh(sunVisorGeo, dashMat);
  sunVisorR.position.set(0.44, 1.92, -0.57);
  sunVisorR.rotation.x = 0.28;

  const mirrorStalkGeo = track(new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8));
  const mirrorStalk = new THREE.Mesh(mirrorStalkGeo, darkSteelMat);
  mirrorStalk.position.set(0, 1.91, -0.56);
  const mirrorFrameGeo = track(new THREE.BoxGeometry(0.28, 0.08, 0.03));
  const mirrorFrame = new THREE.Mesh(mirrorFrameGeo, dashMat);
  mirrorFrame.position.set(0, 1.85, -0.54);
  const mirrorFaceGeo = track(new THREE.PlaneGeometry(0.24, 0.06));
  const mirrorFace = new THREE.Mesh(mirrorFaceGeo, mirrorGlassMat);
  mirrorFace.position.set(0, 1.85, -0.523);

  const domeLightGeo = track(new THREE.BoxGeometry(0.2, 0.03, 0.1));
  const domeLight = new THREE.Mesh(domeLightGeo, headlightMat);
  domeLight.position.set(0, 1.94, -0.18);

  const dashBoardGeo = track(new THREE.BoxGeometry(1.62, 0.28, 0.42));
  const dashBoard = new THREE.Mesh(dashBoardGeo, dashMat);
  dashBoard.position.set(0, 1.24, -0.48);

  const binnacleGeo = track(new THREE.BoxGeometry(0.64, 0.18, 0.18));
  const binnacle = new THREE.Mesh(binnacleGeo, dashMat);
  binnacle.position.set(0, 1.43, -0.43);

  const dialGeo = track(new THREE.CylinderGeometry(0.062, 0.062, 0.025, 16));
  dialGeo.rotateX(Math.PI / 2);
  const speedDial = new THREE.Mesh(dialGeo, speedDialMat);
  speedDial.position.set(-0.14, 1.44, -0.34);
  const turboDial = new THREE.Mesh(dialGeo, turboDialMat);
  turboDial.position.set(0.14, 1.44, -0.34);

  const colGeo = track(new THREE.CylinderGeometry(0.042, 0.05, 0.28, 10));
  colGeo.rotateX(Math.PI / 2 - 0.4);
  const steerCol = new THREE.Mesh(colGeo, darkSteelMat);
  steerCol.position.set(0, 1.36, -0.35);

  const steeringWheelPivot = new THREE.Group();
  steeringWheelPivot.position.set(0, 1.44, -0.24);
  steeringWheelPivot.rotation.x = 0.42;

  const wheelRimGeo = track(new THREE.TorusGeometry(0.175, 0.024, 10, 24));
  const wheelRim = new THREE.Mesh(wheelRimGeo, dashMat);
  const wheelHubGeo = track(new THREE.CylinderGeometry(0.055, 0.055, 0.032, 12));
  wheelHubGeo.rotateX(Math.PI / 2);
  const wheelHub = new THREE.Mesh(wheelHubGeo, accentTrimMat);
  const spokeHGeo = track(new THREE.BoxGeometry(0.32, 0.028, 0.02));
  const spokeH = new THREE.Mesh(spokeHGeo, chromeMat);
  const spokeVGeo = track(new THREE.BoxGeometry(0.028, 0.16, 0.02));
  const spokeV = new THREE.Mesh(spokeVGeo, chromeMat);
  spokeV.position.y = -0.08;
  steeringWheelPivot.add(wheelRim, wheelHub, spokeH, spokeV);

  const plowStickGeo = track(new THREE.CylinderGeometry(0.014, 0.018, 0.18, 8));
  const plowStick = new THREE.Mesh(plowStickGeo, darkSteelMat);
  plowStick.position.set(0.42, 1.39, -0.4);
  plowStick.rotation.x = 0.25;
  const plowKnobGeo = track(new THREE.SphereGeometry(0.032, 10, 10));
  const plowKnob = new THREE.Mesh(plowKnobGeo, beaconMat);
  plowKnob.position.set(0.42, 1.48, -0.37);

  interiorCabGroup.add(
    pillarL,
    pillarR,
    visorHeader,
    intRoofOuter,
    headliner,
    sideRailL,
    sideRailR,
    bPillarL,
    bPillarR,
    rearWall,
    sunVisorL,
    sunVisorR,
    mirrorStalk,
    mirrorFrame,
    mirrorFace,
    domeLight,
    dashBoard,
    binnacle,
    speedDial,
    turboDial,
    steerCol,
    steeringWheelPivot,
    plowStick,
    plowKnob,
  );

  // 5. Rear Salter / Sand Bed & Boiler Tank
  const bedGeo = track(new THREE.BoxGeometry(1.74, 0.52, 1.28));
  const bed = new THREE.Mesh(bedGeo, darkSteelMat);
  bed.position.set(0, 0.96, 1.05);
  bed.castShadow = enableShadows;
  bodyGroup.add(bed);

  const tankRadius = 0.28 + (upgrades.turboBoiler ?? 0) * 0.04;
  const tankGeo = track(new THREE.CylinderGeometry(tankRadius, tankRadius, 1.18, 16));
  const tank = new THREE.Mesh(tankGeo, chromeMat);
  tank.rotation.z = Math.PI / 2;
  tank.position.set(0, 1.32, 1.02);
  tank.castShadow = enableShadows;
  bodyGroup.add(tank);

  // Twin Chrome Exhaust Stacks & Turbo Ring
  const pipeGeo = track(new THREE.CylinderGeometry(0.075, 0.085, 1.18, 10));
  const exhaustL = new THREE.Mesh(pipeGeo, chromeMat);
  exhaustL.position.set(-0.76, 1.58, 0.58);
  const exhaustR = new THREE.Mesh(pipeGeo, chromeMat);
  exhaustR.position.set(0.76, 1.58, 0.58);
  bodyGroup.add(exhaustL, exhaustR);

  const turboRingGeo = track(new THREE.TorusGeometry(0.11, 0.03, 8, 14));
  const turboRingL = new THREE.Mesh(turboRingGeo, turboGlowMat);
  turboRingL.rotation.x = Math.PI / 2;
  turboRingL.position.set(-0.76, 2.12, 0.58);
  const turboRingR = new THREE.Mesh(turboRingGeo, turboGlowMat);
  turboRingR.rotation.x = Math.PI / 2;
  turboRingR.position.set(0.76, 2.12, 0.58);
  bodyGroup.add(turboRingL, turboRingR);

  // Side Snow-Thrower Chute
  const blowerLvl = upgrades.heatedBlower ?? 0;
  const chuteGeo = track(
    new THREE.CylinderGeometry(0.14 + blowerLvl * 0.025, 0.18 + blowerLvl * 0.025, 0.56, 10),
  );
  const chute = new THREE.Mesh(chuteGeo, steelBladeMat);
  chute.position.set(0.86, 1.32, -0.82);
  chute.rotation.z = -0.55;
  bodyGroup.add(chute);

  // 6. Roof Amber Beacon
  const beaconBaseGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 12));
  const beaconBase = new THREE.Mesh(beaconBaseGeo, darkSteelMat);
  beaconBase.position.set(0, 2.06, -0.05);
  exteriorCabGroup.add(beaconBase);

  const beaconDomeGeo = track(new THREE.CylinderGeometry(0.13, 0.15, 0.2, 12));
  const beaconDome = new THREE.Mesh(beaconDomeGeo, beaconMat);
  beaconDome.position.set(0, 2.18, -0.05);
  exteriorCabGroup.add(beaconDome);

  const beaconLight = new THREE.PointLight(0xffaa33, 0.6, 8, 2);
  beaconLight.position.set(0, 2.4, -0.05);
  bodyGroup.add(beaconLight);

  // 6b. Optional Roof & Rear Bed Hardware Accessories
  if (roofGear === 'strobe-bar') {
    const strobeFrameGeo = track(new THREE.BoxGeometry(1.56, 0.11, 0.24));
    const strobeFrame = new THREE.Mesh(strobeFrameGeo, darkSteelMat);
    strobeFrame.position.set(0, 2.08, -0.18);
    const lensGeo = track(new THREE.BoxGeometry(0.46, 0.13, 0.26));
    const cyanStrobeMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x2dd4bf,
        emissiveIntensity: 1.5,
        roughness: 0.15,
      }),
    );
    const lensL = new THREE.Mesh(lensGeo, beaconMat);
    lensL.position.set(-0.5, 2.09, -0.18);
    const lensC = new THREE.Mesh(lensGeo, cyanStrobeMat);
    lensC.position.set(0, 2.09, -0.18);
    const lensR = new THREE.Mesh(lensGeo, beaconMat);
    lensR.position.set(0.5, 2.09, -0.18);
    exteriorCabGroup.add(strobeFrame, lensL, lensC, lensR);
  } else if (roofGear === 'alpine-rack') {
    const railGeo = track(new THREE.BoxGeometry(0.08, 0.12, 1.18));
    const crossGeo = track(new THREE.BoxGeometry(1.54, 0.06, 0.08));
    const railL = new THREE.Mesh(railGeo, darkSteelMat);
    railL.position.set(-0.74, 2.09, -0.05);
    const railR = new THREE.Mesh(railGeo, darkSteelMat);
    railR.position.set(0.74, 2.09, -0.05);
    const crossF = new THREE.Mesh(crossGeo, darkSteelMat);
    crossF.position.set(0, 2.1, -0.45);
    const crossB = new THREE.Mesh(crossGeo, darkSteelMat);
    crossB.position.set(0, 2.1, 0.35);
    const skiGeo = track(new THREE.BoxGeometry(0.22, 0.05, 1.38));
    const skiMat = track(
      new THREE.MeshStandardMaterial({ color: 0x2dd4bf, roughness: 0.3, metalness: 0.4 }),
    );
    const skiL = new THREE.Mesh(skiGeo, skiMat);
    skiL.position.set(-0.34, 2.16, -0.04);
    const skiR = new THREE.Mesh(skiGeo, accentTrimMat);
    skiR.position.set(0.34, 2.16, -0.04);
    exteriorCabGroup.add(railL, railR, crossF, crossB, skiL, skiR);
  } else if (roofGear === 'salt-spreader') {
    const hopperGeo = track(new THREE.ConeGeometry(0.68, 0.72, 4));
    hopperGeo.rotateY(Math.PI / 4);
    hopperGeo.rotateX(Math.PI);
    const hopper = new THREE.Mesh(hopperGeo, steelBladeMat);
    hopper.position.set(0, 1.38, 1.62);
    hopper.castShadow = enableShadows;
    const spinnerGeo = track(new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12));
    const spinner = new THREE.Mesh(spinnerGeo, beaconMat);
    spinner.position.set(0, 0.72, 1.88);
    bodyGroup.add(hopper, spinner);
  }

  // 6c. Underbody Neon Accent Trim & Underglow Light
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
        emissiveIntensity: 2.0,
        roughness: 0.2,
      }),
    );
    const sideBarGeo = track(new THREE.BoxGeometry(0.08, 0.06, 2.45));
    const barL = new THREE.Mesh(sideBarGeo, glowBarMat);
    barL.position.set(-0.84, 0.35, 0.06);
    const barR = new THREE.Mesh(sideBarGeo, glowBarMat);
    barR.position.set(0.84, 0.35, 0.06);
    bodyGroup.add(barL, barR);

    underglowLight = new THREE.PointLight(underglowHex, 1.8, 7.5, 2);
    underglowLight.position.set(0, 0.34, 0.1);
    bodyGroup.add(underglowLight);
  }

  // 7. Twin Headlights & Night Beams
  const lampLvl = upgrades.alpineLamps ?? 0;
  const lampGeo = track(new THREE.BoxGeometry(0.24, 0.16, 0.1));
  const lampL = new THREE.Mesh(lampGeo, headlightMat);
  lampL.position.set(-0.56, 0.94, -1.46);
  const lampR = new THREE.Mesh(lampGeo, headlightMat);
  lampR.position.set(0.56, 0.94, -1.46);
  bodyGroup.add(lampL, lampR);

  if (lampLvl >= 1) {
    const barGeo = track(new THREE.BoxGeometry(1.1 + lampLvl * 0.1, 0.14, 0.16));
    const bar = new THREE.Mesh(barGeo, headlightMat);
    bar.position.set(0, 2.08, -0.56);
    exteriorCabGroup.add(bar);
  }

  const beamGeo = track(new THREE.ConeGeometry(1.4 + lampLvl * 0.25, 6.5 + lampLvl * 1.2, 12, 1, true));
  beamGeo.translate(0, -(6.5 + lampLvl * 1.2) / 2, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xffe6a3,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    }),
  );
  const beamMeshLeft = new THREE.Mesh(beamGeo, beamMat);
  beamMeshLeft.position.set(-0.56, 0.88, -1.48);
  const beamMeshRight = new THREE.Mesh(beamGeo, beamMat);
  beamMeshRight.position.set(0.56, 0.88, -1.48);
  bodyGroup.add(beamMeshLeft, beamMeshRight);

  const headlightLeft = new THREE.SpotLight(0xffe7a8, 0, 18 + lampLvl * 3, Math.PI / 5, 0.55, 1.5);
  headlightLeft.position.set(-0.56, 0.98, -1.42);
  headlightLeft.target.position.set(-0.8, 0.0, -9.0);
  bodyGroup.add(headlightLeft, headlightLeft.target);

  const headlightRight = new THREE.SpotLight(0xffe7a8, 0, 18 + lampLvl * 3, Math.PI / 5, 0.55, 1.5);
  headlightRight.position.set(0.56, 0.98, -1.42);
  headlightRight.target.position.set(0.8, 0.0, -9.0);
  bodyGroup.add(headlightRight, headlightRight.target);

  // 8. Articulated Hydraulic Blade (V-Blade, Box Dozer Wing, or Twin-Turbine Scoop)
  const bladeGroup = new THREE.Group();
  bladeGroup.position.set(0, 0.42, -1.78);
  bodyGroup.add(bladeGroup);

  const bladeLvl = upgrades.bladeWidth ?? 0;
  const wingWidth =
    1.48 + bladeLvl * 0.3 + (bladeStyle === 'dozer-wing' ? 0.25 : bladeStyle === 'aurora-scoop' ? 0.38 : 0);

  const armGeo = track(new THREE.BoxGeometry(0.16, 0.16, 0.72));
  const armL = new THREE.Mesh(armGeo, darkSteelMat);
  armL.position.set(-0.45, 0.12, 0.35);
  const armR = new THREE.Mesh(armGeo, darkSteelMat);
  armR.position.set(0.45, 0.12, 0.35);
  bladeGroup.add(armL, armR);

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(0, -0.34);
  bladeShape.lineTo(0.24, -0.25);
  bladeShape.quadraticCurveTo(0.32, 0.08, 0.14, 0.44);
  bladeShape.lineTo(-0.04, 0.42);
  bladeShape.quadraticCurveTo(0.1, 0.08, 0, -0.34);

  const wingGeo = track(
    new THREE.ExtrudeGeometry(bladeShape, {
      depth: wingWidth,
      bevelEnabled: true,
      bevelThickness: 0.03,
      bevelSize: 0.03,
      bevelSegments: 2,
    }),
  );

  const wingSweep = bladeStyle === 'dozer-wing' ? 0.05 : bladeStyle === 'aurora-scoop' ? 0.36 : 0.26;

  const leftWing = new THREE.Mesh(wingGeo, steelBladeMat);
  leftWing.rotation.set(0, -Math.PI / 2 - wingSweep, 0);
  leftWing.position.set(0, 0.06, -0.22);
  leftWing.castShadow = enableShadows;

  const rightWingMesh = new THREE.Mesh(wingGeo, steelBladeMat);
  rightWingMesh.rotation.set(0, Math.PI / 2 + wingSweep, 0);
  rightWingMesh.scale.x = -1;
  rightWingMesh.position.set(0, 0.06, -0.22);
  rightWingMesh.castShadow = enableShadows;

  // Steel wear-edge shoes along bottom of blade
  const shoeGeo = track(new THREE.BoxGeometry(wingWidth, 0.08, 0.08));
  const shoeL = new THREE.Mesh(shoeGeo, darkSteelMat);
  shoeL.position.set(
    -Math.cos(wingSweep) * wingWidth * 0.5,
    -0.27,
    Math.sin(wingSweep) * wingWidth * 0.5 - 0.22,
  );
  shoeL.rotation.y = wingSweep;
  const shoeR = new THREE.Mesh(shoeGeo, darkSteelMat);
  shoeR.position.set(
    Math.cos(wingSweep) * wingWidth * 0.5,
    -0.27,
    Math.sin(wingSweep) * wingWidth * 0.5 - 0.22,
  );
  shoeR.rotation.y = -wingSweep;

  bladeGroup.add(leftWing, rightWingMesh, shoeL, shoeR);

  // Additional Blade Geometry Accents for Box Dozer Wing & Twin-Turbine Scoop
  const tipOffset = Math.cos(wingSweep) * wingWidth;
  const tipBack = Math.sin(wingSweep) * wingWidth - 0.22;

  if (bladeStyle === 'dozer-wing') {
    const spillPlateGeo = track(new THREE.BoxGeometry(0.1, 0.72, 0.44));
    const spillL = new THREE.Mesh(spillPlateGeo, darkSteelMat);
    spillL.position.set(-tipOffset, 0.06, tipBack - 0.16);
    const spillR = new THREE.Mesh(spillPlateGeo, darkSteelMat);
    spillR.position.set(tipOffset, 0.06, tipBack - 0.16);
    bladeGroup.add(spillL, spillR);
  } else if (bladeStyle === 'aurora-scoop') {
    const deflectorGeo = track(new THREE.BoxGeometry(0.18, 0.82, 0.36));
    const defL = new THREE.Mesh(deflectorGeo, accentTrimMat);
    defL.position.set(-tipOffset * 0.96, 0.12, tipBack - 0.08);
    defL.rotation.y = -0.35;
    const defR = new THREE.Mesh(deflectorGeo, accentTrimMat);
    defR.position.set(tipOffset * 0.96, 0.12, tipBack - 0.08);
    defR.rotation.y = 0.35;
    bladeGroup.add(defL, defR);
  }

  // Blade wing amber marker poles
  const markerGeo = track(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 8));
  const markerL = new THREE.Mesh(markerGeo, beaconMat);
  markerL.position.set(-tipOffset, 0.65, tipBack);
  const markerR = new THREE.Mesh(markerGeo, beaconMat);
  markerR.position.set(tipOffset, 0.65, tipBack);
  bladeGroup.add(markerL, markerR);

  // 9. Deep-Tread Alpine Snow Tires + Studs
  const wheels: THREE.Mesh[] = [];
  const frontSteerPivots: THREE.Group[] = [];
  const tireLvl = upgrades.studdedTires ?? 0;

  const wheelGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.4, 16));
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = track(new THREE.CylinderGeometry(0.22, 0.22, 0.43, 12));
  hubGeo.rotateZ(Math.PI / 2);
  const lugGeo = track(new THREE.BoxGeometry(0.42, 0.055, 0.09));
  const studGeo = track(new THREE.BoxGeometry(0.43, 0.075, 0.075));

  const wheelPositions: [number, number, number, boolean][] = [
    [-0.95, 0.46, -0.95, true],
    [0.95, 0.46, -0.95, true],
    [-0.95, 0.46, 1.02, false],
    [0.95, 0.46, 1.02, false],
  ];

  for (const [wx, wy, wz, isFront] of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wx, wy, wz);
    root.add(steerPivot);

    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.castShadow = enableShadows;
    const hub = new THREE.Mesh(hubGeo, chromeMat);
    tire.add(hub);

    // Realistic tire tread blocks
    const lugCount = 10;
    for (let l = 0; l < lugCount; l++) {
      const a = (l / lugCount) * Math.PI * 2;
      const lug = new THREE.Mesh(lugGeo, tireMat);
      lug.position.set(0, Math.cos(a) * 0.46, Math.sin(a) * 0.46);
      lug.rotation.x = a;
      tire.add(lug);
    }

    if (tireLvl > 0) {
      const studCount = 5 + tireLvl * 2;
      for (let s = 0; s < studCount; s++) {
        const angle = (s / studCount) * Math.PI * 2;
        const stud = new THREE.Mesh(studGeo, chromeMat);
        stud.position.set(0, Math.cos(angle) * 0.47, Math.sin(angle) * 0.47);
        stud.rotation.x = angle;
        tire.add(stud);
      }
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
    beaconMat,
    beaconLight,
    headlightMat,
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

  // Shared realistic PBR cabin materials with high-res roughness & normal maps
  const stoneMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.rockMap,
      normalMap: textures.rockNormalMap,
      normalScale: new THREE.Vector2(1.05, 1.05),
      roughnessMap: textures.rockRoughnessMap,
      color: 0x909aa8,
      roughness: 1.0,
      metalness: 0.06,
      envMapIntensity: 0.85,
    }),
  );
  const logMatA = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.woodRoughnessMap,
      color: 0xb88058,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.85,
    }),
  );
  const logMatB = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.woodRoughnessMap,
      color: 0x996544,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.85,
    }),
  );
  const logMatC = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormalMap,
      normalScale: new THREE.Vector2(0.95, 0.95),
      roughnessMap: textures.woodRoughnessMap,
      color: 0xc99266,
      roughness: 1.0,
      metalness: 0.02,
      envMapIntensity: 0.85,
    }),
  );
  const trimWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodMap,
      normalMap: textures.woodNormalMap,
      roughnessMap: textures.woodRoughnessMap,
      color: 0x3b2416,
      roughness: 1.0,
      metalness: 0.04,
    }),
  );
  const roofMats = [
    track(
      new THREE.MeshPhysicalMaterial({
        map: textures.roofShingleMap,
        normalMap: textures.roofShingleNormalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: textures.roofShingleRoughnessMap,
        color: 0x2f4f66, // Alpine Slate Cyan
        roughness: 1.0,
        metalness: 0.08,
        sheen: 0.28,
        sheenColor: new THREE.Color(0xbae6fd),
        envMapIntensity: 0.95,
      }),
    ),
    track(
      new THREE.MeshPhysicalMaterial({
        map: textures.roofShingleMap,
        normalMap: textures.roofShingleNormalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: textures.roofShingleRoughnessMap,
        color: 0x7c362e, // Hearth Terracotta
        roughness: 1.0,
        metalness: 0.06,
        sheen: 0.25,
        sheenColor: new THREE.Color(0xfde68a),
        envMapIntensity: 0.95,
      }),
    ),
    track(
      new THREE.MeshPhysicalMaterial({
        map: textures.roofShingleMap,
        normalMap: textures.roofShingleNormalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: textures.roofShingleRoughnessMap,
        color: 0x265448, // Pine Aurora Emerald
        roughness: 1.0,
        metalness: 0.08,
        sheen: 0.28,
        sheenColor: new THREE.Color(0x99f6e4),
        envMapIntensity: 0.95,
      }),
    ),
  ];
  const roofSnowMat = track(
    new THREE.MeshPhysicalMaterial({
      map: textures.snowSparkleMap,
      normalMap: textures.snowNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      color: 0xf6faff,
      roughness: 0.68,
      metalness: 0.01,
      sheen: 0.42,
      sheenColor: new THREE.Color(0xdbeafe),
    }),
  );
  const doorMats = [
    track(
      new THREE.MeshStandardMaterial({
        map: textures.woodMap,
        normalMap: textures.woodNormalMap,
        roughnessMap: textures.woodRoughnessMap,
        color: 0xb45309, // Hearth Gold Oak
        roughness: 0.8,
        metalness: 0.06,
      }),
    ),
    track(
      new THREE.MeshStandardMaterial({
        map: textures.woodMap,
        normalMap: textures.woodNormalMap,
        roughnessMap: textures.woodRoughnessMap,
        color: 0x0e7490, // Alpine Cyan
        roughness: 0.78,
        metalness: 0.08,
      }),
    ),
    track(
      new THREE.MeshStandardMaterial({
        map: textures.woodMap,
        normalMap: textures.woodNormalMap,
        roughnessMap: textures.woodRoughnessMap,
        color: 0xbe123c, // Festive Cranberry
        roughness: 0.8,
        metalness: 0.06,
      }),
    ),
  ];
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      roughness: 0.2,
      metalness: 0.92,
    }),
  );

  const cabinWindowMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xffd777,
      emissive: 0xff9a18,
      emissiveIntensity: 0.55,
      roughness: 0.1,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    }),
  );
  cabinWindowMat.customProgramCacheKey = () => 'cabin-window-hearth-v1';
  cabinWindowMat.onBeforeCompile = (shader) => {
    shader.vertexShader = 'varying vec2 vWinUv;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\nvWinUv = uv;',
    );
    shader.fragmentShader = 'varying vec2 vWinUv;\n' + shader.fragmentShader;
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\nfloat hearthGrad = mix(1.38, 0.72, clamp(vWinUv.y, 0.0, 1.0));\ntotalEmissiveRadiance *= hearthGrad;',
    );
  };
  windowMaterials.push(cabinWindowMat);

  // Gabled ExtrudeGeometry Roof + Sculpted Snow Blanket
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-2.55, 0);
  roofShape.lineTo(0, 1.82);
  roofShape.lineTo(2.55, 0);
  roofShape.lineTo(2.38, -0.14);
  roofShape.lineTo(0, 1.56);
  roofShape.lineTo(-2.38, -0.14);
  roofShape.closePath();

  const gableRoofGeo = track(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: 4.35,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 2,
    }),
  );
  gableRoofGeo.translate(0, 0, -2.175);

  const snowCapShape = new THREE.Shape();
  snowCapShape.moveTo(-2.62, 0.04);
  snowCapShape.quadraticCurveTo(-1.35, 1.05, 0, 1.98);
  snowCapShape.quadraticCurveTo(1.35, 1.05, 2.62, 0.04);
  snowCapShape.lineTo(2.45, -0.02);
  snowCapShape.lineTo(0, 1.72);
  snowCapShape.lineTo(-2.45, -0.02);
  snowCapShape.closePath();

  const gableSnowGeo = track(
    new THREE.ExtrudeGeometry(snowCapShape, {
      depth: 4.46,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 2,
    }),
  );
  gableSnowGeo.translate(0, 0, -2.23);

  // Triangular gable end-wall fill
  const gableFillShape = new THREE.Shape();
  gableFillShape.moveTo(-2.05, 0);
  gableFillShape.lineTo(0, 1.58);
  gableFillShape.lineTo(2.05, 0);
  gableFillShape.closePath();
  const gableFillGeo = track(
    new THREE.ExtrudeGeometry(gableFillShape, { depth: 3.5, bevelEnabled: false }),
  );
  gableFillGeo.translate(0, 0, -1.75);

  const logMats = [logMatA, logMatB, logMatC];
  const baseGeo = track(new THREE.BoxGeometry(4.45, 0.52, 3.85));
  const wallGeo = track(new THREE.BoxGeometry(4.1, 2.15, 3.5));
  const cornerPostGeo = track(new THREE.CylinderGeometry(0.14, 0.14, 2.25, 10));
  const chimneyGeo = track(new THREE.BoxGeometry(0.66, 2.1, 0.66));
  const chimneyCapGeo = track(new THREE.BoxGeometry(0.82, 0.14, 0.82));
  const doorMeshGeo = track(new THREE.BoxGeometry(0.84, 1.5, 0.16));
  const doorFrameGeo = track(new THREE.BoxGeometry(1.02, 1.62, 0.12));
  const knobGeo = track(new THREE.SphereGeometry(0.05, 8, 8));
  const winFrameGeo = track(new THREE.BoxGeometry(0.88, 0.86, 0.12));
  const winMeshGeo = track(new THREE.BoxGeometry(0.72, 0.7, 0.16));
  const mullionVGeo = track(new THREE.BoxGeometry(0.06, 0.72, 0.18));
  const mullionHGeo = track(new THREE.BoxGeometry(0.74, 0.06, 0.18));
  const porchDeckGeo = track(new THREE.BoxGeometry(1.85, 0.28, 1.05));
  const porchRoofGeo = track(new THREE.BoxGeometry(1.9, 0.12, 1.0));
  const porchPostGeo = track(new THREE.CylinderGeometry(0.06, 0.07, 1.85, 8));
  const shadowGeo = track(new THREE.PlaneGeometry(6.2, 5.6));
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      depthWrite: false,
      opacity: 0.44,
    }),
  );

  for (const c of cabins) {
    const s = c.scale ?? 1.0;
    const cabin = new THREE.Group();
    cabin.position.set(c.x, 0, c.z);
    cabin.rotation.y = c.rotationY;
    cabin.scale.setScalar(s);

    const contact = new THREE.Mesh(shadowGeo, shadowMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.02;
    cabin.add(contact);

    const foundation = new THREE.Mesh(baseGeo, stoneMat);
    foundation.position.y = 0.26;
    foundation.castShadow = enableShadows;
    foundation.receiveShadow = enableShadows;
    cabin.add(foundation);

    const walls = new THREE.Mesh(wallGeo, logMats[c.variant]);
    walls.position.y = 1.58;
    walls.castShadow = enableShadows;
    walls.receiveShadow = enableShadows;
    cabin.add(walls);

    const gableFill = new THREE.Mesh(gableFillGeo, logMats[c.variant]);
    gableFill.position.y = 2.62;
    gableFill.castShadow = enableShadows;
    cabin.add(gableFill);

    // Timber corner posts
    for (const [cx, cz] of [
      [-2.04, -1.74],
      [2.04, -1.74],
      [-2.04, 1.74],
      [2.04, 1.74],
    ]) {
      const post = new THREE.Mesh(cornerPostGeo, trimWoodMat);
      post.position.set(cx, 1.58, cz);
      cabin.add(post);
    }

    const roof = new THREE.Mesh(gableRoofGeo, roofMats[c.variant]);
    roof.position.y = 2.58;
    roof.castShadow = enableShadows;
    cabin.add(roof);

    const roofSnow = new THREE.Mesh(gableSnowGeo, roofSnowMat);
    roofSnow.position.y = 2.62;
    roofSnow.receiveShadow = enableShadows;
    cabin.add(roofSnow);

    const chimney = new THREE.Mesh(chimneyGeo, stoneMat);
    chimney.position.set(1.15, 3.85, -0.75);
    chimney.castShadow = enableShadows;
    cabin.add(chimney);

    const chimneyCap = new THREE.Mesh(chimneyCapGeo, stoneMat);
    chimneyCap.position.set(1.15, 4.92, -0.75);
    cabin.add(chimneyCap);

    // Framed Door + Handle + Timber Porch Canopy
    const doorFrame = new THREE.Mesh(doorFrameGeo, trimWoodMat);
    doorFrame.position.set(0, 1.32, 1.75);
    const door = new THREE.Mesh(doorMeshGeo, doorMats[c.variant]);
    door.position.set(0, 1.28, 1.78);
    const knob = new THREE.Mesh(knobGeo, brassMat);
    knob.position.set(0.28, 1.24, 1.88);
    cabin.add(doorFrame, door, knob);

    const porch = new THREE.Mesh(porchDeckGeo, logMatB);
    porch.position.set(0, 0.14, 2.25);
    const porchRoof = new THREE.Mesh(porchRoofGeo, roofMats[c.variant]);
    porchRoof.position.set(0, 2.32, 2.18);
    porchRoof.rotation.x = 0.2;
    const pPostL = new THREE.Mesh(porchPostGeo, trimWoodMat);
    pPostL.position.set(-0.82, 1.2, 2.6);
    const pPostR = new THREE.Mesh(porchPostGeo, trimWoodMat);
    pPostR.position.set(0.82, 1.2, 2.6);
    cabin.add(porch, porchRoof, pPostL, pPostR);

    // Framed Mullioned Glowing Windows
    const windowTransforms: [number, number, number, number][] = [
      [-1.22, 1.65, 1.76, 0],
      [1.22, 1.65, 1.76, 0],
      [-2.06, 1.65, 0, Math.PI / 2],
      [2.06, 1.65, 0, Math.PI / 2],
    ];
    for (const [wx, wy, wz, wry] of windowTransforms) {
      const winGroup = new THREE.Group();
      winGroup.position.set(wx, wy, wz);
      winGroup.rotation.y = wry;
      winGroup.add(
        new THREE.Mesh(winFrameGeo, trimWoodMat),
        new THREE.Mesh(winMeshGeo, cabinWindowMat),
        new THREE.Mesh(mullionVGeo, trimWoodMat),
        new THREE.Mesh(mullionHGeo, trimWoodMat),
      );
      cabin.add(winGroup);
    }

    group.add(cabin);
    colliders.push({ x: c.x, z: c.z, radius: 2.8 * s });

    const chimneyWorld = new THREE.Vector3(1.15 * s, 5.05 * s, -0.75 * s)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), c.rotationY)
      .add(new THREE.Vector3(c.x, 0, c.z));
    chimneyAnchors.push(chimneyWorld);
  }

  // Build Detailed Cast-Iron Street Lamps
  const ironMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.82 }),
  );
  const lampGlassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.4,
      roughness: 0.16,
      metalness: 0.1,
    }),
  );
  lampGlassMaterials.push(lampGlassMat);

  const lampBaseGeo = track(new THREE.CylinderGeometry(0.16, 0.24, 0.45, 10));
  const postGeo = track(new THREE.CylinderGeometry(0.07, 0.11, 2.9, 10));
  const armGeo = track(new THREE.BoxGeometry(0.75, 0.08, 0.08));
  const lanternGeo = track(new THREE.CylinderGeometry(0.22, 0.15, 0.36, 8));
  const capGeo = track(new THREE.ConeGeometry(0.29, 0.22, 8));

  lamps.forEach((l, idx) => {
    const lamp = new THREE.Group();
    lamp.position.set(l.x, 0, l.z);
    lamp.rotation.y = l.rotationY;

    const lBase = new THREE.Mesh(lampBaseGeo, ironMat);
    lBase.position.y = 0.225;
    const post = new THREE.Mesh(postGeo, ironMat);
    post.position.y = 1.7;
    post.castShadow = enableShadows;
    lamp.add(lBase, post);

    const arm = new THREE.Mesh(armGeo, ironMat);
    arm.position.set(0.32, 3.05, 0);
    lamp.add(arm);

    const lantern = new THREE.Mesh(lanternGeo, lampGlassMat);
    lantern.position.set(0.64, 2.86, 0);
    lamp.add(lantern);

    const cap = new THREE.Mesh(capGeo, ironMat);
    cap.position.set(0.64, 3.1, 0);
    lamp.add(cap);

    if (!isSoftwareGl && idx % 2 === 0) {
      const pt = new THREE.PointLight(0xffbe55, 0.0, 12, 1.8);
      pt.position.set(0.64, 2.75, 0);
      lamp.add(pt);
      lampLights.push(pt);
    }

    group.add(lamp);
    colliders.push({ x: l.x, z: l.z, radius: 0.45 });
  });

  // Clearance helper for perimeter trees & boulders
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

  // Ultra-Realistic Multi-Tier Snow-Laden Norway Spruce Trees (InstancedMesh)
  const pinePositions: { x: number; z: number; scale: number; rot: number; leanX: number; leanZ: number }[] = [];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 270; i++) {
    const angle = rand() * Math.PI * 2;
    const isOuter = i > 60;
    const radius = isOuter ? 27.0 + rand() * 27 : 8 + rand() * 19;
    const px = Math.cos(angle) * radius;
    const pz = Math.sin(angle) * radius;
    if (isClearSpot(px, pz, 2.25)) {
      const sc = 0.8 + rand() * 0.65;
      pinePositions.push({
        x: px,
        z: pz,
        scale: sc,
        rot: rand() * Math.PI * 2,
        leanX: (rand() - 0.5) * 0.055,
        leanZ: (rand() - 0.5) * 0.055,
      });
      if (Math.abs(px) < 28 && Math.abs(pz) < 28) {
        colliders.push({ x: px, z: pz, radius: 0.72 * sc });
      }
    }
  }

  const pineCount = pinePositions.length;
  if (pineCount > 0) {
    // Tapered trunk + flared root base with bark texture & normal map
    const trunkGeo = track(new THREE.CylinderGeometry(0.11, 0.34, 2.1, 12));
    trunkGeo.translate(0, 1.05, 0);
    const rootFlareGeo = track(new THREE.ConeGeometry(0.44, 0.55, 10));
    rootFlareGeo.translate(0, 0.25, 0);

    const trunkMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.barkMap,
        normalMap: textures.barkNormalMap,
        normalScale: new THREE.Vector2(1.1, 1.1),
        roughnessMap: textures.barkRoughnessMap,
        color: 0x734d34,
        roughness: 1.0,
        metalness: 0.02,
        envMapIntensity: 0.75,
      }),
    );

    // 5 lush sculpted organic spruce bough tiers with needle normal map
    const bough1Geo = track(createSpruceBoughGeometry(1.55, 1.6, 0.95, 7, 0.2, 0.22));
    const bough2Geo = track(createSpruceBoughGeometry(1.32, 1.48, 1.75, 7, 1.1, 0.2));
    const bough3Geo = track(createSpruceBoughGeometry(1.08, 1.35, 2.52, 6, 2.3, 0.16));
    const bough4Geo = track(createSpruceBoughGeometry(0.82, 1.18, 3.22, 6, 0.8, 0.13));
    const bough5Geo = track(createSpruceBoughGeometry(0.52, 1.0, 3.85, 5, 1.9, 0.08));

    // Matching organic snow-drape layers resting on top of the drooping boughs
    const snow1Geo = track(createSpruceBoughGeometry(1.42, 0.95, 1.62, 7, 0.2, 0.18));
    const snow2Geo = track(createSpruceBoughGeometry(1.16, 0.88, 2.38, 7, 1.1, 0.15));
    const snow3Geo = track(createSpruceBoughGeometry(0.92, 0.82, 3.08, 6, 2.3, 0.12));
    const snow4Geo = track(createSpruceBoughGeometry(0.6, 0.85, 3.92, 5, 1.9, 0.07));

    const foliageMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.pineNeedleMap,
        normalMap: textures.pineNeedleNormalMap,
        normalScale: new THREE.Vector2(0.95, 0.95),
        roughnessMap: textures.pineNeedleRoughnessMap,
        color: 0x3b6e52,
        roughness: 1.0,
        metalness: 0.02,
        sheen: 0.42,
        sheenRoughness: 0.65,
        sheenColor: new THREE.Color(0xbfd8ec),
        envMapIntensity: 0.85,
      }),
    );
    foliageMat.customProgramCacheKey = () => 'pine-foliage-frost-v1';
    foliageMat.onBeforeCompile = (shader) => {
      shader.vertexShader =
        'varying float vPineFrost;\nvarying float vPineAo;\n' + shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvPineFrost = smoothstep(0.32, 0.86, objectNormal.y);\nvPineAo = clamp(0.68 + position.y * 0.08, 0.65, 1.0);',
      );
      shader.fragmentShader =
        'varying float vPineFrost;\nvarying float vPineAo;\n' + shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <color_fragment>',
        '#include <color_fragment>\ndiffuseColor.rgb *= vPineAo;\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.91, 0.96, 1.0), vPineFrost * 0.28);',
      );
    };

    const pineSnowMat = track(
      new THREE.MeshPhysicalMaterial({
        map: textures.snowSparkleMap,
        normalMap: textures.snowNormalMap,
        normalScale: new THREE.Vector2(0.5, 0.5),
        color: 0xf4f9ff,
        roughness: 0.68,
        metalness: 0.01,
        sheen: 0.42,
        sheenColor: new THREE.Color(0xdbeafe),
      }),
    );

    const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, pineCount);
    const rootInst = new THREE.InstancedMesh(rootFlareGeo, trunkMat, pineCount);
    const b1Inst = new THREE.InstancedMesh(bough1Geo, foliageMat, pineCount);
    const b2Inst = new THREE.InstancedMesh(bough2Geo, foliageMat, pineCount);
    const b3Inst = new THREE.InstancedMesh(bough3Geo, foliageMat, pineCount);
    const b4Inst = new THREE.InstancedMesh(bough4Geo, foliageMat, pineCount);
    const b5Inst = new THREE.InstancedMesh(bough5Geo, foliageMat, pineCount);
    const s1Inst = new THREE.InstancedMesh(snow1Geo, pineSnowMat, pineCount);
    const s2Inst = new THREE.InstancedMesh(snow2Geo, pineSnowMat, pineCount);
    const s3Inst = new THREE.InstancedMesh(snow3Geo, pineSnowMat, pineCount);
    const s4Inst = new THREE.InstancedMesh(snow4Geo, pineSnowMat, pineCount);

    [trunkInst, b1Inst, b2Inst, b3Inst, b4Inst, b5Inst].forEach((m) => {
      m.castShadow = enableShadows;
      m.receiveShadow = enableShadows;
    });
    [s1Inst, s2Inst, s3Inst, s4Inst].forEach((m) => {
      m.receiveShadow = enableShadows;
    });

    const dummy = new THREE.Object3D();
    const tintColor = new THREE.Color();

    for (let i = 0; i < pineCount; i++) {
      const p = pinePositions[i];
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(p.leanX, p.rot, p.leanZ);
      dummy.scale.setScalar(p.scale);
      dummy.updateMatrix();

      trunkInst.setMatrixAt(i, dummy.matrix);
      rootInst.setMatrixAt(i, dummy.matrix);
      b1Inst.setMatrixAt(i, dummy.matrix);
      b2Inst.setMatrixAt(i, dummy.matrix);
      b3Inst.setMatrixAt(i, dummy.matrix);
      b4Inst.setMatrixAt(i, dummy.matrix);
      b5Inst.setMatrixAt(i, dummy.matrix);
      s1Inst.setMatrixAt(i, dummy.matrix);
      s2Inst.setMatrixAt(i, dummy.matrix);
      s3Inst.setMatrixAt(i, dummy.matrix);
      s4Inst.setMatrixAt(i, dummy.matrix);

      // Rich natural spruce-to-blue-pine variation
      tintColor.setHSL(0.41 + (rand() - 0.5) * 0.06, 0.28 + rand() * 0.16, 0.34 + rand() * 0.12);
      b1Inst.setColorAt(i, tintColor);
      b2Inst.setColorAt(i, tintColor);
      b3Inst.setColorAt(i, tintColor);
      b4Inst.setColorAt(i, tintColor);
      b5Inst.setColorAt(i, tintColor);
    }

    [
      trunkInst,
      rootInst,
      b1Inst,
      b2Inst,
      b3Inst,
      b4Inst,
      b5Inst,
      s1Inst,
      s2Inst,
      s3Inst,
      s4Inst,
    ].forEach((inst) => {
      inst.instanceMatrix.needsUpdate = true;
      if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.computeBoundingSphere();
      group.add(inst);
    });
  }

  // Ultra-Realistic Snow-Capped Granite Boulders around alpine perimeter
  const boulderPositions: { x: number; z: number; sx: number; sy: number; sz: number; rot: number }[] = [];
  for (let i = 0; i < 65; i++) {
    const angle = rand() * Math.PI * 2;
    const radius = 25 + rand() * 24;
    const bx = Math.cos(angle) * radius;
    const bz = Math.sin(angle) * radius;
    if (isClearSpot(bx, bz, 2.0)) {
      const sc = 0.8 + rand() * 1.1;
      boulderPositions.push({
        x: bx,
        z: bz,
        sx: sc * (0.9 + rand() * 0.4),
        sy: sc * (0.65 + rand() * 0.35),
        sz: sc * (0.9 + rand() * 0.4),
        rot: rand() * Math.PI * 2,
      });
      if (Math.abs(bx) < 28 && Math.abs(bz) < 28) {
        colliders.push({ x: bx, z: bz, radius: 0.9 * sc });
      }
    }
  }

  if (boulderPositions.length > 0) {
    const rockGeo = track(createSnowyBoulderGeometry());
    const rockMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.rockMap,
        normalMap: textures.rockNormalMap,
        normalScale: new THREE.Vector2(1.15, 1.15),
        roughnessMap: textures.rockRoughnessMap,
        vertexColors: true,
        roughness: 1.0,
        metalness: 0.05,
        envMapIntensity: 0.85,
      }),
    );
    const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, boulderPositions.length);
    rockInst.castShadow = enableShadows;
    rockInst.receiveShadow = enableShadows;

    const dummy = new THREE.Object3D();
    const rockColor = new THREE.Color();
    boulderPositions.forEach((b, i) => {
      dummy.position.set(b.x, 0, b.z);
      dummy.rotation.set(rand() * 0.25, b.rot, rand() * 0.25);
      dummy.scale.set(b.sx, b.sy, b.sz);
      dummy.updateMatrix();
      rockInst.setMatrixAt(i, dummy.matrix);
      rockColor.setHSL(0.58, 0.08, 0.82 + rand() * 0.16);
      rockInst.setColorAt(i, rockColor);
    });
    rockInst.instanceMatrix.needsUpdate = true;
    if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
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
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
