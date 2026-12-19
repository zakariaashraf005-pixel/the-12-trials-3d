import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from '../audio/soundEngine';
import {
  getDistrictName,
  PAINT_FINISHES,
  TRIALS,
  VEHICLE_SPECS,
} from '../data/trials';
import type {
  CameraMode,
  HudSnapshot,
  PaintFinish,
  TimeOfDay,
  TouchInputState,
  TrialDefinition,
  TrialResult,
  UpgradeState,
  VehicleType,
} from '../types/game';
import {
  createCharacterModel,
  createVehicleModel,
  type CharacterRig,
  type VehicleRig,
} from './models';
import { createProceduralTextures, type ProceduralTextureSet } from './textures';
import { buildMeridianCity, type ColliderBox, type WorldBuildResult } from './worldBuilder';

interface ParkedVehicle {
  id: string;
  type: VehicleType;
  name: string;
  rig: VehicleRig;
  x: number;
  z: number;
  heading: number;
  speed: number;
  steerVisual: number;
  leanVisual: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onTrialComplete: (result: TrialResult) => void;
  onContextLost?: (lost: boolean) => void;
}

const ATMOSPHERE_PRESETS: Record<
  TimeOfDay,
  {
    bg: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    windowEmissive: number;
    lampEmissive: number;
  }
> = {
  sunset: {
    bg: 0x1b1d33,
    fogDensity: 0.0038,
    sunColor: 0xffb36b,
    sunIntensity: 2.35,
    sunPos: [-95, 72, 65],
    hemiSky: 0x6b8cae,
    hemiGround: 0x2a1f2d,
    hemiIntensity: 0.95,
    windowEmissive: 0.52,
    lampEmissive: 1.5,
  },
  night: {
    bg: 0x070d1c,
    fogDensity: 0.0044,
    sunColor: 0x93c5fd,
    sunIntensity: 1.05,
    sunPos: [60, 110, -50],
    hemiSky: 0x334e75,
    hemiGround: 0x0b1220,
    hemiIntensity: 0.72,
    windowEmissive: 0.95,
    lampEmissive: 2.4,
  },
  dawn: {
    bg: 0x263147,
    fogDensity: 0.0034,
    sunColor: 0xfde68a,
    sunIntensity: 2.1,
    sunPos: [105, 58, -80],
    hemiSky: 0x93c5fd,
    hemiGround: 0x334155,
    hemiIntensity: 1.05,
    windowEmissive: 0.28,
    lampEmissive: 0.9,
  },
  noon: {
    bg: 0x4b77a8,
    fogDensity: 0.0024,
    sunColor: 0xfff8e7,
    sunIntensity: 2.6,
    sunPos: [45, 145, 55],
    hemiSky: 0xbae6fd,
    hemiGround: 0x475569,
    hemiIntensity: 1.15,
    windowEmissive: 0.08,
    lampEmissive: 0.2,
  },
};

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

// Reusable scratch vectors to ensure zero GC inside tick loop
const _desiredCamPos = new THREE.Vector3();
const _desiredLookAt = new THREE.Vector3();
const _currentLookAt = new THREE.Vector3();
const _gpsPoints: THREE.Vector3[] = Array.from({ length: 16 }, () => new THREE.Vector3());

