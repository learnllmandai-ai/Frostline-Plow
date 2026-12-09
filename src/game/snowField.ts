import * as THREE from 'three';
import { ProceduralTextures } from './materials';
import { StageConfig } from './types';

export interface CarveResult {
  clearedAmount: number;
  heavyImpact: boolean;
  drivewayCompletedLabel: string | null;
}

export type SpeedBreakerSize = 'small' | 'moderate';

export interface SpeedBreakerZone {
  id: string;
  size: SpeedBreakerSize;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  rightX: number;
  rightZ: number;
  halfWidth: number;
  halfLength: number;
  height: number;
}

export const ARENA_SIZE = 220; // -110..+110 massive GTA 6-style coastal metropolis island

export class DeformableSnowField {
  public readonly group = new THREE.Group();
  public readonly speedBreakers: SpeedBreakerZone[] = [];
  private readonly outerSkirtMesh: THREE.Mesh;
  private readonly plazaGroundMesh: THREE.Mesh;
  private readonly stage: StageConfig;
  private readonly disposables: { dispose: () => void }[] = [];

  constructor(stage: StageConfig, textures: ProceduralTextures, enableShadows: boolean) {
    this.stage = stage;

    const track = <T extends { dispose: () => void }>(item: T): T => {
      this.disposables.push(item);
      return item;
    };

    // 1. Massive Extended Coastal Atlantic Ocean + Golden Sand Beachfront Skirt (960 x 960)
    const skirtGeo = track(new THREE.PlaneGeometry(960, 960, 56, 56));
    skirtGeo.rotateX(-Math.PI / 2);
    const sPos = skirtGeo.attributes.position as THREE.BufferAttribute;
    const sColors = new Float32Array(sPos.count * 3);
    const sandColor = new THREE.Color(0xe6cc9a);
    const surfFoam = new THREE.Color(0xe0f7fa);
    const shallowTurq = new THREE.Color(0x0ea5e9);
    const deepOcean = new THREE.Color(0x0369a1);
    const cTmp = new THREE.Color();

    const halfIsland = ARENA_SIZE * 0.5;
    const beachOuter = 134;

    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vz = sPos.getZ(i);
      const dist = Math.max(Math.abs(vx), Math.abs(vz));

      if (dist <= halfIsland) {
        sPos.setY(i, -0.06);
        cTmp.copy(sandColor);
      } else if (dist < beachOuter) {
        const t = (dist - halfIsland) / (beachOuter - halfIsland);
        sPos.setY(i, THREE.MathUtils.lerp(-0.02, -0.65, t) + Math.sin(vx * 0.09) * 0.08);
        if (t < 0.56) {
          cTmp.copy(sandColor);
        } else if (t < 0.72) {
          cTmp.copy(sandColor).lerp(surfFoam, (t - 0.56) / 0.16);
        } else {
          cTmp.copy(surfFoam).lerp(shallowTurq, (t - 0.72) / 0.28);
        }
      } else {
        const wave = Math.sin(vx * 0.06 + vz * 0.05) * 0.26 + Math.cos(vx * 0.13 - vz * 0.11) * 0.12;
        sPos.setY(i, -0.7 + wave);
        const depthT = Math.min(1, (dist - beachOuter) / 150);
        cTmp.copy(shallowTurq).lerp(deepOcean, depthT);
      }

      sColors[i * 3] = cTmp.r;
      sColors[i * 3 + 1] = cTmp.g;
      sColors[i * 3 + 2] = cTmp.b;
    }
    skirtGeo.setAttribute('color', new THREE.BufferAttribute(sColors, 3));
    skirtGeo.computeVertexNormals();

