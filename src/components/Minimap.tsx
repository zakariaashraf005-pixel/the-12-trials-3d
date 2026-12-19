import { useEffect, useRef } from 'react';
import { ROAD_X, ROAD_Z } from '../game/worldBuilder';
import type { HudSnapshot } from '../types/game';

interface MinimapProps {
  hud: HudSnapshot;
}

export function Minimap({ hud }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 148;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== size * dpr) {
      canvas.width = size * dpr;
      canvas.height = size * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;
    const r = size / 2 - 4;
    const scale = 0.44; // world units -> pixels

    // Circular radar mask
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = '#070e1c';
    ctx.fill();
    ctx.clip();

    // Helper: world -> radar coordinates (North up)
    const toMap = (wx: number, wz: number) => ({
      x: cx + (wx - hud.playerX) * scale,
      y: cy + (wz - hud.playerZ) * scale,
    });

    // Draw harbour water zone (+Z > 132)
    const waterTop = toMap(0, 132).y;
    ctx.fillStyle = '#0c2c4a';
    ctx.fillRect(0, waterTop, size, size);

    // Draw Meridian City street grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.34)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    for (const rx of ROAD_X) {
      const p1 = toMap(rx, -170);
      const p2 = toMap(rx, 118);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
    for (const rz of ROAD_Z) {
      const p1 = toMap(-124, rz);
      const p2 = toMap(124, rz);
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
    }
    ctx.stroke();

    // Central Obelisk marker
    const ob = toMap(0, 0);
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(ob.x, ob.y, 9, 0, Math.PI * 2);
    ctx.stroke();

    // Draw parked vehicles
    for (const v of hud.vehicles) {
      const vp = toMap(v.x, v.z);
      ctx.fillStyle = v.type === 'moto' ? '#38bdf8' : v.type === 'coupe' ? '#f59e0b' : '#10b981';
      ctx.beginPath();
      ctx.arc(vp.x, vp.y, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw remaining trial checkpoints & GPS route
    if (hud.targetPos) {
      const tp = toMap(hud.targetPos.x, hud.targetPos.z);

      // GPS guide line
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.2;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tp.x, tp.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Clamp target indicator to radar perimeter if outside radius
      const dx = tp.x - cx;
      const dy = tp.y - cy;
      const dist = Math.hypot(dx, dy);
      const maxR = r - 9;
      const mx = dist > maxR ? cx + (dx / dist) * maxR : tp.x;
      const my = dist > maxR ? cy + (dy / dist) * maxR : tp.y;

      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Draw Player heading arrow at center
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-hud.playerHeading);
    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.6, 5.2);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.6, 5.2);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Compass 'N' mark
    ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
    ctx.font = '700 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('N', cx, 14);

    ctx.restore();

    // Outer subtle metallic ring
    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }, [hud]);

  return (
    <div className="relative flex flex-col items-center">
      <canvas
        ref={canvasRef}
        className="w-[148px] h-[148px] rounded-full shadow-lg"
        aria-label="Meridian City GPS Minimap"
      />
      <div className="mt-1.5 text-[11px] font-medium text-slate-300 bg-slate-950/90 border border-slate-800 px-2.5 py-0.5 rounded-md whitespace-nowrap">
        {hud.districtName}
      </div>
    </div>
  );
}
