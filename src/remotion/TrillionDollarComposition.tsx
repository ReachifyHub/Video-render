import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { AbsoluteFill, Audio, useCurrentFrame } from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import { useFrame, useThree } from '@react-three/fiber';
import {
  BlendFunction,
  BloomEffect,
  EffectComposer as PostEffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from 'postprocessing';
import {
  getVoiceoverSrc,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from '../audio/voiceover';
import { GradeEffect } from '../rendering/grade';
import { InkPass, noInkFallback } from '../rendering/ink';
import { LensBlur } from '../rendering/lensblur';
import { SceneDirector } from '../scenes/SceneDirector';
import {
  getFlashOpacityAtFrame,
  getSceneLayersAtFrame,
  SceneDefinition,
} from '../timeline/sceneTimeline';

const detectSoftwareGl = (gl: THREE.WebGLRenderer): boolean => {
  try {
    const ctx = gl.getContext();
    const ext = ctx.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : ctx.RENDERER;
    const gpu = String(ctx.getParameter(param) ?? '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
};

const makeBloom = (): BloomEffect => {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.48,
    luminanceThreshold: 1.0,
    luminanceSmoothing: 0.22,
    mipmapBlur: true,
    levels: 5,
    radius: 0.6,
  });
  const mip = b.mipmapBlurPass;
  const origSetSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) =>
    origSetSize(Math.round((1920 * w) / Math.max(h, 1)), 1920);
  return b;
};

const _fwd = new THREE.Vector3();
const _focusPt = new THREE.Vector3();

const SceneInner: React.FC<{ sceneDef: SceneDefinition }> = ({ sceneDef }) => {
  const frame = useCurrentFrame();
  const { camera, scene, gl, size } = useThree();

  const softwareGl = useMemo(() => detectSoftwareGl(gl), [gl]);

  const director = useMemo(() => new SceneDirector(), []);
  useEffect(() => () => director.dispose(), [director]);

  // Synchronous composer setup inside useMemo so @remotion/three's immediate
  // state.advance() call never misses a frame due to async React state updates.
  const pipeline = useMemo(() => {
    const cam = camera as THREE.PerspectiveCamera;
    gl.toneMapping = THREE.NoToneMapping;
    gl.shadowMap.enabled = !softwareGl;
    gl.shadowMap.type = THREE.PCFSoftShadowMap;

    const ink = new InkPass(scene, cam);
    const lens = new LensBlur({ maxCoC: 20, nearScale: 1.2 });
    const bloom = makeBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(sceneDef.lighting, 1.0);

    const composer = new PostEffectComposer(gl, {
      frameBufferType: THREE.HalfFloatType,
      multisampling: softwareGl ? 0 : 4,
    });
    const renderPass = new RenderPass(scene, cam);
    const preLensPass = new EffectPass(cam, lens.pre);
    const mainLensPass = new EffectPass(cam, lens.main, bloom, tone, grade);

    composer.addPass(renderPass);
    composer.addPass(ink);
    composer.addPass(preLensPass);
    composer.addPass(mainLensPass);
    composer.setSize(
      Math.max(1, size.width || VIDEO_WIDTH),
      Math.max(1, size.height || VIDEO_HEIGHT),
      false,
    );

    return { composer, ink, lens, bloom, tone, grade };
  }, [camera, gl, scene, softwareGl]);

  useEffect(() => {
    pipeline.composer.setSize(
      Math.max(1, size.width || VIDEO_WIDTH),
      Math.max(1, size.height || VIDEO_HEIGHT),
      false,
    );
  }, [pipeline, size.width, size.height]);

  useEffect(
    () => () => {
      pipeline.ink.dispose();
      pipeline.lens.dispose();
      pipeline.bloom.dispose();
      pipeline.tone.dispose();
      pipeline.grade.dispose();
      pipeline.composer.dispose();
    },
    [pipeline],
  );

  // Update deterministic frame state immediately during render so both the first
  // advanceOnCreated() pass and every ManualFrameRenderer pass see exact pose/camera.
  const cam = camera as THREE.PerspectiveCamera;
  const camState = director.update(sceneDef.sceneId, frame, cam, scene);
  noInkFallback(director.root);

  cam.getWorldDirection(_fwd);
  if (camState.focusPoint) {
    _focusPt.set(...camState.focusPoint);
  } else {
    _focusPt.set(...camState.look);
  }
  pipeline.lens.focus = Math.max(0.3, _focusPt.sub(cam.position).dot(_fwd));
  pipeline.lens.cInf = softwareGl ? Math.min(8, camState.cInf) : camState.cInf;
  pipeline.grade.applyPreset(director.getActiveLighting());

  // Priority 1 takes over rendering from R3F's default gl.render pass.
  useFrame((_, delta) => {
    const prevAutoClear = gl.autoClear;
    gl.autoClear = true;
    pipeline.composer.render(delta);
    gl.autoClear = prevAutoClear;
  }, 1);

  return <primitive object={director.root} dispose={null} />;
};

const SceneCanvasLayer: React.FC<{
  sceneDef: SceneDefinition;
  alpha: number;
}> = ({ sceneDef, alpha }) => (
  <AbsoluteFill style={{ opacity: alpha }}>
    <ThreeCanvas
      width={VIDEO_WIDTH}
      height={VIDEO_HEIGHT}
      dpr={1}
      shadows="percentage"
      gl={{
        antialias: false,
        stencil: false,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
        toneMapping: THREE.NoToneMapping,
        toneMappingExposure: 1.0,
      }}
      camera={{ fov: 40, near: 0.2, far: 1200 }}
    >
      <SceneInner sceneDef={sceneDef} />
    </ThreeCanvas>
  </AbsoluteFill>
);

export const TrillionDollarComposition: React.FC = () => {
  const frame = useCurrentFrame();
  const layers = getSceneLayersAtFrame(frame);
  const flash = getFlashOpacityAtFrame(frame);

  return (
    <AbsoluteFill style={{ backgroundColor: '#b8d4ef' }}>
      <Audio src={getVoiceoverSrc()} />
      {layers.map((layer) => (
        <SceneCanvasLayer
          key={layer.scene.sceneId}
          sceneDef={layer.scene}
          alpha={layer.alpha}
        />
      ))}
      {flash > 0 && (
        <AbsoluteFill
          style={{ backgroundColor: '#ffffff', opacity: flash }}
        />
      )}
    </AbsoluteFill>
  );
};
