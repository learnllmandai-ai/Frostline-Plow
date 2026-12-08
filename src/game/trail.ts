import * as THREE from 'three';
import { TrailMode } from './types';

interface TrailSegment {
  active: boolean;
  ax: number;
  az: number;
  arx: number;
  arz: number;
  ahw: number;
  aGlow: number;
  bx: number;
  bz: number;
  brx: number;
  brz: number;
  bhw: number;
  bGlow: number;
  uStart: number;
  uEnd: number;
  age: number;
  maxLife: number;
  strength: number;
}

const MAX_SEGMENTS = 240;

export class BladeTrailSystem {
  public readonly mesh: THREE.Mesh;

  private readonly geometry: THREE.BufferGeometry;
  private readonly material: THREE.ShaderMaterial;
  private readonly positions: Float32Array;
  private readonly uvs: Float32Array;
  private readonly lifes: Float32Array;
  private readonly glows: Float32Array;

  private readonly segments: TrailSegment[] = [];
  private cursor = 0;

  // Last emitted anchor behind the V-blade
  private hasLastPoint = false;
  private lastX = 0;
  private lastZ = 0;
  private lastRx = 1;
  private lastRz = 0;
  private lastHw = 1.4;
  private lastGlow = 0;
  private accumDist = 0;
  private trailMode: TrailMode = 'standard';
  private lifeMultiplier = 1.0;

  constructor() {
    const vertCount = MAX_SEGMENTS * 4;
    const idxCount = MAX_SEGMENTS * 6;

    this.positions = new Float32Array(vertCount * 3);
    this.uvs = new Float32Array(vertCount * 2);
    this.lifes = new Float32Array(vertCount);
    this.glows = new Float32Array(vertCount);

    const indices = new Uint16Array(idxCount);
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      const v = i * 4;
      const idx = i * 6;
      indices[idx] = v;
      indices[idx + 1] = v + 1;
      indices[idx + 2] = v + 2;
      indices[idx + 3] = v + 2;
      indices[idx + 4] = v + 1;
      indices[idx + 5] = v + 3;

      this.segments.push({
        active: false,
        ax: 0,
        az: 0,
        arx: 1,
        arz: 0,
        ahw: 1,
        aGlow: 0,
        bx: 0,
        bz: 0,
        brx: 1,
        brz: 0,
        bhw: 1,
        bGlow: 0,
        uStart: 0,
        uEnd: 1,
        age: 0,
        maxLife: 6.5,
        strength: 1,
      });
    }

