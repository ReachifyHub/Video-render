import rawData from './wordTimingsData.json';
import { FPS } from './voiceover';

export interface RawWordTiming {
  word: string;
  start: number;
  end: number;
  confidence: number;
  punctuated_word: string;
}

export interface WordTiming extends RawWordTiming {
  index: number;
  startFrame: number;
  endFrame: number;
  duration: number;
}

export const secondsToFrames = (
  timeInSeconds: number,
  fps: number = FPS,
): number => Math.round(timeInSeconds * fps);

export const framesToSeconds = (frame: number, fps: number = FPS): number =>
  frame / fps;

export const FULL_TRANSCRIPT: string = rawData.transcript;

export const WORD_TIMINGS: WordTiming[] = (
  rawData.words as RawWordTiming[]
).map((w, index) => ({
  ...w,
  index,
  startFrame: secondsToFrames(w.start, FPS),
  endFrame: Math.max(
    secondsToFrames(w.start, FPS) + 1,
    secondsToFrames(w.end, FPS),
  ),
  duration: Math.max(0.01, w.end - w.start),
}));

/**
 * Look up the first (or Nth) occurrence of a word in the uploaded transcript.
 * Case-insensitive, ignores surrounding punctuation.
 */
export const getWordTiming = (
  word: string,
  occurrence: number = 0,
): WordTiming => {
  const clean = word.toLowerCase().replace(/[^a-z0-9']/g, '');
  let foundCount = 0;
  for (const w of WORD_TIMINGS) {
    const target = w.word.toLowerCase().replace(/[^a-z0-9']/g, '');
    if (target === clean) {
      if (foundCount === occurrence) return w;
      foundCount++;
    }
  }
  throw new Error(
    `Word "${word}" (occurrence ${occurrence}) not found in wordTimingsData.json`,
  );
};

/**
 * Find the word currently spoken at a given Remotion frame.
 * Handles brief overlap anomalies gracefully by preferring the latest-started word.
 */
export const getActiveWordAtFrame = (frame: number): WordTiming | null => {
  let match: WordTiming | null = null;
  for (const w of WORD_TIMINGS) {
    if (frame >= w.startFrame && frame <= w.endFrame) {
      match = w;
    }
  }
  return match;
};

/**
 * Returns the nearest upcoming or active word for smooth anticipatory poses.
 */
export const getWordProgress = (
  word: string,
  frame: number,
  occurrence: number = 0,
): number => {
  const w = getWordTiming(word, occurrence);
  if (frame <= w.startFrame) return 0;
  if (frame >= w.endFrame) return 1;
  return (frame - w.startFrame) / Math.max(1, w.endFrame - w.startFrame);
};

/**
 * Returns normalized speech intensity [0..1] at a given frame for procedural lip-sync.
 */
export const getSpeechActivityAtFrame = (frame: number): number => {
  const t = frame / FPS;
  for (let i = WORD_TIMINGS.length - 1; i >= 0; i--) {
    const w = WORD_TIMINGS[i];
    if (t >= w.start && t <= w.end) {
      const u = (t - w.start) / Math.max(0.04, w.end - w.start);
      // Natural syllable envelope inside each word
      const env = Math.sin(u * Math.PI);
      const syllables = 0.55 + 0.45 * Math.abs(Math.sin(u * Math.PI * 2.2));
      return Math.min(1, env * syllables * 1.15);
    }
  }
  return 0;
};

export const getWordsInTimeRange = (
  startSec: number,
  endSec: number,
): WordTiming[] =>
  WORD_TIMINGS.filter((w) => w.start >= startSec - 0.05 && w.end <= endSec + 0.15);
