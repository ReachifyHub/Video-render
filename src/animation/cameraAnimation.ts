import { FPS } from '../audio/voiceover';
import { getWordTiming } from '../audio/wordTimings';
import { SCENE_TIMELINE, SceneId } from '../timeline/sceneTimeline';
import { clamp01, impactShake, lerp, smootherstep } from '../timeline/timing';

export type V3 = [number, number, number];

export interface CameraShotState {
  pos: V3;
  look: V3;
  fov: number;
  roll: number; // radians
  /** Thin-lens blur radius at infinity (px at 1080x1920): 0 = deep focus, 12-16 = shallow CU */
  cInf: number;
  /** Optional explicit focus target in world coordinates (defaults to look target) */
  focusPoint?: V3;
}

interface CameraKeyframe {
  frame: number;
  dur?: number; // glide duration in frames (smootherstep)
  cut?: boolean;
  shot: (frame: number) => CameraShotState;
}

const mixV3 = (a: V3, b: V3, t: number): V3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

const mixCam = (a: CameraShotState, b: CameraShotState, t: number): CameraShotState => ({
  pos: mixV3(a.pos, b.pos, t),
  look: mixV3(a.look, b.look, t),
  fov: lerp(a.fov, b.fov, t),
  roll: lerp(a.roll, b.roll, t),
  cInf: lerp(a.cInf, b.cInf, t),
  focusPoint:
    a.focusPoint && b.focusPoint
      ? mixV3(a.focusPoint, b.focusPoint, t)
      : b.focusPoint ?? a.focusPoint,
});

const evaluateKeyframes = (keys: CameraKeyframe[], frame: number): CameraShotState => {
  let cur = keys[0].shot(frame);
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (frame < k.frame) break;
    const target = k.shot(frame);
    if (k.cut) {
      cur = target;
    } else {
      const t = smootherstep(clamp01((frame - k.frame) / Math.max(1, k.dur ?? 24)));
      cur = mixCam(cur, target, t);
    }
  }
  return cur;
};

/** Continuous slow push-in toward look target so no frame is ever dead-frozen */
const pushToward = (
  pos: V3,
  look: V3,
  frame: number,
  startFrame: number,
  ratePerFrame: number = 0.0022,
): V3 => {
  const k = Math.min(0.32, Math.max(0, frame - startFrame) * ratePerFrame);
  return mixV3(pos, look, k);
};

// Word-anchored frame triggers for cinematic timing
const W_PHONE = getWordTiming('phone', 0).startFrame; // ~38
const W_BANKING = getWordTiming('banking', 0).startFrame; // ~82
const W_12ZEROS = getWordTiming('12', 0).startFrame; // ~158
const W_TRILLION_1 = getWordTiming('trillion', 0).startFrame; // ~240

const S2_START = SCENE_TIMELINE[1].startFrame;
const W_COFFEE = getWordTiming('coffee', 0).startFrame;
const W_LOCKS = getWordTiming('locks', 0).startFrame;

const S3_START = SCENE_TIMELINE[2].startFrame;
const W_WASHINGTON = getWordTiming('washington', 0).startFrame;
const W_FEDERAL = getWordTiming('federal', 0).startFrame;
const W_BROKE = getWordTiming('broke', 0).startFrame;

const S4_START = SCENE_TIMELINE[3].startFrame;
const W_WALL = getWordTiming('wall', 0).startFrame;
const W_MILLION_S4 = getWordTiming('million', 0).startFrame;
const W_BILLION_S4 = getWordTiming('billion', 0).startFrame;
const W_TRILLION_S4 = getWordTiming('trillion', 1).startFrame;
const W_GEOPOLITICAL = getWordTiming('geopolitical', 0).startFrame;

const S5_START = SCENE_TIMELINE[4].startFrame;
const W_SCREEN = getWordTiming('screen', 0).startFrame;
const W_PRICE_TAGS = getWordTiming('price', 0).startFrame;

const S6_START = SCENE_TIMELINE[5].startFrame;
const W_ZIP = getWordTiming('zip', 0).startFrame;
const W_INDUSTRY = getWordTiming('industry', 0).startFrame;
const W_POWER = getWordTiming('power', 0).startFrame;

const S7_START = SCENE_TIMELINE[6].startFrame;
const W_PARADISE = getWordTiming('paradise', 0).startFrame;
const W_FRIEND = getWordTiming('friend', 0).startFrame;
const W_DATE = getWordTiming('date', 0).startFrame;
const W_HANDSHAKE = getWordTiming('handshake', 0).startFrame;

