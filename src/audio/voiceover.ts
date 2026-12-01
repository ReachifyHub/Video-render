import { staticFile } from 'remotion';

/**
 * Master Voiceover Configuration
 * Source of truth: /public/assets/aistudio/trimmed_Generated_Audio_f64faffb.mp3
 * Verified exact duration via ffprobe: 72.395 seconds.
 */
export const FPS = 30;
export const VIDEO_WIDTH = 1080;
export const VIDEO_HEIGHT = 1920;

export const VOICEOVER_DURATION_SECONDS = 72.395;
export const TOTAL_FRAMES = Math.ceil(VOICEOVER_DURATION_SECONDS * FPS); // 2172 frames

export const VOICEOVER_ASSET_RELATIVE_PATH =
  'assets/aistudio/trimmed_Generated_Audio_f64faffb.mp3';

export const getVoiceoverSrc = (): string =>
  staticFile(VOICEOVER_ASSET_RELATIVE_PATH);

export const VOICEOVER_META = {
  title: 'The Trillion-Dollar Morning',
  durationSeconds: VOICEOVER_DURATION_SECONDS,
  fps: FPS,
  totalFrames: TOTAL_FRAMES,
  resolution: { width: VIDEO_WIDTH, height: VIDEO_HEIGHT },
  aspectRatio: '9:16' as const,
  audioPath: `/${VOICEOVER_ASSET_RELATIVE_PATH}`,
};
