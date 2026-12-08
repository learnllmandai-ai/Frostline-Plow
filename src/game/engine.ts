import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FrostlineAudioEngine } from './audio';
import { createProceduralTextures, ProceduralTextures } from './materials';
import { buildAlpineVillageProps, buildSnowplowTruck, SnowplowRig, VillagePropsBundle } from './models';
import { SnowParticleSystem } from './particles';
import { computeTruckStats, ComputedTruckStats } from './persistence';
import { DeformableSnowField } from './snowField';
import { STAGES } from './stages';
import { BladeTrailSystem } from './trail';
import {
  FloatingCallout,
  GameScreen,
  HudSnapshot,
  StageConfig,
  StageResult,
  TimePhaseLabel,
  UpgradeLevels,
} from './types';

// Pre-allocated zero-GC math helpers
const _projVec = new THREE.Vector3();
const _skyColor = new THREE.Color();
const _hemiSkyColor = new THREE.Color();
const _hemiGroundColor = new THREE.Color();
const _sunColor = new THREE.Color();

const DAWN_SKY = new THREE.Color(0xd99b82);
const NOON_SKY = new THREE.Color(0xb8dcf5);
const DUSK_SKY = new THREE.Color(0x6d5488);
const NIGHT_SKY = new THREE.Color(0x131d33);

const DAWN_SUN = new THREE.Color(0xffb478);
const NOON_SUN = new THREE.Color(0xfff6e5);
const DUSK_SUN = new THREE.Color(0xff8c52);
const NIGHT_SUN = new THREE.Color(0x7ca2d6);

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStageComplete: (result: StageResult) => void;
  onPauseRequested: () => void;
  onMuteToggled: (muted: boolean) => void;
  onStartRequested: () => void;
}

