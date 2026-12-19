import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphaltMap: THREE.CanvasTexture;
  facadeWarmMap: THREE.CanvasTexture;
  facadeGlassMap: THREE.CanvasTexture;
  facadeDarkMap: THREE.CanvasTexture;
  plazaTileMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  dispose: () => void;
}

function configureTexture(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function createAsphaltCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base dark asphalt
  ctx.fillStyle = '#1e2430';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * 512;
    const py = Math.abs(y) * 512;
    const shade = 24 + (i % 22);
    ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${shade + 10})`;
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(10, 14, 20, 0.25)';
  ctx.fillRect(96, 0, 64, 512);
  ctx.fillRect(352, 0, 64, 512);

  // Outer shoulder solid white lines
  ctx.fillStyle = 'rgba(226, 232, 240, 0.72)';
  ctx.fillRect(22, 0, 7, 512);
  ctx.fillRect(483, 0, 7, 512);

  // Center double amber dashes
  ctx.fillStyle = 'rgba(245, 158, 11, 0.88)';
  for (let y = 18; y < 512; y += 64) {
    ctx.fillRect(252, y, 8, 34);
  }

  return canvas;
}

function createFacadeCanvas(
  baseBg: string,
  frameColor: string,
  litColors: string[],
  unlitColor: string,
  seed: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = baseBg;
  ctx.fillRect(0, 0, 512, 512);

  const cols = 8;
  const rows = 16;
  const cellW = 512 / cols;
  const cellH = 512 / rows;

  // Horizontal structural ledges
  ctx.fillStyle = frameColor;
  for (let r = 0; r < rows; r++) {
    ctx.fillRect(0, r * cellH, 512, 4);
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = Math.abs(Math.sin((r * 19 + c * 7 + seed * 31) * 12.9898) * 43758.5453) % 1;
      const isLit = h > 0.42;
      const wx = c * cellW + 7;
      const wy = r * cellH + 7;
      const ww = cellW - 14;
      const wh = cellH - 12;

      if (isLit) {
        const pick = litColors[Math.floor(h * 100) % litColors.length];
        const grad = ctx.createLinearGradient(wx, wy, wx, wy + wh);
        grad.addColorStop(0, pick);
        grad.addColorStop(1, '#1e293b');
        ctx.fillStyle = grad;
      } else {
        ctx.fillStyle = unlitColor;
      }
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle glass highlight line
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(wx, wy, ww, 2);
    }
  }

  return canvas;
}

function createPlazaCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  const tiles = 8;
  const step = 512 / tiles;
  for (let y = 0; y < tiles; y++) {
    for (let x = 0; x < tiles; x++) {
      const alt = (x + y) % 2 === 0;
      ctx.fillStyle = alt ? '#39475c' : '#2f3c4f';
      ctx.fillRect(x * step + 2, y * step + 2, step - 4, step - 4);
    }
  }

  // Subtle brass inlay border lines
  ctx.strokeStyle = 'rgba(217, 119, 6, 0.25)';
  ctx.lineWidth = 3;
  ctx.strokeRect(4, 4, 504, 504);

  return canvas;
}

function createContactShadowCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.72)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.35)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return canvas;
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const asphaltMap = configureTexture(createAsphaltCanvas(), maxAniso, 1, 1, true);
  const facadeWarmMap = configureTexture(
    createFacadeCanvas('#3b3532', '#26211f', ['#f59e0b', '#fcd34d', '#fb923c'], '#1f242e', 1),
    maxAniso,
    1,
    2,
    true
  );
  const facadeGlassMap = configureTexture(
    createFacadeCanvas('#182436', '#0f172a', ['#38bdf8', '#7dd3fc', '#fde68a', '#bae6fd'], '#111b2a', 2),
    maxAniso,
    1,
    3,
    true
  );
  const facadeDarkMap = configureTexture(
    createFacadeCanvas('#1e2533', '#0f172a', ['#fbbf24', '#38bdf8', '#e2e8f0'], '#121824', 3),
    maxAniso,
    1,
    2,
    true
  );
  const plazaTileMap = configureTexture(createPlazaCanvas(), maxAniso, 6, 6, true);
  const contactShadowMap = configureTexture(createContactShadowCanvas(), 1, 1, 1, true);
  contactShadowMap.wrapS = THREE.ClampToEdgeWrapping;
  contactShadowMap.wrapT = THREE.ClampToEdgeWrapping;

  return {
    asphaltMap,
    facadeWarmMap,
    facadeGlassMap,
    facadeDarkMap,
    plazaTileMap,
    contactShadowMap,
    dispose: () => {
      asphaltMap.dispose();
      facadeWarmMap.dispose();
      facadeGlassMap.dispose();
      facadeDarkMap.dispose();
      plazaTileMap.dispose();
      contactShadowMap.dispose();
    },
  };
}
