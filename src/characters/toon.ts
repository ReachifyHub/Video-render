import { CharacterPoseState, FacialExpression } from '../animation/characterAnimation';

export type P2 = [number, number];
export const INK = '#241726';
const rad = (deg: number) => (deg * Math.PI) / 180;

const rnd = (seed: number, step: number): number => {
  const v = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export class Pen {
  g: CanvasRenderingContext2D;
  ol = 12;
  rot: number[] | null = null;

  constructor(g: CanvasRenderingContext2D) {
    this.g = g;
  }

  P(x: number, y: number): P2 {
    if (!this.rot) return [x, y];
    const [a, cx, cy, dx = 0, dy = 0] = this.rot;
    const c = Math.cos(a);
    const s = Math.sin(a);
    return [
      cx + (x - cx) * c - (y - cy) * s + dx,
      cy + (x - cx) * s + (y - cy) * c + dy,
    ];
  }

  path(pts: P2[], close: boolean) {
    const g = this.g;
    g.beginPath();
    pts.forEach((p, i) => {
      const [x, y] = this.P(p[0], p[1]);
      if (i) g.lineTo(x, y);
      else g.moveTo(x, y);
    });
    if (close) g.closePath();
  }

  poly(pts: P2[], fill: string | null, ol?: number) {
    const g = this.g;
    const w = ol ?? this.ol;
    this.path(pts, true);
    if (fill) {
      g.fillStyle = fill;
      g.fill();
    }
    if (w) {
      g.lineWidth = w;
      g.strokeStyle = INK;
      g.lineJoin = 'round';
      g.stroke();
    }
  }

  ell(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    fill: string | null,
    ol?: number,
    a0 = 0,
    a1 = 360,
    rot = 0,
  ) {
    const r = rad(rot);
    const pts: P2[] = [];
    for (let i = 0; i <= 40; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / 40);
      const x = rx * Math.cos(a);
      const y = ry * Math.sin(a);
      pts.push([
        cx + x * Math.cos(r) - y * Math.sin(r),
        cy + x * Math.sin(r) + y * Math.cos(r),
      ]);
    }
    this.poly(pts, fill, ol);
  }

  line(pts: P2[], fill: string, w: number, ink = true) {
    const g = this.g;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (ink) {
      this.path(pts, false);
      g.strokeStyle = INK;
      g.lineWidth = w + 2 * this.ol * 0.85;
      g.stroke();
    }
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  stroke(pts: P2[], w: number, fill = INK) {
    const g = this.g;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    this.path(pts, false);
    g.strokeStyle = fill;
    g.lineWidth = w;
    g.stroke();
  }

  arc(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    a0: number,
    a1: number,
    w: number,
    fill = INK,
  ) {
    const pts: P2[] = [];
    for (let i = 0; i <= 20; i++) {
      const a = rad(a0 + ((a1 - a0) * i) / 20);
      pts.push([cx + rx * Math.cos(a), cy + ry * Math.sin(a)]);
    }
    this.stroke(pts, w, fill);
  }

  dot(cx: number, cy: number, r: number, fill = INK) {
    const [x, y] = this.P(cx, cy);
    this.g.beginPath();
    this.g.arc(x, y, r, 0, Math.PI * 2);
    this.g.fillStyle = fill;
    this.g.fill();
  }

  shadedFill(
    pts: P2[],
    base: string,
    shadow: string,
    light: number,
    R: number,
    shift = 0.45,
  ) {
    const g = this.g;
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const [gx, gy] = this.P(
      cx + Math.cos(light) * shift * R,
      cy + Math.sin(light) * shift * R,
    );
    const gr = g.createRadialGradient(gx, gy, 0, gx, gy, 1.25 * R);
    gr.addColorStop(0, base);
    gr.addColorStop(0.84, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  gradFill(pts: P2[], base: string, shadow: string, light: number) {
    const g = this.g;
    const dx = Math.cos(light);
    const dy = Math.sin(light);
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    let lo = Infinity;
    let hi = -Infinity;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
      const d = x * dx + y * dy;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const dc = cx * dx + cy * dy;
    const [ax, ay] = this.P(cx + dx * (hi - dc), cy + dy * (hi - dc));
    const [bx, by] = this.P(cx + dx * (lo - dc), cy + dy * (lo - dc));
    const gr = g.createLinearGradient(ax, ay, bx, by);
    gr.addColorStop(0, base);
    gr.addColorStop(0.24, base);
    gr.addColorStop(1, shadow);
    this.path(pts, true);
    g.fillStyle = gr;
    g.fill();
  }

  inkRing(pts: P2[], w0: number, thick: number, k = 0.42, col = INK) {
    const n = pts.length;
    let cx = 0;
    let cy = 0;
    for (const [x, y] of pts) {
      cx += x / n;
      cy += y / n;
    }
    const out: P2[] = [];
    const inn: P2[] = [];
    pts.forEach((q, i) => {
      const a = pts[(i + n - 1) % n];
      const b = pts[(i + 1) % n];
      let nx = b[1] - a[1];
      let ny = a[0] - b[0];
      const l = Math.hypot(nx, ny) || 1;
      nx /= l;
      ny /= l;
      const h =
        0.5 * w0 * (1 + k * Math.cos(Math.atan2(q[1] - cy, q[0] - cx) - thick));
      out.push([q[0] + nx * h, q[1] + ny * h]);
      inn.push([q[0] - nx * h, q[1] - ny * h]);
    });
    const g = this.g;
    const trace = (r: P2[]) => {
      r.forEach(([x0, y0], i) => {
        const [x, y] = this.P(x0, y0);
        if (i) g.lineTo(x, y);
        else g.moveTo(x, y);
      });
      g.closePath();
    };
    g.beginPath();
    trace(out);
    trace(inn.reverse());
    g.fillStyle = col;
    g.fill('evenodd');
  }
}

export type OutfitRole =
  | 'hero_pajamas'
  | 'hero_suit'
  | 'hero_coat'
  | 'fed_director'
  | 'fed_analyst'
  | 'lobbyist'
  | 'friend'
  | 'date'
  | 'minister';

interface RoleStyle {
  skin: string;
  skinShade: string;
  torso: string;
  torsoShade: string;
  pants: string;
  hair: string;
  hairStyle: 'messy' | 'parted' | 'slick' | 'bob' | 'bald';
  tie?: string;
  glasses?: boolean;
  sunglasses?: boolean;
  dollarEyes?: boolean;
}

const ROLE_STYLES: Record<OutfitRole, RoleStyle> = {
  hero_pajamas: {
    skin: '#f6d2b8',
    skinShade: '#dfb294',
    torso: '#6ea8dc',
    torsoShade: '#4a7eb0',
    pants: '#446894',
    hair: '#4a3123',
    hairStyle: 'messy',
  },
  hero_suit: {
    skin: '#f6d2b8',
    skinShade: '#dfb294',
    torso: '#2f3d56',
    torsoShade: '#1d273b',
    pants: '#232e42',
    hair: '#4a3123',
    hairStyle: 'parted',
    tie: '#eab308',
    sunglasses: true,
  },
  hero_coat: {
    skin: '#f6d2b8',
    skinShade: '#dfb294',
    torso: '#c7975d',
    torsoShade: '#9c703c',
    pants: '#2e3440',
    hair: '#4a3123',
    hairStyle: 'parted',
    tie: '#dc2626',
  },
  fed_director: {
    skin: '#efc4a8',
    skinShade: '#cfa082',
    torso: '#1e293b',
    torsoShade: '#0f172a',
    pants: '#111827',
    hair: '#cbd5e1',
    hairStyle: 'bald',
    tie: '#dc2626',
    glasses: true,
  },
  fed_analyst: {
    skin: '#e2b291',
    skinShade: '#bf8d6d',
    torso: '#334155',
    torsoShade: '#1e293b',
    pants: '#1e293b',
    hair: '#292524',
    hairStyle: 'slick',
    tie: '#38bdf8',
  },
  lobbyist: {
    skin: '#f3ccb0',
    skinShade: '#d4a688',
    torso: '#3f3f46',
    torsoShade: '#27272a',
    pants: '#18181b',
    hair: '#52525b',
    hairStyle: 'slick',
    tie: '#a855f7',
  },
  friend: {
    skin: '#ecc2a2',
    skinShade: '#c99b7b',
    torso: '#34a874',
    torsoShade: '#217c53',
    pants: '#3b4b5e',
    hair: '#78350f',
    hairStyle: 'parted',
  },
  date: {
    skin: '#f7d6bf',
    skinShade: '#dfb398',
    torso: '#db4b6c',
    torsoShade: '#a62e4b',
    pants: '#2b1b2d',
    hair: '#2d1b2e',
    hairStyle: 'bob',
    dollarEyes: true,
  },
  minister: {
    skin: '#e8bc9d',
    skinShade: '#c49576',
    torso: '#475569',
    torsoShade: '#2c3748',
    pants: '#1e293b',
    hair: '#64748b',
    hairStyle: 'parted',
    tie: '#f59e0b',
    glasses: true,
  },
};

const beanHeadPts = (
  cx: number,
  cy: number,
  a: number,
  b: number,
  facing: number,
  seed: number,
): P2[] => {
  const pts: P2[] = [];
  const n = 56;
  const asym = 0.07 * facing;
  for (let i = 0; i < n; i++) {
    const t = (i / n) * Math.PI * 2;
    const c = Math.cos(t);
    const s = Math.sin(t);
    const e = 2 / (s < 0 ? 1.78 : 2.28);
    let X = Math.sign(c) * Math.abs(c) ** e;
    const Y = Math.sign(s) * Math.abs(s) ** e;
    X *= (1 - 0.11 * Y) * (1 + asym * Math.sign(X));
    const jitter = 1 + 0.012 * Math.sin(2 * t + seed);
    pts.push([cx + a * X * jitter, cy + b * Y * jitter]);
  }
  return pts;
};

const drawHeldProp = (
  p: Pen,
  prop: CharacterPoseState['prop'],
  hx: number,
  hy: number,
  alertRed: boolean,
) => {
  if (!prop || prop === 'none') return;
  if (prop === 'phone') {
    p.poly(
      [
        [hx - 22, hy - 44],
        [hx + 22, hy - 44],
        [hx + 22, hy + 20],
        [hx - 22, hy + 20],
      ],
      '#1e293b',
      8,
    );
    p.poly(
      [
        [hx - 16, hy - 36],
        [hx + 16, hy - 36],
        [hx + 16, hy + 12],
        [hx - 16, hy + 12],
      ],
      alertRed ? '#ef4444' : '#34d399',
      0,
    );
  } else if (prop === 'mug') {
    p.poly(
      [
        [hx - 18, hy - 22],
        [hx + 18, hy - 22],
        [hx + 14, hy + 16],
        [hx - 14, hy + 16],
      ],
      '#fef3c7',
      7,
    );
    p.arc(hx + 18, hy - 4, 10, 10, -90, 90, 6, INK);
  } else if (prop === 'money') {
    p.poly(
      [
        [hx - 28, hy - 16],
        [hx + 28, hy - 22],
        [hx + 30, hy + 12],
        [hx - 26, hy + 18],
      ],
      '#4ade80',
      7,
    );
    p.stroke(
      [
        [hx - 8, hy - 12],
        [hx + 8, hy + 12],
      ],
      5,
      '#166534',
    );
  } else if (prop === 'contract' || prop === 'clipboard') {
    p.poly(
      [
        [hx - 26, hy - 34],
        [hx + 26, hy - 34],
        [hx + 26, hy + 34],
        [hx - 26, hy + 34],
      ],
      '#fef9c3',
      7,
    );
    p.stroke(
      [
        [hx - 14, hy - 14],
        [hx + 14, hy - 14],
      ],
      4,
      '#64748b',
    );
    p.stroke(
      [
        [hx - 14, hy + 2],
        [hx + 14, hy + 2],
      ],
      4,
      '#64748b',
    );
  } else if (prop === 'sandwich') {
    p.poly(
      [
        [hx - 34, hy - 8],
        [hx + 2, hy - 52],
        [hx + 36, hy - 8],
      ],
      '#f5d08a',
      8,
    );
    p.stroke(
      [
        [hx - 24, hy - 14],
        [hx + 26, hy - 14],
      ],
      8,
      '#22c55e',
    );
    p.stroke(
      [
        [hx - 20, hy - 22],
        [hx + 22, hy - 22],
      ],
      5,
      '#ef4444',
    );
  } else if (prop === 'mic') {
    p.stroke(
      [
        [hx, hy + 12],
        [hx, hy - 28],
      ],
      9,
      '#334155',
    );
    p.dot(hx, hy - 34, 14, '#94a3b8');
  }
};

const drawFace = (
  p: Pen,
  cx: number,
  cy: number,
  facing: number,
  expr: FacialExpression,
  mouthOpen: number,
  blink: boolean,
  style: RoleStyle,
) => {
  const exShift = facing * 18;
  const lx = cx - 32 + exShift;
  const rx = cx + 32 + exShift;
  const ey = cy - 6;

  // Eyes
  if (style.sunglasses) {
    p.poly(
      [
        [lx - 26, ey - 14],
        [lx + 22, ey - 14],
        [lx + 18, ey + 14],
        [lx - 22, ey + 14],
      ],
      '#0f172a',
      7,
    );
    p.poly(
      [
        [rx - 22, ey - 14],
        [rx + 26, ey - 14],
        [rx + 22, ey + 14],
        [rx - 18, ey + 14],
      ],
      '#0f172a',
      7,
    );
    p.stroke(
      [
        [lx + 22, ey - 8],
        [rx - 22, ey - 8],
      ],
      6,
      INK,
    );
  } else if (style.dollarEyes && !blink) {
    p.g.save();
    p.g.fillStyle = '#15803d';
    p.g.font = 'bold 38px sans-serif';
    p.g.textAlign = 'center';
    const [dlx, dly] = p.P(lx, ey + 12);
    const [drx, dry] = p.P(rx, ey + 12);
    p.g.fillText('$', dlx, dly);
    p.g.fillText('$', drx, dry);
    p.g.restore();
  } else if (blink || expr === 'sleepy') {
    p.arc(lx, ey, 14, 7, 15, 165, 8, INK);
    p.arc(rx, ey, 14, 7, 15, 165, 8, INK);
  } else if (expr === 'surprised' || expr === 'shocked' || expr === 'scared') {
    p.ell(lx, ey, 16, 20, '#ffffff', 7);
    p.ell(rx, ey, 16, 20, '#ffffff', 7);
    p.dot(lx + facing * 3, ey, 7, INK);
    p.dot(rx + facing * 3, ey, 7, INK);
  } else if (expr === 'dizzy') {
    p.stroke(
      [
        [lx - 10, ey - 10],
        [lx + 10, ey + 10],
      ],
      7,
      INK,
    );
    p.stroke(
      [
        [lx + 10, ey - 10],
        [lx - 10, ey + 10],
      ],
      7,
      INK,
    );
    p.stroke(
      [
        [rx - 10, ey - 10],
        [rx + 10, ey + 10],
      ],
      7,
      INK,
    );
    p.stroke(
      [
        [rx + 10, ey - 10],
        [rx - 10, ey + 10],
      ],
      7,
      INK,
    );
  } else {
    p.dot(lx, ey, 10, INK);
    p.dot(rx, ey, 10, INK);
    if (style.glasses) {
      p.ell(lx, ey, 22, 18, null, 6);
      p.ell(rx, ey, 22, 18, null, 6);
      p.stroke(
        [
          [lx + 22, ey],
          [rx - 22, ey],
        ],
        6,
        INK,
      );
    }
  }

  // Eyebrows
  const by = ey - 28;
  if (expr === 'angry') {
    p.stroke(
      [
        [lx - 18, by - 6],
        [lx + 14, by + 10],
      ],
      8,
      INK,
    );
    p.stroke(
      [
        [rx + 18, by - 6],
        [rx - 14, by + 10],
      ],
      8,
      INK,
    );
  } else if (expr === 'surprised' || expr === 'shocked' || expr === 'scared') {
    p.arc(lx, by - 8, 16, 10, 195, 345, 7, INK);
    p.arc(rx, by - 8, 16, 10, 195, 345, 7, INK);
  } else if (expr === 'sly') {
    p.stroke(
      [
        [lx - 14, by],
        [lx + 14, by - 6],
      ],
      7,
      INK,
    );
    p.stroke(
      [
        [rx - 14, by + 2],
        [rx + 14, by - 8],
      ],
      7,
      INK,
    );
  } else {
    p.stroke(
      [
        [lx - 14, by],
        [lx + 12, by - 2],
      ],
      7,
      INK,
    );
    p.stroke(
      [
        [rx - 12, by - 2],
        [rx + 14, by],
      ],
      7,
      INK,
    );
  }

  // Mouth
  const mx = cx + exShift * 0.9;
  const my = cy + 44;
  if (expr === 'shocked' || expr === 'surprised') {
    p.ell(mx, my + 4, 18 + mouthOpen * 8, 22 + mouthOpen * 12, '#4a1828', 7);
  } else if (expr === 'scared') {
    p.ell(mx, my + 6, 22, 14 + mouthOpen * 8, '#4a1828', 7);
  } else if (expr === 'happy' || expr === 'smug' || expr === 'sly') {
    if (mouthOpen > 0.25) {
      p.poly(
        [
          [mx - 24, my - 4],
          [mx + 24, my - 4],
          [mx + 14, my + 20],
          [mx - 14, my + 20],
        ],
        '#631d2f',
        7,
      );
    } else {
      p.arc(mx, my - 8, 26, 16, 15, 165, 8, INK);
    }
  } else if (expr === 'deadpan') {
    p.stroke(
      [
        [mx - 20, my + 4],
        [mx + 20, my + 4],
      ],
      8,
      INK,
    );
  } else if (mouthOpen > 0.12) {
    p.ell(mx, my + 4, 18, 6 + mouthOpen * 16, '#581c2e', 7);
  } else {
    p.arc(mx, my - 4, 20, 12, 20, 160, 7, INK);
  }
};

export const drawCartoonCharacter = (
  p: Pen,
  role: OutfitRole,
  pose: CharacterPoseState,
  options: {
    seed?: number;
    lightAngle?: number;
    crown?: boolean;
    alertRed?: boolean;
  } = {},
) => {
  const style = ROLE_STYLES[role];
  const seed = options.seed ?? 1;
  const light = options.lightAngle ?? -Math.PI * 0.72;
  const soleY = 975;
  const hipY = 672;
  const shoulderY = 432;
  const headY = 278;
  const cx = 300;

  p.ol = 12;
  // Whole-body lean + squash around ground contact (300, 975)
  p.rot = [pose.leanAngle, cx, soleY, 0, -pose.bobY * 140];

  // Legs (stick legs with shoes)
  const stride = Math.sin(pose.stridePhase * Math.PI * 2) * 72;
  const liftL = Math.max(0, Math.cos(pose.stridePhase * Math.PI * 2)) * 34;
  const liftR = Math.max(0, -Math.cos(pose.stridePhase * Math.PI * 2)) * 34;

  const footLX = cx - 42 + stride;
  const footLY = soleY - liftL;
  const footRX = cx + 42 - stride;
  const footRY = soleY - liftR;

  p.line(
    [
      [cx - 32, hipY],
      [cx - 36 + stride * 0.4, (hipY + footLY) * 0.5],
      [footLX, footLY - 10],
    ],
    style.pants,
    24,
  );
  p.line(
    [
      [cx + 32, hipY],
      [cx + 36 - stride * 0.4, (hipY + footRY) * 0.5],
      [footRX, footRY - 10],
    ],
    style.pants,
    24,
  );

  // Shoes
  p.ell(footLX + pose.facing * 12, footLY - 8, 26, 13, '#1e1b24', 9);
  p.ell(footRX + pose.facing * 12, footRY - 8, 26, 13, '#1e1b24', 9);

  // Back arm
  const armLen = 185;
  const lx1 = cx - 72;
  const ly1 = shoulderY + 18;
  const lhx = lx1 - Math.sin(pose.leftArmAngle) * armLen - 24;
  const lhy = ly1 + Math.cos(pose.leftArmAngle) * armLen;
  p.line(
    [
      [lx1, ly1],
      [(lx1 + lhx) * 0.5 - 12, (ly1 + lhy) * 0.5],
      [lhx, lhy],
    ],
    style.torsoShade,
    22,
  );
  p.dot(lhx, lhy, 17, style.skin);
  p.ell(lhx, lhy, 17, 17, null, 8);

  // Torso (rounded trapezoid with gradient fill + variable-width plum ink ring)
  const torsoPts: P2[] = [
    [cx - 72, shoulderY],
    [cx + 72, shoulderY],
    [cx + 84, hipY],
    [cx - 84, hipY],
  ];
  p.gradFill(torsoPts, style.torso, style.torsoShade, light);
  p.inkRing(torsoPts, 14, light + Math.PI);

  // Collar & tie
  p.poly(
    [
      [cx - 30, shoulderY - 2],
      [cx + 30, shoulderY - 2],
      [cx, shoulderY + 34],
    ],
    '#f8fafc',
    7,
  );
  if (style.tie) {
    p.poly(
      [
        [cx - 10, shoulderY + 18],
        [cx + 10, shoulderY + 18],
        [cx + 14, shoulderY + 110],
        [cx, shoulderY + 132],
        [cx - 14, shoulderY + 110],
      ],
      style.tie,
      6,
    );
  }

  // Front arm + held prop
  const rx1 = cx + 72;
  const ry1 = shoulderY + 18;
  const rhx = rx1 - Math.sin(pose.rightArmAngle) * armLen + 24;
  const rhy = ry1 + Math.cos(pose.rightArmAngle) * armLen;
  p.line(
    [
      [rx1, ry1],
      [(rx1 + rhx) * 0.5 + 12, (ry1 + rhy) * 0.5],
      [rhx, rhy],
    ],
    style.torso,
    22,
  );
  drawHeldProp(p, pose.prop, rhx, rhy, !!options.alertRed);
  p.dot(rhx, rhy, 17, style.skin);
  p.ell(rhx, rhy, 17, 17, null, 8);

  // Subtle stylized neck bridging shoulders and bean head
  p.poly(
    [
      [cx - 18, headY + 94],
      [cx + 18, headY + 94],
      [cx + 22, shoulderY + 10],
      [cx - 22, shoulderY + 10],
    ],
    style.skinShade,
    8,
  );

  // Head with independent head tilt
  p.rot = [
    pose.leanAngle + pose.headTilt,
    cx,
    shoulderY,
    0,
    -pose.bobY * 140,
  ];
  const hPts = beanHeadPts(cx, headY, 118, 112, pose.facing, seed);
  p.shadedFill(hPts, style.skin, style.skinShade, light, 118);
  p.inkRing(hPts, 15, light + Math.PI);

  // Hair
  if (style.hairStyle === 'messy') {
    p.poly(
      [
        [cx - 104, headY - 36],
        [cx - 102, headY - 82],
        [cx - 65, headY - 126],
        [cx - 25, headY - 110],
        [cx + 10, headY - 138],
        [cx + 50, headY - 112],
        [cx + 94, headY - 120],
        [cx + 104, headY - 78],
        [cx + 106, headY - 36],
        [cx + 42, headY - 72],
        [cx - 32, headY - 72],
      ],
      style.hair,
      9,
    );
  } else if (style.hairStyle === 'parted') {
    p.poly(
      [
        [cx - 106, headY - 34],
        [cx - 94, headY - 108],
        [cx + 15, headY - 126],
        [cx + 98, headY - 102],
        [cx + 106, headY - 34],
        [cx + 35, headY - 76],
        [cx - 58, headY - 68],
      ],
      style.hair,
      9,
    );
  } else if (style.hairStyle === 'slick') {
    p.poly(
      [
        [cx - 98, headY - 42],
        [cx - 72, headY - 108],
        [cx + 76, headY - 108],
        [cx + 98, headY - 42],
        [cx, headY - 82],
      ],
      style.hair,
      9,
    );
  } else if (style.hairStyle === 'bob') {
    p.poly(
      [
        [cx - 128, headY + 42],
        [cx - 122, headY - 90],
        [cx, headY - 122],
        [cx + 122, headY - 90],
        [cx + 128, headY + 42],
        [cx + 96, headY - 48],
        [cx, headY - 76],
        [cx - 96, headY - 48],
      ],
      style.hair,
      9,
    );
  } else {
    // Fringe for bald director
    p.arc(cx - 96, headY - 22, 16, 22, 100, 260, 14, style.hair);
    p.arc(cx + 96, headY - 22, 16, 22, -80, 80, 14, style.hair);
  }

  drawFace(
    p,
    cx,
    headY,
    pose.facing,
    pose.expression,
    pose.mouthOpen,
    pose.blink,
    style,
  );

  // Optional crooked golden crown (Scene 8)
  if (options.crown) {
    p.poly(
      [
        [cx - 48, headY - 106],
        [cx - 56, headY - 166],
        [cx - 18, headY - 134],
        [cx + 4, headY - 178],
        [cx + 28, headY - 134],
        [cx + 64, headY - 162],
        [cx + 50, headY - 102],
      ],
      '#fbbf24',
      9,
    );
  }

  p.rot = null;
};

// ---------------- 2D Cartoon FX Sprite Library ----------------

export const fxContactBlob = (p: Pen) => {
  const g = p.g;
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 256);
  const gr = g.createRadialGradient(128, 128, 12, 128, 128, 118);
  gr.addColorStop(0, 'rgba(72, 65, 88, 1)');
  gr.addColorStop(0.55, 'rgba(130, 125, 148, 1)');
  gr.addColorStop(1, 'rgba(255, 255, 255, 1)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(128, 128, 120, 0, Math.PI * 2);
  g.fill();
};

export const fxStars = (p: Pen, phase: number) => {
  p.ol = 6;
  for (let i = 0; i < 4; i++) {
    const a = phase * Math.PI * 2 + (i * Math.PI) / 2;
    const x = 128 + Math.cos(a) * 84;
    const y = 128 + Math.sin(a) * 32;
    const r = 18 + (i % 2) * 6;
    const pts: P2[] = [];
    for (let k = 0; k < 10; k++) {
      const ka = (k * Math.PI) / 5;
      const radk = k % 2 === 0 ? r : r * 0.42;
      pts.push([x + Math.cos(ka) * radk, y + Math.sin(ka) * radk]);
    }
    p.poly(pts, '#fde047', 5);
  }
};

export const fxRingBurst = (p: Pen, color: string = '#fde047') => {
  p.ol = 6;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    p.line(
      [
        [128 + Math.cos(a) * 48, 128 + Math.sin(a) * 48],
        [128 + Math.cos(a) * 108, 128 + Math.sin(a) * 108],
      ],
      color,
      10,
    );
  }
};

export const fxAlertCall = (p: Pen, pulse: number) => {
  p.ol = 6;
  p.poly(
    [
      [24, 52],
      [232, 52],
      [232, 178],
      [148, 178],
      [120, 214],
      [108, 178],
      [24, 178],
    ],
    '#ef4444',
    8,
  );
  p.g.fillStyle = '#ffffff';
  p.g.font = 'bold 34px sans-serif';
  p.g.textAlign = 'center';
  p.g.fillText(pulse > 0.5 ? 'BLOCKED!' : 'DC CALL!', 128, 126);
};

export const fxAngleOverlay = (p: Pen) => {
  p.ol = 5;
  p.stroke(
    [
      [34, 198],
      [220, 198],
    ],
    10,
    '#fde047',
  );
  p.stroke(
    [
      [34, 198],
      [196, 56],
    ],
    10,
    '#fde047',
  );
  p.arc(34, 198, 92, 92, -41, 0, 8, '#f97316');
  p.g.fillStyle = '#fef08a';
  p.g.font = 'bold 34px monospace';
  p.g.fillText('42°', 112, 162);
};
