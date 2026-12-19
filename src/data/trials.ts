import type { PaintFinish, PlayerProfile, TrialDefinition, VehicleType } from '../types/game';

export const VEHICLE_SPECS: Record<
  VehicleType,
  {
    name: string;
    topSpeed: number;
    accel: number;
    turnRate: number;
    brakeForce: number;
    boostMult: number;
    leanAngle: number;
  }
> = {
  moto: {
    name: 'Apex Moto',
    topSpeed: 46,
    accel: 30,
    turnRate: 2.55,
    brakeForce: 42,
    boostMult: 1.38,
    leanAngle: 0.34,
  },
  coupe: {
    name: 'Valkyrie GT',
    topSpeed: 52,
    accel: 26,
    turnRate: 2.05,
    brakeForce: 46,
    boostMult: 1.35,
    leanAngle: 0.06,
  },
  rover: {
    name: 'Aegis Rover',
    topSpeed: 40,
    accel: 24,
    turnRate: 1.9,
    brakeForce: 48,
    boostMult: 1.28,
    leanAngle: 0.08,
  },
};

export const PAINT_FINISHES: PaintFinish[] = [
  {
    id: 'obsidian_gold',
    name: 'Obsidian Gold',
    hex: '#d97706',
    metalness: 0.82,
    roughness: 0.22,
    costGold: 0,
    costShards: 0,
  },
  {
    id: 'crimson_carbon',
    name: 'Crimson Carbon',
    hex: '#dc2626',
    metalness: 0.78,
    roughness: 0.2,
    costGold: 250,
    costShards: 2,
  },
  {
    id: 'cobalt_storm',
    name: 'Cobalt Storm',
    hex: '#2563eb',
    metalness: 0.85,
    roughness: 0.18,
    costGold: 400,
    costShards: 4,
  },
  {
    id: 'emerald_sovereign',
    name: 'Emerald Sovereign',
    hex: '#059669',
    metalness: 0.8,
    roughness: 0.22,
    costGold: 600,
    costShards: 6,
  },
  {
    id: 'titanium_frost',
    name: 'Titanium Frost',
    hex: '#cbd5e1',
    metalness: 0.92,
    roughness: 0.15,
    costGold: 850,
    costShards: 8,
  },
];

export const UPGRADE_CATALOG = [
  {
    key: 'engineLevel' as const,
    label: 'Powertrain Core',
    detail: '+8% top speed & acceleration per tier',
    baseGold: 180,
    baseShards: 1,
    maxLevel: 4,
  },
  {
    key: 'turboLevel' as const,
    label: 'Aether Turbo',
    detail: '+15% boost capacity & recharge rate',
    baseGold: 220,
    baseShards: 2,
    maxLevel: 4,
  },
  {
    key: 'handlingLevel' as const,
    label: 'Apex Suspension',
    detail: '+10% cornering precision & grip',
    baseGold: 160,
    baseShards: 1,
    maxLevel: 4,
  },
  {
    key: 'agilityLevel' as const,
    label: 'Kinetic Exosuit',
    detail: '+12% sprint speed & jump impulse on foot',
    baseGold: 140,
    baseShards: 1,
    maxLevel: 4,
  },
];