export class FrostlineEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly camera: THREE.OrthographicCamera;
  private readonly isSoftwareGl: boolean;
  private readonly textures: ProceduralTextures;
  private readonly audio: FrostlineAudioEngine;
  private readonly particles: SnowParticleSystem;
  private readonly bladeTrail: BladeTrailSystem;

  // Lighting Rig (<= 2 shadow casters)
  private readonly hemiLight: THREE.HemisphereLight;
  private readonly sunLight: THREE.DirectionalLight;
  private readonly rimLight: THREE.DirectionalLight;
  private readonly fog: THREE.FogExp2;

  // Dynamic World & Vehicle
  private currentStage: StageConfig = STAGES[0];
  private upgrades: UpgradeLevels;
  private stats: ComputedTruckStats;
  private truckRig: SnowplowRig | null = null;
  private snowField: DeformableSnowField | null = null;
  private villageProps: VillagePropsBundle | null = null;

  // Simulation State
  private screen: GameScreen = 'title';
  private snowBucksBank = 0;
  private frameId = 0;
  private isDisposed = false;
  private lastTimeMs = 0;
  private totalTimeSec = 0;
  private hitstopTimer = 0;
  private shakeIntensity = 0;
  private hudEmitTimer = 0;

  // Vehicle Kinematics
  private truckX = 0;
  private truckZ = 16;
  private heading = Math.PI;
  private vx = 0;
  private vz = 0;
  private forwardSpeed = 0;
  public speedKmh = 0;
  private steerVisual = 0;
  private driftAngle = 0;
  private driftChargeSec = 0;
  private driftBoostTimer = 0;
  private suspPitch = 0;
  private suspRoll = 0;
  private bladeRecoil = 0;
  private turboMeter = 1.0;
  private wheelSpin = 0;
  private beaconAngle = 0;

  // Camera Damping
  private camTargetX = 0;
  private camTargetZ = 0;
  private camFrustum = 25;

  // Shift Progress, Score & Combos
  private elapsedSec = 0;
  private shiftScore = 0;
  private shiftEarnings = 0;
  private comboMultiplier = 1;
  private comboProgress = 0;
  private comboTimer = 0;
  private readonly comboMaxTime = 2.6;
  private stageFinished = false;

  // Day-Night & Weather
  private timeOfDay = 0.35;
  private snowfallIntensity = 0.45;
  private smokeTimer = 0;

  // Floating World-Projected Callouts
  private calloutSeq = 1;
  private callouts: (FloatingCallout & { wx: number; wy: number; wz: number })[] = [];

  // Input State (Continuous held + Edge triggers)
  private readonly held = new Set<string>();
  private readonly justPressed = new Set<string>();

  constructor(
    container: HTMLElement,
    initialUpgrades: UpgradeLevels,
    initialSnowBucks: number,
    initialMuted: boolean,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.upgrades = { ...initialUpgrades };
    this.stats = computeTruckStats(this.upgrades);
    this.snowBucksBank = initialSnowBucks;
    this.audio = new FrostlineAudioEngine(initialMuted);

    // 1. Software WebGL probe
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas').getContext('webgl2');
        if (!probe) return true;
        const ext = probe.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
        const gpu = String(probe.getParameter(param));
        probe.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    // 2. Renderer Configuration
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Environment Reflections & Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xb8dcf5);
    this.fog = new THREE.FogExp2(0xb8dcf5, 0.0085);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 4. Isometric OrthographicCamera
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    this.camera = new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      0.1,
      200,
    );
    this.camera.position.set(24, 22, 24);
    this.camera.lookAt(0, 0, 0);

    // 5. Balanced 3-Point Warm/Cool Studio Rig (1 shadow caster)
    this.hemiLight = new THREE.HemisphereLight(0xd8ecff, 0x5c6f8a, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.45);
    this.sunLight.position.set(24, 34, 18);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.left = -36;
      this.sunLight.shadow.camera.right = 36;
      this.sunLight.shadow.camera.top = 36;
      this.sunLight.shadow.camera.bottom = -36;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 110;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x9bc4f0, 0.45);
    this.rimLight.position.set(-22, 16, -24);
    this.scene.add(this.rimLight);

    // 6. Procedural Textures & Particle System
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.particles = new SnowParticleSystem();
    this.scene.add(this.particles.group);
    this.bladeTrail = new BladeTrailSystem();
    this.scene.add(this.bladeTrail.mesh);

    // 7. Build Initial Stage & Truck
    this.loadStage(0, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // 8. Bind Events
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  public setScreen(screen: GameScreen): void {
    this.screen = screen;
    if (screen === 'playing') {
      this.audio.init();
    }
    if (screen !== 'playing') {
      this.held.clear();
    }
  }

  public setSnowBucks(bucks: number): void {
    this.snowBucksBank = bucks;
  }

  public setMuted(muted: boolean): void {
    this.audio.setMuted(muted);
  }

  public initAudioOnInteraction(): void {
    this.audio.init();
  }

  public advanceTimeOfDayManual(): void {
    this.timeOfDay = (this.timeOfDay + 0.25) % 1.0;
    this.emitHudSnapshot();
  }

  public applyUpgrades(newUpgrades: UpgradeLevels): void {
    this.upgrades = { ...newUpgrades };
    this.stats = computeTruckStats(this.upgrades);
    this.rebuildTruckRig();
    this.audio.playUpgradePurchase();
  }

  public loadStage(stageIndex: number, startPlaying: boolean): void {
    const safeIdx = Math.max(0, Math.min(STAGES.length - 1, stageIndex));
    this.loadStageConfig(STAGES[safeIdx], startPlaying);
  }

  public loadCustomStage(stage: StageConfig, startPlaying: boolean): void {
    this.loadStageConfig(stage, startPlaying);
  }

  private loadStageConfig(stage: StageConfig, startPlaying: boolean): void {
    this.currentStage = stage;

    // Cleanup old stage meshes
    if (this.snowField) {
      this.scene.remove(this.snowField.group);
      this.snowField.dispose();
    }
    if (this.villageProps) {
      this.scene.remove(this.villageProps.group);
      this.villageProps.dispose();
    }

    this.snowField = new DeformableSnowField(this.currentStage, this.textures, !this.isSoftwareGl);
    this.scene.add(this.snowField.group);

    this.villageProps = buildAlpineVillageProps(
      this.currentStage.cabins,
      this.currentStage.lamps,
      this.currentStage.roads,
      this.textures,
      !this.isSoftwareGl,
      this.isSoftwareGl,
    );
    this.scene.add(this.villageProps.group);

    this.rebuildTruckRig();
    this.bladeTrail.reset();

    // Reset shift state
    this.truckX = this.currentStage.spawn.x;
    this.truckZ = this.currentStage.spawn.z;
    this.heading = this.currentStage.spawn.heading;
    this.vx = 0;
    this.vz = 0;
    this.forwardSpeed = 0;
    this.speedKmh = 0;
    this.driftAngle = 0;
    this.driftChargeSec = 0;
    this.driftBoostTimer = 0;
    this.turboMeter = 1.0;
    this.elapsedSec = 0;
    this.shiftScore = 0;
    this.shiftEarnings = 0;
    this.comboMultiplier = 1;
    this.comboProgress = 0;
    this.comboTimer = 0;
    this.stageFinished = false;
    this.calloutSeq = 1;
    this.callouts = [];

    this.timeOfDay = this.currentStage.startTimeOfDay;
    this.snowfallIntensity = this.currentStage.baseSnowfall;

    this.camTargetX = this.truckX;
    this.camTargetZ = this.truckZ;

    if (startPlaying) {
      this.setScreen('playing');
    }
    this.emitHudSnapshot();
  }

  private rebuildTruckRig(): void {
    if (this.truckRig) {
      this.scene.remove(this.truckRig.root);
      this.truckRig.dispose();
    }
    this.truckRig = buildSnowplowTruck(this.upgrades, this.textures, !this.isSoftwareGl);
    this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
    this.truckRig.root.rotation.y = this.heading;
    this.scene.add(this.truckRig.root);
  }

  public triggerTouchInput(code: string, pressed: boolean): void {
    if (pressed) {
      this.held.add(code);
    } else {
      this.held.delete(code);
    }
  }

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    ) {
      return;
    }
    const code = e.code;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
    if (
      this.screen === 'playing' &&
      ['KeyW', 'KeyS', 'ArrowUp', 'ArrowDown', 'Space', 'ShiftLeft', 'ShiftRight'].includes(code)
    ) {
      this.audio.init();
    }
    if (!this.held.has(code)) {
      this.justPressed.add(code);
    }
    this.held.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.held.delete(e.code);
  };

  private handleBlur = (): void => {
    this.held.clear();
  };

  private handleResize = (): void => {
    if (this.isDisposed) return;
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(width, height);
    this.updateCameraProjection(width, height);
  };

  private updateCameraProjection(width: number, height: number): void {
    const aspect = width / Math.max(1, height);
    this.camera.left = (-this.camFrustum * aspect) / 2;
    this.camera.right = (this.camFrustum * aspect) / 2;
    this.camera.top = this.camFrustum / 2;
    this.camera.bottom = -this.camFrustum / 2;
    this.camera.updateProjectionMatrix();
  }

  private scheduleNextFrame(): void {
    if (this.isDisposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.isDisposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = (): void => {
    if (this.isDisposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);

    this.processEdgeInputs();
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.camera);

    this.scheduleNextFrame();
  };

  private processEdgeInputs(): void {
    if (this.justPressed.has('KeyM')) {
      const next = !this.audio.isMuted();
      this.audio.setMuted(next);
      this.callbacks.onMuteToggled(next);
    }
    if (this.justPressed.has('Escape') && (this.screen === 'playing' || this.screen === 'paused')) {
      this.callbacks.onPauseRequested();
    }
    if (this.screen === 'title' && (this.justPressed.has('Enter') || this.justPressed.has('Space'))) {
      this.audio.init();
      this.callbacks.onStartRequested();
    }
    if (this.screen === 'playing' && this.justPressed.has('KeyT')) {
      this.advanceTimeOfDayManual();
    }
    this.justPressed.clear();
  }

  private stepSimulation(dt: number): void {
    this.totalTimeSec += dt;

    // Update Hitstop (brief 40ms simulation freeze on heavy drift smash)
    let simDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      simDt = dt * 0.12;
    }

    // Dynamic Day-Night Cycle (advances gently on title & playing)
    if (this.screen === 'playing' || this.screen === 'title') {
      const speedMult = this.screen === 'title' ? 0.55 : 1.0;
      this.timeOfDay = (this.timeOfDay + this.currentStage.dayCycleSpeed * speedMult * dt) % 1.0;
    }
    this.updateAtmosphereAndLighting();

    // Age floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].age += dt;
      this.callouts[i].wy += dt * 1.4;
      if (this.callouts[i].age > 1.35) {
        this.callouts.splice(i, 1);
      }
    }

    // Gameplay simulation when playing
    if (this.screen === 'playing' && !this.stageFinished) {
      this.elapsedSec += simDt;
      this.stepVehicleAndPlow(simDt);
      this.stepComboTimer(simDt);
    } else {
      this.speedKmh = 0;
      this.audio.updateContinuous(false, 0, 0, false, false, false);
      // Idle gentle beacon spin on Title / Garage
      if (this.truckRig) {
        this.beaconAngle += dt * 5.0;
        this.truckRig.beaconMat.emissiveIntensity = 0.8 + Math.sin(this.beaconAngle) * 0.6;
      }
    }

    // Chimney cozy smoke puffs
    this.smokeTimer += dt;
    if (this.smokeTimer > 0.24 && this.villageProps) {
      this.smokeTimer = 0;
      for (const anchor of this.villageProps.chimneyAnchors) {
        this.particles.spawnPlowSpray(
          anchor.x + (Math.random() - 0.5) * 0.2,
          anchor.y,
          anchor.z + (Math.random() - 0.5) * 0.2,
          0.35 + Math.random() * 0.3,
          1.7 + Math.random() * 0.6,
          0.25,
          0.85,
        );
      }
    }

    // Update Camera Framing
    this.stepCamera(dt);

    // Update Snowfall, Spray Particles & Persistent Blade Clearing Trail
    this.particles.update(dt, this.snowfallIntensity, this.camTargetX, this.camTargetZ, this.totalTimeSec);
    if (this.screen !== 'paused') {
      this.bladeTrail.update(dt, this.totalTimeSec);
    }

    // Throttled HUD snapshot (~15 Hz)
    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.066) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private stepVehicleAndPlow(dt: number): void {
    const throttle =
      (this.held.has('KeyW') || this.held.has('ArrowUp') ? 1 : 0) -
      (this.held.has('KeyS') || this.held.has('ArrowDown') ? 1 : 0);
    const steerInput =
      (this.held.has('KeyA') || this.held.has('ArrowLeft') ? 1 : 0) -
      (this.held.has('KeyD') || this.held.has('ArrowRight') ? 1 : 0);

    const wantsDrift = this.held.has('Space');
    const wantsBoost = this.held.has('ShiftLeft') || this.held.has('ShiftRight');

    // Turbo meter & boost state
    let isBoosting = false;
    if (wantsBoost && this.turboMeter > 0.03 && throttle >= 0) {
      isBoosting = true;
      this.turboMeter = Math.max(0, this.turboMeter - dt / this.stats.turboCapacitySec);
    } else {
      this.turboMeter = Math.min(1.0, this.turboMeter + this.stats.turboRechargeRate * dt);
    }

    if (this.driftBoostTimer > 0) {
      this.driftBoostTimer = Math.max(0, this.driftBoostTimer - dt);
      isBoosting = true;
    }

    // Sample snow depth ahead of blade for tactile drag
    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    const snowSample = this.snowField
      ? this.snowField.sampleSnowAt(this.truckX + fwdX * 1.9, this.truckZ + fwdZ * 1.9)
      : { depth: 0.3, isRoad: true };
    const snowDrag = Math.min(0.42, snowSample.depth * this.stats.deepDriftResistance);
    const isDrifting = wantsDrift && Math.abs(this.forwardSpeed) > 3.2 && Math.abs(steerInput) > 0;

    // Release drift mini-turbo burst!
    if (isDrifting) {
      this.driftChargeSec += dt;
    } else {
      if (this.driftChargeSec >= 0.48) {
        this.driftBoostTimer = 0.72;
        this.turboMeter = Math.min(1.0, this.turboMeter + 0.25);
        this.audio.playDriftBurst();
        this.addCallout(this.truckX, 2.5, this.truckZ, 'DRIFT BOOST!', '#38bdf8');
      }
      this.driftChargeSec = 0;
    }

    const boostMult = isBoosting ? this.stats.turboSpeedMult : 1.0;
    const effectiveMaxSpeed = this.stats.maxSpeed * boostMult * (1 - snowDrag * 0.55);

    // Accelerate along forward vector
    const accelForce =
      throttle > 0
        ? this.stats.accel * boostMult
        : throttle < 0
          ? this.stats.accel * 0.72
          : 0;

    this.vx += fwdX * throttle * accelForce * dt;
    this.vz += fwdZ * throttle * accelForce * dt;

    // Project velocity onto forward & lateral axes for snappy drift grip
    let vForward = this.vx * fwdX + this.vz * fwdZ;
    let vSide = this.vx * rightX + this.vz * rightZ;

    // Steering response
    const speedFactor = Math.min(1, Math.hypot(this.vx, this.vz) / 3.5);
    const reverseSign = vForward >= -0.3 ? 1 : -1;
    const driftTurnMult = isDrifting ? 1.32 : 1.0;
    this.heading += steerInput * this.stats.turnSpeed * driftTurnMult * speedFactor * reverseSign * dt;

    // Recompute basis after turn
    const newFwdX = -Math.sin(this.heading);
    const newFwdZ = -Math.cos(this.heading);
    const newRightX = Math.cos(this.heading);
    const newRightZ = -Math.sin(this.heading);

    // Lateral grip kills side slip crisply unless drifting or on ice
    const iceFactor = this.currentStage.hasIcePatches && snowSample.depth < 0.05 ? 0.55 : 1.0;
    const lateralGrip = (isDrifting ? this.stats.grip * 0.34 : this.stats.grip) * iceFactor;
    vSide = THREE.MathUtils.damp(vSide, 0, lateralGrip, dt);

    // Rolling drag & speed cap
    const rollingDrag = throttle === 0 ? 3.8 : 1.4;
    vForward = THREE.MathUtils.damp(vForward, 0, rollingDrag, dt);
    vForward = THREE.MathUtils.clamp(vForward, -this.stats.maxSpeed * 0.55, effectiveMaxSpeed);

    this.vx = newFwdX * vForward + newRightX * vSide;
    this.vz = newFwdZ * vForward + newRightZ * vSide;
    this.forwardSpeed = vForward;
    this.speedKmh = Math.round(Math.abs(this.forwardSpeed) * 4.2);

    // Integrate position
    this.truckX += this.vx * dt;
    this.truckZ += this.vz * dt;

    // Arena perimeter clamp (-27.2 .. +27.2)
    const bound = 27.2;
    if (this.truckX < -bound) {
      this.truckX = -bound;
      this.vx = Math.max(0, this.vx);
    } else if (this.truckX > bound) {
      this.truckX = bound;
      this.vx = Math.min(0, this.vx);
    }
    if (this.truckZ < -bound) {
      this.truckZ = -bound;
      this.vz = Math.max(0, this.vz);
    } else if (this.truckZ > bound) {
      this.truckZ = bound;
      this.vz = Math.min(0, this.vz);
    }

    // Soft circle collisions against cabins, lamps, trees & boulders
    if (this.villageProps) {
      const truckRadius = 1.45;
      for (const col of this.villageProps.colliders) {
        const dx = this.truckX - col.x;
        const dz = this.truckZ - col.z;
        const minD = truckRadius + col.radius;
        const dSq = dx * dx + dz * dz;
        if (dSq < minD * minD && dSq > 0.0001) {
          const d = Math.sqrt(dSq);
          const nx = dx / d;
          const nz = dz / d;
          const overlap = minD - d;
          this.truckX += nx * overlap;
          this.truckZ += nz * overlap;
          const vn = this.vx * nx + this.vz * nz;
          if (vn < 0) {
            this.vx -= nx * vn * 1.15;
            this.vz -= nz * vn * 1.15;
          }
        }
      }
    }

    // Real-Time Snow Deformation & Clearing Scoring
    let snowContact = 0;
    if (this.snowField && Math.abs(this.forwardSpeed) > 0.4) {
      const carve = this.snowField.carveSnow(
        this.truckX,
        this.truckZ,
        this.heading,
        this.stats.bladeHalfWidth,
        this.forwardSpeed,
        this.upgrades.heatedBlower ?? 0,
      );

      if (carve.clearedAmount > 0.01) {
        snowContact = Math.min(1, carve.clearedAmount * 0.45);
        this.registerSnowCleared(carve.clearedAmount);

        // Spawn pooled 3D snow spray chunks off both wings
        const sprayCount = Math.min(6, Math.ceil(carve.clearedAmount * 2.2));
        for (let s = 0; s < sprayCount; s++) {
          const side = s % 2 === 0 ? -1 : 1;
          const wingX = this.truckX + newFwdX * 1.85 + newRightX * side * (this.stats.bladeHalfWidth * 0.85);
          const wingZ = this.truckZ + newFwdZ * 1.85 + newRightZ * side * (this.stats.bladeHalfWidth * 0.85);
          this.particles.spawnPlowSpray(
            wingX,
            0.45,
            wingZ,
            newRightX * side * (3.2 + Math.random() * 2.5) + newFwdX * 1.5,
            3.2 + Math.random() * 2.8,
            newRightZ * side * (3.2 + Math.random() * 2.5) + newFwdZ * 1.5,
            0.95 + (this.upgrades.heatedBlower ?? 0) * 0.12,
          );
        }
      }

      if (carve.heavyImpact) {
        this.hitstopTimer = 0.042;
        this.shakeIntensity = 0.42;
        this.bladeRecoil = 0.18;
        this.shiftScore += 60 * this.comboMultiplier;
        this.shiftEarnings += 8;
        this.audio.playHeavyDriftCrunch();
        this.addCallout(this.truckX, 2.4, this.truckZ, 'DRIFT SMASH!', '#fbbf24', `+${60 * this.comboMultiplier}`);
      }

      if (carve.drivewayCompletedLabel) {
        const bonus = 150 * this.comboMultiplier;
        this.shiftScore += bonus;
        this.shiftEarnings += 25;
        this.comboTimer = this.comboMaxTime;
        this.audio.playDrivewayClear();
        this.addCallout(
          this.truckX,
          2.8,
          this.truckZ,
          `${carve.drivewayCompletedLabel} Cleared!`,
          '#34d399',
          `+$25 · +${bonus} pts`,
        );
      }

      // Check Stage Target Completion
      const pct = this.snowField.getClearedPct();
      if (pct >= this.currentStage.targetClearPct && !this.stageFinished) {
        this.finishStage(pct);
      }
    }

    // Record persistent, fading blade trail behind the V-blade when driving forward
    if (this.forwardSpeed > 0.7) {
      const trailX = this.truckX + newFwdX * 1.48;
      const trailZ = this.truckZ + newFwdZ * 1.48;
      const trailStrength =
        0.55 +
        snowContact * 0.55 +
        (isDrifting ? 0.25 : 0) +
        (isBoosting ? 0.25 : 0);
      const trailGlow = Math.min(
        1,
        (this.comboMultiplier - 1) / 5 + (isBoosting ? 0.55 : 0),
      );
      this.bladeTrail.recordPoint(
        trailX,
        trailZ,
        newRightX,
        newRightZ,
        this.stats.bladeHalfWidth * 0.96,
        trailStrength,
        trailGlow,
      );
    } else {
      this.bladeTrail.breakChain();
    }

    // Update Procedural Rig Kinematics (Suspension pitch/roll, wheel spin, steering, drift slip angle)
    if (this.truckRig) {
      const targetDrift = isDrifting ? -steerInput * 0.28 : 0;
      this.driftAngle = THREE.MathUtils.damp(this.driftAngle, targetDrift, 10, dt);

      const targetPitch = -throttle * 0.045 - (isBoosting ? 0.035 : 0);
      const targetRoll = steerInput * Math.min(1, Math.abs(this.forwardSpeed) / 8) * 0.065;
      this.suspPitch = THREE.MathUtils.damp(this.suspPitch, targetPitch, 11, dt);
      this.suspRoll = THREE.MathUtils.damp(this.suspRoll, targetRoll, 11, dt);
      this.bladeRecoil = THREE.MathUtils.damp(this.bladeRecoil, 0, 14, dt);
      this.steerVisual = THREE.MathUtils.damp(this.steerVisual, steerInput * 0.38, 14, dt);

      this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
      this.truckRig.root.rotation.y = this.heading + this.driftAngle;
      this.truckRig.bodyGroup.rotation.x = this.suspPitch;
      this.truckRig.bodyGroup.rotation.z = this.suspRoll;
      this.truckRig.bladeGroup.position.z = -1.78 + this.bladeRecoil;
      this.truckRig.bladeGroup.position.y = 0.42 + snowContact * 0.04 * Math.sin(this.totalTimeSec * 40);

      this.wheelSpin -= this.forwardSpeed * dt * 2.1;
      for (const w of this.truckRig.wheels) {
        w.rotation.x = this.wheelSpin;
      }
      for (const p of this.truckRig.frontSteerPivots) {
        p.rotation.y = this.steerVisual;
      }

      this.beaconAngle += dt * 7.5;
      this.truckRig.beaconMat.emissiveIntensity = 1.0 + Math.sin(this.beaconAngle) * 0.8;
      this.truckRig.beaconLight.intensity = 0.5 + Math.sin(this.beaconAngle) * 0.4;
      this.truckRig.turboGlowMat.emissiveIntensity = isBoosting ? 2.4 : 0.15;
    }

    // Update continuous synth foley & speedKmh-driven vroom engine sound
    this.audio.updateContinuous(
      true,
      this.speedKmh,
      snowContact,
      isDrifting,
      isBoosting,
      throttle !== 0,
    );
  }

  private registerSnowCleared(amount: number): void {
    this.comboTimer = this.comboMaxTime;
    this.comboProgress += amount;

    const prevMult = this.comboMultiplier;
    const targetMult =
      this.comboProgress > 42
        ? 8
        : this.comboProgress > 28
          ? 6
          : this.comboProgress > 18
            ? 4
            : this.comboProgress > 9
              ? 3
              : this.comboProgress > 3.2
                ? 2
                : 1;

    if (targetMult > prevMult) {
      this.comboMultiplier = targetMult;
      this.audio.playComboChime(targetMult);
      this.addCallout(this.truckX, 2.5, this.truckZ, `x${targetMult} COMBO!`, '#f59e0b');
    }

    const pts = Math.round(amount * 14 * this.comboMultiplier);
    this.shiftScore += pts;
    this.shiftEarnings += amount * (0.65 + this.comboMultiplier * 0.18);
  }

  private stepComboTimer(dt: number): void {
    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) {
        this.comboMultiplier = 1;
        this.comboProgress = 0;
      }
    }
  }

  private finishStage(clearedPct: number): void {
    this.stageFinished = true;
    this.speedKmh = 0;
    this.audio.updateContinuous(false, 0, 0, false, false, false);
    this.audio.playStageComplete();

    const baseEarnings = this.currentStage.rewardBonus + Math.floor(this.shiftEarnings);
    const comboBonus = Math.floor(this.shiftScore * 0.03);
    const timeSaved = Math.max(0, this.currentStage.parTimeSec - this.elapsedSec);
    const timeBonus = Math.round(timeSaved * 1.8);
    const totalEarned = baseEarnings + comboBonus + timeBonus;

    let stars = 1;
    if (this.elapsedSec <= this.currentStage.parTimeSec * 1.25) stars = 2;
    if (this.elapsedSec <= this.currentStage.parTimeSec && this.shiftScore >= 1800) stars = 3;

    this.emitHudSnapshot();

    this.callbacks.onStageComplete({
      stageId: this.currentStage.id,
      stageIndex: this.currentStage.index,
      stageName: this.currentStage.name,
      clearedPct: Math.round(clearedPct),
      elapsedSec: Math.round(this.elapsedSec),
      shiftScore: this.shiftScore,
      baseEarnings,
      comboBonus,
      timeBonus,
      totalEarned,
      stars,
      isFinalStage: this.currentStage.index === STAGES.length - 1,
      isCustom: this.currentStage.id.startsWith('custom-'),
    });
  }

  private updateAtmosphereAndLighting(): void {
    // timeOfDay: 0.0 = midnight, 0.25 = dawn, 0.50 = noon, 0.75 = dusk
    const t = this.timeOfDay;
    const sunAngle = (t - 0.25) * Math.PI * 2;
    const dayElevation = Math.sin(sunAngle); // -1 at midnight, +1 at noon
    const daylight = THREE.MathUtils.clamp((dayElevation + 0.22) / 1.22, 0, 1);

    // Sun position arc
    this.sunLight.position.set(
      Math.cos(sunAngle) * 34,
      Math.max(8, dayElevation * 34 + 12),
      18,
    );

    // Smooth color blending across Dawn -> Noon -> Dusk -> Night
    if (t < 0.25) {
      const k = t / 0.25;
      _skyColor.copy(NIGHT_SKY).lerp(DAWN_SKY, Math.pow(k, 1.5));
      _sunColor.copy(NIGHT_SUN).lerp(DAWN_SUN, k);
    } else if (t < 0.5) {
      const k = (t - 0.25) / 0.25;
      _skyColor.copy(DAWN_SKY).lerp(NOON_SKY, k);
      _sunColor.copy(DAWN_SUN).lerp(NOON_SUN, k);
    } else if (t < 0.75) {
      const k = (t - 0.5) / 0.25;
      _skyColor.copy(NOON_SKY).lerp(DUSK_SKY, k);
      _sunColor.copy(NOON_SUN).lerp(DUSK_SUN, k);
    } else {
      const k = (t - 0.75) / 0.25;
      _skyColor.copy(DUSK_SKY).lerp(NIGHT_SKY, Math.pow(k, 0.85));
      _sunColor.copy(DUSK_SUN).lerp(NIGHT_SUN, k);
    }

    this.scene.background = _skyColor;
    this.fog.color.copy(_skyColor);
    this.fog.density = 0.0075 + (1 - daylight) * 0.0035;

    this.sunLight.color.copy(_sunColor);
    this.sunLight.intensity = 0.42 + daylight * 1.25;

    _hemiSkyColor.copy(_skyColor).lerp(NOON_SKY, 0.25);
    _hemiGroundColor.setHex(0x28364f).lerp(new THREE.Color(0x7c90ad), daylight);
    this.hemiLight.color.copy(_hemiSkyColor);
    this.hemiLight.groundColor.copy(_hemiGroundColor);
    this.hemiLight.intensity = 0.48 + daylight * 0.48;

    // Nightfall warmth (cabins, streetlamps, plow headlights)
    const nightFactor = THREE.MathUtils.clamp(1 - daylight * 1.18, 0, 1);

    if (this.villageProps) {
      for (const m of this.villageProps.windowMaterials) {
        m.emissiveIntensity = 0.25 + nightFactor * 1.45;
      }
      for (const m of this.villageProps.lampGlassMaterials) {
        m.emissiveIntensity = 0.2 + nightFactor * 1.75;
      }
      for (const pt of this.villageProps.lampLights) {
        pt.intensity = nightFactor * 3.8;
      }
    }

    if (this.truckRig) {
      const beamStrength = (0.15 + nightFactor * 0.85) * this.stats.lampIntensity;
      this.truckRig.headlightLeft.intensity = nightFactor * 6.5 * this.stats.lampIntensity;
      this.truckRig.headlightRight.intensity = nightFactor * 6.5 * this.stats.lampIntensity;
      (this.truckRig.beamMeshLeft.material as THREE.MeshBasicMaterial).opacity =
        nightFactor * Math.min(0.24, 0.08 * beamStrength);
      (this.truckRig.beamMeshRight.material as THREE.MeshBasicMaterial).opacity =
        nightFactor * Math.min(0.24, 0.08 * beamStrength);
    }

    // Dynamic snowfall intensity swells during dusk/night squalls
    this.snowfallIntensity = THREE.MathUtils.clamp(
      this.currentStage.baseSnowfall + nightFactor * 0.34 + Math.sin(this.totalTimeSec * 0.18) * 0.1,
      0.2,
      1.0,
    );
  }

  private stepCamera(dt: number): void {
    let desiredX = this.truckX;
    let desiredZ = this.truckZ;
    let desiredFrustum = 24;

    if (this.screen === 'title') {
      // Slow atmospheric diorama pan over the snow-covered village
      desiredX = Math.sin(this.totalTimeSec * 0.14) * 7.5;
      desiredZ = Math.cos(this.totalTimeSec * 0.14) * 7.5;
      desiredFrustum = 27;
    } else if (this.screen === 'garage') {
      // Frame the plow rig cleanly while keeping viewport calm behind modal
      desiredX = this.truckX;
      desiredZ = this.truckZ;
      desiredFrustum = 12.5;
    } else {
      // Lead camera slightly in front of high-speed truck motion
      desiredX = this.truckX + this.vx * 0.25;
      desiredZ = this.truckZ + this.vz * 0.25;
      desiredFrustum = 23.5 + (Math.abs(this.forwardSpeed) / 24) * 2.8;
    }

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, desiredX, 6.5, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, desiredZ, 6.5, dt);
    const prevFrustum = this.camFrustum;
    this.camFrustum = THREE.MathUtils.damp(this.camFrustum, desiredFrustum, 5.0, dt);

    if (Math.abs(this.camFrustum - prevFrustum) > 0.01) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.updateCameraProjection(width, height);
    }

    // Camera Shake decay
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    } else {
      this.shakeIntensity = 0;
    }

    // Classic elevated isometric angle
    this.camera.position.set(
      this.camTargetX + 26 + shakeX,
      24 + shakeY,
      this.camTargetZ + 26,
    );
    this.camera.lookAt(this.camTargetX + shakeX * 0.3, 0.5, this.camTargetZ);
  }

  private addCallout(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    color: string,
    subtext?: string,
  ): void {
    this.callouts.push({
      id: this.calloutSeq++,
      text,
      subtext,
      wx,
      wy,
      wz,
      screenX: 0,
      screenY: 0,
      color,
      age: 0,
    });
  }

  private getTimePhaseLabel(t: number): TimePhaseLabel {
    if (t >= 0.18 && t < 0.38) return 'Dawn';
    if (t >= 0.38 && t < 0.66) return 'Alpine Noon';
    if (t >= 0.66 && t < 0.84) return 'Golden Dusk';
    return 'Lantern Night';
  }

  private emitHudSnapshot(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    const projectedCallouts: FloatingCallout[] = this.callouts.map((c) => {
      _projVec.set(c.wx, c.wy, c.wz).project(this.camera);
      return {
        id: c.id,
        text: c.text,
        subtext: c.subtext,
        screenX: ((_projVec.x + 1) / 2) * width,
        screenY: ((-_projVec.y + 1) / 2) * height,
        color: c.color,
        age: c.age,
      };
    });

    const dw = this.snowField ? this.snowField.getDrivewayStats() : { cleared: 0, total: 0 };

    this.callbacks.onHudUpdate({
      stageIndex: this.currentStage.index,
      stageName: this.currentStage.name,
      stageSubtitle: this.currentStage.subtitle,
      clearedPct: this.snowField ? Math.round(this.snowField.getClearedPct()) : 0,
      targetPct: this.currentStage.targetClearPct,
      snowBucks: this.snowBucksBank + Math.floor(this.shiftEarnings),
      shiftEarnings: Math.floor(this.shiftEarnings),
      shiftScore: this.shiftScore,
      comboMultiplier: this.comboMultiplier,
      comboTimerRatio: this.comboTimer / this.comboMaxTime,
      turboMeter: this.turboMeter,
      isBoosting:
        (this.held.has('ShiftLeft') || this.held.has('ShiftRight')) && this.turboMeter > 0.03,
      isDrifting: this.held.has('Space') && Math.abs(this.forwardSpeed) > 3.2,
      speedKmh: this.speedKmh,
      timeOfDay: this.timeOfDay,
      timePhase: this.getTimePhaseLabel(this.timeOfDay),
      snowfallIntensity: this.snowfallIntensity,
      elapsedSec: Math.round(this.elapsedSec),
      drivewaysCleared: dw.cleared,
      drivewaysTotal: dw.total,
      callouts: projectedCallouts,
    });
  }

  public dispose(): void {
    this.isDisposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);

    this.audio.dispose();
    this.particles.dispose();
    this.bladeTrail.dispose();
    this.truckRig?.dispose();
    this.snowField?.dispose();
    this.villageProps?.dispose();

    this.textures.cobbleMap.dispose();
    this.textures.cobbleNormalMap.dispose();
    this.textures.snowSparkleMap.dispose();
    this.textures.snowNormalMap.dispose();
    this.textures.woodMap.dispose();
    this.textures.woodNormalMap.dispose();
    this.textures.woodRoughnessMap.dispose();
    this.textures.roofShingleMap.dispose();
    this.textures.roofShingleNormalMap.dispose();
    this.textures.roofShingleRoughnessMap.dispose();
    this.textures.barkMap.dispose();
    this.textures.barkNormalMap.dispose();
    this.textures.barkRoughnessMap.dispose();
    this.textures.pineNeedleMap.dispose();
    this.textures.pineNeedleNormalMap.dispose();
    this.textures.pineNeedleRoughnessMap.dispose();
    this.textures.rockMap.dispose();
    this.textures.rockNormalMap.dispose();
    this.textures.rockRoughnessMap.dispose();
    this.textures.contactShadowMap.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
