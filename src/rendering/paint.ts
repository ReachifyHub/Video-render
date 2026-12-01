import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

const rnd = (seed: number, step: number): number => {
  const x = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const makeCanvasTexture = (
  key: string,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  options: { repeat?: [number, number]; srgb?: boolean; anisotropy?: number } = {},
): THREE.CanvasTexture => {
  if (cache.has(key)) return cache.get(key)!;
  const cv = document.createElement('canvas');
  cv.width = width;
  cv.height = height;
  const ctx = cv.getContext('2d')!;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = options.srgb === false ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = options.anisotropy ?? 8;
  if (options.repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(options.repeat[0], options.repeat[1]);
  }
  tex.needsUpdate = true;
  cache.set(key, tex);
  return tex;
};

export const paintedWoodTexture = (
  key: string = 'wood_floor',
  baseHex: string = '#c88c52',
  seamHex: string = '#6e4523',
  repeat: [number, number] = [3, 3],
): THREE.CanvasTexture =>
  makeCanvasTexture(
    key,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = baseHex;
      g.fillRect(0, 0, w, h);
      const planks = 6;
      const ph = h / planks;
      for (let i = 0; i < planks; i++) {
        const shade = rnd(i + 1, 3) * 18 - 9;
        g.fillStyle =
          shade > 0 ? 'rgba(255,240,210,0.08)' : 'rgba(60,30,10,0.08)';
        g.fillRect(0, i * ph, w, ph);
        // Subtle painted wood grain lines
        g.strokeStyle = 'rgba(90,48,20,0.16)';
        g.lineWidth = 2;
        for (let k = 0; k < 5; k++) {
          const y = i * ph + (k + 0.5) * (ph / 5);
          g.beginPath();
          g.moveTo(0, y);
          g.bezierCurveTo(
            w * 0.33,
            y + (rnd(i * 10 + k, 1) - 0.5) * 10,
            w * 0.66,
            y + (rnd(i * 10 + k, 2) - 0.5) * 10,
            w,
            y,
          );
          g.stroke();
        }
        g.fillStyle = seamHex;
        g.fillRect(0, i * ph, w, 4);
        const jointX = ((i * 193 + 90) % (w - 40)) + 20;
        g.fillRect(jointX, i * ph, 4, ph);
      }
    },
    { repeat },
  );

export const paintedBrickTexture = (
  key: string = 'brick_wall',
  brickHex: string = '#c95e47',
  mortarHex: string = '#dfd2c3',
  repeat: [number, number] = [2, 2],
): THREE.CanvasTexture =>
  makeCanvasTexture(
    key,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = mortarHex;
      g.fillRect(0, 0, w, h);
      const rows = 8;
      const cols = 4;
      const rh = h / rows;
      const cw = w / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw * 0.5);
        for (let c = -1; c <= cols; c++) {
          const x = c * cw + offset + 4;
          const y = r * rh + 4;
          g.fillStyle = brickHex;
          g.fillRect(x, y, cw - 8, rh - 8);
          const v = rnd(r * 13 + c, 7);
          g.fillStyle =
            v > 0.5 ? 'rgba(255,220,180,0.12)' : 'rgba(40,15,10,0.12)';
          g.fillRect(x, y, cw - 8, rh - 8);
        }
      }
    },
    { repeat },
  );

export const paintedTileTexture = (
  key: string = 'kitchen_tile',
  lightHex: string = '#f3ece0',
  altHex: string = '#d9e3e8',
  repeat: [number, number] = [4, 4],
): THREE.CanvasTexture =>
  makeCanvasTexture(
    key,
    256,
    256,
    (g, w, h) => {
      const n = 2;
      const s = w / n;
      for (let y = 0; y < n; y++) {
        for (let x = 0; x < n; x++) {
          g.fillStyle = (x + y) % 2 === 0 ? lightHex : altHex;
          g.fillRect(x * s, y * s, s, s);
          g.strokeStyle = 'rgba(40,45,60,0.22)';
          g.lineWidth = 4;
          g.strokeRect(x * s + 2, y * s + 2, s - 4, s - 4);
        }
      }
    },
    { repeat },
  );

export const paintedGrassTexture = (
  key: string = 'grass_painted',
  repeat: [number, number] = [10, 10],
): THREE.CanvasTexture =>
  makeCanvasTexture(
    key,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#73b856';
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 180; i++) {
        const x = rnd(i, 1) * w;
        const y = rnd(i, 2) * h;
        const r = 12 + rnd(i, 3) * 24;
        g.fillStyle =
          i % 2 === 0 ? 'rgba(154,212,92,0.32)' : 'rgba(72,140,56,0.28)';
        g.beginPath();
        g.ellipse(x, y, r, r * 0.6, 0, 0, Math.PI * 2);
        g.fill();
      }
    },
    { repeat },
  );

