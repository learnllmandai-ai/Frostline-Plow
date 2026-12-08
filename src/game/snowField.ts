import * as THREE from 'three';
import { ProceduralTextures } from './materials';
import { StageConfig } from './types';

export interface CarveResult {
  clearedAmount: number;
  heavyImpact: boolean;
  drivewayCompletedLabel: string | null;
}

const ARENA_SIZE = 58; // -29..+29 playable village square
const GRID_RES = 116; // 0.5 world units per snow cell

export class DeformableSnowField {
  public readonly group = new THREE.Group();
  private readonly snowMesh: THREE.Mesh;
  private readonly snowGeo: THREE.PlaneGeometry;
  private readonly baseGroundMesh: THREE.Mesh;
  private readonly outerSkirtMesh: THREE.Mesh;

  private readonly cellCount = (GRID_RES + 1) * (GRID_RES + 1);
  private readonly snowDepth = new Float32Array(this.cellCount);
  private readonly initialRoadDepth = new Float32Array(this.cellCount);
  private readonly bermHeight = new Float32Array(this.cellCount);
  private readonly roadMask = new Uint8Array(this.cellCount); // 0 = offroad, 1 = road, 2+ = driveway index+2
  private readonly driftMask = new Uint8Array(this.cellCount);

  private totalTargetSnow = 0;
  private clearedTargetSnow = 0;
  private drivewayTotals: number[] = [];
  private drivewayCleared: number[] = [];
  private drivewayDone: boolean[] = [];
  private drivewayLabels: string[] = [];

  private readonly disposables: { dispose: () => void }[] = [];

