import { FPS } from '../audio/voiceover';
import { getSpeechActivityAtFrame } from '../audio/wordTimings';
import { clamp01, smootherstep, impactShake } from '../timeline/timing';

export type CharacterAction =
  | 'idle'
  | 'walk'
  | 'run'
  | 'look'
  | 'turn'
  | 'point'
  | 'talk'
  | 'surprised'
  | 'scared'
  | 'angry'
  | 'happy'
  | 'fall'
  | 'jump'
  | 'react';

export type FacialExpression =
  | 'calm'
  | 'sleepy'
  | 'talk'
  | 'surprised'
  | 'shocked'
  | 'scared'
  | 'angry'
  | 'happy'
  | 'smug'
  | 'sly'
  | 'dizzy'
  | 'deadpan';

export interface CharacterPoseState {
  action: CharacterAction;
  expression: FacialExpression;
  /** Walk/run stride phase [0..1) */
  stridePhase: number;
  /** Vertical hop/bob offset in meters */
  bobY: number;
  /** Torso forward/side lean in radians */
  leanAngle: number;
  /** Head tilt in radians */
  headTilt: number;
  /** Facing direction: 1 = right, -1 = left, 0 = front */
  facing: number;
  /** Left/right arm target angles in radians (0 = down) */
  leftArmAngle: number;
  rightArmAngle: number;
  /** Mouth openness [0..1] for deterministic lip-sync or surprise */
  mouthOpen: number;
  /** Deterministic eye blink (true for 4 frames every ~1.8s) */
  blink: boolean;
  /** Optional item held in right hand */
  prop?: 'phone' | 'mug' | 'contract' | 'money' | 'crown' | 'sandwich' | 'mic' | 'clipboard' | 'none';
  /** Squash & stretch scale [sx, sy] */
  squash: [number, number];
}

/**
 * Deterministic blink cycle based on character seed and frame (lasts 4 frames every ~1.4-2.3s).
 */
export const isBlinkingAtFrame = (frame: number, seed: number = 1): boolean => {
  const period = 42 + ((seed * 17) % 28); // 1.4s to 2.3s at 30fps
  const offset = (seed * 13) % period;
  const phase = (frame + offset) % period;
  return phase >= period - 4;
};

/**
 * Computes a complete deterministic procedural pose for a cartoon character at a given frame.
 */