    this.geometry = new THREE.BufferGeometry();
    this.geometry.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));
    this.geometry.setAttribute('uv', new THREE.BufferAttribute(this.uvs, 2));
    this.geometry.setAttribute('aLife', new THREE.BufferAttribute(this.lifes, 1));
    this.geometry.setAttribute('aGlow', new THREE.BufferAttribute(this.glows, 1));
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        attribute float aLife;
        attribute float aGlow;
        varying vec2 vUv;
        varying float vLife;
        varying float vGlow;

        void main() {
          vUv = uv;
          vLife = aLife;
          vGlow = aGlow;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vLife;
        varying float vGlow;

        void main() {
          if (vLife <= 0.004) discard;

          // Taper outer border smoothly
          float outerFade = smoothstep(0.0, 0.045, vUv.x) * smoothstep(1.0, 0.955, vUv.x);

          // Crisp V-blade wing rails + twin tire tread grooves
          float wingLeft = smoothstep(0.11, 0.015, abs(vUv.x - 0.055));
          float wingRight = smoothstep(0.11, 0.015, abs(vUv.x - 0.945));
          float tireLeft = smoothstep(0.065, 0.01, abs(vUv.x - 0.28));
          float tireRight = smoothstep(0.065, 0.01, abs(vUv.x - 0.72));

          // Subtle diagonal V-scrape chevron shimmer along swept path
          float chevron = sin((vUv.y * 5.5 - abs(vUv.x - 0.5) * 3.8) * 3.14159) * 0.5 + 0.5;
          float sparkle = pow(sin(vUv.x * 46.0 + vUv.y * 19.0 - uTime * 2.4) * 0.5 + 0.5, 8.0);

          float rails = clamp(wingLeft + wingRight, 0.0, 1.0);
          float tires = clamp(tireLeft + tireRight, 0.0, 1.0) * 0.55;
          float centerSheen = (0.16 + chevron * 0.14 + sparkle * 0.18) * outerFade;

          vec3 iceFrost = vec3(0.76, 0.91, 1.0);
          vec3 railCrisp = vec3(0.95, 0.98, 1.0);
          vec3 comboAmber = vec3(1.0, 0.81, 0.34);

          vec3 baseCol = mix(iceFrost, comboAmber, clamp(vGlow * 0.78, 0.0, 0.85));
          vec3 col = mix(baseCol, railCrisp, rails * 0.6);
          col = mix(col, comboAmber, vGlow * rails * 0.55);

          float lifeCurve = smoothstep(0.0, 0.14, vLife) * pow(vLife, 1.25);
          float alpha = (centerSheen + rails * 0.52 + tires * 0.32) * lifeCurve;

          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.78));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  public reset(): void {
    this.hasLastPoint = false;
    this.accumDist = 0;
    this.cursor = 0;
    for (let i = 0; i < MAX_SEGMENTS; i++) {
      this.segments[i].active = false;
      this.clearSegmentVertices(i);
    }
    this.markAttributesDirty();
  }

  public setTrailMode(mode: TrailMode): void {
    this.trailMode = mode;
    if (mode === 'off') {
      this.mesh.visible = false;
      this.reset();
    } else {
      this.mesh.visible = true;
      this.lifeMultiplier = mode === 'long' ? 1.85 : 1.0;
    }
  }

  public breakChain(): void {
    this.hasLastPoint = false;
  }

  public recordPoint(
    x: number,
    z: number,
    rightX: number,
    rightZ: number,
    halfWidth: number,
    strength: number,
    glow: number,
  ): void {
    if (this.trailMode === 'off') return;
    if (!this.hasLastPoint) {
      this.hasLastPoint = true;
      this.lastX = x;
      this.lastZ = z;
      this.lastRx = rightX;
      this.lastRz = rightZ;
      this.lastHw = halfWidth;
      this.lastGlow = glow;
      return;
    }

    const dx = x - this.lastX;
    const dz = z - this.lastZ;
    const dist = Math.hypot(dx, dz);

    if (dist < 0.42) {
      return;
    }

    // If truck teleported or jumped far, start a fresh trail chain cleanly
    if (dist > 4.0) {
      this.lastX = x;
      this.lastZ = z;
      this.lastRx = rightX;
      this.lastRz = rightZ;
      this.lastHw = halfWidth;
      this.lastGlow = glow;
      return;
    }

    const seg = this.segments[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_SEGMENTS;

    const uStart = this.accumDist;
    this.accumDist += dist;
    const uEnd = this.accumDist;

    seg.active = true;
    seg.ax = this.lastX;
    seg.az = this.lastZ;
    seg.arx = this.lastRx;
    seg.arz = this.lastRz;
    seg.ahw = this.lastHw;
    seg.aGlow = this.lastGlow;

    seg.bx = x;
    seg.bz = z;
    seg.brx = rightX;
    seg.brz = rightZ;
    seg.bhw = halfWidth;
    seg.bGlow = glow;

    seg.uStart = uStart;
    seg.uEnd = uEnd;
    seg.age = 0;
    seg.maxLife = (5.8 + strength * 1.6) * this.lifeMultiplier;
    seg.strength = Math.max(0.45, Math.min(1.2, strength));

    this.lastX = x;
    this.lastZ = z;
    this.lastRx = rightX;
    this.lastRz = rightZ;
    this.lastHw = halfWidth;
    this.lastGlow = glow;
  }

  public update(dt: number, timeSec: number): void {
    this.material.uniforms.uTime.value = timeSec;
    let dirty = false;

    for (let i = 0; i < MAX_SEGMENTS; i++) {
      const seg = this.segments[i];
      if (!seg.active) continue;

      seg.age += dt;
      if (seg.age >= seg.maxLife) {
        seg.active = false;
        this.clearSegmentVertices(i);
        dirty = true;
        continue;
      }

      const lifeRatio = Math.max(0, 1 - seg.age / seg.maxLife) * Math.min(1, seg.strength);
      this.writeSegmentVertices(i, seg, lifeRatio);
      dirty = true;
    }

    if (dirty) {
      this.markAttributesDirty();
    }
  }

  private clearSegmentVertices(segIdx: number): void {
    const vBase = segIdx * 4;
    for (let k = 0; k < 4; k++) {
      const vi = vBase + k;
      this.lifes[vi] = 0;
      this.positions[vi * 3] = 0;
      this.positions[vi * 3 + 1] = -20;
      this.positions[vi * 3 + 2] = 0;
    }
  }

  private writeSegmentVertices(segIdx: number, seg: TrailSegment, lifeRatio: number): void {
    const vBase = segIdx * 4;
    const y = 0.036;

    // 0: A-left, 1: A-right, 2: B-left, 3: B-right
    const p0x = seg.ax - seg.arx * seg.ahw;
    const p0z = seg.az - seg.arz * seg.ahw;
    const p1x = seg.ax + seg.arx * seg.ahw;
    const p1z = seg.az + seg.arz * seg.ahw;
    const p2x = seg.bx - seg.brx * seg.bhw;
    const p2z = seg.bz - seg.brz * seg.bhw;
    const p3x = seg.bx + seg.brx * seg.bhw;
    const p3z = seg.bz + seg.brz * seg.bhw;

    this.positions[vBase * 3] = p0x;
    this.positions[vBase * 3 + 1] = y;
    this.positions[vBase * 3 + 2] = p0z;

    this.positions[(vBase + 1) * 3] = p1x;
    this.positions[(vBase + 1) * 3 + 1] = y;
    this.positions[(vBase + 1) * 3 + 2] = p1z;

    this.positions[(vBase + 2) * 3] = p2x;
    this.positions[(vBase + 2) * 3 + 1] = y;
    this.positions[(vBase + 2) * 3 + 2] = p2z;

    this.positions[(vBase + 3) * 3] = p3x;
    this.positions[(vBase + 3) * 3 + 1] = y;
    this.positions[(vBase + 3) * 3 + 2] = p3z;

    this.uvs[vBase * 2] = 0;
    this.uvs[vBase * 2 + 1] = seg.uStart;
    this.uvs[(vBase + 1) * 2] = 1;
    this.uvs[(vBase + 1) * 2 + 1] = seg.uStart;
    this.uvs[(vBase + 2) * 2] = 0;
    this.uvs[(vBase + 2) * 2 + 1] = seg.uEnd;
    this.uvs[(vBase + 3) * 2] = 1;
    this.uvs[(vBase + 3) * 2 + 1] = seg.uEnd;

    this.lifes[vBase] = lifeRatio;
    this.lifes[vBase + 1] = lifeRatio;
    this.lifes[vBase + 2] = lifeRatio;
    this.lifes[vBase + 3] = lifeRatio;

    this.glows[vBase] = seg.aGlow;
    this.glows[vBase + 1] = seg.aGlow;
    this.glows[vBase + 2] = seg.bGlow;
    this.glows[vBase + 3] = seg.bGlow;
  }

  private markAttributesDirty(): void {
    (this.geometry.attributes.position as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.uv as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.aLife as THREE.BufferAttribute).needsUpdate = true;
    (this.geometry.attributes.aGlow as THREE.BufferAttribute).needsUpdate = true;
  }

  public dispose(): void {
    this.geometry.dispose();
    this.material.dispose();
  }
}
