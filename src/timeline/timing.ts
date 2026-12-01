import { FPS } from '../audio/voiceover';

export const clamp = (x: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, x));

export const clamp01 = (x: number): number => clamp(x, 0, 1);

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

export const smoothstep = (x: number): number => {
  const u = clamp01(x);
  return u * u * (3 - 2 * u);
};

/** Symmetric Ken Perlin smootherstep: zero velocity & zero acceleration at endpoints */
export const smootherstep = (x: number): number => {
  const u = clamp01(x);
  return u * u * u * (u * (6 * u - 15) + 10);
};

export const easeOutCubic = (x: number): number => 1 - (1 - clamp01(x)) ** 3;
export const easeInOutCubic = (x: number): number => {
  const u = clamp01(x);
  return u < 0.5 ? 4 * u * u * u : 1 - (-2 * u + 2) ** 3 / 2;
};

/**
 * Maps a Remotion frame window [startFrame, endFrame] -> [0..1] with optional easing.
 */
export const frameRangeProgress = (
  frame: number,
  startFrame: number,
  endFrame: number,
  ease: (u: number) => number = smootherstep,
): number => {
  if (endFrame <= startFrame) return frame >= startFrame ? 1 : 0;
  return ease((frame - startFrame) / (endFrame - startFrame));
};

/**
 * Smooth anticipation-to-settle envelope around a target frame.
 * Rises during [eventFrame - leadFrames .. eventFrame], holds/decays over tailFrames.
 */
export const beatImpulse = (
  frame: number,
  eventFrame: number,
  attackFrames: number = 6,
  decayFrames: number = 18,
): number => {
  if (frame < eventFrame - attackFrames) return 0;
  if (frame <= eventFrame) {
    return smootherstep((frame - (eventFrame - attackFrames)) / Math.max(1, attackFrames));
  }
  if (frame <= eventFrame + decayFrames) {
    return 1 - easeOutCubic((frame - eventFrame) / Math.max(1, decayFrames));
  }
  return 0;
};

/**
 * Deterministic damped spring impulse evaluated purely from frame offset (no state).
 */
export const springOvershoot = (
  frame: number,
  triggerFrame: number,
  durationFrames: number = 18,
  freq: number = 2.4,
  damping: number = 4.5,
): number => {
  if (frame < triggerFrame) return 0;
  const u = clamp01((frame - triggerFrame) / Math.max(1, durationFrames));
  if (u >= 1) return 1;
  return 1 - Math.exp(-damping * u) * Math.cos(u * Math.PI * freq);
};

/**
 * Reference-style 7-frame alternating impact shake decaying smoothly to zero.
 */
export const impactShake = (
  frame: number,
  triggerFrame: number,
  amplitude: number = 1,
  decayFrames: number = 8,
): number => {
  const d = frame - triggerFrame;
  if (d < 0 || d >= decayFrames) return 0;
  const sign = d % 2 === 0 ? 1 : -1;
  const env = 1 - d / decayFrames;
  return sign * env * env * amplitude;
};

export const secondsToFrame = (sec: number, fps: number = FPS): number =>
  Math.round(sec * fps);

export const frameToSeconds = (frame: number, fps: number = FPS): number =>
  frame / fps;

/**
 * Linear piecewise keyframe evaluator for deterministic curves.
 */
export const evalPiecewise = (
  pts: readonly [number, number][],
  x: number,
): number => {
  if (pts.length === 0) return 0;
  if (x <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    if (x <= pts[i][0]) {
      const [x0, y0] = pts[i - 1];
      const [x1, y1] = pts[i];
      const t = (x - x0) / Math.max(1e-6, x1 - x0);
      return lerp(y0, y1, t);
    }
  }
  return pts[pts.length - 1][1];
};