export class GameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private textures: ProceduralTextureSet;
  private world: WorldBuildResult;
  private envRenderTarget: THREE.WebGLRenderTarget;
  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private sound = new SoundEngine();

  // Actors
  private runner: CharacterRig;
  private vehicles: ParkedVehicle[] = [];
  private activeVehicle: ParkedVehicle | null = null;

  // Player state
  private playerX = 0;
  private playerY = 0;
  private playerZ = 22;
  private playerVy = 0;
  private playerHeading = 0;
  private playerSpeed = 0;
  private walkCycle = 0;
  private boostEnergy = 100;

  // Progression & settings
  private upgrades: UpgradeState = {
    engineLevel: 0,
    turboLevel: 0,
    handlingLevel: 0,
    agilityLevel: 0,
  };
  private currentPaint: PaintFinish = PAINT_FINISHES[0];
  private cameraMode: CameraMode = 'chase';
  private timeOfDay: TimeOfDay = 'sunset';
  private paused = false;

  // Trial state
  private activeTrial: TrialDefinition | null = null;
  private checkpointIndex = 0;
  private trialElapsed = 0;

  // Checkpoint beacon & GPS guide visuals
  private beaconGroup: THREE.Group;
  private beaconRing: THREE.Mesh;
  private beaconChevron: THREE.Mesh;
  private gpsLine: THREE.Line;
  private gpsGeo: THREE.BufferGeometry;

  // Input state
  private keys = new Set<string>();
  private touchInput: TouchInputState = { forward: 0, turn: 0, boost: false, jump: false };

  // Loop state
  private frameId = 0;
  private destroyed = false;
  private lastTimeMs = 0;
  private hudEmitAccum = 0;

  constructor(
    container: HTMLElement,
    callbacks: EngineCallbacks,
    initialUpgrades: UpgradeState,
    initialPaint: PaintFinish
  ) {
    this.container = container;
    this.callbacks = callbacks;
    this.upgrades = { ...initialUpgrades };
    this.currentPaint = initialPaint;
    this.isSoftwareGl = detectSoftwareWebGL();

    // Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Fog
    this.scene = new THREE.Scene();
    const preset = ATMOSPHERE_PRESETS[this.timeOfDay];
    this.scene.background = new THREE.Color(preset.bg);
    this.fog = new THREE.FogExp2(preset.bg, preset.fogDensity);
    this.scene.fog = this.fog;

    // Procedural Studio IBL Environment on every device
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    // Camera
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(62, aspect, 0.25, 620);
    this.camera.position.set(0, 8, 34);
    _currentLookAt.set(0, 2, 18);

    // Balanced Lighting Rig (warm sun key + cool hemisphere fill)
    this.hemiLight = new THREE.HemisphereLight(
      preset.hemiSky,
      preset.hemiGround,
      preset.hemiIntensity
    );
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(preset.sunColor, preset.sunIntensity);
    this.sunLight.position.set(...preset.sunPos);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 260;
    const d = 82;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Procedural textures & Meridian City
    this.textures = createProceduralTextures(this.renderer);
    this.world = buildMeridianCity(this.scene, this.textures);

    // Runner actor
    this.runner = createCharacterModel(this.textures.contactShadowMap);
    this.runner.group.position.set(this.playerX, 0, this.playerZ);
    this.scene.add(this.runner.group);

    // Spawn Meridian City Fleet (Motorcycle, Sports Coupe, Armored Rover)
    this.spawnInitialVehicles();

    // Mount Apex Moto at start so the player immediately feels the thrill of 3D open-world driving
    this.mountVehicle(this.vehicles[0], true);

    // Checkpoint Beacon & GPS Ribbon
    const beacon = this.createBeaconVisuals();
    this.beaconGroup = beacon.group;
    this.beaconRing = beacon.ring;
    this.beaconChevron = beacon.chevron;
    this.beaconGroup.visible = false;
    this.scene.add(this.beaconGroup);

    this.gpsGeo = new THREE.BufferGeometry().setFromPoints(_gpsPoints);
    const gpsMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.9,
    });
    this.gpsLine = new THREE.Line(this.gpsGeo, gpsMat);
    this.gpsLine.visible = false;
    this.gpsLine.frustumCulled = false;
    this.scene.add(this.gpsLine);

    // Apply initial atmosphere
    this.setTimeOfDay(this.timeOfDay);

    // Pre-warm shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    window.addEventListener('resize', this.handleResize);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.lastTimeMs = performance.now();
    this.emitHud();
    this.scheduleNextFrame();
  }

  private spawnInitialVehicles(): void {
    const defs: { id: string; type: VehicleType; x: number; z: number; heading: number }[] = [
      { id: 'moto-1', type: 'moto', x: 0, z: 22, heading: 0 },
      { id: 'coupe-1', type: 'coupe', x: 11, z: 18, heading: 0.22 },
      { id: 'rover-1', type: 'rover', x: -11, z: 18, heading: -0.22 },
      { id: 'moto-2', type: 'moto', x: 56, z: -48, heading: Math.PI / 2 },
      { id: 'coupe-2', type: 'coupe', x: 0, z: 100, heading: Math.PI / 2 },
    ];

    for (const def of defs) {
      const rig = createVehicleModel(def.type, this.currentPaint, this.textures.contactShadowMap);
      rig.group.position.set(def.x, 0, def.z);
      rig.group.rotation.y = def.heading;
      this.scene.add(rig.group);
      this.vehicles.push({
        id: def.id,
        type: def.type,
        name: VEHICLE_SPECS[def.type].name,
        rig,
        x: def.x,
        z: def.z,
        heading: def.heading,
        speed: 0,
        steerVisual: 0,
        leanVisual: 0,
      });
    }
  }

  private createBeaconVisuals(): {
    group: THREE.Group;
    ring: THREE.Mesh;
    chevron: THREE.Mesh;
  } {
    const group = new THREE.Group();

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 34, 24, 1, true), beamMat);
    beam.position.y = 17;
    group.add(beam);

    const ringMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.8,
      metalness: 0.6,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.22, 10, 36), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.45;
    group.add(ring);

    const chevron = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.4, 0),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 2.0,
        metalness: 0.4,
        roughness: 0.2,
      })
    );
    chevron.position.y = 7.5;
    group.add(chevron);

    return { group, ring, chevron };
  }

  // Public API for React UI
  public startTrial(trialId: number): void {
    const trial = TRIALS.find((t) => t.id === trialId);
    if (!trial) return;
    this.sound.unlock();
    this.activeTrial = trial;
    this.checkpointIndex = 0;
    this.trialElapsed = 0;
    this.boostEnergy = 100;
    this.paused = false;

    // Reposition player & recommended vehicle cleanly at trial start
    this.playerX = trial.startPos.x;
    this.playerZ = trial.startPos.z;
    this.playerY = 0;
    this.playerVy = 0;
    this.playerHeading = trial.startHeading;
    this.playerSpeed = 0;

    if (trial.recommendedVehicle !== 'foot') {
      const targetVeh =
        this.vehicles.find((v) => v.type === trial.recommendedVehicle) || this.vehicles[0];
      targetVeh.x = trial.startPos.x;
      targetVeh.z = trial.startPos.z;
      targetVeh.heading = trial.startHeading;
      targetVeh.speed = 0;
      targetVeh.rig.group.position.set(targetVeh.x, 0, targetVeh.z);
      targetVeh.rig.group.rotation.y = targetVeh.heading;
      this.mountVehicle(targetVeh, true);
    } else if (this.activeVehicle) {
      this.dismountVehicle();
    }

    this.updateBeaconTarget();
    this.sound.playCheckpoint();
    this.emitHud();
  }

  public cancelTrial(): void {
    this.activeTrial = null;
    this.checkpointIndex = 0;
    this.trialElapsed = 0;
    this.beaconGroup.visible = false;
    this.gpsLine.visible = false;
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    this.paused = paused;
    if (paused) {
      this.sound.updateEngine(false, 0, false);
    }
  }

  public setTimeOfDay(tod: TimeOfDay): void {
    this.timeOfDay = tod;
    const p = ATMOSPHERE_PRESETS[tod];
    this.scene.background = new THREE.Color(p.bg);
    this.fog.color.setHex(p.bg);
    this.fog.density = p.fogDensity;
    this.sunLight.color.setHex(p.sunColor);
    this.sunLight.intensity = p.sunIntensity;
    this.sunLight.position.set(...p.sunPos);
    this.hemiLight.color.setHex(p.hemiSky);
    this.hemiLight.groundColor.setHex(p.hemiGround);
    this.hemiLight.intensity = p.hemiIntensity;
    this.world.windowMaterials.forEach((m) => {
      m.emissiveIntensity = p.windowEmissive;
    });
    this.world.lampBulbMat.emissiveIntensity = p.lampEmissive;
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraMode = mode;
  }

  public cycleCameraMode(): CameraMode {
    const order: CameraMode[] = ['chase', 'elevated', 'hood'];
    const next = order[(order.indexOf(this.cameraMode) + 1) % order.length];
    this.cameraMode = next;
    return next;
  }

  public setUpgrades(upgrades: UpgradeState): void {
    this.upgrades = { ...upgrades };
  }

  public setPaintFinish(paint: PaintFinish): void {
    this.currentPaint = paint;
    const color = new THREE.Color(paint.hex);
    for (const v of this.vehicles) {
      for (const mat of v.rig.paintMaterials) {
        mat.color.copy(color);
        mat.metalness = paint.metalness;
        mat.roughness = paint.roughness;
      }
    }
  }

  public setMuted(muted: boolean): void {
    this.sound.setMuted(muted);
  }

  public playUpgradeSfx(): void {
    this.sound.unlock();
    this.sound.playUpgrade();
  }

  public setTouchInput(partial: Partial<TouchInputState>): void {
    this.sound.unlock();
    this.touchInput = { ...this.touchInput, ...partial };
  }

  public toggleMount(): void {
    this.sound.unlock();
    if (this.activeVehicle) {
      this.dismountVehicle();
    } else {
      const near = this.findNearestVehicle(6.5);
      if (near) {
        this.mountVehicle(near);
      }
    }
    this.emitHud();
  }

  public switchVehicleType(type: VehicleType): void {
    this.sound.unlock();
    const target = this.vehicles.find((v) => v.type === type);
    if (!target) return;
    if (this.activeVehicle && this.activeVehicle.id === target.id) return;

    // Move target vehicle smoothly right next to current position and mount it
    target.x = this.playerX;
    target.z = this.playerZ;
    target.heading = this.playerHeading;
    target.speed = 0;
    target.rig.group.position.set(target.x, 0, target.z);
    target.rig.group.rotation.y = target.heading;
    this.mountVehicle(target);
    this.emitHud();
  }

  private mountVehicle(veh: ParkedVehicle, silent = false): void {
    this.activeVehicle = veh;
    this.runner.group.visible = false;
    this.playerX = veh.x;
    this.playerZ = veh.z;
    this.playerHeading = veh.heading;
    this.playerY = 0;
    this.playerVy = 0;
    if (!silent) this.sound.playMount();
  }

  private dismountVehicle(): void {
    if (!this.activeVehicle) return;
    const veh = this.activeVehicle;
    veh.speed = 0;
    this.activeVehicle = null;
    // Place runner safely to the left of the vehicle
    const sideX = veh.x - Math.cos(veh.heading) * 2.4;
    const sideZ = veh.z + Math.sin(veh.heading) * 2.4;
    this.playerX = sideX;
    this.playerZ = sideZ;
    this.playerHeading = veh.heading;
    this.playerSpeed = 0;
    this.runner.group.visible = true;
    this.runner.group.position.set(this.playerX, 0, this.playerZ);
    this.runner.group.rotation.y = this.playerHeading;
    this.sound.playMount();
    this.sound.updateEngine(false, 0, false);
  }

  private findNearestVehicle(maxDist: number): ParkedVehicle | null {
    let best: ParkedVehicle | null = null;
    let bestD = maxDist;
    for (const v of this.vehicles) {
      const d = Math.hypot(v.x - this.playerX, v.z - this.playerZ);
      if (d < bestD) {
        bestD = d;
        best = v;
      }
    }
    return best;
  }

  private updateBeaconTarget(): void {
    if (!this.activeTrial) {
      this.beaconGroup.visible = false;
      this.gpsLine.visible = false;
      return;
    }
    const cp = this.activeTrial.checkpoints[this.checkpointIndex];
    if (!cp) return;
    this.beaconGroup.visible = true;
    this.beaconGroup.position.set(cp.x, 0, cp.z);
    this.gpsLine.visible = true;
  }

  private handleResize = (): void => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    const code = e.code;
    this.keys.add(code);
    this.sound.unlock();

    if (code === 'KeyF') {
      this.toggleMount();
    } else if (code === 'KeyC') {
      this.cycleCameraMode();
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    this.callbacks.onContextLost?.(true);
  };

  private handleContextRestored = (): void => {
    this.callbacks.onContextLost?.(false);
  };

  private resolveCollisions(x: number, z: number, radius: number): { x: number; z: number; hit: boolean } {
    let rx = THREE.MathUtils.clamp(x, this.world.worldBounds.minX, this.world.worldBounds.maxX);
    let rz = THREE.MathUtils.clamp(z, this.world.worldBounds.minZ, this.world.worldBounds.maxZ);
    let hit = rx !== x || rz !== z;

    const boxes: ColliderBox[] = this.world.colliders;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      const closestX = THREE.MathUtils.clamp(rx, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(rz, b.minZ, b.maxZ);
      const dx = rx - closestX;
      const dz = rz - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 0.00001) {
          const dist = Math.sqrt(distSq);
          const overlap = radius - dist;
          rx += (dx / dist) * overlap;
          rz += (dz / dist) * overlap;
        } else {
          // Inside box: push out along shallowest axis
          const dl = Math.abs(rx - b.minX);
          const dr = Math.abs(b.maxX - rx);
          const dt = Math.abs(rz - b.minZ);
          const db = Math.abs(b.maxZ - rz);
          const m = Math.min(dl, dr, dt, db);
          if (m === dl) rx = b.minX - radius;
          else if (m === dr) rx = b.maxX + radius;
          else if (m === dt) rz = b.minZ - radius;
          else rz = b.maxZ + radius;
        }
      }
    }
    return { x: rx, z: rz, hit };
  }

  private stepSimulation(dt: number, elapsedSec: number): void {
    // Ambient city animations
    this.world.obeliskHalo.rotation.x = elapsedSec * 0.65;
    this.world.obeliskHalo.rotation.y = elapsedSec * 0.9;

    if (this.beaconGroup.visible) {
      this.beaconRing.rotation.z = elapsedSec * 1.8;
      this.beaconChevron.rotation.y = elapsedSec * 2.2;
      this.beaconChevron.position.y = 7.4 + Math.sin(elapsedSec * 3.5) * 0.7;
    }

    if (this.paused) return;

    const up = this.keys.has('KeyW') || this.keys.has('ArrowUp');
    const down = this.keys.has('KeyS') || this.keys.has('ArrowDown');
    const left = this.keys.has('KeyA') || this.keys.has('ArrowLeft');
    const right = this.keys.has('KeyD') || this.keys.has('ArrowRight');
    const boostPressed =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchInput.boost;
    const jumpPressed = this.keys.has('Space') || this.touchInput.jump;

    const throttle = (up ? 1 : 0) - (down ? 1 : 0) + this.touchInput.forward;
    const clampedThrottle = THREE.MathUtils.clamp(throttle, -1, 1);
    const steer = (left ? 1 : 0) - (right ? 1 : 0) - this.touchInput.turn;
    const clampedSteer = THREE.MathUtils.clamp(steer, -1, 1);

    const engineMult = 1 + this.upgrades.engineLevel * 0.08;
    const handlingMult = 1 + this.upgrades.handlingLevel * 0.1;
    const turboRechargeMult = 1 + this.upgrades.turboLevel * 0.16;
    const agilityMult = 1 + this.upgrades.agilityLevel * 0.12;

    if (this.activeVehicle) {
      const veh = this.activeVehicle;
      const spec = VEHICLE_SPECS[veh.type];
      const isBoosting = boostPressed && this.boostEnergy > 4 && clampedThrottle > 0.1;

      if (isBoosting) {
        this.boostEnergy = Math.max(0, this.boostEnergy - (28 / turboRechargeMult) * dt);
      } else {
        this.boostEnergy = Math.min(100, this.boostEnergy + 16 * turboRechargeMult * dt);
      }

      const maxSpeed = spec.topSpeed * engineMult * (isBoosting ? spec.boostMult : 1);
      const accel = spec.accel * engineMult * (isBoosting ? 1.45 : 1);

      if (clampedThrottle > 0.05) {
        veh.speed += accel * clampedThrottle * dt;
      } else if (clampedThrottle < -0.05) {
        if (veh.speed > 1.5) {
          veh.speed -= spec.brakeForce * dt;
        } else {
          veh.speed += accel * 0.55 * clampedThrottle * dt;
        }
      } else {
        // Natural rolling drag
        veh.speed = THREE.MathUtils.damp(veh.speed, 0, 2.2, dt);
      }

      // Handbrake drift on Space
      if (jumpPressed && Math.abs(veh.speed) > 4) {
        veh.speed = THREE.MathUtils.damp(veh.speed, 0, 4.5, dt);
      }

      veh.speed = THREE.MathUtils.clamp(veh.speed, -14, maxSpeed);

      // Steering response scaled by speed
      const speedFactor = THREE.MathUtils.clamp(Math.abs(veh.speed) / 9, 0, 1);
      const reverseSign = veh.speed >= -0.1 ? 1 : -1;
      const turnDelta =
        clampedSteer * spec.turnRate * handlingMult * speedFactor * reverseSign * dt;
      veh.heading += turnDelta;

      const nextX = veh.x - Math.sin(veh.heading) * veh.speed * dt;
      const nextZ = veh.z - Math.cos(veh.heading) * veh.speed * dt;
      const radius = veh.type === 'moto' ? 1.05 : 1.7;
      const resolved = this.resolveCollisions(nextX, nextZ, radius);
      veh.x = resolved.x;
      veh.z = resolved.z;
      if (resolved.hit) {
        veh.speed *= 0.45;
      }

      // Visual wheel rotation & chassis lean
      const wheelSpin = -veh.speed * dt * 2.1;
      for (const w of veh.rig.wheels) {
        w.rotation.x += wheelSpin;
      }

      const targetLean = -clampedSteer * spec.leanAngle * speedFactor;
      veh.leanVisual = THREE.MathUtils.damp(veh.leanVisual, targetLean, 9, dt);
      veh.rig.bodyGroup.rotation.z = veh.leanVisual;

      // Brake light flare
      veh.rig.taillightMaterial.emissiveIntensity = clampedThrottle < -0.1 || jumpPressed ? 3.2 : 1.3;

      veh.rig.group.position.set(veh.x, 0, veh.z);
      veh.rig.group.rotation.y = veh.heading;

      this.playerX = veh.x;
      this.playerZ = veh.z;
      this.playerHeading = veh.heading;
      this.playerSpeed = veh.speed;

      this.sound.updateEngine(true, Math.abs(veh.speed) / (spec.topSpeed * engineMult), isBoosting);
    } else {
      // On-foot exploration controller
      this.boostEnergy = Math.min(100, this.boostEnergy + 20 * turboRechargeMult * dt);
      this.sound.updateEngine(false, 0, false);

      const sprinting = boostPressed;
      const moveSpeed = (sprinting ? 14.5 : 8.8) * agilityMult;

      if (Math.abs(clampedSteer) > 0.05) {
        this.playerHeading += clampedSteer * 3.1 * dt;
      }

      const targetSpeed = clampedThrottle * moveSpeed;
      this.playerSpeed = THREE.MathUtils.damp(this.playerSpeed, targetSpeed, 10, dt);

      const nextX = this.playerX - Math.sin(this.playerHeading) * this.playerSpeed * dt;
      const nextZ = this.playerZ - Math.cos(this.playerHeading) * this.playerSpeed * dt;
      const resolved = this.resolveCollisions(nextX, nextZ, 0.7);
      this.playerX = resolved.x;
      this.playerZ = resolved.z;

      // Jump physics
      if (jumpPressed && this.playerY <= 0.01) {
        this.playerVy = 8.4 * Math.sqrt(agilityMult);
      }
      this.playerVy -= 22 * dt;
      this.playerY += this.playerVy * dt;
      if (this.playerY < 0) {
        this.playerY = 0;
        this.playerVy = 0;
      }

      // Articulated walk/run animation
      const absSpd = Math.abs(this.playerSpeed);
      if (absSpd > 0.5 && this.playerY <= 0.05) {
        this.walkCycle += dt * absSpd * 1.15;
        const swing = Math.sin(this.walkCycle) * 0.72;
        this.runner.leftLeg.rotation.x = swing;
        this.runner.rightLeg.rotation.x = -swing;
        this.runner.leftArm.rotation.x = -swing * 0.85;
        this.runner.rightArm.rotation.x = swing * 0.85;
        this.runner.torso.position.y = 0.84 + Math.abs(Math.cos(this.walkCycle)) * 0.06;
      } else {
        this.runner.leftLeg.rotation.x = THREE.MathUtils.damp(this.runner.leftLeg.rotation.x, 0, 12, dt);
        this.runner.rightLeg.rotation.x = THREE.MathUtils.damp(this.runner.rightLeg.rotation.x, 0, 12, dt);
        this.runner.leftArm.rotation.x = THREE.MathUtils.damp(this.runner.leftArm.rotation.x, 0, 12, dt);
        this.runner.rightArm.rotation.x = THREE.MathUtils.damp(this.runner.rightArm.rotation.x, 0, 12, dt);
      }

      this.runner.group.position.set(this.playerX, this.playerY, this.playerZ);
      this.runner.group.rotation.y = this.playerHeading;
    }

    // Keep shadow frustum centered near player for crisp shadows anywhere in Meridian City
    const preset = ATMOSPHERE_PRESETS[this.timeOfDay];
    this.sunLight.position.set(
      this.playerX + preset.sunPos[0] * 0.55,
      preset.sunPos[1],
      this.playerZ + preset.sunPos[2] * 0.55
    );
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);

    // Active trial progress & GPS ribbon
    if (this.activeTrial) {
      this.trialElapsed += dt;
      const cp = this.activeTrial.checkpoints[this.checkpointIndex];
      if (cp) {
        const dist = Math.hypot(cp.x - this.playerX, cp.z - this.playerZ);

        // Update 3D GPS breadcrumb curve from player to active checkpoint
        const posAttr = this.gpsGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < _gpsPoints.length; i++) {
          const t = i / (_gpsPoints.length - 1);
          const gx = THREE.MathUtils.lerp(this.playerX, cp.x, t);
          const gz = THREE.MathUtils.lerp(this.playerZ, cp.z, t);
          const archY = 0.55 + Math.sin(t * Math.PI) * 1.1;
          posAttr.setXYZ(i, gx, archY, gz);
        }
        posAttr.needsUpdate = true;

        const captureRadius = cp.radius ?? 6.8;
        if (dist <= captureRadius) {
          this.checkpointIndex++;
          if (this.checkpointIndex >= this.activeTrial.checkpoints.length) {
            const finished = this.activeTrial;
            const elapsed = this.trialElapsed;
            this.activeTrial = null;
            this.beaconGroup.visible = false;
            this.gpsLine.visible = false;
            this.sound.playVictory();
            this.callbacks.onTrialComplete({
              trialId: finished.id,
              success: true,
              elapsedTime: elapsed,
              rewardGold: finished.rewardGold,
              rewardShards: finished.rewardShards,
              isNewBest: false,
            });
          } else {
            this.sound.playCheckpoint();
            this.updateBeaconTarget();
          }
          this.emitHud();
        } else if (this.trialElapsed >= this.activeTrial.timeLimitSec) {
          const failed = this.activeTrial;
          this.activeTrial = null;
          this.beaconGroup.visible = false;
          this.gpsLine.visible = false;
          this.sound.playFail();
          this.callbacks.onTrialComplete({
            trialId: failed.id,
            success: false,
            elapsedTime: failed.timeLimitSec,
            rewardGold: 0,
            rewardShards: 0,
            isNewBest: false,
            reason: 'Time limit expired before reaching the final beacon.',
          });
          this.emitHud();
        }
      }
    }

    // Smooth camera choreography
    this.updateCamera(dt);
  }

  private updateCamera(dt: number): void {
    const sinH = Math.sin(this.playerHeading);
    const cosH = Math.cos(this.playerHeading);
    const speedRatio = THREE.MathUtils.clamp(Math.abs(this.playerSpeed) / 50, 0, 1.3);

    if (this.cameraMode === 'hood') {
      const h = this.activeVehicle ? 1.85 : 1.75 + this.playerY;
      _desiredCamPos.set(this.playerX - sinH * 0.4, h, this.playerZ - cosH * 0.4);
      _desiredLookAt.set(this.playerX - sinH * 28, h - 0.3, this.playerZ - cosH * 28);
    } else if (this.cameraMode === 'elevated') {
      const dist = this.activeVehicle ? 18 : 13;
      const height = this.activeVehicle ? 13.5 : 10;
      _desiredCamPos.set(
        this.playerX + sinH * dist,
        height + this.playerY,
        this.playerZ + cosH * dist
      );
      _desiredLookAt.set(
        this.playerX - sinH * 6,
        1.5 + this.playerY,
        this.playerZ - cosH * 6
      );
    } else {
      // Dynamic third-person chase cam
      const dist = (this.activeVehicle ? 9.8 : 6.4) + speedRatio * 2.2;
      const height = (this.activeVehicle ? 4.3 : 3.2) + speedRatio * 0.6;
      _desiredCamPos.set(
        this.playerX + sinH * dist,
        height + this.playerY,
        this.playerZ + cosH * dist
      );
      _desiredLookAt.set(
        this.playerX - sinH * 7.5,
        1.65 + this.playerY,
        this.playerZ - cosH * 7.5
      );
    }

    const posLambda = this.cameraMode === 'hood' ? 24 : 7.5;
    this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _desiredCamPos.x, posLambda, dt);
    this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _desiredCamPos.y, posLambda, dt);
    this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _desiredCamPos.z, posLambda, dt);

    _currentLookAt.x = THREE.MathUtils.damp(_currentLookAt.x, _desiredLookAt.x, 11, dt);
    _currentLookAt.y = THREE.MathUtils.damp(_currentLookAt.y, _desiredLookAt.y, 11, dt);
    _currentLookAt.z = THREE.MathUtils.damp(_currentLookAt.z, _desiredLookAt.z, 11, dt);
    this.camera.lookAt(_currentLookAt);

    // Subtle speed-reactive FOV widening
    const targetFov = 60 + speedRatio * 14;
    if (Math.abs(this.camera.fov - targetFov) > 0.08) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }
  }

  private emitHud(): void {
    const activeCp = this.activeTrial?.checkpoints[this.checkpointIndex] ?? null;
    const nearby = this.activeVehicle ? null : this.findNearestVehicle(6.5);
    const snapshot: HudSnapshot = {
      speedKmh: Math.round(Math.abs(this.playerSpeed) * 3.6),
      boostPct: Math.round(this.boostEnergy),
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      mountedVehicle: this.activeVehicle ? this.activeVehicle.type : null,
      mountedVehicleName: this.activeVehicle ? this.activeVehicle.name : null,
      nearbyVehicleName: nearby ? nearby.name : null,
      activeTrialId: this.activeTrial ? this.activeTrial.id : null,
      checkpointIndex: this.checkpointIndex,
      totalCheckpoints: this.activeTrial ? this.activeTrial.checkpoints.length : 0,
      checkpointLabel: activeCp ? activeCp.label : 'Free Roam — Meridian City',
      distanceToTarget: activeCp
        ? Math.round(Math.hypot(activeCp.x - this.playerX, activeCp.z - this.playerZ))
        : 0,
      timeRemaining: this.activeTrial
        ? Math.max(0, this.activeTrial.timeLimitSec - this.trialElapsed)
        : 0,
      elapsedTime: this.trialElapsed,
      districtName: getDistrictName(this.playerX, this.playerZ),
      vehicles: this.vehicles.map((v) => ({
        id: v.id,
        type: v.type,
        name: v.name,
        x: v.x,
        z: v.z,
        heading: v.heading,
      })),
      targetPos: activeCp ? { x: activeCp.x, z: activeCp.z } : null,
      allTrialCheckpoints: this.activeTrial
        ? this.activeTrial.checkpoints.map((c) => ({ x: c.x, z: c.z }))
        : [],
    };
    this.callbacks.onHudUpdate(snapshot);
  }

  // Software-WebGL-safe frame pacing using WebGL2 fenceSync (never raw setTimeout after render)
  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.destroyed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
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

  private scheduleNextFrame(): void {
    if (this.destroyed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    this.stepSimulation(dt, now / 1000);
    this.renderer.render(this.scene, this.camera);

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }

    this.scheduleNextFrame();
  };

  public dispose(): void {
    this.destroyed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.sound.dispose();
    this.textures.dispose();
    this.envRenderTarget.dispose();

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry?.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material?.dispose();
        }
      }
    });

    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
