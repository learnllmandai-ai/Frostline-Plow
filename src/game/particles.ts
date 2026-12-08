import * as THREE from 'three';

interface SnowChunk {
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
}

const CHUNK_POOL_SIZE = 220;
const WEATHER_COUNT = 1600;

export class SnowParticleSystem {
  public readonly group = new THREE.Group();

  // Pooled 3D snow spray chunks thrown by the plow wings
  private readonly chunkMesh: THREE.InstancedMesh;
  private readonly chunks: SnowChunk[] = [];
  private chunkCursor = 0;

  // Ambient snowfall weather Points
  private readonly weatherPoints: THREE.Points;
  private readonly weatherPositions: Float32Array;
  private readonly weatherSpeeds: Float32Array;
  private readonly weatherMat: THREE.PointsMaterial;

  // Reusable zero-GC transform helper
  private readonly dummy = new THREE.Object3D();
  private readonly disposables: { dispose: () => void }[] = [];

  constructor() {
    // 1. Pooled snow chunks
    const chunkGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const chunkMat = new THREE.MeshStandardMaterial({
      color: 0xf4f9ff,
      roughness: 0.72,
      metalness: 0.02,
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
      });
      this.dummy.position.set(0, -50, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.chunkMesh.setMatrixAt(i, this.dummy.matrix);
    }
    this.chunkMesh.instanceMatrix.needsUpdate = true;
    this.group.add(this.chunkMesh);
    this.disposables.push(chunkGeo, chunkMat);

    // 2. Ambient weather snowfall
    const weatherGeo = new THREE.BufferGeometry();
    this.weatherPositions = new Float32Array(WEATHER_COUNT * 3);
    this.weatherSpeeds = new Float32Array(WEATHER_COUNT);

    for (let i = 0; i < WEATHER_COUNT; i++) {
      this.weatherPositions[i * 3] = (Math.random() - 0.5) * 76;
      this.weatherPositions[i * 3 + 1] = Math.random() * 26;
      this.weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 76;
      this.weatherSpeeds[i] = 2.6 + Math.random() * 2.8;
    }

    weatherGeo.setAttribute('position', new THREE.BufferAttribute(this.weatherPositions, 3));

    // Soft circular flake texture generated procedurally
    const flakeCanvas = document.createElement('canvas');
    flakeCanvas.width = 32;
    flakeCanvas.height = 32;
    const ctx = flakeCanvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.55, 'rgba(240,248,255,0.85)');
    grad.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    const flakeTex = new THREE.CanvasTexture(flakeCanvas);

    this.weatherMat = new THREE.PointsMaterial({
      size: 0.42,
      map: flakeTex,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
      color: 0xf0f7ff,
    });

    this.weatherPoints = new THREE.Points(weatherGeo, this.weatherMat);
    this.weatherPoints.frustumCulled = false;
    this.group.add(this.weatherPoints);
    this.disposables.push(weatherGeo, flakeTex, this.weatherMat);
  }

  public spawnPlowSpray(
    wx: number,
    wy: number,
    wz: number,
    vx: number,
    vy: number,
    vz: number,
    scale = 1.0,
  ): void {
    const c = this.chunks[this.chunkCursor];
    this.chunkCursor = (this.chunkCursor + 1) % CHUNK_POOL_SIZE;

    c.active = true;
    c.x = wx;
    c.y = wy;
    c.z = wz;
    c.vx = vx;
    c.vy = vy;
    c.vz = vz;
    c.life = 0;
    c.maxLife = 0.42 + Math.random() * 0.28;
    c.scale = scale * (0.7 + Math.random() * 0.7);
    c.rot = Math.random() * Math.PI * 2;
  }

  public update(dt: number, snowfallIntensity: number, focusX: number, focusZ: number, timeSec: number): void {
    // 1. Update pooled snow chunks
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

      c.vy -= 14.5 * dt;
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.z += c.vz * dt;
      c.rot += 7.5 * dt;

      const t = c.life / c.maxLife;
      const sc = c.scale * (1 - t * 0.7);
      this.dummy.position.set(c.x, Math.max(0.05, c.y), c.z);
      this.dummy.rotation.set(c.rot, c.rot * 0.6, 0);
      this.dummy.scale.setScalar(sc);
      this.dummy.updateMatrix();
      this.chunkMesh.setMatrixAt(i, this.dummy.matrix);
      chunksDirty = true;
    }

    if (chunksDirty) {
      this.chunkMesh.instanceMatrix.needsUpdate = true;
    }

    // 2. Update ambient weather snowfall centered around camera focus
    const activeFlakes = Math.floor(WEATHER_COUNT * (0.28 + snowfallIntensity * 0.72));
    const windX = (0.8 + snowfallIntensity * 2.8) * Math.sin(timeSec * 0.35 + 0.5);
    const windZ = 0.7 + snowfallIntensity * 1.4;
    const speedScale = 0.7 + snowfallIntensity * 0.85;

    this.weatherMat.opacity = 0.45 + snowfallIntensity * 0.45;
    this.weatherMat.size = 0.34 + snowfallIntensity * 0.16;

    const posAttr = this.weatherPoints.geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < WEATHER_COUNT; i++) {
      if (i > activeFlakes) {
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
        fx += (windX + Math.sin(timeSec * 1.8 + i) * 0.45) * dt;
        fz += (windZ + Math.cos(timeSec * 1.5 + i) * 0.35) * dt;
      }

      // Wrap horizontally around player focus so snow never thins out when driving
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
