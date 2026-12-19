import { useCallback, useEffect, useRef, useState } from 'react';
import { Overlays } from './components/Overlays';
import { DEFAULT_PROFILE, PAINT_FINISHES, UPGRADE_CATALOG } from './data/trials';
import { GameEngine } from './game/GameEngine';
import type {
  CameraMode,
  HudSnapshot,
  PlayerProfile,
  TimeOfDay,
  TouchInputState,
  TrialResult,
  VehicleType,
} from './types/game';

const STORAGE_KEY = 'the_12_trials_profile_v1';

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      upgrades: { ...DEFAULT_PROFILE.upgrades, ...(parsed.upgrades ?? {}) },
      completedTrials: Array.isArray(parsed.completedTrials) ? parsed.completedTrials : [],
      bestTimes: parsed.bestTimes ?? {},
      ownedPaints: Array.isArray(parsed.ownedPaints)
        ? parsed.ownedPaints
        : DEFAULT_PROFILE.ownedPaints,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  boostPct: 100,
  playerX: 0,
  playerZ: 22,
  playerHeading: 0,
  mountedVehicle: 'moto',
  mountedVehicleName: 'Apex Moto',
  nearbyVehicleName: null,
  activeTrialId: null,
  checkpointIndex: 0,
  totalCheckpoints: 0,
  checkpointLabel: 'Free Roam — Meridian City',
  distanceToTarget: 0,
  timeRemaining: 0,
  elapsedTime: 0,
  districtName: 'Central Meridian Plaza',
  vehicles: [],
  targetPos: null,
  allTrialCheckpoints: [],
};

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [profile, setProfile] = useState<PlayerProfile>(() => loadProfile());
  const profileRef = useRef<PlayerProfile>(profile);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [dockOpen, setDockOpen] = useState(true);
  const [activeModal, setActiveModal] = useState<'none' | 'trials' | 'garage' | 'daily'>('none');
  const [trialResult, setTrialResult] = useState<TrialResult | null>(null);
  const [cameraMode, setCameraMode] = useState<CameraMode>('chase');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('sunset');
  const [muted, setMuted] = useState(false);
  const [contextLost, setContextLost] = useState(false);

  // Sync profile to localStorage and engine
  useEffect(() => {
    profileRef.current = profile;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // ignore storage quota errors
    }
    engineRef.current?.setUpgrades(profile.upgrades);
    const paint =
      PAINT_FINISHES.find((p) => p.id === profile.activePaintId) ?? PAINT_FINISHES[0];
    engineRef.current?.setPaintFinish(paint);
  }, [profile]);

  // Pause physics when a modal or result screen is open
  useEffect(() => {
    engineRef.current?.setPaused(activeModal !== 'none' || trialResult !== null);
  }, [activeModal, trialResult]);

  // Global shortcut: 'H' toggles HUD dock
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyH' && activeModal === 'none') {
        setDockOpen((prev) => !prev);
      } else if (e.code === 'Escape') {
        setActiveModal('none');
        setTrialResult(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeModal]);

  const handleTrialComplete = useCallback((result: TrialResult) => {
    if (!result.success) {
      setTrialResult(result);
      return;
    }

    const current = profileRef.current;
    const prevBest = current.bestTimes[result.trialId];
    const isNewBest = prevBest === undefined || result.elapsedTime < prevBest;
    const alreadyCompleted = current.completedTrials.includes(result.trialId);

    // Repeat runs grant 50% gold & 1 shard; first completion grants full reward
    const earnedGold = alreadyCompleted ? Math.round(result.rewardGold * 0.5) : result.rewardGold;
    const earnedShards = alreadyCompleted ? 1 : result.rewardShards;

    setProfile((prev) => {
      const nextCompleted = prev.completedTrials.includes(result.trialId)
        ? prev.completedTrials
        : [...prev.completedTrials, result.trialId].sort((a, b) => a - b);
      const nextBest = { ...prev.bestTimes };
      if (nextBest[result.trialId] === undefined || result.elapsedTime < nextBest[result.trialId]) {
        nextBest[result.trialId] = result.elapsedTime;
      }
      return {
        ...prev,
        gold: prev.gold + earnedGold,
        shards: prev.shards + earnedShards,
        completedTrials: nextCompleted,
        bestTimes: nextBest,
      };
    });

    setTrialResult({
      ...result,
      rewardGold: earnedGold,
      rewardShards: earnedShards,
      isNewBest,
    });
  }, []);

  // Mount Three.js engine once inside isolated ref container
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    const initialPaint =
      PAINT_FINISHES.find((p) => p.id === profileRef.current.activePaintId) ?? PAINT_FINISHES[0];

    const engine = new GameEngine(
      container,
      {
        onHudUpdate: (snap) => setHud(snap),
        onTrialComplete: handleTrialComplete,
        onContextLost: (lost) => setContextLost(lost),
      },
      profileRef.current.upgrades,
      initialPaint
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [handleTrialComplete]);

  const handleStartTrial = useCallback((trialId: number) => {
    setTrialResult(null);
    engineRef.current?.startTrial(trialId);
  }, []);

  const handleCancelTrial = useCallback(() => {
    engineRef.current?.cancelTrial();
  }, []);

  const handleCycleCamera = useCallback(() => {
    const next = engineRef.current?.cycleCameraMode();
    if (next) setCameraMode(next);
  }, []);

  const handleChangeTimeOfDay = useCallback((tod: TimeOfDay) => {
    setTimeOfDay(tod);
    engineRef.current?.setTimeOfDay(tod);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      engineRef.current?.setMuted(next);
      return next;
    });
  }, []);

  const handleSelectVehicle = useCallback((type: VehicleType) => {
    engineRef.current?.switchVehicleType(type);
  }, []);

  const handleToggleMount = useCallback(() => {
    engineRef.current?.toggleMount();
  }, []);

  const handleBuyUpgrade = useCallback((key: keyof PlayerProfile['upgrades']) => {
    const item = UPGRADE_CATALOG.find((u) => u.key === key);
    if (!item) return;
    setProfile((prev) => {
      const level = prev.upgrades[key];
      if (level >= item.maxLevel) return prev;
      const costGold = item.baseGold * (level + 1);
      const costShards = item.baseShards * (level + 1);
      if (prev.gold < costGold || prev.shards < costShards) return prev;
      engineRef.current?.playUpgradeSfx();
      return {
        ...prev,
        gold: prev.gold - costGold,
        shards: prev.shards - costShards,
        upgrades: {
          ...prev.upgrades,
          [key]: level + 1,
        },
      };
    });
  }, []);

  const handleSelectOrBuyPaint = useCallback((paintId: string) => {
    const paint = PAINT_FINISHES.find((p) => p.id === paintId);
    if (!paint) return;
    setProfile((prev) => {
      if (prev.ownedPaints.includes(paintId)) {
        return { ...prev, activePaintId: paintId };
      }
      if (prev.gold < paint.costGold || prev.shards < paint.costShards) return prev;
      engineRef.current?.playUpgradeSfx();
      return {
        ...prev,
        gold: prev.gold - paint.costGold,
        shards: prev.shards - paint.costShards,
        ownedPaints: [...prev.ownedPaints, paintId],
        activePaintId: paintId,
      };
    });
  }, []);

  const todayKey = getTodayKey();
  const canClaimDaily = profile.lastDailyClaimDate !== todayKey;

  const handleClaimDaily = useCallback(() => {
    if (!canClaimDaily) return;
    setProfile((prev) => {
      const bonusGold = 150 + Math.min(prev.dailyStreak, 6) * 50;
      const bonusShards = 2 + Math.floor(Math.min(prev.dailyStreak, 6) / 2);
      engineRef.current?.playUpgradeSfx();
      return {
        ...prev,
        gold: prev.gold + bonusGold,
        shards: prev.shards + bonusShards,
        dailyStreak: prev.dailyStreak + 1,
        lastDailyClaimDate: todayKey,
      };
    });
  }, [canClaimDaily, todayKey]);

  const handleTouchInput = useCallback((partial: Partial<TouchInputState>) => {
    engineRef.current?.setTouchInput(partial);
  }, []);

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-slate-950">
      {/* Isolated WebGL canvas mount */}
      <div ref={canvasMountRef} className="w-full h-full" />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/95 p-6 text-center">
          <div className="max-w-sm bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h2 className="font-display text-lg font-bold text-slate-100">
              Graphics Context Restoring
            </h2>
            <p className="mt-2 text-xs text-slate-400">
              WebGL rendering was temporarily interrupted. Meridian City will resume automatically once restored.
            </p>
          </div>
        </div>
      )}

      {/* Semantic HUD & Modals */}
      <Overlays
        hud={hud}
        profile={profile}
        dockOpen={dockOpen}
        onToggleDock={() => setDockOpen((v) => !v)}
        activeModal={activeModal}
        onOpenModal={setActiveModal}
        trialResult={trialResult}
        onDismissResult={() => setTrialResult(null)}
        cameraMode={cameraMode}
        onCycleCamera={handleCycleCamera}
        timeOfDay={timeOfDay}
        onChangeTimeOfDay={handleChangeTimeOfDay}
        muted={muted}
        onToggleMute={handleToggleMute}
        onStartTrial={handleStartTrial}
        onCancelTrial={handleCancelTrial}
        onSelectVehicle={handleSelectVehicle}
        onToggleMount={handleToggleMount}
        onBuyUpgrade={handleBuyUpgrade}
        onSelectOrBuyPaint={handleSelectOrBuyPaint}
        canClaimDaily={canClaimDaily}
        onClaimDaily={handleClaimDaily}
        onTouchInput={handleTouchInput}
      />
    </main>
  );
}
