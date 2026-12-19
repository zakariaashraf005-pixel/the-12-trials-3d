import {
  Car,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Footprints,
  Gift,
  Map as MapIcon,
  Play,
  RotateCcw,
  Sun,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { PAINT_FINISHES, TRIALS, UPGRADE_CATALOG } from '../data/trials';
import type {
  CameraMode,
  HudSnapshot,
  PlayerProfile,
  TimeOfDay,
  TouchInputState,
  TrialResult,
  VehicleType,
} from '../types/game';
import { Minimap } from './Minimap';

interface OverlaysProps {
  hud: HudSnapshot;
  profile: PlayerProfile;
  dockOpen: boolean;
  onToggleDock: () => void;
  activeModal: 'none' | 'trials' | 'garage' | 'daily';
  onOpenModal: (modal: 'none' | 'trials' | 'garage' | 'daily') => void;
  trialResult: TrialResult | null;
  onDismissResult: () => void;
  cameraMode: CameraMode;
  onCycleCamera: () => void;
  timeOfDay: TimeOfDay;
  onChangeTimeOfDay: (tod: TimeOfDay) => void;
  muted: boolean;
  onToggleMute: () => void;
  onStartTrial: (trialId: number) => void;
  onCancelTrial: () => void;
  onSelectVehicle: (type: VehicleType) => void;
  onToggleMount: () => void;
  onBuyUpgrade: (key: keyof PlayerProfile['upgrades']) => void;
  onSelectOrBuyPaint: (paintId: string) => void;
  canClaimDaily: boolean;
  onClaimDaily: () => void;
  onTouchInput: (partial: Partial<TouchInputState>) => void;
}

function formatTimer(sec: number): string {
  const clamped = Math.max(0, sec);
  const mins = Math.floor(clamped / 60);
  const rem = Math.floor(clamped % 60);
  const tenths = Math.floor((clamped % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}.${tenths}`;
}

export function Overlays(props: OverlaysProps) {
  const {
    hud,
    profile,
    dockOpen,
    onToggleDock,
    activeModal,
    onOpenModal,
    trialResult,
    onDismissResult,
    cameraMode,
    onCycleCamera,
    timeOfDay,
    onChangeTimeOfDay,
    muted,
    onToggleMute,
    onStartTrial,
    onCancelTrial,
    onSelectVehicle,
    onToggleMount,
    onBuyUpgrade,
    onSelectOrBuyPaint,
    canClaimDaily,
    onClaimDaily,
    onTouchInput,
  } = props;

  const activeTrial = hud.activeTrialId
    ? TRIALS.find((t) => t.id === hud.activeTrialId) ?? null
    : null;

  const nextTrialId = Math.min(12, profile.completedTrials.length + 1);
  const completedCount = profile.completedTrials.length;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4 sm:p-5">
      {/* TOP BAR ROW */}
      <div className="flex items-start justify-between gap-4">
        {/* Top-Left Brand & Economy */}
        <div className="pointer-events-auto bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2.5 shadow-lg">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-base sm:text-lg font-bold tracking-wide text-slate-100 whitespace-nowrap">
              The 12 Trials
            </h1>
            <span className="text-xs text-slate-400 whitespace-nowrap hidden sm:inline">
              {completedCount}/12 Conquered
            </span>
          </div>
          <div className="mt-1 flex items-center gap-2.5 text-xs text-slate-300 font-mono-num">
            <span className="text-amber-400 font-semibold">{profile.gold.toLocaleString()} Gold</span>
            <span className="text-slate-600" aria-hidden="true">·</span>
            <span className="text-sky-400 font-semibold">{profile.shards} Shards</span>
          </div>
        </div>

        {/* Top-Center Active Trial GPS Strip */}
        {activeTrial ? (
          <div className="pointer-events-auto hidden md:flex items-center gap-5 bg-slate-950/92 border border-amber-500/40 rounded-xl px-5 py-2.5 shadow-lg">
            <div>
              <div className="text-xs font-semibold text-amber-400 whitespace-nowrap">
                {activeTrial.title}
              </div>
              <div className="text-sm font-semibold text-slate-100 whitespace-nowrap">
                {hud.checkpointLabel}
              </div>
            </div>
            <div className="h-7 w-px bg-slate-800" />
            <div className="flex items-center gap-4 text-xs font-mono-num text-slate-200">
              <div>
                <div className="text-[11px] text-slate-400">Gate</div>
                <div className="font-bold">
                  {hud.checkpointIndex + 1}/{hud.totalCheckpoints}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">GPS</div>
                <div className="font-bold text-amber-300">{hud.distanceToTarget}m</div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Time</div>
                <div
                  className={`font-bold ${
                    hud.timeRemaining < 15 ? 'text-rose-400' : 'text-slate-100'
                  }`}
                >
                  {formatTimer(hud.timeRemaining)}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onCancelTrial}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Abort
            </button>
          </div>
        ) : (
          <div className="pointer-events-auto hidden md:flex items-center gap-3 bg-slate-950/90 border border-slate-800 rounded-xl px-4 py-2 shadow-lg">
            <span className="text-xs text-slate-300 whitespace-nowrap">
              Free Roam · WASD Drive · Shift Turbo · F Mount · C Camera
            </span>
            <button
              type="button"
              onClick={() => onStartTrial(nextTrialId)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Start Trial {nextTrialId}
            </button>
          </div>
        )}

        {/* Top-Right Compact Minimap */}
        <div className="pointer-events-auto">
          <Minimap hud={hud} />
        </div>
      </div>

      {/* Mobile Compact Trial Banner */}
      {activeTrial && (
        <div className="pointer-events-auto md:hidden mt-2 self-center bg-slate-950/92 border border-amber-500/40 rounded-lg px-3.5 py-2 flex items-center gap-3 text-xs">
          <span className="font-semibold text-amber-400 truncate max-w-[130px]">
            {hud.checkpointLabel}
          </span>
          <span className="font-mono-num text-slate-200">{hud.distanceToTarget}m</span>
          <span className="font-mono-num font-bold text-slate-100">
            {formatTimer(hud.timeRemaining)}
          </span>
          <button
            type="button"
            onClick={onCancelTrial}
            className="text-slate-400 hover:text-white"
            aria-label="Abort Trial"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Nearby Vehicle Prompt (non-obtrusive lower-center hint) */}
      {!hud.mountedVehicle && hud.nearbyVehicleName && (
        <div className="pointer-events-auto self-center mb-2">
          <button
            type="button"
            onClick={onToggleMount}
            className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-lg shadow-lg transition-colors whitespace-nowrap"
          >
            Press F to Ride {hud.nearbyVehicleName}
          </button>
        </div>
      )}

      {/* MOBILE TOUCH CONTROLS (visible on small touch screens) */}
      <div className="pointer-events-none flex sm:hidden items-end justify-between w-full mb-2 px-1">
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ turn: -1 })}
            onPointerUp={() => onTouchInput({ turn: 0 })}
            onPointerLeave={() => onTouchInput({ turn: 0 })}
            className="w-12 h-12 rounded-xl bg-slate-950/85 border border-slate-700 text-slate-100 font-bold text-lg active:bg-amber-500 active:text-slate-950"
            aria-label="Turn Left"
          >
            ◀
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ turn: 1 })}
            onPointerUp={() => onTouchInput({ turn: 0 })}
            onPointerLeave={() => onTouchInput({ turn: 0 })}
            className="w-12 h-12 rounded-xl bg-slate-950/85 border border-slate-700 text-slate-100 font-bold text-lg active:bg-amber-500 active:text-slate-950"
            aria-label="Turn Right"
          >
            ▶
          </button>
        </div>
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onPointerDown={() => onTouchInput({ forward: -1 })}
            onPointerUp={() => onTouchInput({ forward: 0 })}
            onPointerLeave={() => onTouchInput({ forward: 0 })}
            className="px-3.5 h-12 rounded-xl bg-slate-950/85 border border-slate-700 text-slate-200 text-xs font-semibold"
          >
            Brake
          </button>
          <button
            type="button"
            onPointerDown={() => onTouchInput({ forward: 1, boost: true })}
            onPointerUp={() => onTouchInput({ forward: 0, boost: false })}
            onPointerLeave={() => onTouchInput({ forward: 0, boost: false })}
            className="px-4 h-12 rounded-xl bg-amber-500 text-slate-950 text-xs font-bold"
          >
            Turbo
          </button>
        </div>
      </div>

      {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK */}
      <div className="pointer-events-none flex flex-col items-center w-full">
        <button
          type="button"
          onClick={onToggleDock}
          className="pointer-events-auto flex items-center gap-1.5 px-3 py-1 text-[11px] font-medium text-slate-300 hover:text-white bg-slate-950/90 border border-slate-800 border-b-0 rounded-t-lg transition-colors whitespace-nowrap"
        >
          {dockOpen ? (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              Hide Controls
            </>
          ) : (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              Show Controls
            </>
          )}
        </button>

        {dockOpen && (
          <div className="pointer-events-auto w-full max-w-[960px] bg-slate-950/92 border border-slate-800 rounded-xl px-4 py-2.5 shadow-2xl flex flex-wrap items-center justify-between gap-3">
            {/* Telemetry: Speed & Boost */}
            <div className="flex items-center gap-3.5 min-w-[148px]">
              <div className="font-mono-num">
                <div className="text-xl font-bold leading-none text-slate-50">
                  {hud.speedKmh}
                  <span className="ml-1 text-[11px] font-medium text-slate-400">km/h</span>
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  {hud.mountedVehicleName ?? 'On Foot'}
                </div>
              </div>
              <div className="w-20">
                <div className="flex justify-between text-[10px] text-slate-400 font-mono-num mb-1">
                  <span>Turbo</span>
                  <span>{hud.boostPct}%</span>
                </div>
                <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 transition-[width] duration-75"
                    style={{ width: `${hud.boostPct}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="hidden lg:block h-7 w-px bg-slate-800" />

            {/* Vehicle Quick Switcher */}
            <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
              {(['moto', 'coupe', 'rover'] as VehicleType[]).map((vType) => {
                const active = hud.mountedVehicle === vType;
                const label = vType === 'moto' ? 'Moto' : vType === 'coupe' ? 'Coupe' : 'Rover';
                return (
                  <button
                    key={vType}
                    type="button"
                    onClick={() => onSelectVehicle(vType)}
                    className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                      active
                        ? 'bg-amber-500 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    <Car className="w-3.5 h-3.5" />
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  if (hud.mountedVehicle) onToggleMount();
                }}
                className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1 ${
                  hud.mountedVehicle === null
                    ? 'bg-amber-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Footprints className="w-3.5 h-3.5" />
                Foot
              </button>
            </div>

            {/* Camera & Time of Day */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onCycleCamera}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Cycle Camera View (C)"
              >
                <Eye className="w-3.5 h-3.5 text-sky-400" />
                {cameraMode === 'chase' ? 'Chase' : cameraMode === 'elevated' ? 'High' : 'Hood'}
              </button>
              <button
                type="button"
                onClick={() => {
                  const order: TimeOfDay[] = ['sunset', 'night', 'dawn', 'noon'];
                  const next = order[(order.indexOf(timeOfDay) + 1) % order.length];
                  onChangeTimeOfDay(next);
                }}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
                title="Cycle Time of Day"
              >
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                {timeOfDay.charAt(0).toUpperCase() + timeOfDay.slice(1)}
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className="p-2 text-slate-300 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-800 rounded-lg transition-colors shrink-0"
                aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Primary Navigation Modals */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onOpenModal('trials')}
                className="px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <MapIcon className="w-3.5 h-3.5" />
                12 Trials
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('garage')}
                className="px-3 py-1.5 text-xs font-medium text-slate-200 hover:text-white bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Wrench className="w-3.5 h-3.5 text-amber-400" />
                Garage
              </button>
              <button
                type="button"
                onClick={() => onOpenModal('daily')}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 border ${
                  canClaimDaily
                    ? 'text-amber-300 bg-amber-950/70 border-amber-500/60 hover:bg-amber-900/70'
                    : 'text-slate-300 bg-slate-900 border-slate-700 hover:text-white hover:bg-slate-800'
                }`}
              >
                <Gift className="w-3.5 h-3.5" />
                Daily
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 12 TRIALS MISSION SELECTOR MODAL */}
      {activeModal === 'trials' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-4xl max-h-[86vh] flex flex-col bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100">
                  Meridian City — The 12 Trials
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Complete story missions across Meridian City to earn Gold, Aether Shards, and unlock The Final Trial.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('none')}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900"
                aria-label="Close Trials"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
              {TRIALS.map((trial) => {
                const isDone = profile.completedTrials.includes(trial.id);
                const isUnlocked =
                  trial.id === 1 ||
                  profile.completedTrials.includes(trial.id - 1) ||
                  profile.completedTrials.includes(trial.id);
                const best = profile.bestTimes[trial.id];

                return (
                  <div
                    key={trial.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors ${
                      isDone
                        ? 'bg-slate-900/90 border-emerald-700/60'
                        : isUnlocked
                          ? 'bg-slate-900/80 border-slate-700'
                          : 'bg-slate-950 border-slate-800/80 opacity-65'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-100">{trial.title}</h3>
                        <span className="text-xs font-medium text-slate-400 whitespace-nowrap">
                          {isDone ? 'Completed' : isUnlocked ? 'Available' : 'Locked'}
                        </span>
                      </div>
                      <div className="mt-1 text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                        <span>{trial.district}</span>
                        <span aria-hidden="true">·</span>
                        <span>{trial.checkpoints.length} Gates</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-num">{trial.timeLimitSec}s Limit</span>
                      </div>
                      <p className="mt-2 text-xs text-slate-300 leading-relaxed">{trial.briefing}</p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-800/80">
                      <div className="text-xs font-mono-num text-slate-300">
                        <span className="text-amber-400 font-semibold">+{trial.rewardGold} Gold</span>
                        <span className="mx-1.5 text-slate-600">·</span>
                        <span className="text-sky-400 font-semibold">+{trial.rewardShards} Shards</span>
                        {best !== undefined && (
                          <>
                            <span className="mx-1.5 text-slate-600">·</span>
                            <span className="text-emerald-400">Best {best.toFixed(1)}s</span>
                          </>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={!isUnlocked}
                        onClick={() => {
                          onOpenModal('none');
                          onStartTrial(trial.id);
                        }}
                        className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                          isUnlocked
                            ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {isDone ? 'Replay' : 'Start Trial'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* GARAGE & UPGRADE SHOP MODAL */}
      {activeModal === 'garage' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-3xl max-h-[86vh] flex flex-col bg-slate-950 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
              <div>
                <h2 className="font-display text-xl font-bold text-slate-100">
                  Meridian Garage & Upgrades
                </h2>
                <div className="text-xs font-mono-num text-slate-300 mt-0.5">
                  <span className="text-amber-400 font-semibold">{profile.gold.toLocaleString()} Gold</span>
                  <span className="mx-2 text-slate-600">·</span>
                  <span className="text-sky-400 font-semibold">{profile.shards} Aether Shards</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('none')}
                className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900"
                aria-label="Close Garage"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 space-y-6">
              {/* Performance Upgrades */}
              <section>
                <h3 className="text-sm font-semibold text-slate-200 mb-3">
                  Fleet & Runner Upgrades
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {UPGRADE_CATALOG.map((item) => {
                    const level = profile.upgrades[item.key];
                    const maxed = level >= item.maxLevel;
                    const costGold = item.baseGold * (level + 1);
                    const costShards = item.baseShards * (level + 1);
                    const canAfford = !maxed && profile.gold >= costGold && profile.shards >= costShards;

                    return (
                      <div
                        key={item.key}
                        className="bg-slate-900 border border-slate-800 rounded-xl p-4 flex flex-col justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center justify-between">
                            <span className="text-sm font-bold text-slate-100">{item.label}</span>
                            <span className="text-xs font-mono-num text-amber-400">
                              Tier {level}/{item.maxLevel}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-1">{item.detail}</p>
                          <div className="mt-2.5 flex gap-1">
                            {Array.from({ length: item.maxLevel }).map((_, i) => (
                              <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-full ${
                                  i < level ? 'bg-amber-500' : 'bg-slate-800'
                                }`}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                          {maxed ? (
                            <span className="text-xs font-semibold text-emerald-400">Max Tier</span>
                          ) : (
                            <span className="text-xs font-mono-num text-slate-300">
                              {costGold} Gold · {costShards} Shards
                            </span>
                          )}
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onBuyUpgrade(item.key)}
                            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                              maxed
                                ? 'bg-slate-800 text-slate-500 cursor-default'
                                : canAfford
                                  ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                                  : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                            }`}
                          >
                            {maxed ? 'Maxed' : 'Upgrade'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Metallic Vehicle Paint Finishes */}
              <section>
                <h3 className="text-sm font-semibold text-slate-200 mb-3">
                  Metallic Vehicle Finishes
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {PAINT_FINISHES.map((paint) => {
                    const owned = profile.ownedPaints.includes(paint.id);
                    const equipped = profile.activePaintId === paint.id;
                    const canAfford =
                      profile.gold >= paint.costGold && profile.shards >= paint.costShards;

                    return (
                      <button
                        key={paint.id}
                        type="button"
                        disabled={!owned && !canAfford}
                        onClick={() => onSelectOrBuyPaint(paint.id)}
                        className={`text-left p-3.5 rounded-xl border transition-colors flex flex-col gap-2 ${
                          equipped
                            ? 'bg-slate-900 border-amber-500'
                            : 'bg-slate-900/70 border-slate-800 hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-5 h-5 rounded-md border border-white/20 shrink-0"
                            style={{ backgroundColor: paint.hex }}
                          />
                          <span className="text-xs font-bold text-slate-100">{paint.name}</span>
                        </div>
                        <div className="text-[11px] font-mono-num text-slate-400">
                          {equipped
                            ? 'Equipped'
                            : owned
                              ? 'Click to Equip'
                              : `${paint.costGold} Gold · ${paint.costShards} Shards`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {/* DAILY REWARD MODAL */}
      {activeModal === 'daily' && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-slate-100">Daily Supply Drop</h2>
              <button
                type="button"
                onClick={() => onOpenModal('none')}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-900"
                aria-label="Close Daily Reward"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Return to Meridian City each day to build your streak and claim bonus Gold and Aether Shards for garage upgrades.
            </p>
            <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-4 flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-400">Current Streak</div>
                <div className="text-lg font-bold font-mono-num text-slate-100">
                  Day {profile.dailyStreak + (canClaimDaily ? 1 : 0)}
                </div>
              </div>
              <div className="text-right font-mono-num">
                <div className="text-sm font-bold text-amber-400">
                  +{150 + Math.min(profile.dailyStreak, 6) * 50} Gold
                </div>
                <div className="text-xs font-semibold text-sky-400">
                  +{2 + Math.floor(Math.min(profile.dailyStreak, 6) / 2)} Shards
                </div>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => onOpenModal('none')}
                className="px-4 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-lg"
              >
                Close
              </button>
              <button
                type="button"
                disabled={!canClaimDaily}
                onClick={onClaimDaily}
                className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors ${
                  canClaimDaily
                    ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                {canClaimDaily ? 'Claim Reward' : 'Claimed Today'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TRIAL RESULT MODAL */}
      {trialResult && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4">
          <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-2xl p-6 shadow-2xl">
            <div className="flex items-center gap-3 mb-3">
              <div
                className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                  trialResult.success
                    ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                    : 'bg-rose-500/20 text-rose-400 border border-rose-500/40'
                }`}
              >
                {trialResult.success ? <Trophy className="w-5 h-5" /> : <Compass className="w-5 h-5" />}
              </div>
              <div>
                <h2 className="font-display text-lg font-bold text-slate-100">
                  {trialResult.success ? 'Trial Complete' : 'Trial Failed'}
                </h2>
                <div className="text-xs text-slate-400">
                  {TRIALS.find((t) => t.id === trialResult.trialId)?.title}
                </div>
              </div>
            </div>

            {trialResult.success ? (
              <div className="mt-4 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2 text-xs font-mono-num">
                <div className="flex justify-between">
                  <span className="text-slate-400">Completion Time</span>
                  <span className="text-slate-100 font-bold">
                    {trialResult.elapsedTime.toFixed(2)}s
                    {trialResult.isNewBest ? ' (New Best)' : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Gold Earned</span>
                  <span className="text-amber-400 font-bold">+{trialResult.rewardGold} Gold</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Aether Shards</span>
                  <span className="text-sky-400 font-bold">+{trialResult.rewardShards} Shards</span>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-xs text-slate-300 leading-relaxed">
                {trialResult.reason ?? 'You ran out of time. Upgrade your vehicle in the Garage or retry the run.'}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={onDismissResult}
                className="px-3.5 py-2 text-xs font-medium text-slate-300 hover:text-white bg-slate-900 border border-slate-800 rounded-lg"
              >
                Free Roam
              </button>
              <button
                type="button"
                onClick={() => {
                  const id = trialResult.trialId;
                  onDismissResult();
                  onStartTrial(id);
                }}
                className="px-3.5 py-2 text-xs font-medium text-slate-200 hover:text-white bg-slate-800 rounded-lg flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Retry
              </button>
              {trialResult.success && trialResult.trialId < 12 && (
                <button
                  type="button"
                  onClick={() => {
                    const next = trialResult.trialId + 1;
                    onDismissResult();
                    onStartTrial(next);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-slate-950 bg-amber-500 hover:bg-amber-400 rounded-lg"
                >
                  Next Trial
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