export const paintedMarbleTexture = (
  key: string = 'marble_plaza',
  repeat: [number, number] = [4, 4],
): THREE.CanvasTexture =>
  makeCanvasTexture(
    key,
    512,
    512,
    (g, w, h) => {
      g.fillStyle = '#eee8de';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(165,155,140,0.32)';
      g.lineWidth = 3;
      for (let i = 0; i < 14; i++) {
        g.beginPath();
        const y0 = rnd(i, 1) * h;
        g.moveTo(0, y0);
        g.bezierCurveTo(
          w * 0.35,
          y0 + (rnd(i, 2) - 0.5) * 90,
          w * 0.65,
          y0 + (rnd(i, 3) - 0.5) * 90,
          w,
          y0 + (rnd(i, 4) - 0.5) * 40,
        );
        g.stroke();
      }
      g.strokeStyle = 'rgba(120,110,100,0.35)';
      g.lineWidth = 5;
      g.strokeRect(0, 0, w, h);
      g.beginPath();
      g.moveTo(w / 2, 0);
      g.lineTo(w / 2, h);
      g.moveTo(0, h / 2);
      g.lineTo(w, h / 2);
      g.stroke();
    },
    { repeat },
  );

export const paintedCloudTexture = (key: string = 'cloud_puff'): THREE.CanvasTexture =>
  makeCanvasTexture(key, 256, 160, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    const puffs = [
      [85, 95, 48, 36],
      [130, 74, 58, 46],
      [176, 98, 44, 34],
      [130, 108, 72, 28],
    ];
    g.fillStyle = '#ffffff';
    for (const [cx, cy, rx, ry] of puffs) {
      g.beginPath();
      g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      g.fill();
    }
  });

/**
 * Dynamic Canvas2D texture helper for smartphone banking screen & giant spending billboard.
 */
export function drawBankingScreen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  opts: {
    mode: 'normal' | 'counting' | 'locked' | 'ringing' | 'unmoved';
    zeroCount: number;
    pulse: number;
  },
) {
  ctx.clearRect(0, 0, w, h);
  const bg =
    opts.mode === 'locked' || opts.mode === 'ringing' ? '#2c0b12' : '#0b1c2c';
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Header bar
  ctx.fillStyle =
    opts.mode === 'locked' || opts.mode === 'ringing' ? '#ef4444' : '#10b981';
  ctx.fillRect(0, 0, w, 58);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 26px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    opts.mode === 'locked'
      ? 'SECURITY LOCKDOWN'
      : opts.mode === 'ringing'
        ? 'INCOMING CALL: BLOCKED'
        : 'CHECKING ACCOUNT',
    w / 2,
    38,
  );

  if (opts.mode === 'ringing') {
    ctx.fillStyle = '#fee2e2';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText('WASHINGTON, D.C.', w / 2, h * 0.38);
    ctx.fillStyle = '#f87171';
    ctx.font = 'bold 26px sans-serif';
    ctx.fillText('FEDERAL RESERVE', w / 2, h * 0.48);
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.72, 46 + opts.pulse * 12, 0, Math.PI * 2);
    ctx.fillStyle = '#ef4444';
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText('ANSWER', w / 2, h * 0.74);
    return;
  }

  // Balance label
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('AVAILABLE BALANCE', w / 2, Math.round(h * 0.24));

  const zeros = '0'.repeat(Math.max(0, Math.min(12, Math.round(opts.zeroCount))));
  const raw = `1${zeros}`;
  const formatted = `$${raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`;

  ctx.fillStyle = opts.mode === 'locked' ? '#fca5a5' : '#fef08a';
  const fontSize = w > 500 ? 52 : formatted.length > 11 ? 34 : 44;
  ctx.font = `bold ${fontSize}px monospace`;
  ctx.fillText(formatted, w / 2, Math.round(h * 0.4));

  // Simple chart bars
  const barColors = ['#10b981', '#34d399', '#fbbf24'];
  const baseY = Math.round(h * 0.88);
  const barW = Math.round(w * 0.095);
  const gap = Math.round(w * 0.04);
  const startX = Math.round((w - (6 * barW + 5 * gap)) / 2);
  for (let i = 0; i < 6; i++) {
    const bh = i === 5 ? Math.round(h * 0.34) : Math.round(h * (0.06 + i * 0.025));
    ctx.fillStyle = opts.mode === 'locked' ? '#ef4444' : barColors[i % 3];
    ctx.fillRect(startX + i * (barW + gap), baseY - bh, barW, bh);
  }

  if (opts.mode === 'locked') {
    ctx.save();
    ctx.translate(w / 2, h * 0.56);
    ctx.rotate(-0.14);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(-140, -34, 280, 68);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.strokeRect(-140, -34, 280, 68);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 32px sans-serif';
    ctx.fillText('ACCOUNT FROZEN', 0, 11);
    ctx.restore();
  }
}

export function drawClockFace(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  minuteProgress: number,
) {
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2;
  const r = w * 0.44;
  ctx.fillStyle = '#fdf8ec';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#1f1624';
  ctx.stroke();

  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 16), cy + Math.sin(a) * (r - 16));
    ctx.lineTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.stroke();
  }

  // Hour hand near 11:55
  const hAngle = ((11 + (50 + minuteProgress * 9) / 60) / 12) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(hAngle) * (r * 0.52), cy + Math.sin(hAngle) * (r * 0.52));
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#1f1624';
  ctx.stroke();

  // Minute hand sweeping toward 12:00 (lunch!)
  const mAngle = ((50 + minuteProgress * 9) / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(mAngle) * (r * 0.78), cy + Math.sin(mAngle) * (r * 0.78));
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.fillStyle = '#1f1624';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
}
