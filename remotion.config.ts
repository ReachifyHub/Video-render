import { Config } from '@remotion/cli/config';

/**
 * Standalone Remotion configuration for headless MP4 rendering (1080x1920, 30 FPS, H.264).
 * Works outside AI Studio via `npm run remotion:render` or `npx remotion render`.
 */
Config.setEntryPoint('src/remotion/index.ts');
Config.setPublicDir('public');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(92);
Config.setCodec('h264');
Config.setCrf(16);
Config.setPixelFormat('yuv420p');
Config.setOverwriteOutput(true);
// Use SwiftShader-over-ANGLE (swangle) so headless Linux/CI/Docker renders WebGL cleanly out of the box
Config.setChromiumOpenGlRenderer('angle-egl');