export const evaluateCharacterPose = (
  frame: number,
  action: CharacterAction,
  options: {
    seed?: number;
    expression?: FacialExpression;
    facing?: number;
    actionStartFrame?: number;
    talkWithVoiceover?: boolean;
    prop?: CharacterPoseState['prop'];
    speed?: number;
  } = {},
): CharacterPoseState => {
  const seed = options.seed ?? 1;
  const startF = options.actionStartFrame ?? 0;
  const localF = Math.max(0, frame - startF);
  const t = localF / FPS;
  const speed = options.speed ?? 1;

  const blink = isBlinkingAtFrame(frame, seed);
  const voiceAmp = options.talkWithVoiceover ? getSpeechActivityAtFrame(frame) : 0;

  let stridePhase = 0;
  let bobY = Math.sin(t * 2.4 + seed) * 0.015;
  let leanAngle = 0;
  let headTilt = Math.sin(t * 1.5 + seed) * 0.03;
  let leftArmAngle = 0.12;
  let rightArmAngle = -0.12;
  let mouthOpen = voiceAmp;
  let squash: [number, number] = [1, 1];
  let expression: FacialExpression = options.expression ?? 'calm';

  switch (action) {
    case 'idle': {
      bobY = Math.sin(t * 2.2 + seed) * 0.018;
      leftArmAngle = 0.12 + Math.sin(t * 2.2) * 0.04;
      rightArmAngle = -0.12 - Math.sin(t * 2.2) * 0.04;
      break;
    }
    case 'walk': {
      stridePhase = ((t * 1.6 * speed) % 1 + 1) % 1;
      const step = Math.abs(Math.sin(stridePhase * Math.PI * 2));
      bobY = step * 0.085;
      leanAngle = 0.07 * (options.facing || 1);
      headTilt = Math.sin(stridePhase * Math.PI * 2) * 0.04;
      leftArmAngle = Math.sin(stridePhase * Math.PI * 2) * 0.55;
      rightArmAngle = -Math.sin(stridePhase * Math.PI * 2) * 0.55;
      squash = [1 - step * 0.03, 1 + step * 0.04];
      break;
    }
    case 'run': {
      stridePhase = ((t * 2.8 * speed) % 1 + 1) % 1;
      const step = Math.abs(Math.sin(stridePhase * Math.PI * 2));
      bobY = step * 0.15;
      leanAngle = 0.19 * (options.facing || 1);
      headTilt = -0.05;
      leftArmAngle = Math.sin(stridePhase * Math.PI * 2) * 0.95;
      rightArmAngle = -Math.sin(stridePhase * Math.PI * 2) * 0.95;
      squash = [1 - step * 0.06, 1 + step * 0.07];
      break;
    }
    case 'look': {
      const sweep = Math.sin(t * 2.6 + seed);
      headTilt = sweep * 0.14;
      bobY = Math.sin(t * 2.0) * 0.02;
      leftArmAngle = 0.25;
      rightArmAngle = 0.55 + sweep * 0.1;
      break;
    }
    case 'turn': {
      const u = smootherstep(clamp01(localF / 12));
      headTilt = (1 - u) * 0.16;
      squash = [1 - Math.sin(u * Math.PI) * 0.12, 1 + Math.sin(u * Math.PI) * 0.06];
      break;
    }
    case 'point': {
      const u = smootherstep(clamp01(localF / 10));
      rightArmAngle = -1.35 * u + Math.sin(t * 5) * 0.05;
      leftArmAngle = 0.25;
      leanAngle = 0.08 * (options.facing || 1) * u;
      break;
    }
    case 'talk': {
      expression = options.expression ?? 'talk';
      const gesture = Math.sin(t * 6.5 + seed);
      mouthOpen = options.talkWithVoiceover
        ? Math.max(0.15, voiceAmp)
        : 0.3 + 0.5 * Math.abs(Math.sin(t * 8.2 + seed));
      leftArmAngle = 0.45 + gesture * 0.28;
      rightArmAngle = -0.55 - gesture * 0.35;
      bobY = Math.abs(Math.sin(t * 4.5)) * 0.03;
      headTilt = Math.sin(t * 3.8) * 0.07;
      break;
    }
    case 'surprised': {
      expression = options.expression ?? 'surprised';
      const pop = localF < 10 ? Math.sin((localF / 10) * Math.PI) * 0.24 : 0;
      bobY = pop + impactShake(frame, startF, 0.04, 7);
      leftArmAngle = 1.85;
      rightArmAngle = -1.85;
      mouthOpen = 0.9;
      squash = localF < 6 ? [0.88, 1.16] : [1.02, 0.98];
      break;
    }
    case 'scared': {
      expression = options.expression ?? 'scared';
      const tremble = Math.sin(frame * 1.9 + seed) * 0.03;
      bobY = Math.abs(tremble) * 0.5;
      leanAngle = -0.09 + tremble;
      headTilt = tremble * 1.5;
      leftArmAngle = 1.35 + tremble * 3;
      rightArmAngle = -1.35 - tremble * 3;
      mouthOpen = 0.75;
      break;
    }
    case 'angry': {
      expression = options.expression ?? 'angry';
      const stomp = Math.sin(t * 7) * 0.04;
      bobY = Math.abs(stomp);
      leanAngle = 0.12;
      leftArmAngle = 0.95 + Math.sin(t * 10) * 0.25;
      rightArmAngle = -0.95 - Math.sin(t * 10) * 0.25;
      mouthOpen = 0.55 + 0.25 * Math.sin(t * 9);
      break;
    }
    case 'happy': {
      expression = options.expression ?? 'happy';
      const bounce = Math.abs(Math.sin(t * 4.5 + seed));
      bobY = bounce * 0.14;
      leftArmAngle = 2.1 + Math.sin(t * 6) * 0.25;
      rightArmAngle = -2.1 - Math.sin(t * 6) * 0.25;
      headTilt = Math.sin(t * 4.5) * 0.09;
      mouthOpen = 0.65;
      squash = [1 - bounce * 0.05, 1 + bounce * 0.06];
      break;
    }
    case 'jump': {
      const u = clamp01(localF / 18);
      const arc = Math.sin(u * Math.PI);
      bobY = arc * 0.65;
      leftArmAngle = 2.3 * arc;
      rightArmAngle = -2.3 * arc;
      squash = u < 0.15 || u > 0.85 ? [1.14, 0.86] : [0.92, 1.09];
      break;
    }
    case 'fall': {
      const u = clamp01(localF / 16);
      leanAngle = -1.15 * smootherstep(u);
      bobY = -0.25 * u * u;
      leftArmAngle = 2.2 - u * 0.6;
      rightArmAngle = -2.2 + u * 0.6;
      expression = options.expression ?? 'dizzy';
      mouthOpen = 0.85;
      break;
    }
    case 'react': {
      const u = clamp01(localF / 14);
      const bump = Math.sin(u * Math.PI);
      bobY = bump * 0.14 + impactShake(frame, startF, 0.05, 7);
      leanAngle = -0.14 * bump;
      leftArmAngle = 0.9 * bump + 0.3;
      rightArmAngle = -0.9 * bump - 0.3;
      squash = [1 + bump * 0.08, 1 - bump * 0.08];
      break;
    }
  }

  return {
    action,
    expression,
    stridePhase,
    bobY,
    leanAngle,
    headTilt,
    facing: options.facing ?? 0,
    leftArmAngle,
    rightArmAngle,
    mouthOpen: clamp01(mouthOpen),
    blink,
    prop: options.prop ?? 'none',
    squash,
  };
};