    const skirtMat = track(
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        normalMap: textures.snowNormalMap,
        normalScale: new THREE.Vector2(0.18, 0.18),
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.75,
        clearcoatRoughness: 0.16,
      }),
    );
    this.outerSkirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    this.outerSkirtMesh.receiveShadow = enableShadows;
    this.group.add(this.outerSkirtMesh);

    // 2. Crisp City Block Sidewalk Slab Deck (220 x 220, y = 0)
    const cobbleMapTiled = track(textures.cobbleMap.clone());
    cobbleMapTiled.repeat.set(48, 48);
    cobbleMapTiled.needsUpdate = true;

    const cobbleNormalTiled = track(textures.cobbleNormalMap.clone());
    cobbleNormalTiled.repeat.set(48, 48);
    cobbleNormalTiled.needsUpdate = true;

    const groundGeo = track(new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE));
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = track(
      new THREE.MeshStandardMaterial({
        map: cobbleMapTiled,
        normalMap: cobbleNormalTiled,
        normalScale: new THREE.Vector2(0.65, 0.65),
        color: 0xd8dce3,
        roughness: 0.82,
        metalness: 0.04,
      }),
    );
    this.plazaGroundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.plazaGroundMesh.position.y = 0.0;
    this.plazaGroundMesh.receiveShadow = enableShadows;
    this.group.add(this.plazaGroundMesh);

    // Low Seawall Concrete Boardwalk Border around the 220m island perimeter
    const wallMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.rockMap,
        color: 0xcbd5e1,
        roughness: 0.78,
        metalness: 0.05,
      }),
    );
    const wallNSGeo = track(new THREE.BoxGeometry(ARENA_SIZE + 1.0, 0.44, 0.9));
    const wallEWGeo = track(new THREE.BoxGeometry(0.9, 0.44, ARENA_SIZE + 1.0));
    const wallN = new THREE.Mesh(wallNSGeo, wallMat);
    wallN.position.set(0, 0.18, -halfIsland);
    const wallS = new THREE.Mesh(wallNSGeo, wallMat);
    wallS.position.set(0, 0.18, halfIsland);
    const wallE = new THREE.Mesh(wallEWGeo, wallMat);
    wallE.position.set(halfIsland, 0.18, 0);
    const wallW = new THREE.Mesh(wallEWGeo, wallMat);
    wallW.position.set(-halfIsland, 0.18, 0);
    this.group.add(wallN, wallS, wallE, wallW);

    // Coastal Seawall Brushed-Steel Promenade Railings around the 220m Island Boardwalk
    const railMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        roughness: 0.28,
        metalness: 0.85,
      }),
    );
    const railBarNS = track(new THREE.BoxGeometry(ARENA_SIZE + 0.6, 0.06, 0.06));
    const railBarEW = track(new THREE.BoxGeometry(0.06, 0.06, ARENA_SIZE + 0.6));
    const addRailBar = (geo: THREE.BufferGeometry, x: number, y: number, z: number) => {
      const m = new THREE.Mesh(geo, railMat);
      m.position.set(x, y, z);
      this.group.add(m);
    };
    for (const ry of [0.68, 0.96]) {
      addRailBar(railBarNS, 0, ry, -halfIsland);
      addRailBar(railBarNS, 0, ry, halfIsland);
      addRailBar(railBarEW, halfIsland, ry, 0);
      addRailBar(railBarEW, -halfIsland, ry, 0);
    }
    const postGeo = track(new THREE.BoxGeometry(0.09, 0.66, 0.09));
    const postPositions: [number, number][] = [];
    for (let p = -halfIsland; p <= halfIsland; p += 10) {
      postPositions.push([p, -halfIsland], [p, halfIsland]);
      if (Math.abs(p) < halfIsland) {
        postPositions.push([-halfIsland, p], [halfIsland, p]);
      }
    }
    const postInst = new THREE.InstancedMesh(postGeo, railMat, postPositions.length);
    const pDummy = new THREE.Object3D();
    postPositions.forEach(([px, pz], idx) => {
      pDummy.position.set(px, 0.68, pz);
      pDummy.updateMatrix();
      postInst.setMatrixAt(idx, pDummy.matrix);
    });
    postInst.instanceMatrix.needsUpdate = true;
    postInst.computeBoundingSphere();
    this.group.add(postInst);

    // 3. Multi-Lane Asphalt Boulevards, Curbs & Instanced Markings
    const asphaltMapTiled = track(textures.snowSparkleMap.clone());
    asphaltMapTiled.repeat.set(8, 22);
    asphaltMapTiled.needsUpdate = true;
    const asphaltNormalTiled = track(textures.snowNormalMap.clone());
    asphaltNormalTiled.repeat.set(8, 22);
    asphaltNormalTiled.needsUpdate = true;

    const asphaltMat = track(
      new THREE.MeshStandardMaterial({
        map: asphaltMapTiled,
        normalMap: asphaltNormalTiled,
        normalScale: new THREE.Vector2(0.68, 0.68),
        color: 0x2b3240,
        roughness: stage.hasIcePatches ? 0.46 : 0.72,
        metalness: 0.08,
      }),
    );
    const curbMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xb6c0ce,
        roughness: 0.75,
        metalness: 0.05,
      }),
    );

    const yellowMatrices: THREE.Matrix4[] = [];
    const whiteMatrices: THREE.Matrix4[] = [];
    const dummy = new THREE.Object3D();

    for (const r of stage.roads) {
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 0.2) continue;

      const cx = (r.x1 + r.x2) * 0.5;
      const cz = (r.z1 + r.z2) * 0.5;
      const angle = Math.atan2(dx, dz);

      const roadGrp = new THREE.Group();
      roadGrp.position.set(cx, 0, cz);
      roadGrp.rotation.y = angle;

      const curbGeo = track(new THREE.BoxGeometry(r.width + 0.85, 0.025, segLen + r.width * 0.95));
      const curbMesh = new THREE.Mesh(curbGeo, curbMat);
      curbMesh.position.y = 0.012;
      curbMesh.receiveShadow = enableShadows;
      roadGrp.add(curbMesh);

      const roadGeo = track(new THREE.BoxGeometry(r.width, 0.032, segLen + r.width * 0.85));
      const roadMesh = new THREE.Mesh(roadGeo, asphaltMat);
      roadMesh.position.y = 0.026;
      roadMesh.receiveShadow = enableShadows;
      roadGrp.add(roadMesh);

      const capGeo = track(new THREE.CylinderGeometry(r.width * 0.5, r.width * 0.5, 0.032, 20));
      const capA = new THREE.Mesh(capGeo, asphaltMat);
      capA.position.set(0, 0.026, -segLen * 0.5);
      capA.receiveShadow = enableShadows;
      const capB = new THREE.Mesh(capGeo, asphaltMat);
      capB.position.set(0, 0.026, segLen * 0.5);
      capB.receiveShadow = enableShadows;
      roadGrp.add(capA, capB);

      this.group.add(roadGrp);

      // Compute world-space transforms for yellow centerlines & white crosswalk/edge lines
      if (!r.isDriveway && r.width < 11.8 && segLen > 12) {
        const dirX = dx / segLen;
        const dirZ = dz / segLen;
        const rightX = Math.cos(angle);
        const rightZ = -Math.sin(angle);

        const dashSpacing = 5.2;
        const count = Math.floor((segLen - 6.0) / dashSpacing);
        const startOffset = -((count - 1) * dashSpacing) * 0.5;
        for (let i = 0; i < count; i++) {
          const along = startOffset + i * dashSpacing;
          const mx = cx + dirX * along;
          const mz = cz + dirZ * along;
          dummy.position.set(mx, 0.046, mz);
          dummy.rotation.set(0, angle, 0);
          dummy.scale.set(1, 1, 1);
          dummy.updateMatrix();
          yellowMatrices.push(dummy.matrix.clone());

          // Outer lane dashed dividers on wide avenues
          if (r.width >= 8.2 && i % 2 === 0) {
            for (const side of [-1, 1]) {
              dummy.position.set(mx + rightX * (side * r.width * 0.27), 0.046, mz + rightZ * (side * r.width * 0.27));
              dummy.rotation.set(0, angle, 0);
              dummy.scale.set(0.65, 1, 0.85);
              dummy.updateMatrix();
              whiteMatrices.push(dummy.matrix.clone());
            }
          }
        }

        // White pedestrian crosswalk stripes near boulevard intersections
        if (segLen > 24) {
          const barCount = Math.max(4, Math.floor((r.width - 1.2) / 1.05));
          const span = (barCount - 1) * 1.0;
          for (const endSign of [-1, 1]) {
            const along = endSign * (segLen * 0.5 - 3.6);
            for (let b = 0; b < barCount; b++) {
              const lateral = -span * 0.5 + b * 1.0;
              dummy.position.set(
                cx + dirX * along + rightX * lateral,
                0.047,
                cz + dirZ * along + rightZ * lateral,
              );
              dummy.rotation.set(0, angle, 0);
              dummy.scale.set(2.1, 1, 1.05);
              dummy.updateMatrix();
              whiteMatrices.push(dummy.matrix.clone());
            }
          }
        }
      }
    }

    if (yellowMatrices.length > 0) {
      const dashGeo = track(new THREE.PlaneGeometry(0.22, 2.2));
      dashGeo.rotateX(-Math.PI / 2);
      const yellowMat = track(new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
      const yellowInst = new THREE.InstancedMesh(dashGeo, yellowMat, yellowMatrices.length);
      yellowMatrices.forEach((m, i) => yellowInst.setMatrixAt(i, m));
      yellowInst.instanceMatrix.needsUpdate = true;
      yellowInst.computeBoundingSphere();
      this.group.add(yellowInst);
    }

    if (whiteMatrices.length > 0) {
      const barGeo = track(new THREE.PlaneGeometry(0.24, 1.9));
      barGeo.rotateX(-Math.PI / 2);
      const whiteMat = track(new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      const whiteInst = new THREE.InstancedMesh(barGeo, whiteMat, whiteMatrices.length);
      whiteMatrices.forEach((m, i) => whiteInst.setMatrixAt(i, m));
      whiteInst.instanceMatrix.needsUpdate = true;
      whiteInst.computeBoundingSphere();
      this.group.add(whiteInst);
    }

    // 3b. Yellow Bus Stop Curb Bay Markings at every stage bus stop
    if (stage.stops.length > 0) {
      const bayMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.82,
        }),
      );
      const bayEdgeGeo = track(new THREE.PlaneGeometry(5.6, 0.24));
      bayEdgeGeo.rotateX(-Math.PI / 2);
      const bayTickGeo = track(new THREE.PlaneGeometry(0.24, 1.35));
      bayTickGeo.rotateX(-Math.PI / 2);

      const edgeInst = new THREE.InstancedMesh(bayEdgeGeo, bayMat, stage.stops.length);
      const tickInst = new THREE.InstancedMesh(bayTickGeo, bayMat, stage.stops.length * 2);
      const bDummy = new THREE.Object3D();

      stage.stops.forEach((st, idx) => {
        const fwdX = Math.sin(st.faceAngle);
        const fwdZ = Math.cos(st.faceAngle);
        // Place bus bay strip slightly road-ward in front of passenger shelter
        const bx = st.x + fwdX * 1.45;
        const bz = st.z + fwdZ * 1.45;
        bDummy.position.set(bx, 0.049, bz);
        bDummy.rotation.set(0, st.faceAngle, 0);
        bDummy.scale.set(1, 1, 1);
        bDummy.updateMatrix();
        edgeInst.setMatrixAt(idx, bDummy.matrix);

        const rightX = Math.cos(st.faceAngle);
        const rightZ = -Math.sin(st.faceAngle);
        for (const side of [-1, 1]) {
          bDummy.position.set(
            bx + rightX * (side * 2.68) + fwdX * 0.56,
            0.049,
            bz + rightZ * (side * 2.68) + fwdZ * 0.56,
          );
          bDummy.rotation.set(0, st.faceAngle, 0);
          bDummy.updateMatrix();
          tickInst.setMatrixAt(idx * 2 + (side === -1 ? 0 : 1), bDummy.matrix);
        }
      });

      edgeInst.instanceMatrix.needsUpdate = true;
      tickInst.instanceMatrix.needsUpdate = true;
      edgeInst.computeBoundingSphere();
      tickInst.computeBoundingSphere();
      this.group.add(edgeInst, tickInst);
    }

    // 4. Glossy Wet Rain Puddles on Asphalt when coastal slicks are enabled
    if (stage.hasIcePatches && stage.drifts.length > 0) {
      const puddleMat = track(
        new THREE.MeshPhysicalMaterial({
          color: 0x38bdf8,
          roughness: 0.06,
          metalness: 0.35,
          clearcoat: 1.0,
          clearcoatRoughness: 0.04,
          transparent: true,
          opacity: 0.42,
          depthWrite: false,
        }),
      );
      const puddleGeo = track(new THREE.CircleGeometry(1, 20));
      puddleGeo.rotateX(-Math.PI / 2);

      for (const drift of stage.drifts) {
        const puddle = new THREE.Mesh(puddleGeo, puddleMat);
        puddle.position.set(drift.x, 0.05, drift.z);
        puddle.scale.set(drift.radius * 0.95, 1, drift.radius * 0.78);
        puddle.rotation.y = (drift.x + drift.z) * 0.35;
        this.group.add(puddle);
      }
    }

    // 5. Variable-Size Road Speed Breakers ('small' very small strips & 'moderate' speed humps)
    const sbMat = track(
      new THREE.MeshStandardMaterial({
        map: textures.speedBreakerMap,
        roughness: 0.62,
        metalness: 0.12,
      }),
    );
    const sbStudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      }),
    );
    // Arch profile cylinder lying across local X axis (width = 1, radius = 1 along Y/Z)
    const humpGeo = track(
      new THREE.CylinderGeometry(1, 1, 1, 14, 1, false, -Math.PI / 2, Math.PI),
    );
    humpGeo.rotateZ(Math.PI / 2);
    const studGeo = track(new THREE.BoxGeometry(0.14, 0.03, 0.14));

    const seeded = (n: number): number => {
      const v = Math.sin(n * 91.345 + stage.index * 17.71) * 43758.5453;
      return v - Math.floor(v);
    };

    let sbIndex = 0;
    for (let rIdx = 0; rIdx < stage.roads.length; rIdx++) {
      const r = stage.roads[rIdx];
      if (r.isDriveway || r.width < 5.2 || r.width >= 11.8) continue;
      const dx = r.x2 - r.x1;
      const dz = r.z2 - r.z1;
      const segLen = Math.hypot(dx, dz);
      if (segLen < 28) continue;

      const cx = (r.x1 + r.x2) * 0.5;
      const cz = (r.z1 + r.z2) * 0.5;
      const angle = Math.atan2(dx, dz);
      const dirX = dx / segLen;
      const dirZ = dz / segLen;
      const rightX = Math.cos(angle);
      const rightZ = -Math.sin(angle);

      // Candidate positions between intersections (keep clear of crossings & ends)
      const usableSpan = segLen - 22;
      const slots = usableSpan >= 44 ? [-0.34, 0.0, 0.34] : usableSpan >= 20 ? [-0.26, 0.26] : [0.0];

      for (let sIdx = 0; sIdx < slots.length; sIdx++) {
        if (this.speedBreakers.length >= 26) break;
        const hash = seeded(rIdx * 13 + sIdx * 7 + 1.5);
        if (hash < 0.36) continue; // Natural irregular spacing across the city

        const along = slots[sIdx] * usableSpan + (seeded(rIdx * 19 + sIdx) - 0.5) * 4.5;
        const bx = cx + dirX * along;
        const bz = cz + dirZ * along;

        // Avoid bus stops, player spawn, perpendicular intersections, or nearby breakers
        if (Math.hypot(bx - stage.spawn.x, bz - stage.spawn.z) < 10.5) continue;
        if (stage.stops.some((st) => Math.hypot(bx - st.x, bz - st.z) < 8.5)) continue;
        if (this.speedBreakers.some((sb) => Math.hypot(bx - sb.x, bz - sb.z) < 16.0)) continue;
        const hitsCrossRoad = stage.roads.some((other, oIdx) => {
          if (oIdx === rIdx) return false;
          return this.distToSegment(bx, bz, other.x1, other.z1, other.x2, other.z2) < other.width * 0.5 + 5.0;
        });
        if (hitsCrossRoad) continue;

        const sizeHash = seeded(rIdx * 31 + sIdx * 11 + 5.1);
        const size: SpeedBreakerSize = sizeHash < 0.52 ? 'small' : 'moderate';
        const halfWidth = (r.width - 0.7) * 0.5;
        const halfLength = size === 'small' ? 0.44 : 0.94;
        const height = size === 'small' ? 0.095 : 0.205;

        const sbMesh = new THREE.Mesh(humpGeo, sbMat);
        sbMesh.position.set(bx, 0.041, bz);
        sbMesh.rotation.y = angle;
        sbMesh.scale.set(halfWidth * 2, height, halfLength);
        sbMesh.castShadow = enableShadows;
        sbMesh.receiveShadow = enableShadows;
        this.group.add(sbMesh);

        // Reflective cat's-eye studs on moderate speed humps & small strip edges
        const studCount = size === 'moderate' ? 5 : 3;
        for (let k = 0; k < studCount; k++) {
          const lat = -halfWidth * 0.8 + (k / (studCount - 1)) * (halfWidth * 1.6);
          const stud = new THREE.Mesh(studGeo, sbStudMat);
          stud.position.set(
            bx + rightX * lat,
            0.042 + height * 0.96,
            bz + rightZ * lat,
          );
          stud.rotation.y = angle;
          this.group.add(stud);
        }

        this.speedBreakers.push({
          id: `sb-${sbIndex++}`,
          size,
          x: bx,
          z: bz,
          dirX,
          dirZ,
          rightX,
          rightZ,
          halfWidth,
          halfLength,
          height,
        });
      }
    }
  }

  private distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
    return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
  }

  public sampleSpeedBreakerAt(
    wx: number,
    wz: number,
  ): { breaker: SpeedBreakerZone; profileRatio: number } | null {
    for (const sb of this.speedBreakers) {
      const dx = wx - sb.x;
      const dz = wz - sb.z;
      const along = Math.abs(dx * sb.dirX + dz * sb.dirZ);
      if (along > sb.halfLength + 0.35) continue;
      const lateral = Math.abs(dx * sb.rightX + dz * sb.rightZ);
      if (lateral > sb.halfWidth + 0.25) continue;
      const norm = Math.min(1, along / (sb.halfLength + 0.35));
      const profileRatio = Math.sqrt(Math.max(0, 1 - norm * norm));
      return { breaker: sb, profileRatio };
    }
    return null;
  }

  public sampleRoadConditionAt(wx: number, wz: number): { isRoad: boolean; onWetSlick: boolean } {
    let isRoad = false;
    for (const r of this.stage.roads) {
      if (this.distToSegment(wx, wz, r.x1, r.z1, r.x2, r.z2) <= r.width * 0.5 + 0.35) {
        isRoad = true;
        break;
      }
    }

    let onWetSlick = false;
    if (this.stage.hasIcePatches) {
      for (const drift of this.stage.drifts) {
        if (Math.hypot(wx - drift.x, wz - drift.z) <= drift.radius) {
          onWetSlick = true;
          break;
        }
      }
    }
    return { isRoad, onWetSlick };
  }

  public sampleSnowAt(wx: number, wz: number): { depth: number; isRoad: boolean } {
    const cond = this.sampleRoadConditionAt(wx, wz);
    return { depth: cond.isRoad ? 0.0 : 0.12, isRoad: cond.isRoad };
  }

  public getClearedPct(): number {
    return 0;
  }

  public getDrivewayStats(): { cleared: number; total: number } {
    return { cleared: 0, total: this.stage.requiredFares };
  }

  public carveSnow(): CarveResult {
    return { clearedAmount: 0, heavyImpact: false, drivewayCompletedLabel: null };
  }

  public sprinkleSnowfall(intensity: number, dt: number): void {
    void intensity;
    void dt;
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
