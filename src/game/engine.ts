import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FrostlineAudioEngine } from './audio';
import { createProceduralTextures, ProceduralTextures } from './materials';
import {
  buildAlpineVillageProps,
  buildSnowplowTruck,
  CityPedestriansSystem,
  createCityPedestrians,
  createDropoffBeacon,
  createGpsArrowRig,
  createPoliceCarRig,
  createWaitingPassengerRig,
  DropoffBeaconRig,
  GpsArrowRig,
  PoliceCarRig,
  SnowplowRig,
  VillagePropsBundle,
  WaitingPassengerMemberSpec,
  WaitingPassengerRig,
} from './models';
import { SnowParticleSystem } from './particles';
import {
  computeTruckStats,
  ComputedTruckStats,
  DEFAULT_RIG_CUSTOMIZATION,
  DEFAULT_SETTINGS,
  getPaintLivery,
  SYNTHWAVE_RADIO_TRACKS,
} from './persistence';
import { DeformableSnowField } from './snowField';
import { STAGES } from './stages';
import { BladeTrailSystem } from './trail';
import {
  ActiveTripHud,
  CameraViewMode,
  CityStop,
  FloatingCallout,
  GameScreen,
  GameSettings,
  HudSnapshot,
  MiniMapBeacon,
  PaintLiveryId,
  PassengerFareOffer,
  RigCustomization,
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

const DAWN_SKY = new THREE.Color(0xf7b298);
const NOON_SKY = new THREE.Color(0x78c7f7);
const DUSK_SKY = new THREE.Color(0x7b3f7e);
const NIGHT_SKY = new THREE.Color(0x0a132b);

const DAWN_SUN = new THREE.Color(0xffbd7a);
const NOON_SUN = new THREE.Color(0xfff7e6);
const DUSK_SUN = new THREE.Color(0xff8468);
const NIGHT_SUN = new THREE.Color(0x38bdf8);

const CAMERA_VIEW_ORDER: CameraViewMode[] = [
  'normal',
  'inside',
  'chase',
  'side',
  'topdown',
];

const PASSENGER_PROFILES = [
  { name: 'Mateo', outfitHex: '#2dd4bf', skinHex: 0xe6b89c, hairHex: 0x1c1410, vibeNote: 'Ocean Rush · Big Tip' },
  { name: 'Camila', outfitHex: '#f472b6', skinHex: 0xd99b78, hairHex: 0x2b1810, vibeNote: 'VIP Club Express' },
  { name: 'Dante', outfitHex: '#fbbf24', skinHex: 0x8d5524, hairHex: 0x111111, vibeNote: 'Late Marina Boat' },
  { name: 'Lucia', outfitHex: '#38bdf8', skinHex: 0xf1c29b, hairHex: 0x5a3821, vibeNote: 'Beachfront Crew' },
  { name: 'Rico', outfitHex: '#a78bfa', skinHex: 0xc68642, hairHex: 0x181412, vibeNote: 'Neon Showtime' },
  { name: 'Elena', outfitHex: '#fb7185', skinHex: 0xf3cfb6, hairHex: 0x7c3f1c, vibeNote: 'Sunset Rooftop' },
  { name: 'Sofia', outfitHex: '#34d399', skinHex: 0xdba988, hairHex: 0x241712, vibeNote: 'Art Deco Tour' },
  { name: 'Marco', outfitHex: '#fb923c', skinHex: 0xa66e46, hairHex: 0x141210, vibeNote: 'Boardwalk Express' },
];

interface WaitingPassengerInstance {
  id: string;
  passengerName: string;
  passengerCount: number;
  passengerNames: string[];
  groupColors: string[];
  outfitHex: string;
  vibeNote: string;
  pickupStop: CityStop;
  destStop: CityStop;
  distanceMeters: number;
  baseFare: number;
  rig: WaitingPassengerRig;
}

interface ActiveTripState {
  passengerName: string;
  passengerCount: number;
  passengerNames: string[];
  groupColors: string[];
  outfitHex: string;
  pickupStop: CityStop;
  destStop: CityStop;
  baseFare: number;
  tipBonus: number;
  vipSatisfactionPct: number;
  distanceMeters: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onStageComplete: (result: StageResult) => void;
  onPauseRequested: () => void;
  onMuteToggled: (muted: boolean) => void;
  onStartRequested: () => void;
  onCameraViewChanged?: (view: CameraViewMode) => void;
  onRadioChanged?: (enabled: boolean, trackIndex: number) => void;
  onLevelTimeExpired?: () => void;
  onApprehended?: () => void;
}

export class FrostlineEngine {
  private readonly container: HTMLElement;
  private readonly callbacks: EngineCallbacks;
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene: THREE.Scene;
  private readonly orthoCamera: THREE.OrthographicCamera;
  private readonly perspCamera: THREE.PerspectiveCamera;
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
  private rigCustomization: RigCustomization = { ...DEFAULT_RIG_CUSTOMIZATION };
  private stats: ComputedTruckStats;
  private selectedPaint: PaintLiveryId = 'hearth-gold';
  private settings: GameSettings = { ...DEFAULT_SETTINGS };
  private truckRig: SnowplowRig | null = null;
  private snowField: DeformableSnowField | null = null;
  private villageProps: VillagePropsBundle | null = null;
  private cityPedestrians: CityPedestriansSystem | null = null;
  private policeCarRig: PoliceCarRig | null = null;
  private readonly auroraGeo: THREE.PlaneGeometry;
  private readonly auroraMat: THREE.ShaderMaterial;
  private readonly auroraMesh: THREE.Mesh;
  private contextLost = false;

  // Taxi Dispatch & Passenger 3D State
  private waitingPassengers: WaitingPassengerInstance[] = [];
  private nearbyPassenger: WaitingPassengerInstance | null = null;
  private activeTrip: ActiveTripState | null = null;
  private faresCompleted = 0;
  private vipRatingSum = 0;
  private passengerSeq = 1;
  private readonly dropoffBeacon: DropoffBeaconRig;
  private readonly gpsArrow: GpsArrowRig;

  // Garage Inspection Bay State
  private garageTurntableAngle = Math.PI * 0.85;
  private garageAutoSpin = true;
  private garageBeamFlashTimer = 0;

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
  private lastBumpAudioTime = -10;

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
  private suspHopY = 0;
  private suspHopVel = 0;
  private lastSpeedBreakerId = '';
  private lastSpeedBreakerTime = -10;
  private bladeRecoil = 0;
  private turboMeter = 1.0;
  private wheelSpin = 0;
  private beaconAngle = 0;

  // Police Pursuit State
  private readonly policeMaxChaseSec = 60;
  private policeCallPending = false;
  private policeCallDelaySec = 0;
  private policeChaseActive = false;
  private policeReturningToStation = false;
  private policeReturnTimer = 0;
  private policeElapsedChaseSec = 0;
  private policeStationPos = { x: 64, z: 64, entranceX: 64, entranceZ: 56 };
  private policeX = 0;
  private policeZ = 0;
  private policeHeading = 0;
  private policeSpeed = 0;
  private policeGraceTimer = 0;

  // Camera Damping & Multi-View Rig
  private camTargetX = 0;
  private camTargetZ = 0;
  private camFrustum = 25;
  private perspPosX = 0;
  private perspPosY = 4;
  private perspPosZ = 22;
  private perspLookX = 0;
  private perspLookY = 1;
  private perspLookZ = 10;
  private perspFov = 64;
  private chaseHeading = Math.PI;
  private snapPerspOnNextFrame = true;

  // Shift Progress, Score & Combos
  private elapsedSec = 0;
  private levelRemainingSec = STAGES[0].timeLimitSec;
  private levelWarned30 = false;
  private levelWarned10 = false;
  private shiftScore = 0;
  private shiftEarnings = 0;
  private comboMultiplier = 1;
  private comboProgress = 0;
  private comboTimer = 0;
  private readonly comboMaxTime = 4.5;
  private stageFinished = false;

  // Day-Night, Coastal Weather & Live Bus Radio DJ Banner
  private timeOfDay = 0.45;
  private snowfallIntensity = 0.25;
  private djAnnouncement: string | null = null;
  private djBannerTimer = 0;

  // Floating World-Projected Callouts
  private calloutSeq = 1;
  private callouts: (FloatingCallout & { wx: number; wy: number; wz: number })[] = [];

  // Input State
  private readonly held = new Set<string>();
  private readonly justPressed = new Set<string>();

  constructor(
    container: HTMLElement,
    initialUpgrades: UpgradeLevels,
    initialSnowBucks: number,
    initialMuted: boolean,
    callbacks: EngineCallbacks,
    initialSettings: GameSettings = DEFAULT_SETTINGS,
    initialPaint: PaintLiveryId = 'hearth-gold',
    initialCustomization: RigCustomization = DEFAULT_RIG_CUSTOMIZATION,
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.upgrades = { ...initialUpgrades };
    this.rigCustomization = { ...initialCustomization };
    this.stats = computeTruckStats(this.upgrades, this.rigCustomization);
    this.selectedPaint = initialPaint;
    this.snowBucksBank = initialSnowBucks;
    this.settings = { ...initialSettings };
    this.audio = new FrostlineAudioEngine(
      initialMuted,
      this.settings.radioEnabled,
      this.settings.radioTrackIndex,
    );
    this.audio.setEngineVroomMode(this.settings.engineVroom);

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
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.appendChild(this.renderer.domElement);

    // 3. Scene, Environment Reflections & Mega-City Fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x78c7f7);
    this.fog = new THREE.FogExp2(0x78c7f7, 0.0022);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 4. Dual Camera Rig tuned for 220x220 Mega City Horizon
    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / Math.max(1, height);
    this.orthoCamera = new THREE.OrthographicCamera(
      (-this.camFrustum * aspect) / 2,
      (this.camFrustum * aspect) / 2,
      this.camFrustum / 2,
      -this.camFrustum / 2,
      0.1,
      460,
    );
    this.orthoCamera.position.set(34, 30, 34);
    this.orthoCamera.lookAt(0, 0, 0);

    this.perspCamera = new THREE.PerspectiveCamera(64, aspect, 0.14, 680);
    this.perspCamera.position.set(0, 5, 30);
    this.perspCamera.lookAt(0, 1.5, 10);

    // 5. Balanced 3-Point Coastal Sun & Dynamic Following Shadow Rig
    this.hemiLight = new THREE.HemisphereLight(0xd8f3ff, 0x3b4d63, 0.9);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e0, 1.5);
    this.sunLight.position.set(42, 54, 32);
    this.scene.add(this.sunLight.target);
    if (!this.isSoftwareGl) {
      this.sunLight.castShadow = true;
      this.sunLight.shadow.mapSize.set(2048, 2048);
      this.sunLight.shadow.camera.left = -52;
      this.sunLight.shadow.camera.right = 52;
      this.sunLight.shadow.camera.top = 52;
      this.sunLight.shadow.camera.bottom = -52;
      this.sunLight.shadow.camera.near = 2;
      this.sunLight.shadow.camera.far = 180;
      this.sunLight.shadow.bias = -0.0005;
      this.sunLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.48);
    this.rimLight.position.set(-40, 26, -40);
    this.scene.add(this.rimLight);

    // 6. Procedural Textures, Particles, Tire Skid Trail & Transit Beacons
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.textures = createProceduralTextures(maxAniso);
    this.particles = new SnowParticleSystem();
    this.scene.add(this.particles.group);
    this.bladeTrail = new BladeTrailSystem();
    this.bladeTrail.setTrailMode(this.settings.bladeTrail);
    this.scene.add(this.bladeTrail.mesh);

    this.dropoffBeacon = createDropoffBeacon();
    this.scene.add(this.dropoffBeacon.root);
    this.gpsArrow = createGpsArrowRig();
    this.scene.add(this.gpsArrow.root);

    // 6b. Wide Metropolis Coastal Neon Sunset / Night Horizon Ribbon
    this.auroraGeo = new THREE.PlaneGeometry(170, 28, 48, 8);
    this.auroraMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0.35 },
      },
      vertexShader: `
        varying vec2 vUv;
        uniform float uTime;
        void main() {
          vUv = uv;
          vec3 pos = position;
          pos.z += sin(pos.x * 0.08 + uTime * 0.35) * 2.4;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
        }
      `,
      fragmentShader: `
        varying vec2 vUv;
        uniform float uTime;
        uniform float uIntensity;
        void main() {
          float wave = sin(vUv.x * 9.0 + uTime * 0.45) * 0.5 + 0.5;
          float edgeX = smoothstep(0.0, 0.25, vUv.x) * smoothstep(1.0, 0.75, vUv.x);
          float edgeY = smoothstep(0.0, 0.4, vUv.y) * smoothstep(1.0, 0.4, vUv.y);
          float alpha = edgeX * edgeY * uIntensity * (0.65 + wave * 0.35);
          vec3 neonPink = vec3(0.96, 0.36, 0.65);
          vec3 neonCyan = vec3(0.18, 0.85, 0.94);
          vec3 goldGlow = vec3(0.98, 0.68, 0.28);
          vec3 col = mix(neonPink, neonCyan, vUv.y);
          col = mix(col, goldGlow, smoothstep(0.65, 1.0, wave) * 0.28);
          gl_FragColor = vec4(col, alpha);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      fog: false,
    });
    this.auroraMesh = new THREE.Mesh(this.auroraGeo, this.auroraMat);
    this.auroraMesh.rotation.y = Math.PI / 4;
    this.auroraMesh.position.set(-55, 36, -55);
    this.auroraMesh.frustumCulled = false;
    this.scene.add(this.auroraMesh);

    // 7. Build Initial Stage & Cab
    this.loadStage(0, false);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.orthoCamera);
    }

    // 8. Bind Events & WebGL Context Guard
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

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
    this.syncRigCabMode();
  }

  public setSnowBucks(bucks: number): void {
    if (this.snowBucksBank !== bucks) {
      this.snowBucksBank = bucks;
      this.emitHudSnapshot();
    }
  }

  public spendShiftEarnings(amount: number): void {
    if (amount <= 0) return;
    this.shiftEarnings = Math.max(0, this.shiftEarnings - amount);
    this.emitHudSnapshot();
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

  public setTimeOfDay(timeOfDay: number): void {
    this.timeOfDay = ((timeOfDay % 1.0) + 1.0) % 1.0;
    this.emitHudSnapshot();
  }

  public inviteNearbyPassenger(): boolean {
    if (this.screen !== 'playing' || this.stageFinished || this.activeTrip) return false;
    const offer = this.nearbyPassenger;
    if (!offer) return false;

    this.audio.init();
    this.audio.playPassengerInvite();

    const tipBonus = Math.round(offer.baseFare * 0.25);
    this.activeTrip = {
      passengerName: offer.passengerName,
      passengerCount: offer.passengerCount,
      passengerNames: offer.passengerNames,
      groupColors: offer.groupColors,
      outfitHex: offer.outfitHex,
      pickupStop: offer.pickupStop,
      destStop: offer.destStop,
      baseFare: offer.baseFare,
      tipBonus,
      vipSatisfactionPct: 100,
      distanceMeters: Math.max(
        35,
        Math.round(Math.hypot(offer.destStop.x - this.truckX, offer.destStop.z - this.truckZ) * 2.8),
      ),
    };

    // Show seated passengers inside bus cabin windows
    this.truckRig?.setPassengersAboard(offer.passengerCount);

    // Live DJ Voice Radio Broadcast when picking up a fare group
    this.djAnnouncement = this.audio.playDjFareAnnouncement(
      offer.passengerName,
      offer.pickupStop.name,
      offer.destStop.name,
      offer.baseFare,
      offer.passengerCount,
    );
    this.djBannerTimer = 7.5;

    // Remove picked-up passenger rig cleanly
    this.scene.remove(offer.rig.root);
    offer.rig.dispose();
    this.waitingPassengers = this.waitingPassengers.filter((p) => p.id !== offer.id);
    this.nearbyPassenger = null;

    this.dropoffBeacon.root.position.set(offer.destStop.x, 0, offer.destStop.z);
    this.dropoffBeacon.root.visible = true;
    this.gpsArrow.root.visible = true;

    this.addCallout(
      this.truckX,
      3.5,
      this.truckZ,
      `${offer.passengerCount} RIDERS BOARDED BUS!`,
      '#2dd4bf',
      `${offer.passengerName} → ${offer.destStop.name}`,
    );
    this.emitHudSnapshot();
    return true;
  }

  public toggleRadio(): boolean {
    this.audio.init();
    const nextEnabled = !this.settings.radioEnabled;
    this.settings = { ...this.settings, radioEnabled: nextEnabled };
    this.audio.setRadioEnabled(nextEnabled);
    this.callbacks.onRadioChanged?.(nextEnabled, this.settings.radioTrackIndex);
    this.emitHudSnapshot();
    return nextEnabled;
  }

  public cycleRadioTrack(delta = 1): number {
    this.audio.init();
    const len = SYNTHWAVE_RADIO_TRACKS.length;
    const nextIdx = (((this.settings.radioTrackIndex + delta) % len) + len) % len;
    this.settings = { ...this.settings, radioTrackIndex: nextIdx, radioEnabled: true };
    this.audio.setRadioEnabled(true);
    this.audio.setRadioTrack(nextIdx, true);
    this.callbacks.onRadioChanged?.(true, nextIdx);
    this.emitHudSnapshot();
    return nextIdx;
  }

  public setRadioTrack(index: number): void {
    this.audio.init();
    const len = SYNTHWAVE_RADIO_TRACKS.length;
    const nextIdx = (((Math.floor(index)) % len) + len) % len;
    this.settings = { ...this.settings, radioTrackIndex: nextIdx, radioEnabled: true };
    this.audio.setRadioEnabled(true);
    this.audio.setRadioTrack(nextIdx, true);
    this.callbacks.onRadioChanged?.(true, nextIdx);
    this.emitHudSnapshot();
  }

  public honkHorn(): void {
    this.audio.init();
    this.audio.playAirHorn();
    if (this.screen === 'playing' && !this.activeTrip && this.nearbyPassenger) {
      this.inviteNearbyPassenger();
    }
  }

  private clearWaitingPassengers(): void {
    for (const p of this.waitingPassengers) {
      this.scene.remove(p.rig.root);
      p.rig.dispose();
    }
    this.waitingPassengers = [];
    this.nearbyPassenger = null;
  }

  private spawnWaitingPassengers(): void {
    const stops = this.currentStage.stops;
    if (!stops || stops.length < 2) return;

    const remainingFares = Math.max(0, this.currentStage.requiredFares - this.faresCompleted);
    const desiredCount = Math.min(3, remainingFares);
    if (desiredCount <= 0) return;

    const usedPickupIds = new Set(this.waitingPassengers.map((p) => p.pickupStop.id));
    let guard = 0;

    while (this.waitingPassengers.length < desiredCount && guard < 24) {
      guard++;
      const available = stops.filter(
        (s) => !usedPickupIds.has(s.id) && Math.hypot(s.x - this.truckX, s.z - this.truckZ) > 3.5,
      );
      const pool = available.length > 0 ? available : stops.filter((s) => !usedPickupIds.has(s.id));
      if (pool.length === 0) break;

      const pickupStop = pool[Math.floor(Math.random() * pool.length)];
      const destCandidates = stops.filter((s) => s.id !== pickupStop.id);
      if (destCandidates.length === 0) break;

      // Prefer farther destination for exciting drive
      destCandidates.sort(
        (a, b) =>
          Math.hypot(b.x - pickupStop.x, b.z - pickupStop.z) -
          Math.hypot(a.x - pickupStop.x, a.z - pickupStop.z),
      );
      const pickPool = destCandidates.slice(0, Math.min(3, destCandidates.length));
      const destStop = pickPool[Math.floor(Math.random() * pickPool.length)];

      const groupCount = 2 + ((this.passengerSeq + guard) % 3); // 2 to 4 passengers at a time
      const members: WaitingPassengerMemberSpec[] = [];
      const memberNames: string[] = [];
      const groupColors: string[] = [];
      let vibeNote = PASSENGER_PROFILES[0].vibeNote;

      for (let mIdx = 0; mIdx < groupCount; mIdx++) {
        const profile =
          PASSENGER_PROFILES[(this.passengerSeq + guard * 3 + mIdx) % PASSENGER_PROFILES.length];
        if (mIdx === 0) vibeNote = profile.vibeNote;
        memberNames.push(profile.name);
        groupColors.push(profile.outfitHex);
        members.push({
          outfitHex: profile.outfitHex,
          skinHex: profile.skinHex,
          hairHex: profile.hairHex,
          scale: 0.94 + ((mIdx + guard) % 4) * 0.045,
          hasBackpack: (mIdx + guard) % 2 === 0,
          hasSuitcase: mIdx === 0 || (mIdx + guard) % 3 === 1,
        });
      }

      const groupLabel =
        memberNames.length === 2
          ? `${memberNames[0]} & ${memberNames[1]}`
          : `${memberNames.slice(0, -1).join(', ')} & ${memberNames[memberNames.length - 1]}`;

      const worldDist = Math.hypot(destStop.x - pickupStop.x, destStop.z - pickupStop.z);
      const distanceMeters = Math.max(85, Math.round(worldDist * 2.8));
      const groupBonus = 1 + (groupCount - 1) * 0.14;
      const baseFare = Math.round(
        (28 + distanceMeters * 0.24 + this.currentStage.index * 3.0) *
          this.stats.fareMultiplier *
          groupBonus *
          (0.9 + this.currentStage.snowDepthMultiplier * 0.18),
      );

      const rig = createWaitingPassengerRig(members);
      rig.root.position.set(pickupStop.x, 0, pickupStop.z);
      rig.root.rotation.y = pickupStop.faceAngle;
      this.scene.add(rig.root);

      usedPickupIds.add(pickupStop.id);
      this.waitingPassengers.push({
        id: `pax-${this.passengerSeq++}`,
        passengerName: groupLabel,
        passengerCount: groupCount,
        passengerNames: memberNames,
        groupColors,
        outfitHex: groupColors[0],
        vibeNote,
        pickupStop,
        destStop,
        distanceMeters,
        baseFare,
        rig,
      });
    }
  }

  public applySettings(newSettings: GameSettings): void {
    const viewChanged = this.settings.cameraView !== newSettings.cameraView;
    this.settings = { ...newSettings };
    this.audio.setEngineVroomMode(this.settings.engineVroom);
    this.audio.setRadioEnabled(this.settings.radioEnabled);
    this.audio.setRadioTrack(this.settings.radioTrackIndex, false);
    this.bladeTrail.setTrailMode(this.settings.bladeTrail);
    if (!this.settings.showCallouts) {
      this.callouts = [];
    }
    if (viewChanged) {
      this.snapPerspOnNextFrame = true;
    }
    this.syncRigCabMode();
    this.emitHudSnapshot();
  }

  public setCameraView(view: CameraViewMode): void {
    if (this.settings.cameraView === view) return;
    this.settings = { ...this.settings, cameraView: view };
    this.snapPerspOnNextFrame = true;
    this.syncRigCabMode();
    this.emitHudSnapshot();
  }

  public cycleCameraView(): CameraViewMode {
    const current = this.settings.cameraView;
    const idx = CAMERA_VIEW_ORDER.indexOf(current);
    const next = CAMERA_VIEW_ORDER[(Math.max(0, idx) + 1) % CAMERA_VIEW_ORDER.length];
    this.setCameraView(next);
    return next;
  }

  private isInsideViewActive(): boolean {
    return (
      this.settings.cameraView === 'inside' &&
      (this.screen === 'playing' || this.screen === 'paused')
    );
  }

  private syncRigCabMode(): void {
    this.truckRig?.setInsideCabMode(this.isInsideViewActive());
  }

  private getActiveCamera(): THREE.Camera {
    if (this.screen === 'title' || this.screen === 'garage') {
      return this.orthoCamera;
    }
    const view = this.settings.cameraView;
    return view === 'normal' || view === 'topdown' ? this.orthoCamera : this.perspCamera;
  }

  public applyUpgrades(newUpgrades: UpgradeLevels): void {
    this.upgrades = { ...newUpgrades };
    this.stats = computeTruckStats(this.upgrades, this.rigCustomization);
    this.rebuildTruckRig();
    this.audio.playUpgradePurchase();
  }

  public setRigCustomization(next: RigCustomization, playConfirmSound = true): void {
    this.rigCustomization = { ...next };
    this.stats = computeTruckStats(this.upgrades, this.rigCustomization);
    this.rebuildTruckRig();
    if (playConfirmSound) {
      this.audio.playUpgradePurchase();
    }
  }

  public setPaintLivery(paintId: PaintLiveryId, playConfirmSound = false): void {
    if (this.selectedPaint === paintId) return;
    this.selectedPaint = paintId;
    this.rebuildTruckRig();
    if (playConfirmSound) {
      this.audio.playUpgradePurchase();
    }
  }

  public rotateGarageTurntable(deltaRad: number): void {
    this.garageAutoSpin = false;
    this.garageTurntableAngle += deltaRad;
  }

  public setGarageAutoSpin(enabled: boolean): void {
    this.garageAutoSpin = enabled;
  }

  public triggerGarageHornAndBeamTest(): void {
    this.audio.init();
    this.audio.playAirHorn();
    this.garageBeamFlashTimer = 1.4;
  }

  public triggerGarageEngineRev(): void {
    this.audio.init();
    this.audio.playEngineRevPreview();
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

    if (this.snowField) {
      this.scene.remove(this.snowField.group);
      this.snowField.dispose();
    }
    if (this.villageProps) {
      this.scene.remove(this.villageProps.group);
      this.villageProps.dispose();
    }
    if (this.cityPedestrians) {
      this.scene.remove(this.cityPedestrians.group);
      this.cityPedestrians.dispose();
    }
    if (this.policeCarRig) {
      this.scene.remove(this.policeCarRig.root);
      this.policeCarRig.dispose();
      this.policeCarRig = null;
    }
    this.clearWaitingPassengers();
    this.activeTrip = null;
    this.dropoffBeacon.root.visible = false;
    this.gpsArrow.root.visible = false;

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

    this.cityPedestrians = createCityPedestrians(
      this.currentStage.index,
      this.currentStage.roads,
      this.villageProps.colliders,
      this.currentStage.spawn.x,
      this.currentStage.spawn.z,
    );
    this.scene.add(this.cityPedestrians.group);

    this.policeCarRig = createPoliceCarRig(!this.isSoftwareGl, this.isSoftwareGl);
    this.policeCarRig.root.visible = false;
    this.scene.add(this.policeCarRig.root);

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
    this.suspPitch = 0;
    this.suspRoll = 0;
    this.suspHopY = 0;
    this.suspHopVel = 0;
    this.lastSpeedBreakerId = '';
    this.lastSpeedBreakerTime = -10;
    this.policeStationPos = { ...this.villageProps.policeStation };
    this.policeCallPending = false;
    this.policeCallDelaySec = 0;
    this.policeChaseActive = false;
    this.policeReturningToStation = false;
    this.policeReturnTimer = 0;
    this.policeElapsedChaseSec = 0;
    this.policeX = this.policeStationPos.entranceX;
    this.policeZ = this.policeStationPos.entranceZ;
    this.policeHeading = 0;
    this.policeSpeed = 0;
    this.policeGraceTimer = 0;
    this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
    this.turboMeter = 1.0;
    this.elapsedSec = 0;
    this.levelRemainingSec = this.currentStage.timeLimitSec;
    this.levelWarned30 = false;
    this.levelWarned10 = false;
    this.shiftScore = 0;
    this.shiftEarnings = 0;
    this.faresCompleted = 0;
    this.vipRatingSum = 0;
    this.comboMultiplier = 1;
    this.comboProgress = 0;
    this.comboTimer = 0;
    this.stageFinished = false;
    this.truckRig?.setPassengersAboard(0);
    this.calloutSeq = 1;
    this.callouts = [];

    this.timeOfDay = this.currentStage.startTimeOfDay;
    this.snowfallIntensity = this.currentStage.baseSnowfall;

    this.camTargetX = this.truckX;
    this.camTargetZ = this.truckZ;
    this.chaseHeading = this.heading;
    this.snapPerspOnNextFrame = true;

    this.spawnWaitingPassengers();

    if (startPlaying) {
      this.setScreen('playing');
    } else {
      this.syncRigCabMode();
    }
    this.emitHudSnapshot();
  }

  private rebuildTruckRig(): void {
    if (this.truckRig) {
      this.scene.remove(this.truckRig.root);
      this.truckRig.dispose();
    }
    this.truckRig = buildSnowplowTruck(
      this.upgrades,
      this.textures,
      !this.isSoftwareGl,
      getPaintLivery(this.selectedPaint),
      this.rigCustomization,
    );
    this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
    this.truckRig.root.rotation.y =
      this.screen === 'garage' ? this.garageTurntableAngle : this.heading;
    this.syncRigCabMode();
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
      [
        'KeyW',
        'KeyS',
        'ArrowUp',
        'ArrowDown',
        'Space',
        'ShiftLeft',
        'ShiftRight',
        'KeyE',
        'KeyF',
        'KeyH',
        'KeyR',
      ].includes(code)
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
    this.orthoCamera.left = (-this.camFrustum * aspect) / 2;
    this.orthoCamera.right = (this.camFrustum * aspect) / 2;
    this.orthoCamera.top = this.camFrustum / 2;
    this.orthoCamera.bottom = -this.camFrustum / 2;
    this.orthoCamera.updateProjectionMatrix();

    this.perspCamera.aspect = aspect;
    this.perspCamera.fov = this.perspFov;
    this.perspCamera.updateProjectionMatrix();
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.contextLost = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
  };

  private handleContextRestored = (): void => {
    this.contextLost = false;
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  };

  private scheduleNextFrame(): void {
    if (this.isDisposed || this.contextLost) return;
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
      if (this.isDisposed || this.contextLost) return;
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
    if (this.isDisposed || this.contextLost) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(rawDt, 0.05);

    this.processEdgeInputs();
    this.stepSimulation(dt);
    this.renderer.render(this.scene, this.getActiveCamera());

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
    if (this.screen === 'playing' && (this.justPressed.has('KeyC') || this.justPressed.has('KeyV'))) {
      const nextView = this.cycleCameraView();
      this.callbacks.onCameraViewChanged?.(nextView);
    }
    if (this.screen === 'playing' && this.justPressed.has('KeyE' ) || this.screen === 'playing' && this.justPressed.has('KeyF')) {
      this.inviteNearbyPassenger();
    }
    if (this.screen === 'playing' && this.justPressed.has('KeyH')) {
      this.honkHorn();
    }
    if (this.screen === 'playing' && this.justPressed.has('KeyR')) {
      this.cycleRadioTrack(1);
    }
    this.justPressed.clear();
  }

  private stepSimulation(dt: number): void {
    this.totalTimeSec += dt;
    if (this.djBannerTimer > 0) {
      this.djBannerTimer = Math.max(0, this.djBannerTimer - dt);
      if (this.djBannerTimer === 0) {
        this.djAnnouncement = null;
      }
    }

    let simDt = dt;
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      simDt = dt * 0.12;
    }

    if (this.settings.autoCycleTime && (this.screen === 'playing' || this.screen === 'title')) {
      const speedMult = this.screen === 'title' ? 0.55 : 1.0;
      this.timeOfDay = (this.timeOfDay + this.currentStage.dayCycleSpeed * speedMult * dt) % 1.0;
    }
    this.updateAtmosphereAndLighting();

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      this.callouts[i].age += dt;
      this.callouts[i].wy += dt * 1.4;
      if (this.callouts[i].age > 1.45) {
        this.callouts.splice(i, 1);
      }
    }

    if (this.screen === 'playing' && !this.stageFinished) {
      this.elapsedSec += simDt;
      this.stepLevelTimer(simDt);
      if (this.screen === 'playing' && !this.stageFinished) {
        this.cityPedestrians?.update(simDt, this.totalTimeSec);
        this.stepVehicleAndPlow(simDt);
        this.stepPoliceChase(simDt);
        if (!this.stageFinished) {
          this.stepTaxiDispatch(simDt);
          this.stepComboTimer(simDt);
        }
      }
    } else {
      this.speedKmh = 0;
      this.audio.updateContinuous(false, 0, 0, false, false, false);
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      if (this.garageBeamFlashTimer > 0) {
        this.garageBeamFlashTimer = Math.max(0, this.garageBeamFlashTimer - dt);
      }
      if (this.truckRig) {
        this.beaconAngle += dt * 4.5;
        this.truckRig.beaconMat.emissiveIntensity = 0.8 + Math.sin(this.beaconAngle) * 0.45;
        this.truckRig.taxiSignMat.emissiveIntensity = 1.0 + Math.sin(this.beaconAngle) * 0.3;
        if (this.screen === 'garage') {
          if (this.garageAutoSpin) {
            this.garageTurntableAngle += dt * 0.55;
          }
          this.truckRig.root.rotation.y = this.garageTurntableAngle;
        } else {
          this.truckRig.root.rotation.y = this.heading;
        }
      }
      this.animateWaitingPassengers(dt);
      if (this.screen === 'title') {
        this.cityPedestrians?.update(dt, this.totalTimeSec);
      }
    }

    this.stepCamera(dt);
    this.particles.update(dt, this.snowfallIntensity, this.camTargetX, this.camTargetZ, this.totalTimeSec);
    if (this.screen !== 'paused') {
      this.bladeTrail.update(dt, this.totalTimeSec);
    }

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.066) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }
  }

  private animateWaitingPassengers(dt: number): void {
    for (let i = 0; i < this.waitingPassengers.length; i++) {
      const p = this.waitingPassengers[i];
      p.rig.waveArmPivots.forEach((armPivot, mIdx) => {
        armPivot.rotation.z = Math.sin(this.totalTimeSec * 6.5 + i * 1.4 + mIdx * 0.9) * 0.4;
      });
      p.rig.bodyPivots.forEach((bodyPivot, mIdx) => {
        bodyPivot.rotation.z = Math.sin(this.totalTimeSec * 2.2 + i + mIdx * 1.3) * 0.025;
      });
      p.rig.diamondMesh.rotation.y += dt * 2.4;
      p.rig.diamondMesh.position.y = 3.55 + Math.sin(this.totalTimeSec * 3.5 + i) * 0.12;
      const pulse = 1 + Math.sin(this.totalTimeSec * 4.2 + i) * 0.08;
      p.rig.ringMesh.scale.set(pulse, pulse, 1);
    }
  }

  private stepTaxiDispatch(dt: number): void {
    this.animateWaitingPassengers(dt);

    // Update bus route header sign tint (Emerald/Cyan when carrying passenger, Amber when open)
    if (this.truckRig) {
      const targetHex = this.activeTrip ? 0x2dd4bf : 0x38bdf8;
      this.truckRig.taxiSignMat.emissive.setHex(targetHex);
      this.truckRig.beaconMat.emissive.setHex(this.activeTrip ? 0x2dd4bf : 0xf59e0b);
      this.truckRig.beaconLight.color.setHex(this.activeTrip ? 0x2dd4bf : 0xffaa33);
    }

    if (!this.activeTrip) {
      this.dropoffBeacon.root.visible = false;
      this.gpsArrow.root.visible = false;

      let closest: WaitingPassengerInstance | null = null;
      let closestDist = this.stats.hailRadius;
      for (const p of this.waitingPassengers) {
        const d = Math.hypot(p.pickupStop.x - this.truckX, p.pickupStop.z - this.truckZ);
        if (d <= closestDist) {
          closestDist = d;
          closest = p;
        }
      }
      this.nearbyPassenger = closest;
    } else {
      this.nearbyPassenger = null;
      const trip = this.activeTrip;
      const distWorld = Math.hypot(trip.destStop.x - this.truckX, trip.destStop.z - this.truckZ);
      trip.distanceMeters = Math.max(0, Math.round(distWorld * 2.8));

      // Pulse dropoff beacon
      this.dropoffBeacon.root.visible = true;
      this.dropoffBeacon.root.position.set(trip.destStop.x, 0, trip.destStop.z);
      const beaconPulse = 1 + Math.sin(this.totalTimeSec * 5.0) * 0.1;
      this.dropoffBeacon.ringMesh.scale.set(beaconPulse, beaconPulse, 1);
      this.dropoffBeacon.columnMesh.rotation.y += dt * 1.4;

      // Orient 3D GPS Arrow toward destination above tall Transit Bus
      this.gpsArrow.root.visible = true;
      const dirAngle = Math.atan2(-(trip.destStop.x - this.truckX), -(trip.destStop.z - this.truckZ));
      if (this.isInsideViewActive()) {
        const fwdX = -Math.sin(this.heading);
        const fwdZ = -Math.cos(this.heading);
        this.gpsArrow.root.position.set(
          this.truckX + fwdX * 6.0,
          0.55 + Math.sin(this.totalTimeSec * 4) * 0.06,
          this.truckZ + fwdZ * 6.0,
        );
        this.gpsArrow.root.scale.setScalar(0.65);
      } else {
        this.gpsArrow.root.position.set(
          this.truckX,
          3.65 + Math.sin(this.totalTimeSec * 4) * 0.1,
          this.truckZ,
        );
        this.gpsArrow.root.scale.setScalar(1.0);
      }
      this.gpsArrow.root.rotation.y = dirAngle;

      // Complete fare when bus arrives inside the dropoff terminal zone
      if (distWorld <= 6.2 && this.speedKmh <= 38) {
        const earned = Math.max(
          15,
          Math.round(
            (trip.baseFare + trip.tipBonus * (trip.vipSatisfactionPct / 100)) *
              this.stats.fareMultiplier,
          ),
        );
        this.faresCompleted++;
        this.vipRatingSum += trip.vipSatisfactionPct;
        this.shiftEarnings += earned;

        this.comboTimer = this.comboMaxTime;
        this.comboProgress += 10;
        const nextMult = Math.min(8, 1 + this.faresCompleted);
        if (nextMult > this.comboMultiplier) {
          this.comboMultiplier = nextMult;
          this.audio.playComboChime(nextMult);
        }

        const pts = Math.round(earned * 14 * this.comboMultiplier);
        this.shiftScore += pts;
        this.audio.playFareComplete();
        this.hitstopTimer = 0.03;

        // Celebration Confetti burst
        const confettiColors = [0x34d399, 0xfbbf24, 0xf472b6, 0x38bdf8];
        for (let c = 0; c < 18; c++) {
          const ang = (c / 18) * Math.PI * 2;
          this.particles.spawnPlowSpray(
            this.truckX,
            1.4,
            this.truckZ,
            Math.cos(ang) * (2.5 + Math.random() * 2.5),
            3.5 + Math.random() * 3.0,
            Math.sin(ang) * (2.5 + Math.random() * 2.5),
            0.9,
            confettiColors[c % confettiColors.length],
            false,
          );
        }

        this.addCallout(
          this.truckX,
          2.75,
          this.truckZ,
          `+$${earned} GROUP DELIVERED!`,
          '#34d399',
          `${trip.passengerCount} Riders (${trip.passengerName}) · ${Math.round(trip.vipSatisfactionPct)}% VIP`,
        );

        this.activeTrip = null;
        this.truckRig?.setPassengersAboard(0);
        this.dropoffBeacon.root.visible = false;
        this.gpsArrow.root.visible = false;

        if (this.faresCompleted >= this.currentStage.requiredFares && !this.stageFinished) {
          const avgVip = this.vipRatingSum / Math.max(1, this.faresCompleted);
          this.finishStage(avgVip);
        } else {
          this.spawnWaitingPassengers();
        }
      }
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

    const fwdX = -Math.sin(this.heading);
    const fwdZ = -Math.cos(this.heading);
    const rightX = Math.cos(this.heading);
    const rightZ = -Math.sin(this.heading);

    const roadCond = this.snowField
      ? this.snowField.sampleRoadConditionAt(this.truckX, this.truckZ)
      : { isRoad: true, onWetSlick: false };
    const surfaceSpeedFactor = roadCond.isRoad ? 1.0 : 0.88;
    const isDrifting = wantsDrift && Math.abs(this.forwardSpeed) > 3.2 && Math.abs(steerInput) > 0;

    if (isDrifting) {
      this.driftChargeSec += dt;
    } else {
      if (this.driftChargeSec >= 0.45) {
        this.driftBoostTimer = 0.78;
        this.turboMeter = Math.min(1.0, this.turboMeter + 0.25);
        this.audio.playDriftBurst();
        this.addCallout(this.truckX, 2.4, this.truckZ, 'DRIFT TURBO!', '#38bdf8');
      }
      this.driftChargeSec = 0;
    }

    const boostMult = isBoosting ? this.stats.turboSpeedMult : 1.0;
    const boostAccelMult = isBoosting ? 1 + (boostMult - 1) * 0.45 : 1.0;
    const effectiveMaxSpeed = this.stats.maxSpeed * boostMult * surfaceSpeedFactor;

    let vForwardPre = this.vx * fwdX + this.vz * fwdZ;
    const isActiveBraking =
      (throttle < 0 && vForwardPre > 0.6) || (throttle > 0 && vForwardPre < -0.6);
    const speedNorm = Math.min(1, Math.abs(vForwardPre) / Math.max(1, effectiveMaxSpeed));
    // Smooth diesel torque taper as bus climbs toward cruising speed; crisp brake force when stopping
    const torqueCurve = isActiveBraking ? 1.55 : 1.05 - speedNorm * 0.34;

    const accelForce =
      throttle > 0
        ? this.stats.accel * boostAccelMult * torqueCurve
        : throttle < 0
          ? this.stats.accel * (isActiveBraking ? 1.55 : 0.68)
          : 0;

    this.vx += fwdX * throttle * accelForce * dt;
    this.vz += fwdZ * throttle * accelForce * dt;

    let vForward = this.vx * fwdX + this.vz * fwdZ;
    let vSide = this.vx * rightX + this.vz * rightZ;

    const speedMag = Math.hypot(this.vx, this.vz);
    const speedFactor = THREE.MathUtils.clamp((speedMag - 3.2) / 6.0, 0, 1);
    const reverseSign = vForward >= -0.3 ? 1 : -1;
    const driftTurnMult = isDrifting ? 1.35 : 1.0;
    const steerScale =
      this.settings.steering === 'relaxed'
        ? 0.78
        : this.settings.steering === 'sharp'
          ? 1.28
          : 1.0;
    this.heading +=
      steerInput * this.stats.turnSpeed * steerScale * driftTurnMult * speedFactor * reverseSign * dt;

    const newFwdX = -Math.sin(this.heading);
    const newFwdZ = -Math.cos(this.heading);
    const newRightX = Math.cos(this.heading);
    const newRightZ = -Math.sin(this.heading);

    const wetFactor = roadCond.onWetSlick ? 0.46 : 1.0;
    const lateralGrip = (isDrifting ? this.stats.grip * 0.34 : this.stats.grip) * wetFactor;
    vSide = THREE.MathUtils.damp(vSide, 0, lateralGrip, dt);

    const rollingDrag = throttle === 0 ? 2.9 : 0.56;
    vForward = THREE.MathUtils.damp(vForward, 0, rollingDrag, dt);
    vForward = THREE.MathUtils.clamp(vForward, -this.stats.maxSpeed * 0.55, effectiveMaxSpeed);

    this.vx = newFwdX * vForward + newRightX * vSide;
    this.vz = newFwdZ * vForward + newRightZ * vSide;
    this.forwardSpeed = vForward;
    this.speedKmh = Math.round(Math.abs(this.forwardSpeed) * 3.2);

    this.truckX += this.vx * dt;
    this.truckZ += this.vz * dt;

    // Mega-City Island Seawall Perimeter Clamp (-104.5 .. +104.5)
    const bound = 104.5;
    let seawallHitSpeed = 0;
    if (this.truckX < -bound) {
      this.truckX = -bound;
      seawallHitSpeed = Math.max(seawallHitSpeed, Math.abs(this.vx));
      this.vx = Math.max(0, this.vx);
    } else if (this.truckX > bound) {
      this.truckX = bound;
      seawallHitSpeed = Math.max(seawallHitSpeed, Math.abs(this.vx));
      this.vx = Math.min(0, this.vx);
    }
    if (this.truckZ < -bound) {
      this.truckZ = -bound;
      seawallHitSpeed = Math.max(seawallHitSpeed, Math.abs(this.vz));
      this.vz = Math.max(0, this.vz);
    } else if (this.truckZ > bound) {
      this.truckZ = bound;
      seawallHitSpeed = Math.max(seawallHitSpeed, Math.abs(this.vz));
      this.vz = Math.min(0, this.vz);
    }

    if (seawallHitSpeed > 5.2 && this.totalTimeSec - this.lastBumpAudioTime > 0.5) {
      this.lastBumpAudioTime = this.totalTimeSec;
      this.shakeIntensity = 0.28;
      this.audio.playCabBump();
      const wallPenalty = Math.min(140, Math.max(60, Math.round(seawallHitSpeed * 8)));
      this.shiftScore -= wallPenalty;
      this.comboMultiplier = 1;
      this.comboProgress = 0;
      this.comboTimer = 0;
      if (this.activeTrip) {
        const comfortLoss = Math.max(4, Math.round(10 * (1 - this.stats.bumpResistance)));
        this.activeTrip.vipSatisfactionPct = Math.max(
          25,
          this.activeTrip.vipSatisfactionPct - comfortLoss,
        );
      }
      this.addCallout(
        this.truckX,
        3.1,
        this.truckZ,
        `-${wallPenalty} PTS · SEAWALL HIT!`,
        '#fb7185',
        'Watch the boardwalk rail!',
      );
    }

    // Collisions against Skyscrapers, Art Deco Hotels, Traffic Signals, Palms & Streetlamps
    if (this.villageProps) {
      const cabRadius = 1.85;
      for (const col of this.villageProps.colliders) {
        const dx = this.truckX - col.x;
        const dz = this.truckZ - col.z;
        const minD = cabRadius + col.radius;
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
            this.vx -= nx * vn * 1.18;
            this.vz -= nz * vn * 1.18;

            if (Math.abs(vn) > 3.2 && this.totalTimeSec - this.lastBumpAudioTime > 0.45) {
              this.lastBumpAudioTime = this.totalTimeSec;
              this.shakeIntensity = 0.34;
              this.bladeRecoil = 0.14;
              this.audio.playCabBump();

              const crashPenalty = Math.min(200, Math.max(75, Math.round(Math.abs(vn) * 14)));
              this.shiftScore -= crashPenalty;
              this.comboMultiplier = 1;
              this.comboProgress = 0;
              this.comboTimer = 0;

              let subtext = 'Obstacle Impact · Streak Lost';
              if (this.activeTrip) {
                const comfortLoss = Math.max(4, Math.round(14 * (1 - this.stats.bumpResistance)));
                this.activeTrip.vipSatisfactionPct = Math.max(
                  25,
                  this.activeTrip.vipSatisfactionPct - comfortLoss,
                );
                subtext = `-${comfortLoss}% Rider Comfort · Streak Lost`;
              }
              this.addCallout(
                this.truckX,
                3.25,
                this.truckZ,
                `-${crashPenalty} PTS · CRASH!`,
                '#fb7185',
                subtext,
              );
            }
          }
        }
      }
    }

    // Pedestrian Collision Check (hitting someone gives heavy minus points!)
    const currentSpeedMag = Math.hypot(this.vx, this.vz);
    if (this.cityPedestrians && currentSpeedMag > 1.8) {
      const noseX = this.truckX + newFwdX * 2.15;
      const noseZ = this.truckZ + newFwdZ * 2.15;
      const rearX = this.truckX - newFwdX * 1.9;
      const rearZ = this.truckZ - newFwdZ * 1.9;
      const agents = this.cityPedestrians.agents;

      for (let i = 0; i < agents.length; i++) {
        const ped = agents[i];
        if (ped.knockedTimer > 0 || ped.callingTimer > 0) continue;
        const hitCenter = Math.hypot(ped.x - this.truckX, ped.z - this.truckZ) < 1.95;
        const hitNose = Math.hypot(ped.x - noseX, ped.z - noseZ) < 1.75;
        const hitRear = Math.hypot(ped.x - rearX, ped.z - rearZ) < 1.75;
        if (hitCenter || hitNose || hitRear) {
          this.cityPedestrians.hitByBus(i, this.vx, this.vz);
          this.vx *= 0.84;
          this.vz *= 0.84;
          this.shakeIntensity = 0.42;
          this.audio.playCabBump();

          const pedPenalty = 250;
          this.shiftScore -= pedPenalty;
          this.comboMultiplier = 1;
          this.comboProgress = 0;
          this.comboTimer = 0;

          if (this.activeTrip) {
            this.activeTrip.vipSatisfactionPct = Math.max(
              25,
              this.activeTrip.vipSatisfactionPct - 15,
            );
          }

          if (!this.policeChaseActive && !this.policeCallPending) {
            this.policeCallPending = true;
            this.policeCallDelaySec = 5.2;
            this.addCallout(
              ped.x,
              3.35,
              ped.z,
              `-${pedPenalty} PTS! CALLING POLICE!`,
              '#fbbf24',
              'Hurt pedestrian dialing 911 — finish fares!',
            );
          } else if (this.policeCallPending) {
            this.policeCallDelaySec = Math.max(1.0, this.policeCallDelaySec - 0.8);
            this.addCallout(
              ped.x,
              3.35,
              ped.z,
              `-${pedPenalty} PTS! HIT PEDESTRIAN!`,
              '#f43f5e',
              '911 call escalated! Police dispatching sooner!',
            );
          } else {
            this.startPoliceChase();
            this.addCallout(
              ped.x,
              3.35,
              ped.z,
              `-${pedPenalty} PTS! HIT PASSENGER!`,
              '#f43f5e',
              'Police closing in! · Streak Lost',
            );
          }
          break;
        }
      }
    }

    // Speed Breaker Sampling ('small' very small strip & 'moderate' speed hump)
    let breakerLift = 0;
    let breakerPitch = 0;
    if (this.snowField) {
      const frontSample = this.snowField.sampleSpeedBreakerAt(
        this.truckX + newFwdX * 2.15,
        this.truckZ + newFwdZ * 2.15,
      );
      const rearSample = this.snowField.sampleSpeedBreakerAt(
        this.truckX - newFwdX * 2.15,
        this.truckZ - newFwdZ * 2.15,
      );
      const activeSample = frontSample ?? rearSample;

      if (frontSample) {
        breakerLift = Math.max(breakerLift, frontSample.breaker.height * frontSample.profileRatio);
        breakerPitch += frontSample.breaker.height * frontSample.profileRatio * 0.22;
      }
      if (rearSample) {
        breakerLift = Math.max(breakerLift, rearSample.breaker.height * rearSample.profileRatio);
        breakerPitch -= rearSample.breaker.height * rearSample.profileRatio * 0.22;
      }

      if (
        activeSample &&
        currentSpeedMag > 2.2 &&
        (activeSample.breaker.id !== this.lastSpeedBreakerId ||
          this.totalTimeSec - this.lastSpeedBreakerTime > 1.25)
      ) {
        const sb = activeSample.breaker;
        this.lastSpeedBreakerId = sb.id;
        this.lastSpeedBreakerTime = this.totalTimeSec;

        if (sb.size === 'small') {
          this.suspHopVel += Math.min(2.4, 0.75 + currentSpeedMag * 0.065);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.09);
          this.vx *= 0.96;
          this.vz *= 0.96;

          if (this.speedKmh > 80) {
            const sbPenalty = 35;
            this.shiftScore -= sbPenalty;
            this.audio.playCabBump();
            this.addCallout(
              this.truckX,
              3.0,
              this.truckZ,
              `-${sbPenalty} PTS · SMALL SPEED BREAKER`,
              '#fbbf24',
              'Slow under 80 km/h over strips',
            );
          }
        } else {
          // Moderate speed breaker: heavier hop, pitch jolt & slight slowdown; minus points above 80 km/h
          this.suspHopVel += Math.min(4.6, 1.35 + currentSpeedMag * 0.14);
          this.shakeIntensity = Math.max(this.shakeIntensity, 0.24);
          this.vx *= 0.92;
          this.vz *= 0.92;

          if (this.speedKmh > 80) {
            const sbPenalty = 85;
            this.shiftScore -= sbPenalty;
            this.audio.playCabBump();
            if (this.activeTrip) {
              const comfortLoss = Math.max(3, Math.round(8 * (1 - this.stats.bumpResistance)));
              this.activeTrip.vipSatisfactionPct = Math.max(
                25,
                this.activeTrip.vipSatisfactionPct - comfortLoss,
              );
            }
            this.addCallout(
              this.truckX,
              3.15,
              this.truckZ,
              `-${sbPenalty} PTS · MODERATE SPEED BREAKER!`,
              '#fb7185',
              'Slow under 80 km/h for speed humps!',
            );
          } else {
            this.addCallout(
              this.truckX,
              2.85,
              this.truckZ,
              'SMOOTH OVER SPEED BREAKER',
              '#38bdf8',
              'Under 80 km/h · No penalty',
            );
          }
        }
      }
    }

    // Spring-damper vertical bounce from speed breakers
    this.suspHopVel -= this.suspHopY * 54 * dt;
    this.suspHopVel *= Math.exp(-8.5 * dt);
    this.suspHopY = THREE.MathUtils.clamp(this.suspHopY + this.suspHopVel * dt, -0.06, 0.42);

    // Bus Rear-Tire Drift Smoke & Twin Nitro Exhaust Sparks
    if (isDrifting && Math.random() < 0.72) {
      for (const side of [-1, 1]) {
        const wx = this.truckX - newFwdX * 2.38 + newRightX * side * 1.06;
        const wz = this.truckZ - newFwdZ * 2.38 + newRightZ * side * 1.06;
        this.particles.spawnPlowSpray(
          wx,
          0.26,
          wz,
          (Math.random() - 0.5) * 1.4,
          1.1 + Math.random() * 0.9,
          (Math.random() - 0.5) * 1.4,
          1.1,
          0xe2e8f0,
          true,
        );
      }
    }
    if (isBoosting && Math.random() < 0.85) {
      for (const side of [-1, 1]) {
        const ex = this.truckX - newFwdX * 4.1 + newRightX * side * 0.72;
        const ez = this.truckZ - newFwdZ * 4.1 + newRightZ * side * 0.72;
        this.particles.spawnPlowSpray(
          ex,
          0.42,
          ez,
          -newFwdX * (5.5 + Math.random() * 2.8) + (Math.random() - 0.5) * 1.2,
          0.9 + Math.random() * 1.2,
          -newFwdZ * (5.5 + Math.random() * 2.8) + (Math.random() - 0.5) * 1.2,
          0.55,
          Math.random() > 0.4 ? 0x38bdf8 : 0xfbbf24,
          false,
        );
      }
    }

    // Record Rear-Tire Bus Drift Marks / Neon Nitro Streaks
    if ((isDrifting || isBoosting || roadCond.onWetSlick) && Math.abs(this.forwardSpeed) > 1.8) {
      const trailX = this.truckX - newFwdX * 2.38;
      const trailZ = this.truckZ - newFwdZ * 2.38;
      const strength = isDrifting ? 0.95 : roadCond.onWetSlick ? 0.65 : 0.72;
      const glow = isBoosting ? 0.95 : (this.comboMultiplier - 1) / 8;
      this.bladeTrail.recordPoint(
        trailX,
        trailZ,
        newRightX,
        newRightZ,
        1.08,
        strength,
        glow,
      );
    } else {
      this.bladeTrail.breakChain();
    }

    // Update Procedural Transit Bus Rig Kinematics
    if (this.truckRig) {
      const targetDrift = isDrifting ? -steerInput * 0.24 : 0;
      this.driftAngle = THREE.MathUtils.damp(this.driftAngle, targetDrift, 10, dt);

      const targetPitch = -throttle * 0.036 - (isBoosting ? 0.025 : 0) + breakerPitch;
      // Outward centrifugal coach roll: swerving right (steerInput < 0) leans bus slightly left (+rotation.z),
      // swerving left (steerInput > 0) leans bus slightly right (-rotation.z)
      const speedRollRatio = Math.min(1, Math.abs(this.forwardSpeed) / 10.5);
      const lateralSlideFactor = THREE.MathUtils.clamp(vSide / 9.5, -1, 1);
      const targetRoll =
        (-steerInput * 0.72 * speedFactor + lateralSlideFactor * 0.28) * speedRollRatio * 0.072;

      this.suspPitch = THREE.MathUtils.damp(this.suspPitch, targetPitch, 10, dt);
      this.suspRoll = THREE.MathUtils.damp(this.suspRoll, targetRoll, 9.5, dt);
      this.bladeRecoil = THREE.MathUtils.damp(this.bladeRecoil, 0, 14, dt);
      this.steerVisual = THREE.MathUtils.damp(this.steerVisual, steerInput * speedFactor * 0.38, 14, dt);

      this.truckRig.root.position.set(this.truckX, 0, this.truckZ);
      this.truckRig.root.rotation.y = this.heading + this.driftAngle;
      this.truckRig.bodyGroup.position.y =
        Math.max(0, breakerLift + this.suspHopY) - Math.abs(this.suspRoll) * 0.16;
      this.truckRig.bodyGroup.rotation.x = this.suspPitch;
      this.truckRig.bodyGroup.rotation.z = this.suspRoll;
      this.truckRig.bladeGroup.position.z = -3.92 + this.bladeRecoil;

      this.wheelSpin -= this.forwardSpeed * dt * 2.1;
      for (const w of this.truckRig.wheels) {
        w.rotation.x = this.wheelSpin;
      }
      for (const p of this.truckRig.frontSteerPivots) {
        p.rotation.y = this.steerVisual;
      }
      this.truckRig.steeringWheelPivot.rotation.z = this.steerVisual * 2.1;

      // Twin Windshield Wiper Sweep when tropical mist is thick
      const wiperSwing =
        this.snowfallIntensity > 0.34
          ? (Math.sin(this.totalTimeSec * 4.2) * 0.5 + 0.5) * 0.92
          : 0.04;
      for (const wp of this.truckRig.wiperPivots) {
        wp.rotation.z = wiperSwing;
      }

      // Brake light flare when braking / reversing
      const isBraking = throttle < 0 || (wantsDrift && Math.abs(this.forwardSpeed) > 1.5);
      this.truckRig.taillightMat.emissiveIntensity = isBraking ? 2.6 : 1.15;

      this.beaconAngle += dt * 6.5;
      this.truckRig.beaconMat.emissiveIntensity = 1.0 + Math.sin(this.beaconAngle) * 0.55;
      this.truckRig.taxiSignMat.emissiveIntensity = 1.1 + Math.sin(this.beaconAngle) * 0.35;
      this.truckRig.beaconLight.intensity = 0.55 + Math.sin(this.beaconAngle) * 0.3;
      this.truckRig.turboGlowMat.emissiveIntensity = isBoosting ? 2.6 : 0.22;
    }

    const wetSpray = roadCond.onWetSlick ? 0.8 : 0.0;
    this.audio.updateContinuous(
      true,
      this.speedKmh,
      wetSpray,
      isDrifting,
      isBoosting,
      throttle !== 0,
    );
  }

  private stepLevelTimer(dt: number): void {
    if (this.levelRemainingSec <= 0 || this.stageFinished) return;
    this.levelRemainingSec = Math.max(0, this.levelRemainingSec - dt);

    if (!this.levelWarned30 && this.levelRemainingSec <= 30 && this.levelRemainingSec > 10) {
      this.levelWarned30 = true;
      this.addCallout(this.truckX, 2.7, this.truckZ, '30s LEFT!', '#fbbf24', 'Finish remaining fares');
    } else if (!this.levelWarned10 && this.levelRemainingSec <= 10 && this.levelRemainingSec > 0) {
      this.levelWarned10 = true;
      this.addCallout(this.truckX, 2.7, this.truckZ, '10s LEFT!', '#fb7185', 'Final rush!');
    }

    if (this.levelRemainingSec <= 0) {
      this.stageFinished = true;
      this.speedKmh = 0;
      this.audio.updateContinuous(false, 0, 0, false, false, false);
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      this.emitHudSnapshot();
      this.callbacks.onLevelTimeExpired?.();
    }
  }

  private startPoliceChase(): void {
    if (!this.policeCarRig) return;
    if (this.policeChaseActive) {
      // Surging pursuit speed when hitting another pedestrian mid-chase
      this.policeSpeed = Math.max(this.policeSpeed, 23);
      return;
    }

    // If cruiser was mid-return to station, resume pursuit smoothly from its current location
    if (this.policeReturningToStation && this.policeCarRig.root.visible) {
      this.policeReturningToStation = false;
      this.policeReturnTimer = 0;
      this.policeElapsedChaseSec = 0;
      this.policeGraceTimer = 1.2;
      this.policeChaseActive = true;
      return;
    }

    this.policeReturningToStation = false;
    this.policeReturnTimer = 0;

    const colliders = this.villageProps?.colliders ?? [];
    const isSpotClear = (cx: number, cz: number): boolean => {
      if (Math.abs(cx) > 98 || Math.abs(cz) > 98) return false;
      for (const col of colliders) {
        if (Math.hypot(cx - col.x, cz - col.z) < col.radius + 1.8) return false;
      }
      return true;
    };

    // Roll out of Vice PD station entrance if reasonably far from bus; otherwise spawn along a distant avenue
    let spawnX = this.policeStationPos.entranceX;
    let spawnZ = this.policeStationPos.entranceZ;
    const stationDist = Math.hypot(spawnX - this.truckX, spawnZ - this.truckZ);
    let found = stationDist >= 30 && isSpotClear(spawnX, spawnZ);

    if (!found) {
      spawnX = Math.max(-96, Math.min(96, this.truckX + Math.sin(this.heading) * 44));
      spawnZ = Math.max(-96, Math.min(96, this.truckZ + Math.cos(this.heading) * 44));

      const candidates: { x: number; z: number; dist: number }[] = [];
      for (const r of this.currentStage.roads) {
        if (r.isDriveway) continue;
        for (const t of [0.25, 0.5, 0.75]) {
          const rx = r.x1 + (r.x2 - r.x1) * t;
          const rz = r.z1 + (r.z2 - r.z1) * t;
          const d = Math.hypot(rx - this.truckX, rz - this.truckZ);
          if (d >= 40 && d <= 64 && isSpotClear(rx, rz)) {
            candidates.push({ x: rx, z: rz, dist: d });
          }
        }
      }
      if (candidates.length > 0) {
        candidates.sort((a, b) => Math.abs(a.dist - 48) - Math.abs(b.dist - 48));
        spawnX = candidates[0].x;
        spawnZ = candidates[0].z;
        found = true;
      }

      if (!found) {
        for (let a = 0; a < 12; a++) {
          const ang = this.heading + (a * Math.PI * 2) / 12;
          const tx = this.truckX + Math.sin(ang) * 44;
          const tz = this.truckZ + Math.cos(ang) * 44;
          if (isSpotClear(tx, tz)) {
            spawnX = tx;
            spawnZ = tz;
            break;
          }
        }
      }
    }

    this.policeX = spawnX;
    this.policeZ = spawnZ;
    this.policeHeading = Math.atan2(-(this.truckX - spawnX), -(this.truckZ - spawnZ));
    // Start slow and build momentum gradually
    this.policeSpeed = 6.5;
    this.policeElapsedChaseSec = 0;
    this.policeGraceTimer = 1.5;
    this.policeChaseActive = true;
    this.policeCarRig.root.position.set(this.policeX, 0.02, this.policeZ);
    this.policeCarRig.root.rotation.y = this.policeHeading;
    this.policeCarRig.root.visible = true;
  }

  private steerPoliceToward(
    goalX: number,
    goalZ: number,
    targetSpeed: number,
    accelRate: number,
    dt: number,
  ): void {
    const colliders = this.villageProps?.colliders ?? [];
    const desiredBaseHeading = Math.atan2(-(goalX - this.policeX), -(goalZ - this.policeZ));

    const isSensorClear = (testHeading: number, distLook: number): boolean => {
      const sx = this.policeX - Math.sin(testHeading) * distLook;
      const sz = this.policeZ - Math.cos(testHeading) * distLook;
      if (Math.abs(sx) > 101 || Math.abs(sz) > 101) return false;
      for (const col of colliders) {
        if (Math.hypot(sx - col.x, sz - col.z) < col.radius + 1.65) return false;
      }
      return true;
    };

    let chosenHeading = desiredBaseHeading;
    if (!isSensorClear(desiredBaseHeading, 5.2)) {
      const offsets = [0.45, -0.45, 0.9, -0.9, 1.35, -1.35];
      for (const off of offsets) {
        const testH = desiredBaseHeading + off;
        if (isSensorClear(testH, 5.2)) {
          chosenHeading = testH;
          break;
        }
      }
    }

    const angleDiff = Math.atan2(
      Math.sin(chosenHeading - this.policeHeading),
      Math.cos(chosenHeading - this.policeHeading),
    );
    this.policeHeading += THREE.MathUtils.clamp(angleDiff, -3.4 * dt, 3.4 * dt);

    const turnAdjusted = Math.abs(angleDiff) > 0.9 ? targetSpeed * 0.72 : targetSpeed;
    this.policeSpeed = THREE.MathUtils.damp(this.policeSpeed, turnAdjusted, accelRate, dt);

    const pFwdX = -Math.sin(this.policeHeading);
    const pFwdZ = -Math.cos(this.policeHeading);
    this.policeX += pFwdX * this.policeSpeed * dt;
    this.policeZ += pFwdZ * this.policeSpeed * dt;

    // Island clamp & obstacle push-out
    this.policeX = THREE.MathUtils.clamp(this.policeX, -103.5, 103.5);
    this.policeZ = THREE.MathUtils.clamp(this.policeZ, -103.5, 103.5);
    const policeRadius = 1.35;
    for (const col of colliders) {
      const dx = this.policeX - col.x;
      const dz = this.policeZ - col.z;
      const minD = policeRadius + col.radius;
      const dSq = dx * dx + dz * dz;
      if (dSq < minD * minD && dSq > 0.0001) {
        const d = Math.sqrt(dSq);
        this.policeX += (dx / d) * (minD - d);
        this.policeZ += (dz / d) * (minD - d);
      }
    }
  }

  private stepPoliceChase(dt: number): void {
    if (this.policeCallPending && !this.policeChaseActive && !this.stageFinished) {
      this.policeCallDelaySec = Math.max(0, this.policeCallDelaySec - dt);
      if (this.policeCallDelaySec <= 0) {
        this.policeCallPending = false;
        this.startPoliceChase();
        this.addCallout(
          this.truckX,
          3.4,
          this.truckZ,
          '911 DISPATCHED · POLICE INBOUND!',
          '#f43f5e',
          'Vice PD cruiser approaching slowly — evade for 60s!',
        );
      }
    }

    if (this.stageFinished || !this.policeCarRig) {
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      return;
    }

    // Returning peacefully to Vice PD station after 1-minute timeout (never bothers or busts bus)
    if (!this.policeChaseActive && this.policeReturningToStation) {
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      this.policeReturnTimer += dt;
      const destX = this.policeStationPos.entranceX;
      const destZ = this.policeStationPos.entranceZ;
      this.steerPoliceToward(destX, destZ, 16.5, 1.8, dt);

      this.policeCarRig.root.position.set(this.policeX, 0.02, this.policeZ);
      this.policeCarRig.root.rotation.y = this.policeHeading;
      this.policeCarRig.updateVisuals(this.policeSpeed * dt * 2.4, this.totalTimeSec, false);

      const distToStation = Math.hypot(destX - this.policeX, destZ - this.policeZ);
      if (distToStation < 4.5 || this.policeReturnTimer >= 24) {
        this.policeReturningToStation = false;
        this.policeReturnTimer = 0;
        this.policeCarRig.root.visible = false;
      }
      return;
    }

    if (!this.policeChaseActive) {
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      return;
    }

    this.policeElapsedChaseSec += dt;

    // After 1 minute without catching the driver, cops call off pursuit & head back to their station
    if (this.policeElapsedChaseSec >= this.policeMaxChaseSec) {
      this.policeChaseActive = false;
      this.policeReturningToStation = true;
      this.policeReturnTimer = 0;
      this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
      this.policeCarRig.updateVisuals(0, this.totalTimeSec, false);
      this.addCallout(
        this.truckX,
        3.5,
        this.truckZ,
        '1 MIN EVADED · COPS STANDING DOWN!',
        '#34d399',
        'Vice PD returning to police station — you are clear!',
      );
      return;
    }

    if (this.policeGraceTimer > 0) {
      this.policeGraceTimer = Math.max(0, this.policeGraceTimer - dt);
    }

    const targetX = this.truckX + this.vx * 0.28;
    const targetZ = this.truckZ + this.vz * 0.28;
    const distToBus = Math.hypot(this.truckX - this.policeX, this.truckZ - this.policeZ);
    // Slow initial dispatch that gradually builds pace over ~12 seconds
    const chaseRamp = Math.min(1, this.policeElapsedChaseSec / 12.0);
    const baseCruise = THREE.MathUtils.lerp(12.5, 27.5, chaseRamp);
    const surgeCruise = THREE.MathUtils.lerp(16.0, 32.5, chaseRamp);
    const desiredSpeed = distToBus > 55 ? surgeCruise : baseCruise;

    this.steerPoliceToward(targetX, targetZ, desiredSpeed, 1.15, dt);

    const pFwdX = -Math.sin(this.policeHeading);
    const pFwdZ = -Math.cos(this.policeHeading);

    this.policeCarRig.root.position.set(this.policeX, 0.02, this.policeZ);
    this.policeCarRig.root.rotation.y = this.policeHeading;
    this.policeCarRig.updateVisuals(this.policeSpeed * dt * 2.4, this.totalTimeSec, true);
    this.audio.updatePoliceSiren(true, distToBus, this.totalTimeSec);

    // Physical Touch -> Apprehended!
    if (this.policeGraceTimer <= 0) {
      const busFwdX = -Math.sin(this.heading);
      const busFwdZ = -Math.cos(this.heading);
      const pNoseX = this.policeX + pFwdX * 1.45;
      const pNoseZ = this.policeZ + pFwdZ * 1.45;
      const bNoseX = this.truckX + busFwdX * 2.15;
      const bNoseZ = this.truckZ + busFwdZ * 2.15;
      const bRearX = this.truckX - busFwdX * 2.0;
      const bRearZ = this.truckZ - busFwdZ * 2.0;

      const minTouch = Math.min(
        Math.hypot(this.policeX - this.truckX, this.policeZ - this.truckZ),
        Math.hypot(pNoseX - this.truckX, pNoseZ - this.truckZ),
        Math.hypot(pNoseX - bNoseX, pNoseZ - bNoseZ),
        Math.hypot(pNoseX - bRearX, pNoseZ - bRearZ),
        Math.hypot(this.policeX - bNoseX, this.policeZ - bNoseZ),
        Math.hypot(this.policeX - bRearX, this.policeZ - bRearZ),
      );

      if (minTouch < 2.6) {
        this.stageFinished = true;
        this.speedKmh = 0;
        this.shakeIntensity = 0.52;
        this.audio.updateContinuous(false, 0, 0, false, false, false);
        this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
        this.audio.playApprehendedBusted();
        this.addCallout(
          this.truckX,
          3.4,
          this.truckZ,
          'APPREHENDED!',
          '#f43f5e',
          'Vice PD intercepted your bus!',
        );
        this.emitHudSnapshot();
        this.callbacks.onApprehended?.();
      }
    }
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

  private finishStage(avgVipRatingPct: number): void {
    const escapedPolice = this.policeChaseActive;
    this.stageFinished = true;
    this.policeCallPending = false;
    this.policeCallDelaySec = 0;
    this.policeChaseActive = false;
    this.policeReturningToStation = false;
    this.policeReturnTimer = 0;
    this.policeElapsedChaseSec = 0;
    if (this.policeCarRig) {
      this.policeCarRig.root.visible = false;
    }
    this.speedKmh = 0;
    this.audio.updateContinuous(false, 0, 0, false, false, false);
    this.audio.updatePoliceSiren(false, 999, this.totalTimeSec);
    this.audio.playStageComplete();
    if (escapedPolice) {
      this.addCallout(
        this.truckX,
        3.6,
        this.truckZ,
        'ESCAPED POLICE! LEVEL CLEARED!',
        '#34d399',
        'Outran Vice PD & completed shift!',
      );
    }

    const baseEarnings = this.currentStage.rewardBonus + Math.floor(this.shiftEarnings);
    const comboBonus = Math.max(0, Math.floor(this.shiftScore * 0.025));
    const timeSaved = Math.max(0, this.currentStage.parTimeSec - this.elapsedSec);
    const timeBonus = Math.round(timeSaved * 1.9);
    const totalEarned = baseEarnings + comboBonus + timeBonus;

    let stars = 1;
    if (this.elapsedSec <= this.currentStage.parTimeSec * 1.3 && avgVipRatingPct >= 70) stars = 2;
    if (this.elapsedSec <= this.currentStage.parTimeSec && avgVipRatingPct >= 85) stars = 3;

    this.emitHudSnapshot();

    const clearTimeMs = Math.max(500, Math.round(this.elapsedSec * 1000));
    const roundedVip = Math.round(avgVipRatingPct);

    this.callbacks.onStageComplete({
      stageId: this.currentStage.id,
      stageIndex: this.currentStage.index,
      stageName: this.currentStage.name,
      clearedPct: roundedVip,
      faresCompleted: this.faresCompleted,
      faresTarget: this.currentStage.requiredFares,
      avgVipRatingPct: roundedVip,
      elapsedSec: Math.round(this.elapsedSec),
      clearTimeMs,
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
    const t = this.timeOfDay;
    const sunAngle = (t - 0.25) * Math.PI * 2;
    const dayElevation = Math.sin(sunAngle);
    const daylight = THREE.MathUtils.clamp((dayElevation + 0.22) / 1.22, 0, 1);

    // Track sunLight & shadow frustum smoothly around active bus / city focus
    this.sunLight.target.position.set(this.camTargetX, 0, this.camTargetZ);
    this.sunLight.position.set(
      this.camTargetX + Math.cos(sunAngle) * 58,
      Math.max(16, dayElevation * 52 + 22),
      this.camTargetZ + 32,
    );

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
    this.fog.density = 0.002 + (1 - daylight) * 0.0014;

    this.sunLight.color.copy(_sunColor);
    this.sunLight.intensity = 0.45 + daylight * 1.25;

    _hemiSkyColor.copy(_skyColor).lerp(NOON_SKY, 0.22);
    _hemiGroundColor.setHex(0x1f2d47).lerp(new THREE.Color(0x8899ad), daylight);
    this.hemiLight.color.copy(_hemiSkyColor);
    this.hemiLight.groundColor.copy(_hemiGroundColor);
    this.hemiLight.intensity = 0.52 + daylight * 0.48;

    const nightFactor = THREE.MathUtils.clamp(1 - daylight * 1.18, 0, 1);
    this.auroraMat.uniforms.uTime.value = this.totalTimeSec;
    this.auroraMat.uniforms.uIntensity.value = 0.1 + nightFactor * 0.36;
    this.auroraMesh.position.set(this.camTargetX - 55, 36, this.camTargetZ - 55);

    if (this.villageProps) {
      for (const m of this.villageProps.windowMaterials) {
        m.emissiveIntensity = 0.25 + nightFactor * 1.5;
      }
      for (const m of this.villageProps.lampGlassMaterials) {
        m.emissiveIntensity = 0.55 + nightFactor * 1.65;
      }
      for (const pt of this.villageProps.lampLights) {
        pt.intensity = nightFactor * 4.2;
      }
    }

    if (this.truckRig) {
      const flashFactor = this.garageBeamFlashTimer > 0 ? 1.0 : 0.0;
      const effNight = Math.max(nightFactor, flashFactor);
      const beamStrength = (0.15 + effNight * 0.85) * this.stats.lampIntensity;
      this.truckRig.headlightLeft.intensity = effNight * 6.8 * this.stats.lampIntensity;
      this.truckRig.headlightRight.intensity = effNight * 6.8 * this.stats.lampIntensity;
      (this.truckRig.beamMeshLeft.material as THREE.MeshBasicMaterial).opacity =
        effNight * Math.min(0.28, 0.09 * beamStrength);
      (this.truckRig.beamMeshRight.material as THREE.MeshBasicMaterial).opacity =
        effNight * Math.min(0.28, 0.09 * beamStrength);
      if (this.truckRig.underglowLight) {
        this.truckRig.underglowLight.intensity = 1.5 + effNight * 1.9;
      }
    }

    const rainScale =
      this.settings.snowfall === 'flurry'
        ? 0.52
        : this.settings.snowfall === 'blizzard'
          ? 1.5
          : 1.0;
    this.snowfallIntensity = THREE.MathUtils.clamp(
      (this.currentStage.baseSnowfall + nightFactor * 0.2 + Math.sin(this.totalTimeSec * 0.18) * 0.08) *
        rainScale,
      0.08,
      1.0,
    );
  }

  private stepCamera(dt: number): void {
    let desiredX = this.truckX;
    let desiredZ = this.truckZ;
    let desiredFrustum = 34;
    const zoomOffset =
      this.settings.cameraZoom === 'close' ? -5.5 : this.settings.cameraZoom === 'wide' ? 7.5 : 0;
    const zoomScale =
      this.settings.cameraZoom === 'close' ? 0.85 : this.settings.cameraZoom === 'wide' ? 1.22 : 1.0;

    const activeView: CameraViewMode =
      this.screen === 'title' || this.screen === 'garage' ? 'normal' : this.settings.cameraView;

    if (this.screen === 'title') {
      desiredX = Math.sin(this.totalTimeSec * 0.1) * 32;
      desiredZ = Math.cos(this.totalTimeSec * 0.1) * 32;
      desiredFrustum = 54 + zoomOffset;
    } else if (this.screen === 'garage') {
      desiredX = this.truckX + 1.8;
      desiredZ = this.truckZ + 2.8;
      desiredFrustum = 16.5;
    } else if (activeView === 'topdown') {
      desiredX = this.truckX + this.vx * 0.22;
      desiredZ = this.truckZ + this.vz * 0.22;
      desiredFrustum = 48 + zoomOffset + (Math.abs(this.forwardSpeed) / 36) * 5.0;
    } else {
      desiredX = this.truckX + this.vx * 0.26;
      desiredZ = this.truckZ + this.vz * 0.26;
      desiredFrustum = 35 + zoomOffset + (Math.abs(this.forwardSpeed) / 36) * 4.2;
    }

    this.camTargetX = THREE.MathUtils.damp(this.camTargetX, desiredX, 6.5, dt);
    this.camTargetZ = THREE.MathUtils.damp(this.camTargetZ, desiredZ, 6.5, dt);
    const prevFrustum = this.camFrustum;
    this.camFrustum = THREE.MathUtils.damp(this.camFrustum, desiredFrustum, 5.0, dt);

    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeIntensity > 0.005) {
      shakeX = (Math.random() - 0.5) * this.shakeIntensity;
      shakeY = (Math.random() - 0.5) * this.shakeIntensity;
      this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 12, dt);
    } else {
      this.shakeIntensity = 0;
    }

    if (activeView === 'normal') {
      this.orthoCamera.position.set(
        this.camTargetX + 38 + shakeX,
        34 + shakeY,
        this.camTargetZ + 38,
      );
      this.orthoCamera.lookAt(this.camTargetX + shakeX * 0.3, 1.2, this.camTargetZ);
    } else if (activeView === 'topdown') {
      this.orthoCamera.position.set(
        this.camTargetX + shakeX,
        74 + shakeY,
        this.camTargetZ + 7.5,
      );
      this.orthoCamera.lookAt(this.camTargetX + shakeX * 0.2, 0.5, this.camTargetZ);
    } else {
      const angleDiff = Math.atan2(
        Math.sin(this.heading - this.chaseHeading),
        Math.cos(this.heading - this.chaseHeading),
      );
      this.chaseHeading += angleDiff * (1 - Math.exp(-5.5 * dt));

      const rigHeading = this.heading + this.driftAngle;
      const fwdX = -Math.sin(rigHeading);
      const fwdZ = -Math.cos(rigHeading);
      const rigRightX = Math.cos(rigHeading);
      const rigRightZ = -Math.sin(rigHeading);

      const chaseFwdX = -Math.sin(this.chaseHeading);
      const chaseFwdZ = -Math.cos(this.chaseHeading);
      const chaseRightX = Math.cos(this.chaseHeading);
      const chaseRightZ = -Math.sin(this.chaseHeading);

      const speedBoost = Math.abs(this.forwardSpeed) / 36;
      let targetPosX = this.truckX;
      let targetPosY = 4;
      let targetPosZ = this.truckZ;
      let targetLookX = this.truckX;
      let targetLookY = 1.5;
      let targetLookZ = this.truckZ;
      let targetFov = 64;
      let posDamp = 9;
      let lookDamp = 12;

      if (activeView === 'inside') {
        // Seated in Bus Driver Seat (-0.44, 2.02, -2.76) beneath full roof & behind steering wheel
        const cabLift = Math.max(0, this.suspHopY) * 0.72;
        targetPosX = this.truckX - rigRightX * 0.44 + fwdX * 2.74 + shakeX * 0.14;
        targetPosY = 2.02 + cabLift + shakeY * 0.14;
        targetPosZ = this.truckZ - rigRightZ * 0.44 + fwdZ * 2.74;
        targetLookX = this.truckX - rigRightX * 0.16 + fwdX * 22.0;
        targetLookY = 1.62 + cabLift * 0.55 - this.suspPitch * 3.2;
        targetLookZ = this.truckZ - rigRightZ * 0.16 + fwdZ * 22.0;
        targetFov = 72 + speedBoost * 5;
        posDamp = 40;
        lookDamp = 40;
      } else if (activeView === 'chase') {
        targetPosX = this.truckX - chaseFwdX * (11.2 * zoomScale) + shakeX * 0.4;
        targetPosY = 4.45 * zoomScale + shakeY * 0.35;
        targetPosZ = this.truckZ - chaseFwdZ * (11.2 * zoomScale);
        targetLookX = this.truckX + chaseFwdX * 6.5;
        targetLookY = 1.65;
        targetLookZ = this.truckZ + chaseFwdZ * 6.5;
        targetFov = 62 + speedBoost * 9;
        posDamp = 8.5;
        lookDamp = 11;
      } else {
        targetPosX =
          this.truckX +
          (-chaseFwdX * 8.4 + chaseRightX * 6.6) * zoomScale +
          shakeX * 0.35;
        targetPosY = 3.4 * zoomScale + shakeY * 0.3;
        targetPosZ =
          this.truckZ +
          (-chaseFwdZ * 8.4 + chaseRightZ * 6.6) * zoomScale;
        targetLookX = this.truckX + chaseFwdX * 1.8;
        targetLookY = 1.6;
        targetLookZ = this.truckZ + chaseFwdZ * 1.8;
        targetFov = 58 + speedBoost * 6;
        posDamp = 8.5;
        lookDamp = 11;
      }

      if (this.snapPerspOnNextFrame || activeView === 'inside') {
        this.perspPosX = targetPosX;
        this.perspPosY = targetPosY;
        this.perspPosZ = targetPosZ;
        this.perspLookX = targetLookX;
        this.perspLookY = targetLookY;
        this.perspLookZ = targetLookZ;
        this.perspFov = targetFov;
        this.snapPerspOnNextFrame = false;
      } else {
        this.perspPosX = THREE.MathUtils.damp(this.perspPosX, targetPosX, posDamp, dt);
        this.perspPosY = THREE.MathUtils.damp(this.perspPosY, targetPosY, posDamp, dt);
        this.perspPosZ = THREE.MathUtils.damp(this.perspPosZ, targetPosZ, posDamp, dt);
        this.perspLookX = THREE.MathUtils.damp(this.perspLookX, targetLookX, lookDamp, dt);
        this.perspLookY = THREE.MathUtils.damp(this.perspLookY, targetLookY, lookDamp, dt);
        this.perspLookZ = THREE.MathUtils.damp(this.perspLookZ, targetLookZ, lookDamp, dt);
        this.perspFov = THREE.MathUtils.damp(this.perspFov, targetFov, 6, dt);
      }

      if (activeView === 'inside') {
        const cabinRoll = this.suspRoll * 0.48;
        this.perspCamera.up.set(
          -Math.sin(cabinRoll) * rigRightX,
          Math.cos(cabinRoll),
          -Math.sin(cabinRoll) * rigRightZ,
        );
      } else {
        this.perspCamera.up.set(0, 1, 0);
      }
      this.perspCamera.position.set(this.perspPosX, this.perspPosY, this.perspPosZ);
      this.perspCamera.lookAt(this.perspLookX, this.perspLookY, this.perspLookZ);
    }

    if (
      Math.abs(this.camFrustum - prevFrustum) > 0.01 ||
      Math.abs(this.perspCamera.fov - this.perspFov) > 0.05
    ) {
      const width = this.container.clientWidth || window.innerWidth;
      const height = this.container.clientHeight || window.innerHeight;
      this.updateCameraProjection(width, height);
    }
  }

  private addCallout(
    wx: number,
    wy: number,
    wz: number,
    text: string,
    color: string,
    subtext?: string,
  ): void {
    if (!this.settings.showCallouts) return;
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
    if (t >= 0.18 && t < 0.38) return 'Miami Dawn';
    if (t >= 0.38 && t < 0.66) return 'Vice Noon';
    if (t >= 0.66 && t < 0.84) return 'Neon Dusk';
    return 'Vice Night';
  }

  private emitHudSnapshot(): void {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    const activeCam = this.getActiveCamera();

    const projectedCallouts: FloatingCallout[] = [];
    for (const c of this.callouts) {
      _projVec.set(c.wx, c.wy, c.wz).project(activeCam);
      if (_projVec.z > 1 || _projVec.z < -1) continue;
      projectedCallouts.push({
        id: c.id,
        text: c.text,
        subtext: c.subtext,
        screenX: ((_projVec.x + 1) / 2) * width,
        screenY: ((-_projVec.y + 1) / 2) * height,
        color: c.color,
        age: c.age,
      });
    }

    let nearbyFareOffer: PassengerFareOffer | null = null;
    if (this.nearbyPassenger && !this.activeTrip) {
      const p = this.nearbyPassenger;
      nearbyFareOffer = {
        id: p.id,
        passengerName: p.passengerName,
        passengerCount: p.passengerCount,
        passengerNames: p.passengerNames,
        groupColors: p.groupColors,
        avatarColor: p.outfitHex,
        pickupStopName: p.pickupStop.name,
        destinationStopName: p.destStop.name,
        destinationTag: p.destStop.districtTag,
        distanceMeters: p.distanceMeters,
        estimatedFare: p.baseFare,
        vibeNote: p.vibeNote,
        canInviteNow: this.speedKmh < 48,
      };
    }

    let activeTripHud: ActiveTripHud | null = null;
    if (this.activeTrip) {
      const trip = this.activeTrip;
      const distWorld = Math.hypot(trip.destStop.x - this.truckX, trip.destStop.z - this.truckZ);
      activeTripHud = {
        passengerName: trip.passengerName,
        passengerCount: trip.passengerCount,
        passengerNames: trip.passengerNames,
        groupColors: trip.groupColors,
        pickupStopName: trip.pickupStop.name,
        destinationStopName: trip.destStop.name,
        destinationTag: trip.destStop.districtTag,
        distanceMeters: trip.distanceMeters,
        currentFare: trip.baseFare,
        tipBonus: Math.round(trip.tipBonus * (trip.vipSatisfactionPct / 100)),
        vipSatisfactionPct: Math.round(trip.vipSatisfactionPct),
        inDropoffZone: distWorld <= 6.2,
        needsSlowDown: distWorld <= 6.2 && this.speedKmh > 38,
      };
    }

    const beacons: MiniMapBeacon[] = [];
    if (this.activeTrip) {
      beacons.push({
        x: this.activeTrip.destStop.x,
        z: this.activeTrip.destStop.z,
        kind: 'dropoff',
        label: this.activeTrip.destStop.name,
      });
    } else {
      for (const p of this.waitingPassengers) {
        beacons.push({
          x: p.pickupStop.x,
          z: p.pickupStop.z,
          kind: 'pickup',
          label: p.passengerName,
        });
      }
    }
    beacons.push({
      x: this.policeStationPos.x,
      z: this.policeStationPos.z,
      kind: 'station',
      label: 'Vice PD Station',
    });
    if (this.policeChaseActive) {
      beacons.push({
        x: this.policeX,
        z: this.policeZ,
        kind: 'police',
        label: 'Police',
      });
    }

    const faresTarget = Math.max(1, this.currentStage.requiredFares);
    const faresPct = Math.round((this.faresCompleted / faresTarget) * 100);
    const activeTrack =
      SYNTHWAVE_RADIO_TRACKS[this.settings.radioTrackIndex] ?? SYNTHWAVE_RADIO_TRACKS[0];

    this.callbacks.onHudUpdate({
      stageIndex: this.currentStage.index,
      stageName: this.currentStage.name,
      stageSubtitle: this.currentStage.subtitle,
      clearedPct: faresPct,
      targetPct: 100,
      faresCompleted: this.faresCompleted,
      faresTarget,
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
      levelTimeLimitSec: this.currentStage.timeLimitSec,
      levelRemainingSec: Math.ceil(this.levelRemainingSec),
      drivewaysCleared: this.faresCompleted,
      drivewaysTotal: faresTarget,
      nearbyFareOffer,
      activeTrip: activeTripHud,
      policeCallRemainingSec:
        this.policeCallPending && !this.policeChaseActive
          ? Math.max(1, Math.ceil(this.policeCallDelaySec))
          : null,
      policeChaseActive: this.policeChaseActive,
      policeChaseRemainingSec: this.policeChaseActive
        ? Math.max(0, Math.ceil(this.policeMaxChaseSec - this.policeElapsedChaseSec))
        : null,
      policeStandingDown: this.policeReturningToStation && !this.policeChaseActive,
      policeDistanceMeters: this.policeChaseActive
        ? Math.max(0, Math.round(Math.hypot(this.truckX - this.policeX, this.truckZ - this.policeZ) * 2.8))
        : null,
      miniMap: {
        playerX: this.truckX,
        playerZ: this.truckZ,
        playerHeading: this.heading,
        roads: this.currentStage.roads,
        beacons,
      },
      cameraView: this.settings.cameraView,
      radioEnabled: this.settings.radioEnabled,
      radioTrackIndex: this.settings.radioTrackIndex,
      radioStationLabel: `${activeTrack.stationName} · ${activeTrack.frequency}`,
      radioTrackTitle: activeTrack.title,
      djAnnouncement: this.djAnnouncement,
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
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.audio.dispose();
    this.particles.dispose();
    this.bladeTrail.dispose();
    this.auroraGeo.dispose();
    this.auroraMat.dispose();
    this.dropoffBeacon.dispose();
    this.gpsArrow.dispose();
    this.clearWaitingPassengers();
    this.truckRig?.dispose();
    this.snowField?.dispose();
    this.villageProps?.dispose();
    this.cityPedestrians?.dispose();
    this.policeCarRig?.dispose();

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
    this.textures.towerFacadeMap.dispose();
    this.textures.towerFacadeNormalMap.dispose();
    this.textures.towerFacadeRoughnessMap.dispose();
    this.textures.busPanelNormalMap.dispose();
    this.textures.speedBreakerMap.dispose();
    this.textures.contactShadowMap.dispose();

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
