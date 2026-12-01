import { LightingPresetName } from '../timeline/sceneTimeline';

export type C3 = [number, number, number];

export interface LightPreset {
  az: number;
  el: number;
  lit: C3;
  shade: C3;
  lift: C3;
  lambert: number;
  sideK: number;
  term: number;
  charTint: C3;
  charShade: number;
  charGrad: number;
  bodyGrad: number;
  sideTint: C3;
  blob: C3;
  actorShadow: boolean;
  top: string;
  hor: string;
  fog: string;
  fogNear: number;
  fogFar: number;
  sunDisc: string;
  sunCol: string;
  sunI: number;
  sky: string;
  ground: string;
  hemiI: number;
  bias: number;
  normalBias: number;
}

export const LIGHT_PRESETS: Record<LightingPresetName, LightPreset> = {
  day: {
    az: 65,
    el: 48,
    lit: [1.52, 1.46, 1.33],
    shade: [0.34, 0.35, 0.48],
    lift: [0.05, 0.06, 0.12],
    lambert: 0.35,
    sideK: 0.84,
    term: 0.2,
    charTint: [1.0, 0.95, 0.92],
    charShade: 0.87,
    charGrad: 0.07,
    bodyGrad: 0.2,
    sideTint: [0.92, 0.91, 0.97],
    blob: [0.62, 0.59, 0.62],
    actorShadow: false,
    top: '#3e7fd2',
    hor: '#b8d4ef',
    fog: '#b8d4ef',
    fogNear: 26,
    fogFar: 260,
    sunDisc: '#000000',
    sunCol: '#fff4e2',
    sunI: 2.8,
    sky: '#dcecff',
    ground: '#b49a78',
    hemiI: 0.55,
    bias: -0.00025,
    normalBias: 0.015,
  },
  golden: {
    az: 12,
    el: 12,
    lit: [1.55, 0.82, 0.36],
    shade: [0.22, 0.2, 0.38],
    lift: [0.06, 0.06, 0.16],
    lambert: 0.35,
    sideK: 0.82,
    term: 0.1,
    charTint: [1.0, 0.82, 0.62],
    charShade: 0.88,
    charGrad: 0.09,
    bodyGrad: 0.24,
    sideTint: [0.85, 0.8, 0.96],
    blob: [0.7, 0.68, 0.84],
    actorShadow: true,
    top: '#6b4f8c',
    hor: '#ffd08a',
    fog: '#f0b688',
    fogNear: 40,
    fogFar: 280,
    sunDisc: '#ffcf9e',
    sunCol: '#ffab5e',
    sunI: 4.8,
    sky: '#e5b8b8',
    ground: '#8a6a60',
    hemiI: 0.52,
    bias: -0.0005,
    normalBias: 0.025,
  },
  alert: {
    az: 50,
    el: 38,
    lit: [1.45, 1.18, 1.14],
    shade: [0.3, 0.22, 0.36],
    lift: [0.09, 0.03, 0.07],
    lambert: 0.38,
    sideK: 0.82,
    term: 0.18,
    charTint: [1.0, 0.86, 0.84],
    charShade: 0.84,
    charGrad: 0.08,
    bodyGrad: 0.22,
    sideTint: [0.95, 0.82, 0.9],
    blob: [0.64, 0.55, 0.6],
    actorShadow: false,
    top: '#4f6aa8',
    hor: '#d6c2cb',
    fog: '#d6c2cb',
    fogNear: 22,
    fogFar: 220,
    sunDisc: '#000000',
    sunCol: '#ffe6dc',
    sunI: 2.6,
    sky: '#ebd4d6',
    ground: '#9d7d77',
    hemiI: 0.5,
    bias: -0.0003,
    normalBias: 0.02,
  },
  twilight: {
    az: -28,
    el: 16,
    lit: [1.05, 0.95, 1.32],
    shade: [0.16, 0.17, 0.34],
    lift: [0.04, 0.05, 0.14],
    lambert: 0.4,
    sideK: 0.8,
    term: 0.15,
    charTint: [0.88, 0.9, 1.0],
    charShade: 0.82,
    charGrad: 0.09,
    bodyGrad: 0.22,
    sideTint: [0.76, 0.8, 0.98],
    blob: [0.55, 0.56, 0.72],
    actorShadow: true,
    top: '#1d2752',
    hor: '#5b5b8c',
    fog: '#4d4f7e',
    fogNear: 18,
    fogFar: 180,
    sunDisc: '#000000',
    sunCol: '#b7c7ff',
    sunI: 2.2,
    sky: '#6675b8',
    ground: '#2b2d4e',
    hemiI: 0.45,
    bias: -0.0004,
    normalBias: 0.02,
  },
};

export interface WorldLook {
  sky: { c: string[]; e: number[] };
  bounce: C3;
  sat: number;
  cloud: { lit: string; mid: string; shade: string };
}

export const WORLD_LOOK: Record<LightingPresetName, WorldLook> = {
  day: {
    sky: {
      c: ['#b8d4ef', '#98bfe9', '#679de0', '#4d8ad8', '#3372cc'],
      e: [0, 3, 8, 16, 40],
    },
    cloud: { lit: '#fbf8f1', mid: '#e1e5f3', shade: '#c3cbe9' },
    bounce: [0, 0, 0],
    sat: 1.08,
  },
  golden: {
    sky: {
      c: ['#ffc47c', '#f7ae78', '#e8967c', '#c4848e', '#8a6f8a'],
      e: [0, 4, 10, 20, 40],
    },
    cloud: { lit: '#ffd2a8', mid: '#f2a08f', shade: '#a98fc4' },
    bounce: [0.05, 0.02, 0.0],
    sat: 1.1,
  },
  alert: {
    sky: {
      c: ['#e4c5cc', '#c8a8c0', '#8d88bc', '#6673b0', '#46589c'],
      e: [0, 4, 10, 20, 40],
    },
    cloud: { lit: '#fff0ee', mid: '#dfcad8', shade: '#b3a3c7' },
    bounce: [0.03, 0.0, 0.0],
    sat: 1.05,
  },
  twilight: {
    sky: {
      c: ['#6c6392', '#525184', '#3b3e72', '#282d5c', '#181e42'],
      e: [0, 4, 10, 20, 40],
    },
    cloud: { lit: '#a89fc9', mid: '#7872a3', shade: '#4c4b78' },
    bounce: [0.02, 0.02, 0.06],
    sat: 0.96,
  },
};