const S8_START = SCENE_TIMELINE[7].startFrame;
const W_COUNTRY = getWordTiming('country', 0).startFrame;
const W_GOVERN = getWordTiming('govern', 0).startFrame;
const W_LUNCH = getWordTiming('lunch', 0).startFrame;

const SCENE_KEYS: Record<SceneId, CameraKeyframe[]> = {
  bedroom_awakening: [
    {
      frame: 0,
      shot: (f) => ({
        pos: pushToward([0.6, 2.25, 4.9], [0.0, 1.35, 0.0], f, 0, 0.002),
        look: [0.0, 1.35, 0.0],
        fov: 42,
        roll: 0,
        cInf: 5,
      }),
    },
    {
      frame: W_PHONE - 6,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([1.15, 1.85, 3.3], [0.25, 1.38, 0.15], f, W_PHONE, 0.0025),
        look: [0.25, 1.38, 0.15],
        fov: 38,
        roll: 0.03,
        cInf: 9,
      }),
    },
    {
      frame: W_BANKING - 4,
      dur: 24,
      shot: (f) => ({
        pos: pushToward([0.42, 1.56, 2.75], [0.16, 1.42, 0.3], f, W_BANKING, 0.0022),
        look: [0.16, 1.42, 0.3],
        fov: 39,
        roll: 0.03,
        cInf: 12,
        focusPoint: [0.22, 1.42, 0.42],
      }),
    },
    {
      frame: W_12ZEROS - 6,
      dur: 28,
      shot: (f) => ({
        pos: pushToward([-0.42, 1.58, 3.05], [0.06, 1.42, 0.15], f, W_12ZEROS, 0.0024),
        look: [0.06, 1.42, 0.15],
        fov: 40,
        roll: -0.04,
        cInf: 11,
      }),
    },
    {
      frame: W_TRILLION_1 - 2,
      dur: 14,
      shot: (f) => {
        const shake = impactShake(f, W_TRILLION_1, 0.07, 8);
        return {
          pos: [
            -0.2 + shake,
            1.6 + shake * 0.6,
            2.75 - Math.min(0.32, (f - W_TRILLION_1) * 0.01),
          ],
          look: [0.05, 1.46, 0.08],
          fov: 39,
          roll: -0.065,
          cInf: 13,
        };
      },
    },
  ],

  kitchen_lockdown: [
    {
      frame: S2_START,
      shot: (f) => ({
        pos: pushToward([2.2, 2.05, 4.4], [0.1, 1.35, 0.0], f, S2_START, 0.0025),
        look: [0.1, 1.35, 0.0],
        fov: 40,
        roll: 0,
        cInf: 7,
      }),
    },
    {
      frame: W_COFFEE - 6,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([0.9, 1.78, 3.1], [0.35, 1.32, 0.1], f, W_COFFEE, 0.0025),
        look: [0.35, 1.32, 0.1],
        fov: 38,
        roll: 0.02,
        cInf: 10,
      }),
    },
    {
      frame: W_LOCKS - 4,
      dur: 12,
      shot: (f) => {
        const shake = impactShake(f, W_LOCKS, 0.12, 9);
        return {
          pos: [
            0.25 + shake,
            1.85 + shake * 0.6,
            3.8 - Math.min(0.3, Math.max(0, f - W_LOCKS) * 0.008),
          ],
          look: [0.22, 1.32, -0.15],
          fov: 42,
          roll: -0.055 + shake * 0.12,
          cInf: 10,
        };
      },
    },
  ],

  washington_alert: [
    {
      frame: S3_START,
      shot: (f) => {
        const buzz = Math.sin(f * 2.1) * 0.025;
        return {
          pos: pushToward([-0.8 + buzz, 1.8, 3.0], [0.0, 1.35, 0.0], f, S3_START, 0.003),
          look: [0.0, 1.35, 0.0],
          fov: 38,
          roll: 0.04,
          cInf: 11,
        };
      },
    },
    {
      frame: W_WASHINGTON - 8,
      cut: true,
      shot: (f) => ({
        pos: pushToward([0.0, 2.8, 11.5], [0.0, 2.5, -2.0], f, W_WASHINGTON, 0.0028),
        look: [0.0, 2.5, -2.0],
        fov: 42,
        roll: 0,
        cInf: 3,
      }),
    },
    {
      frame: W_FEDERAL - 4,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([-2.4, 2.0, 6.2], [0.2, 1.5, 0.0], f, W_FEDERAL, 0.0025),
        look: [0.2, 1.5, 0.0],
        fov: 39,
        roll: -0.04,
        cInf: 8,
      }),
    },
    {
      frame: W_BROKE - 2,
      dur: 16,
      shot: (f) => {
        const shake = impactShake(f, W_BROKE, 0.18, 10);
        return {
          pos: [1.4 + shake, 2.2 + shake * 0.6, 5.8],
          look: [0.0, 2.2, -1.2],
          fov: 40,
          roll: 0.08 + shake * 0.2,
          cInf: 6,
        };
      },
    },
  ],

  scale_of_wealth: [
    {
      frame: S4_START,
      shot: (f) => ({
        pos: pushToward([-3.2, 2.1, 6.2], [-2.5, 1.3, 0.0], f, S4_START, 0.002),
        look: [-2.5, 1.3, 0.0],
        fov: 40,
        roll: 0,
        cInf: 7,
      }),
    },
    {
      frame: W_WALL - 14,
      dur: 20,
      shot: (f) => {
        const shake = impactShake(f, W_WALL, 0.14, 8);
        return {
          pos: [-1.2 + shake, 1.85 + shake * 0.5, 4.6],
          look: [-1.4, 1.45, 0.0],
          fov: 38,
          roll: -0.05,
          cInf: 9,
        };
      },
    },
    {
      frame: W_MILLION_S4 - 4,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([1.8, 1.9, 5.5], [1.6, 1.1, 0.0], f, W_MILLION_S4, 0.0022),
        look: [1.6, 1.1, 0.0],
        fov: 38,
        roll: 0,
        cInf: 7,
      }),
    },
    {
      frame: W_BILLION_S4 - 4,
      dur: 24,
      shot: (f) => ({
        pos: pushToward([5.8, 3.6, 9.2], [5.4, 3.8, -1.5], f, W_BILLION_S4, 0.0022),
        look: [5.4, 3.8, -1.5],
        fov: 42,
        roll: 0.03,
        cInf: 4,
      }),
    },
    {
      frame: W_TRILLION_S4 - 4,
      dur: 34,
      shot: (f) => ({
        pos: pushToward([2.5, 5.2, 23.5], [2.4, 8.8, -5.5], f, W_TRILLION_S4, 0.0016),
        look: [2.4, 8.8, -5.5],
        fov: 50,
        roll: -0.04,
        cInf: 0,
      }),
    },
    {
      frame: W_GEOPOLITICAL,
      dur: 26,
      shot: (f) => ({
        pos: [
          2.5 + Math.sin((f - W_GEOPOLITICAL) * 0.04) * 1.4,
          5.8,
          25.0,
        ],
        look: [2.2, 9.6, -5.8],
        fov: 52,
        roll: -0.05,
        cInf: 0,
      }),
    },
  ],

  endless_spending: [
    {
      frame: S5_START,
      shot: (f) => {
        const u = (f - S5_START) / FPS;
        return {
          pos: [Math.sin(u * 0.5) * 2.2, 2.4, 7.6],
          look: [0.0, 2.2, -1.5],
          fov: 42,
          roll: 0.03,
          cInf: 5,
        };
      },
    },
    {
      frame: W_SCREEN - 10,
      dur: 24,
      shot: (f) => ({
        pos: pushToward([0.0, 3.3, 5.2], [0.0, 3.4, -2.5], f, W_SCREEN, 0.003),
        look: [0.0, 3.4, -2.5],
        fov: 35,
        roll: 0,
        cInf: 11,
      }),
    },
    {
      frame: W_PRICE_TAGS - 4,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([-1.5, 2.1, 6.4], [0.0, 1.8, 0.0], f, W_PRICE_TAGS, 0.002),
        look: [0.0, 1.8, 0.0],
        fov: 42,
        roll: -0.04,
        cInf: 8,
      }),
    },
  ],

  buying_everything: [
    {
      frame: S6_START,
      shot: (f) => ({
        pos: pushToward([0.5, 2.4, 6.2], [0.0, 1.6, 0.0], f, S6_START, 0.0025),
        look: [0.0, 1.6, 0.0],
        fov: 40,
        roll: 0,
        cInf: 8,
      }),
    },
    {
      frame: W_ZIP - 12,
      dur: 30,
      shot: (f) => ({
        pos: pushToward([8.5, 9.2, 16.5], [0.0, 1.5, -2.0], f, W_ZIP, 0.0015),
        look: [0.0, 1.5, -2.0],
        fov: 46,
        roll: 0.04,
        cInf: 0,
      }),
    },
    {
      frame: W_INDUSTRY - 10,
      dur: 26,
      shot: (f) => ({
        pos: pushToward([-9.0, 6.8, 13.5], [-4.5, 2.5, -4.0], f, W_INDUSTRY, 0.002),
        look: [-4.5, 2.5, -4.0],
        fov: 44,
        roll: -0.04,
        cInf: 2,
      }),
    },
    {
      frame: W_POWER - 6,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([5.5, 6.2, 14.0], [1.5, 4.0, -6.0], f, W_POWER, 0.0025),
        look: [1.5, 4.0, -6.0],
        fov: 45,
        roll: 0.05,
        cInf: 0,
      }),
    },
  ],

  the_real_catch: [
    {
      frame: S7_START,
      shot: (f) => ({
        pos: pushToward([0.0, 2.0, 5.4], [0.0, 1.35, 0.0], f, S7_START, 0.002),
        look: [0.0, 1.35, 0.0],
        fov: 38,
        roll: 0,
        cInf: 12,
      }),
    },
    {
      frame: W_PARADISE - 8,
      dur: 24,
      shot: (f) => ({
        pos: pushToward([-1.2, 2.1, 4.8], [0.0, 1.4, 0.0], f, W_PARADISE, 0.002),
        look: [0.0, 1.4, 0.0],
        fov: 38,
        roll: 0.02,
        cInf: 13,
      }),
    },
    {
      frame: W_FRIEND - 6,
      dur: 20,
      shot: (f) => ({
        pos: pushToward([1.65, 1.8, 4.7], [0.55, 1.38, 0.2], f, W_FRIEND, 0.0022),
        look: [0.55, 1.38, 0.2],
        fov: 39,
        roll: -0.025,
        cInf: 12,
      }),
    },
    {
      frame: W_DATE - 6,
      dur: 20,
      shot: (f) => ({
        pos: pushToward([-1.7, 1.8, 4.6], [-0.6, 1.38, 0.2], f, W_DATE, 0.0022),
        look: [-0.6, 1.38, 0.2],
        fov: 39,
        roll: 0.03,
        cInf: 12,
      }),
    },
    {
      frame: W_HANDSHAKE - 4,
      dur: 22,
      shot: (f) => ({
        pos: pushToward([0.0, 1.85, 4.2], [0.0, 1.38, 0.0], f, W_HANDSHAKE, 0.0028),
        look: [0.0, 1.38, 0.0],
        fov: 36,
        roll: -0.05,
        cInf: 14,
      }),
    },
  ],

  governing_yourself: [
    {
      frame: S8_START,
      shot: (f) => ({
        pos: pushToward([0.0, 2.1, 4.2], [0.0, 1.6, 0.0], f, S8_START, 0.0022),
        look: [0.0, 1.6, 0.0],
        fov: 38,
        roll: 0,
        cInf: 11,
      }),
    },
    {
      frame: W_COUNTRY - 8,
      dur: 28,
      shot: (f) => ({
        pos: [0.0, 3.6, 8.8],
        look: [0.0, 1.8, -0.5],
        fov: 44,
        roll: 0.03,
        cInf: 5,
      }),
    },
    {
      frame: W_GOVERN - 6,
      dur: 24,
      shot: (f) => ({
        pos: pushToward([1.4, 2.3, 5.2], [0.0, 1.65, 0.0], f, W_GOVERN, 0.002),
        look: [0.0, 1.65, 0.0],
        fov: 38,
        roll: -0.04,
        cInf: 11,
      }),
    },
    {
      frame: W_LUNCH - 16,
      dur: 32,
      shot: (f) => {
        const pull = clamp01((f - (W_LUNCH - 16)) / 36);
        return {
          pos: [lerp(0.2, -0.35, pull), lerp(2.2, 4.4, pull), lerp(4.8, 10.8, pull)],
          look: [lerp(0.0, -0.35, pull), lerp(1.65, 2.25, pull), lerp(0.0, -1.2, pull)],
          fov: lerp(38, 46, pull),
          roll: 0,
          cInf: lerp(11, 2, pull),
        };
      },
    },
  ],
};

export const evaluateCameraForScene = (
  sceneId: SceneId,
  frame: number,
): CameraShotState => {
  const keys = SCENE_KEYS[sceneId];
  return evaluateKeyframes(keys, frame);
};