export const TRIALS: TrialDefinition[] = [
  {
    id: 1,
    title: 'Trial I: First Ignition',
    district: 'Central Meridian Plaza',
    subtitle: 'Orient yourself on the boulevards around the Obelisk.',
    briefing:
      'Welcome to Meridian City. Hop onto the parked Apex Moto or sprint through the opening GPS beacons around Central Plaza to calibrate your navigation array.',
    recommendedVehicle: 'moto',
    timeLimitSec: 95,
    rewardGold: 180,
    rewardShards: 2,
    startPos: { x: 0, z: 18 },
    startHeading: 0,
    checkpoints: [
      { x: 0, z: -48, label: 'North Obelisk Gate' },
      { x: 56, z: -48, label: 'East Promenade Corner' },
      { x: 56, z: 0, label: 'Solar Fountain Crossing' },
      { x: 0, z: 0, label: 'Central Meridian Obelisk' },
    ],
  },
  {
    id: 2,
    title: 'Trial II: Harbour Sprint',
    district: 'Harbourfront Promenade',
    subtitle: 'Deliver encrypted tide charts along the coastal boulevard.',
    briefing:
      'The Maritime Guild needs telemetry synced before high tide. Ride south to the Harbourfront and sweep every coastal beacon along the seawall.',
    recommendedVehicle: 'moto',
    timeLimitSec: 90,
    rewardGold: 220,
    rewardShards: 2,
    startPos: { x: 0, z: 48 },
    startHeading: Math.PI,
    checkpoints: [
      { x: 0, z: 104, label: 'Harbour Archway' },
      { x: -56, z: 104, label: 'West Pier Terminal' },
      { x: -112, z: 104, label: 'Breakwater Lighthouse' },
      { x: -112, z: 56, label: 'Customs Overlook' },
      { x: -56, z: 56, label: 'Promenade Drop-off' },
    ],
  },
  {
    id: 3,
    title: 'Trial III: Skyline Relay',
    district: 'Financial Core',
    subtitle: 'Thread high-speed avenues beneath the glass towers.',
    briefing:
      'Signal relays in the Financial Core have drifted out of phase. Use the Valkyrie GT or Apex Moto to tag five tower intersections before the window closes.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 92,
    rewardGold: 260,
    rewardShards: 3,
    startPos: { x: 56, z: 0 },
    startHeading: -Math.PI / 2,
    checkpoints: [
      { x: 112, z: 0, label: 'Apex Exchange Plaza' },
      { x: 112, z: -56, label: 'North Spire Junction' },
      { x: 112, z: -112, label: 'Glass Canopy Terrace' },
      { x: 56, z: -112, label: 'Vault Boulevard' },
      { x: 56, z: -56, label: 'Mercantile Square' },
    ],
  },
  {
    id: 4,
    title: 'Trial IV: Old Quarter Echoes',
    district: 'Old Quarter Bazaar',
    subtitle: 'Collect ancient brass seals scattered through the western blocks.',
    briefing:
      'Four Meridian seals are hidden across the Old Quarter avenues. Thread the tighter blocks carefully and bring them back to the Courtyard Arch.',
    recommendedVehicle: 'moto',
    timeLimitSec: 98,
    rewardGold: 300,
    rewardShards: 3,
    startPos: { x: -56, z: 0 },
    startHeading: Math.PI / 2,
    checkpoints: [
      { x: -112, z: 0, label: 'Lantern Gate' },
      { x: -112, z: -56, label: 'Spice Market Corner' },
      { x: -112, z: -112, label: 'Clockmaker Courtyard' },
      { x: -56, z: -112, label: 'Archivist Steps' },
      { x: -56, z: -56, label: 'Old Quarter Shrine' },
    ],
  },
  {
    id: 5,
    title: 'Trial V: Ring Road Velocity',
    district: 'Outer Perimeter Ring',
    subtitle: 'Complete a full high-speed circuit around Meridian City.',
    briefing:
      'Push your turbo to the limit on the Outer Ring Boulevard. Hit every corner apex around the city perimeter before the timer expires.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 105,
    rewardGold: 360,
    rewardShards: 4,
    startPos: { x: 0, z: -112 },
    startHeading: -Math.PI / 2,
    checkpoints: [
      { x: 112, z: -112, label: 'Northeast Turn' },
      { x: 112, z: 0, label: 'East Straightaway' },
      { x: 112, z: 104, label: 'Harbour Southeast Bend' },
      { x: 0, z: 104, label: 'Seawall Chicane' },
      { x: -112, z: 104, label: 'West Pier Hairpin' },
      { x: -112, z: -112, label: 'Northwest Apex' },
      { x: 0, z: -112, label: 'North Ring Finish' },
    ],
  },
  {
    id: 6,
    title: 'Trial VI: Observatory Ascent',
    district: 'Northern Heights',
    subtitle: 'Escort telemetry crates up to the Meridian Observatory.',
    briefing:
      'Atmospheric interference is blinding the northern array. Take the Aegis Rover or Moto across the northern avenues and lock in every relay up to Observatory Dome.',
    recommendedVehicle: 'rover',
    timeLimitSec: 95,
    rewardGold: 410,
    rewardShards: 4,
    startPos: { x: 0, z: -56 },
    startHeading: 0,
    checkpoints: [
      { x: -56, z: -56, label: 'West Relay Post' },
      { x: -56, z: -112, label: 'North Foothill Crossing' },
      { x: 0, z: -158, label: 'Observatory Approach' },
      { x: 56, z: -158, label: 'Starlight Terrace' },
      { x: 0, z: -112, label: 'Summit Verification' },
    ],
  },
  {
    id: 7,
    title: 'Trial VII: Midnight Courier',
    district: 'Cross-City Express',
    subtitle: 'Diagonal sprint from West Pier to Northeast Towers.',
    briefing:
      'Every second counts on this cross-city courier run. Weave through downtown intersections from the West Harbour all the way to the Northeast Spire.',
    recommendedVehicle: 'moto',
    timeLimitSec: 88,
    rewardGold: 460,
    rewardShards: 5,
    startPos: { x: -112, z: 104 },
    startHeading: -Math.PI / 4,
    checkpoints: [
      { x: -56, z: 56, label: 'Southside Exchange' },
      { x: 0, z: 0, label: 'Central Obelisk' },
      { x: 56, z: -56, label: 'Midtown Atrium' },
      { x: 112, z: -112, label: 'Northeast Spire' },
      { x: 112, z: -158, label: 'Skyline Helipad' },
    ],
  },
  {
    id: 8,
    title: 'Trial VIII: Aether Conduit Sweep',
    district: 'Meridian Grid',
    subtitle: 'Activate six city-wide energy pylons in sequence.',
    briefing:
      'The power grid needs a synchronized reset across six downtown nodes. Chain your turbo boosts cleanly through the grid intersections.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 95,
    rewardGold: 520,
    rewardShards: 5,
    startPos: { x: 0, z: 0 },
    startHeading: 0,
    checkpoints: [
      { x: 56, z: 56, label: 'Node Alpha (SE)' },
      { x: 112, z: 56, label: 'Node Beta (East)' },
      { x: 56, z: -56, label: 'Node Gamma (NE)' },
      { x: -56, z: -56, label: 'Node Delta (NW)' },
      { x: -112, z: 56, label: 'Node Epsilon (West)' },
      { x: 0, z: 56, label: 'Node Omega (South)' },
    ],
  },
  {
    id: 9,
    title: 'Trial IX: Seawall Tempest',
    district: 'Coastal Boulevard',
    subtitle: 'Slalom the full eastern and southern waterfront at speed.',
    briefing:
      'Storm surges are testing the eastern floodgates. Race the entire waterfront perimeter from the Northeast Tower to the Far West Breakwater.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 92,
    rewardGold: 580,
    rewardShards: 6,
    startPos: { x: 112, z: -56 },
    startHeading: Math.PI,
    checkpoints: [
      { x: 112, z: 56, label: 'East Docks' },
      { x: 112, z: 104, label: 'Marina Headland' },
      { x: 56, z: 104, label: 'Ferry Concourse' },
      { x: 0, z: 104, label: 'Harbour Arch' },
      { x: -56, z: 104, label: 'West Wharf' },
      { x: -112, z: 104, label: 'Stormwall Beacon' },
    ],
  },
  {
    id: 10,
    title: 'Trial X: Shadow Intercept',
    district: 'Downtown Labyrinth',
    subtitle: 'Outpace a rogue courier across tight inner-city turns.',
    briefing:
      'A rogue drone dropped decoy transponders across the inner blocks. Hit all seven urban checkpoints with sharp cornering and zero wasted momentum.',
    recommendedVehicle: 'moto',
    timeLimitSec: 96,
    rewardGold: 660,
    rewardShards: 7,
    startPos: { x: -56, z: 56 },
    startHeading: 0,
    checkpoints: [
      { x: -56, z: 0, label: 'West Arcade' },
      { x: 0, z: -56, label: 'North Plaza' },
      { x: 56, z: 0, label: 'East Galleria' },
      { x: 0, z: 56, label: 'South Fountain' },
      { x: 56, z: 56, label: 'Foundry Street' },
      { x: 112, z: 0, label: 'Tower Plaza' },
      { x: 0, z: 0, label: 'Obelisk Intercept' },
    ],
  },
  {
    id: 11,
    title: 'Trial XI: Grand Meridian Endurance',
    district: 'All Districts',
    subtitle: 'Link every major landmark of Meridian City in one continuous run.',
    briefing:
      'The penultimate test demands mastery of the entire map. Link the Harbour, Old Quarter, Observatory, Financial Towers, and Central Obelisk in one unbroken drive.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 125,
    rewardGold: 780,
    rewardShards: 8,
    startPos: { x: 0, z: 104 },
    startHeading: 0,
    checkpoints: [
      { x: -112, z: 104, label: 'Breakwater Lighthouse' },
      { x: -112, z: -56, label: 'Old Quarter Gate' },
      { x: -56, z: -158, label: 'North Ridge Overlook' },
      { x: 0, z: -158, label: 'Observatory Dome' },
      { x: 112, z: -112, label: 'Skyline Citadel East' },
      { x: 112, z: 56, label: 'East Marina' },
      { x: 56, z: 104, label: 'Harbour Promenade' },
      { x: 0, z: 0, label: 'Central Meridian Obelisk' },
    ],
  },
  {
    id: 12,
    title: 'Trial XII: The Final Trial',
    district: 'Citadel Spire & Meridian Crown',
    subtitle: 'Conquer the ultimate championship circuit of Meridian City.',
    briefing:
      'Every district, every straightaway, every hairpin. Activate all nine Crown Beacons across Meridian City and return victorious to the Citadel Spire to claim the mantle of Meridian Champion.',
    recommendedVehicle: 'coupe',
    timeLimitSec: 132,
    rewardGold: 1200,
    rewardShards: 15,
    startPos: { x: 0, z: 22 },
    startHeading: 0,
    checkpoints: [
      { x: 0, z: -56, label: 'Crown Gate I — North' },
      { x: 112, z: -56, label: 'Crown Gate II — Exchange' },
      { x: 112, z: -158, label: 'Crown Gate III — North Spire' },
      { x: 0, z: -158, label: 'Crown Gate IV — Observatory' },
      { x: -112, z: -158, label: 'Crown Gate V — West Crest' },
      { x: -112, z: 0, label: 'Crown Gate VI — Old Quarter' },
      { x: -112, z: 104, label: 'Crown Gate VII — West Pier' },
      { x: 112, z: 104, label: 'Crown Gate VIII — East Marina' },
      { x: 0, z: 0, label: 'The Citadel Obelisk — Victory' },
    ],
  },
];

export const DEFAULT_PROFILE: PlayerProfile = {
  name: 'Meridian Runner',
  gold: 250,
  shards: 3,
  completedTrials: [],
  bestTimes: {},
  upgrades: {
    engineLevel: 0,
    turboLevel: 0,
    handlingLevel: 0,
    agilityLevel: 0,
  },
  ownedPaints: ['obsidian_gold'],
  activePaintId: 'obsidian_gold',
  dailyStreak: 0,
  lastDailyClaimDate: null,
};

export function getDistrictName(x: number, z: number): string {
  if (z > 82) return 'Harbourfront Promenade';
  if (z < -128) return 'Observatory Heights';
  if (Math.abs(x) < 42 && Math.abs(z) < 42) return 'Central Meridian Plaza';
  if (x > 42) return 'Financial Core';
  if (x < -42) return 'Old Quarter Bazaar';
  return 'Meridian Avenue';
}