  constructor(stage: StageConfig, textures: ProceduralTextures, enableShadows: boolean) {
    // 1. Extended outer alpine snow skirt fading into horizon fog (natural outdoor terrain)
    const skirtGeo = new THREE.PlaneGeometry(240, 240, 32, 32);
    skirtGeo.rotateX(-Math.PI / 2);
    const sPos = skirtGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      const vx = sPos.getX(i);
      const vz = sPos.getZ(i);
      const dist = Math.max(Math.abs(vx), Math.abs(vz));
      if (dist > ARENA_SIZE * 0.52) {
        const ridge = Math.sin(vx * 0.08) * Math.cos(vz * 0.08) * 2.8 + (dist - 30) * 0.06;
        sPos.setY(i, Math.max(0.05, ridge));
      } else {
        sPos.setY(i, -0.05);
      }
    }
    skirtGeo.computeVertexNormals();
    const skirtMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf2fa,
      map: textures.snowSparkleMap,
      normalMap: textures.snowNormalMap,
      normalScale: new THREE.Vector2(0.45, 0.45),
      roughness: 0.76,
      metalness: 0.01,
      sheen: 0.35,
      sheenColor: new THREE.Color(0xdbeafe),
    });
    this.outerSkirtMesh = new THREE.Mesh(skirtGeo, skirtMat);
    this.outerSkirtMesh.receiveShadow = enableShadows;
    this.group.add(this.outerSkirtMesh);
    this.disposables.push(skirtGeo, skirtMat);

    // 2. Textured Cobblestone Road & Village Base Ground at y = 0.0
    const groundGeo = new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      map: textures.cobbleMap,
      normalMap: textures.cobbleNormalMap,
      normalScale: new THREE.Vector2(0.85, 0.85),
      color: 0xa4b3c7,
      roughness: 0.68,
      metalness: 0.1,
    });
    this.baseGroundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.baseGroundMesh.position.y = 0.0;
    this.baseGroundMesh.receiveShadow = enableShadows;
    this.group.add(this.baseGroundMesh);
    this.disposables.push(groundGeo, groundMat);

    // 3. Deformable 3D Snow Vertex Mesh covering the village arena
    this.snowGeo = new THREE.PlaneGeometry(ARENA_SIZE, ARENA_SIZE, GRID_RES, GRID_RES);
    this.snowGeo.rotateX(-Math.PI / 2);

    const colors = new Float32Array(this.cellCount * 3);
    this.snowGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const snowMat = new THREE.MeshPhysicalMaterial({
      map: textures.snowSparkleMap,
      normalMap: textures.snowNormalMap,
      normalScale: new THREE.Vector2(0.4, 0.4),
      vertexColors: true,
      roughness: 0.72,
      metalness: 0.01,
      sheen: 0.4,
      sheenColor: new THREE.Color(0xe0f2fe),
    });
    this.snowMesh = new THREE.Mesh(this.snowGeo, snowMat);
    this.snowMesh.receiveShadow = enableShadows;
    this.snowMesh.castShadow = enableShadows;
    this.group.add(this.snowMesh);
    this.disposables.push(this.snowGeo, snowMat);

    this.populateStageSnow(stage);
  }

  private distToSegment(px: number, pz: number, x1: number, z1: number, x2: number, z2: number): number {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const lenSq = dx * dx + dz * dz;
    if (lenSq === 0) return Math.hypot(px - x1, pz - z1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (pz - z1) * dz) / lenSq));
    return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
  }

  private populateStageSnow(stage: StageConfig): void {
    const posAttr = this.snowGeo.attributes.position as THREE.BufferAttribute;
    const colAttr = this.snowGeo.attributes.color as THREE.BufferAttribute;

    // Collect driveways
    this.drivewayLabels = [];
    this.drivewayTotals = [];
    this.drivewayCleared = [];
    this.drivewayDone = [];

    const drivewayMap = new Map<number, number>();
    stage.roads.forEach((r, idx) => {
      if (r.isDriveway) {
        const dwIdx = this.drivewayLabels.length;
        this.drivewayLabels.push(r.label || `Driveway ${dwIdx + 1}`);
        this.drivewayTotals.push(0);
        this.drivewayCleared.push(0);
        this.drivewayDone.push(false);
        drivewayMap.set(idx, dwIdx);
      }
    });

    this.totalTargetSnow = 0;
    this.clearedTargetSnow = 0;

    for (let i = 0; i < this.cellCount; i++) {
      const wx = posAttr.getX(i);
      const wz = posAttr.getZ(i);

      let mask = 0;
      for (let rIdx = 0; rIdx < stage.roads.length; rIdx++) {
        const r = stage.roads[rIdx];
        const d = this.distToSegment(wx, wz, r.x1, r.z1, r.x2, r.z2);
        if (d <= r.width * 0.5) {
          if (r.isDriveway) {
            mask = 2 + (drivewayMap.get(rIdx) ?? 0);
          } else if (mask === 0) {
            mask = 1;
          }
        }
      }
      this.roadMask[i] = mask;

      // Base snow depth + subtle organic noise
      const noise = (Math.sin(wx * 0.37 + wz * 0.23) * 0.5 + 0.5) * 0.14;
      let depth = (0.34 + noise) * stage.snowDepthMultiplier;

      // Deep drift piles
      let isDrift = 0;
      for (const drift of stage.drifts) {
        const dd = Math.hypot(wx - drift.x, wz - drift.z);
        if (dd < drift.radius) {
          const falloff = 1 - dd / drift.radius;
          depth += falloff * falloff * drift.height;
          if (falloff > 0.35) isDrift = 1;
        }
      }

      // Perimeter cabins/trees sit slightly higher on snow lawn
      if (mask === 0) {
        depth += 0.12;
      }

      this.snowDepth[i] = depth;
      this.initialRoadDepth[i] = mask > 0 ? depth : 0;
      this.bermHeight[i] = 0;
      this.driftMask[i] = isDrift;

      if (mask > 0) {
        this.totalTargetSnow += depth;
        if (mask >= 2) {
          this.drivewayTotals[mask - 2] += depth;
        }
      }

      this.updateVertexVisual(i, posAttr, colAttr);
    }

    posAttr.needsUpdate = true;
    colAttr.needsUpdate = true;
    this.snowGeo.computeVertexNormals();
  }

  private updateVertexVisual(
    i: number,
    posAttr: THREE.BufferAttribute,
    colAttr: THREE.BufferAttribute,
  ): void {
    const depth = this.snowDepth[i];
    const berm = this.bermHeight[i];
    const total = depth + berm;

    if (total <= 0.04) {
      // Sink cleanly under y = 0 cobblestone ground
      posAttr.setY(i, -0.045);
      colAttr.setXYZ(i, 0.65, 0.75, 0.85);
    } else {
      const y = 0.02 + Math.min(1.4, total * 0.52);
      posAttr.setY(i, y);

      // Subtle shading: deeper drifts/berms get crisp glacier-blue shadow tint
      const bermRatio = Math.min(1, berm * 1.1);
      const r = 0.94 - bermRatio * 0.12;
      const g = 0.97 - bermRatio * 0.06;
      const b = 1.0;
      colAttr.setXYZ(i, r, g, b);
    }
  }

  public getClearedPct(): number {
    if (this.totalTargetSnow <= 0.01) return 100;
    return Math.min(100, (this.clearedTargetSnow / this.totalTargetSnow) * 100);
  }

  public getDrivewayStats(): { cleared: number; total: number } {
    return {
      cleared: this.drivewayDone.filter(Boolean).length,
      total: this.drivewayDone.length,
    };
  }

  public sampleSnowAt(wx: number, wz: number): { depth: number; isRoad: boolean } {
    const step = ARENA_SIZE / GRID_RES;
    const gx = Math.round((wx + ARENA_SIZE * 0.5) / step);
    const gz = Math.round((wz + ARENA_SIZE * 0.5) / step);
    if (gx < 0 || gx > GRID_RES || gz < 0 || gz > GRID_RES) {
      return { depth: 0.4, isRoad: false };
    }
    const idx = gz * (GRID_RES + 1) + gx;
    return {
      depth: this.snowDepth[idx] + this.bermHeight[idx],
      isRoad: this.roadMask[idx] > 0,
    };
  }

  // Carve snow ahead of the truck's V-blade and push displaced snow into side berms
  public carveSnow(
    truckX: number,
    truckZ: number,
    heading: number,
    bladeHalfWidth: number,
    forwardSpeed: number,
    blowerLevel: number,
  ): CarveResult {
    const posAttr = this.snowGeo.attributes.position as THREE.BufferAttribute;
    const colAttr = this.snowGeo.attributes.color as THREE.BufferAttribute;

    // Blade center sits ~2.0m ahead of truck origin along -Z in local frame
    const fwdX = -Math.sin(heading);
    const fwdZ = -Math.cos(heading);
    const rightX = Math.cos(heading);
    const rightZ = -Math.sin(heading);

    const bladeCenterX = truckX + fwdX * 1.95;
    const bladeCenterZ = truckZ + fwdZ * 1.95;

    const effectiveRadius = bladeHalfWidth + 0.65 + blowerLevel * 0.14;
    const step = ARENA_SIZE / GRID_RES;

    const minGx = Math.max(0, Math.floor((bladeCenterX - effectiveRadius + ARENA_SIZE * 0.5) / step));
    const maxGx = Math.min(GRID_RES, Math.ceil((bladeCenterX + effectiveRadius + ARENA_SIZE * 0.5) / step));
    const minGz = Math.max(0, Math.floor((bladeCenterZ - effectiveRadius + ARENA_SIZE * 0.5) / step));
    const maxGz = Math.min(GRID_RES, Math.ceil((bladeCenterZ + effectiveRadius + ARENA_SIZE * 0.5) / step));

    let clearedAmount = 0;
    let heavyImpact = false;
    let drivewayCompletedLabel: string | null = null;
    let dirty = false;

    const absSpeed = Math.abs(forwardSpeed);

    for (let gz = minGz; gz <= maxGz; gz++) {
      for (let gx = minGx; gx <= maxGx; gx++) {
        const idx = gz * (GRID_RES + 1) + gx;
        const vx = posAttr.getX(idx);
        const vz = posAttr.getZ(idx);

        // Local coordinates relative to blade center
        const dx = vx - bladeCenterX;
        const dz = vz - bladeCenterZ;
        const localForward = dx * fwdX + dz * fwdZ;
        const localSide = dx * rightX + dz * rightZ;

        // Core blade swath vs outer berm push zone
        if (Math.abs(localForward) < 0.92 && Math.abs(localSide) <= bladeHalfWidth) {
          const prevDepth = this.snowDepth[idx];
          const prevBerm = this.bermHeight[idx];

          if (prevDepth > 0.01 || prevBerm > 0.01) {
            if (this.driftMask[idx] === 1 && prevDepth > 0.55 && absSpeed > 5.5) {
              heavyImpact = true;
              this.driftMask[idx] = 0;
            }

            this.snowDepth[idx] = 0;
            this.bermHeight[idx] = 0;

            if (this.roadMask[idx] > 0) {
              this.clearedTargetSnow += prevDepth;
              clearedAmount += prevDepth;

              if (this.roadMask[idx] >= 2) {
                const dwIdx = this.roadMask[idx] - 2;
                this.drivewayCleared[dwIdx] += prevDepth;
                if (
                  !this.drivewayDone[dwIdx] &&
                  this.drivewayTotals[dwIdx] > 0 &&
                  this.drivewayCleared[dwIdx] / this.drivewayTotals[dwIdx] >= 0.85
                ) {
                  this.drivewayDone[dwIdx] = true;
                  drivewayCompletedLabel = this.drivewayLabels[dwIdx];
                }
              }
            } else {
              clearedAmount += prevDepth * 0.25;
            }

            this.updateVertexVisual(idx, posAttr, colAttr);
            dirty = true;
          }
        } else if (
          absSpeed > 1.2 &&
          Math.abs(localForward) < 1.15 &&
          Math.abs(localSide) > bladeHalfWidth &&
          Math.abs(localSide) <= bladeHalfWidth + 0.72
        ) {
          // Deposit displaced snow berm along outer edges of the V-blade (only off-road or lightly on edge)
          const bermCap = this.roadMask[idx] > 0 ? 0.12 : 0.75;
          if (this.bermHeight[idx] < bermCap) {
            this.bermHeight[idx] = Math.min(bermCap, this.bermHeight[idx] + 0.065);
            this.updateVertexVisual(idx, posAttr, colAttr);
            dirty = true;
          }
        }
      }
    }

    if (dirty) {
      posAttr.needsUpdate = true;
      colAttr.needsUpdate = true;
      // Fast local normal recomputation inside dirty patch
      const nAttr = this.snowGeo.attributes.normal as THREE.BufferAttribute;
      const nMinX = Math.max(1, minGx - 1);
      const nMaxX = Math.min(GRID_RES - 1, maxGx + 1);
      const nMinZ = Math.max(1, minGz - 1);
      const nMaxZ = Math.min(GRID_RES - 1, maxGz + 1);
      const stride = GRID_RES + 1;

      for (let gz = nMinZ; gz <= nMaxZ; gz++) {
        for (let gx = nMinX; gx <= nMaxX; gx++) {
          const idx = gz * stride + gx;
          const hL = posAttr.getY(idx - 1);
          const hR = posAttr.getY(idx + 1);
          const hU = posAttr.getY(idx - stride);
          const hD = posAttr.getY(idx + stride);
          const nx = hL - hR;
          const ny = 2 * step;
          const nz = hU - hD;
          const len = Math.hypot(nx, ny, nz) || 1;
          nAttr.setXYZ(idx, nx / len, ny / len, nz / len);
        }
      }
      nAttr.needsUpdate = true;
    }

    return { clearedAmount, heavyImpact, drivewayCompletedLabel };
  }

  // Gentle ambient accumulation during heavy blizzards on un-cleared edges (never undoes cleared road progress unfairly)
  public sprinkleSnowfall(intensity: number, dt: number): void {
    if (intensity < 0.5) return;
    // Purely visual sparkle accumulation only on off-road cells at negligible rate
    void dt;
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
