# Trillion Dollar Morning — 3D Animated Storytelling Short

A 9:16 vertical (`1080×1920`, `30 FPS`, `2172` frames / `72.395s`) Three.js + React Three Fiber + Remotion animated short synchronized frame-by-frame to the master voiceover audio and word-level timestamps.

## Architecture

- `src/audio/voiceover.ts` — Master audio configuration (`72.395s`, `30 FPS`, `2172` frames) and `staticFile` path to `/public/assets/aistudio/trimmed_Generated_Audio_f64faffb.mp3`.
- `src/audio/wordTimings.ts` & `src/audio/wordTimingsData.json` — Word-level timestamp lookup (`getWordTiming`, `getActiveWordAtFrame`, `getSpeechActivityAtFrame`).
- `src/timeline/timing.ts` — Deterministic frame/second conversions, `smootherstep`, `springOvershoot`, `beatImpulse`, and 7-frame `impactShake`.
- `src/timeline/sceneTimeline.ts` — Structured 8-scene master timeline derived directly from the narration and word timestamps.
- `src/animation/characterAnimation.ts` — Deterministic procedural character animation (`idle`, `walk`, `run`, `look`, `turn`, `point`, `talk`, `surprised`, `scared`, `angry`, `happy`, `fall`, `jump`, `react`, blinks, and lip-sync).
- `src/animation/cameraAnimation.ts` — Deterministic cinematic camera rig (push-ins, pull-outs, tracking shots, impact shakes, Dutch tilts, and shallow DOF focus tracking).
- `src/characters/toon.ts` & `src/characters/cast.ts` — Procedural 2D cartoon bean-head character drawings with variable-width plum ink outlines, lit billboard shaders, and contact shadow blobs on the `NOINK` layer.
- `src/environments/worldProps.ts` — Procedural composite 3D environments and painted Canvas2D textures for all 8 scenes.
- `src/rendering/` — Two-tone toon shader (`shade.ts`), character card shading (`cardshade.ts`), screen-space ink outlines (`ink.ts`), deterministic thin-lens DOF (`lensblur.ts`), lighting presets (`lights.ts`), and color grading (`grade.ts`).
- `src/scenes/SceneDirector.ts` — Pure frame-deterministic scene posing and lighting director.
- `src/remotion/` — Remotion composition (`TrillionDollarComposition.tsx`), `Root.tsx`, and CLI entry (`index.ts`).

## Running & Rendering Standalone

```bash
# 1. Install dependencies
npm install

# 2. Preview interactively in Remotion Studio
npm run remotion:studio

# 3. Render final 1080x1920 H.264 MP4 with voiceover audio
npm run remotion:render
```
