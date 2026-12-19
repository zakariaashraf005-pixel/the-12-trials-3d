export type VehicleType = 'moto' | 'coupe' | 'rover';

export type TimeOfDay = 'sunset' | 'night' | 'dawn' | 'noon';

export type CameraMode = 'chase' | 'elevated' | 'hood';

export interface Vec2 {
  x: number;
  z: number;
}

export interface CheckpointDef {
  x: number;
  z: number;
  label: string;
  radius?: number;
}

export interface TrialDefinition {
  id: number;
  title: string;
  district: string;
  subtitle: string;
  briefing: string;
  recommendedVehicle: VehicleType | 'foot';
  timeLimitSec: number;
  rewardGold: number;
  rewardShards: number;
  startPos: Vec2;
  startHeading: number;
  checkpoints: CheckpointDef[];
}

export interface UpgradeState {
  engineLevel: number; // 0..4
  turboLevel: number; // 0..4
  handlingLevel: number; // 0..4
  agilityLevel: number; // 0..4
}

export interface PaintFinish {
  id: string;
  name: string;
  hex: string;
  metalness: number;
  roughness: number;
  costGold: number;
  costShards: number;
}

export interface PlayerProfile {
  name: string;
  gold: number;
  shards: number;
  completedTrials: number[];
  bestTimes: Record<number, number>;
  upgrades: UpgradeState;
  ownedPaints: string[];
  activePaintId: string;
  dailyStreak: number;
  lastDailyClaimDate: string | null;
}

export interface VehicleTelemetry {
  id: string;
  type: VehicleType;
  name: string;
  x: number;
  z: number;
  heading: number;
}

export interface HudSnapshot {
  speedKmh: number;
  boostPct: number;
  playerX: number;
  playerZ: number;
  playerHeading: number;
  mountedVehicle: VehicleType | null;
  mountedVehicleName: string | null;
  nearbyVehicleName: string | null;
  activeTrialId: number | null;
  checkpointIndex: number;
  totalCheckpoints: number;
  checkpointLabel: string;
  distanceToTarget: number;
  timeRemaining: number;
  elapsedTime: number;
  districtName: string;
  vehicles: VehicleTelemetry[];
  targetPos: Vec2 | null;
  allTrialCheckpoints: Vec2[];
}

export interface TrialResult {
  trialId: number;
  success: boolean;
  elapsedTime: number;
  rewardGold: number;
  rewardShards: number;
  isNewBest: boolean;
  reason?: string;
}

export interface TouchInputState {
  forward: number; // -1..1
  turn: number; // -1..1
  boost: boolean;
  jump: boolean;
}
