import * as THREE from 'three';

interface FxParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  rot: number;
  isSmoke: boolean;
}

const CHUNK_POOL_SIZE = 240;
const WEATHER_COUNT = 1200;

export class SnowParticleSystem {
  public readonly group = new THREE.Group();

  // Pooled 3D drift tire smoke, nitro exhaust sparks & fare confetti
  private readonly chunkMesh: THREE.InstancedMesh;
  private readonly chunks: FxParticle[] = [];
  private chunkCursor = 0;

  // Ambient Coastal Mist / Tropical Rain Streaks
  private readonly weatherPoints: THREE.Points;
  private readonly weatherPositions: Float32Array;
  private readonly weatherSpeeds: Float32Array;
  private readonly weatherMat: THREE.PointsMaterial;

  // Reusable zero-GC helpers
  private readonly dummy = new THREE.Object3D();
  private readonly tmpColor = new THREE.Color();
  private readonly disposables: { dispose: () => void }[] = [];

  constructor() {
    // 1. Pooled 3D FX puffs/sparks
    const chunkGeo = new THREE.IcosahedronGeometry(0.18, 1);
    const chunkMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.08,
      transparent: true,
      opacity: 0.86,
    });
    this.chunkMesh = new THREE.InstancedMesh(chunkGeo, chunkMat, CHUNK_POOL_SIZE);
    this.chunkMesh.frustumCulled = false;

    for (let i = 0; i < CHUNK_POOL_SIZE; i++) {
      this.chunks.push({
        active: false,
        x: 0,
        y: -50,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 0,
        rot: 0,
        isSmoke: true,
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.chunkMesh.setMatrixAt(i, this.dummy.matrix);
      this.chunkMesh.setColorAt(i, this.tmpColor.setHex(0xe2e8f0));
    }
    this.chunkMesh.instanceMatrix.needsUpdate = true;
    if (this.chunkMesh.instanceColor) this.chunkMesh.instanceColor.needsUpdate = true;
    this.group.add(this.chunkMesh);
    this.disposables.push(chunkGeo, chunkMat);

    // 2. Ambient Tropical Rain / Coastal Mist
    const weatherGeo = new THREE.BufferGeometry();
    this.weatherPositions = new Float32Array(WEATHER_COUNT * 3);
    this.weatherSpeeds = new Float32Array(WEATHER_COUNT);

    for (let i = 0; i < WEATHER_COUNT; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 76;
      this.weatherPositions[i * 3 + 1] = Math.random() * 26;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 76;
      this.weatherSpeeds[i] = 9.5 + Math.random() * 6.5;
    }

    weatherGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));

    // Fine slanted rain-streak texture generated procedurally
    const rainCanvas = document.createElement('canvas');
    rainCanvas.width = 16;
    rainCanvas.height = 48;
    const ctx = rainCanvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(8, 0, 8, 48);
    grad.addColorStop(0, 'rgba(186, 230, 253, 0)');
    grad.addColorStop(0.35, 'rgba(224, 242, 254, 0.72)');
    grad.addColorStop(0.8, 'rgba(255, 255, 255, 0.92)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(6, 0, 4, 48);
    const rainTex = new THREE.CanvasTexture(rainCanvas);

    this.weatherMat = new THREE.PointsMaterial({
      size: 0.42,
      map: rainTex,
      transparent: true,
      opacity: 0.35,
      depthWrite: false,
      color: 0xdbeafe,
    });

    this.weatherPoints = new THREE.Points(weatherGeo, this.weatherMat);
    this.weatherPoints.frustumCulled = false;
    this.group.add(this.weatherPoints);
    this.disposables.push(weatherGeo, rainTex, this.weatherMat);
  }

  public spawnPlowSpray(
    wx: number,
    wy: number,
    wz: number,
    vx: number,
    vy: number,
    vz: number,
    scale = 1.0,
    colorHex = 0xe2e8f0,
    isSmoke = true,
  ): void {
    const c = this.chunks[this.chunkCursor];
    const idx = this.chunkCursor;
    this.chunkCursor = (this.chunkCursor + 1) % CHUNK_POOL_SIZE;

    c.active = true;
    c.x = wx;
    c.y = wy;
    c.z = wz;
    c.vx = vx;
    c.vy = vy;
    c.vz = vz;
    c.life = 0;
    c.maxLife = isSmoke ? 0.5 + Math.random() * 0.25 : 0.36 + Math.random() * 0.26;
    c.scale = scale * (0.75 + Math.random() * 0.55);
    c.rot = Math.random() * Math.PI * 2;
    c.isSmoke = isSmoke;

    this.chunkMesh.setColorAt(idx, this.tmpColor.setHex(colorHex));
    if (this.chunkMesh.instanceColor) this.chunkMesh.instanceColor.needsUpdate = true;
  }

  public update(dt: number, rainIntensity: number, focusX: number, focusZ: number, timeSec: number): void {
    // 1. Update pooled tire smoke, turbo sparks & confetti
    let chunksDirty = false;
    for (let i = 0; i < CHUNK_POOL_SIZE; i++) {
      const c = this.chunks[i];
      if (!c.active) continue;

      c.life += dt;
      if (c.life >= c.maxLife) {
        c.active = false;
        this.dummy.position.set(0, -50, 0);
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.chunkMesh.setMatrixAt(i, this.dummy.matrix);
        chunksDirty = true;
        continue;
      }

      if (c.isSmoke) {
        c.vy += 1.4 * dt;
        c.vx *= Math.max(0, 1 - 2.6 * dt);
        c.vz *= Math.max(0, 1 - 2.6 * dt);
      } else {
        c.vy -= 12.0 * dt;
      }
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rot += 5.5 * dt;

      const t = c.life / c.maxLife;
      const sc = c.isSmoke
        ? c.scale * (0.7 + t * 1.1) * (1 - t * 0.65)
        : c.scale * (1 - t * 0.78);
      this.dummy.position.set(c.x, Math.max(0.06, c.y), c.z);
      this.dummy.rotation.set(c.rot, c.rot * 0.6, 0);
      this.dummy.scale.setScalar(Math.max(0.01, sc));
      this.dummy.updateMatrix();
      this.chunkMesh.setMatrixAt(i, this.dummy.matrix);
      chunksDirty = true;
    }

    if (chunksDirty) {
      this.chunkMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update ambient coastal rain / sunset mist around camera focus
    const isDryClear = rainIntensity < 0.25;
    const activeDrops = isDryClear
      ? Math.floor(WEATHER_COUNT * 0.08)
      : Math.floor(WEATHER_COUNT * (0.18 + rainIntensity * 0.82));
    const windX = (0.6 + rainIntensity * 2.2) * Math.sin(timeSec * 0.35 + 0.5);
    const windZ = 0.8 + rainIntensity * 1.8;
    const speedScale = isDryClear ? 0.32 : 0.75 + rainIntensity * 0.9;

    this.weatherMat.opacity = isDryClear ? 0.14 : 0.24 + rainIntensity * 0.42;
    this.weatherMat.size = isDryClear ? 0.26 : 0.36 + rainIntensity * 0.22;

    const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < WEATHER_COUNT; i++) {
      if (i > activeDrops) {
        this.weatherPositions[i * 3 + 1] = -99;
        continue;
      }

      let fx = this.weatherPositions[i * 3];
      let fy = this.weatherPositions[i * 3 + 1];
      let fz = this.weatherPositions[i * 3 + 2];

      if (fy < 0) {
        fy = 20 + Math.random() * 7;
        fx = focusX + (Math.random() - 0.5) * 68;
        fz = focusZ + (Math.random() - 0.5) * 68;
      } else {
        fy -= this.weatherSpeeds[i] * speedScale * dt;
        fx += windX * dt;
        fz += windZ * dt;
      }

      if (fx - focusX > 36) fx -= 72;
      if (fx - focusX < -36) fx += 72;
      if (fz - focusZ > 36) fz -= 72;
      if (fz - focusZ < -36) fz += 72;

      this.weatherPositions[i * 3] = fx;
      this.weatherPositions[i * 3 + 1] = fy;
      this.weatherPositions[i * 3 + 2] = fz;
    }
    posAttr.needsUpdate = true;
  }

  public dispose(): void {
    this.disposables.forEach((d) => d.dispose());
  }
}
