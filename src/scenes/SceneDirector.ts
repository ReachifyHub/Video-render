import * as THREE from 'three';
import { FPS } from '../audio/voiceover';
import { getWordTiming } from '../audio/wordTimings';
import {
  CameraShotState,
  evaluateCameraForScene,
} from '../animation/cameraAnimation';
import {
  CharacterAction,
  CharacterPoseState,
  evaluateCharacterPose,
} from '../animation/characterAnimation';
import { ActorCard, CanvasPool, FxSpriteCard } from '../characters/cast';
import {
  drawCartoonCharacter,
  fxAlertCall,
  fxAngleOverlay,
  fxRingBurst,
  fxStars,
  OutfitRole,
  Pen,
} from '../characters/toon';
import {
  buildBedroomEnv,
  buildBuyingValleyEnv,
  buildCatchCourtyardEnv,
  buildCountryPodiumEnv,
  buildKitchenEnv,
  buildScaleWealthEnv,
  buildSkyAndClouds,
  buildSpendingEnv,
  buildWashingtonEnv,
} from '../environments/worldProps';
import { LIGHT_PRESETS, WORLD_LOOK } from '../rendering/lights';
import { drawBankingScreen, drawClockFace } from '../rendering/paint';
import { CHAR_UNIFORMS, TONE_UNIFORMS, untone } from '../rendering/shade';
import {
  LightingPresetName,
  SCENE_TIMELINE,
  SceneId,
} from '../timeline/sceneTimeline';
import {
  beatImpulse,
  clamp01,
  frameRangeProgress,
  impactShake,
  lerp,
  smootherstep,
  springOvershoot,
} from '../timeline/timing';

const _mat4 = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _pos = new THREE.Vector3();
const _scale = new THREE.Vector3();

// Pre-computed word timing anchors
const W_WAKE = getWordTiming('wake', 0).startFrame;
const W_GRAB = getWordTiming('grab', 0).startFrame;
const W_BANKING = getWordTiming('banking', 0).startFrame;
const W_ONE = getWordTiming('one', 0).startFrame;
const W_12 = getWordTiming('12', 0).startFrame;
const W_ZEROS = getWordTiming('zeros', 0).startFrame;
const W_TRILLION_1 = getWordTiming('trillion', 0).startFrame;

const W_COFFEE = getWordTiming('coffee', 0).startFrame;
const W_PROBLEMS = getWordTiming('problems', 0).startFrame;
const W_FRAUD = getWordTiming('fraud', 0).startFrame;
const W_LOCKS = getWordTiming('locks', 0).startFrame;

const W_BLOWING = getWordTiming('blowing', 0).startFrame;
const W_WASHINGTON = getWordTiming('washington', 0).startFrame;
const W_FEDERAL = getWordTiming('federal', 0).startFrame;
const W_BROKE = getWordTiming('broke', 0).startFrame;

const W_LEGAL = getWordTiming('legal', 0).startFrame;
const W_HITS = getWordTiming('hits', 0).startFrame;
const W_WALL = getWordTiming('wall', 0).startFrame;
const W_MILLION_S4 = getWordTiming('million', 0).startFrame;
const W_BILLION_S4 = getWordTiming('billion', 0).startFrame;
const W_TRILLION_S4 = getWordTiming('trillion', 1).startFrame;
const W_GEOPOLITICAL = getWordTiming('geopolitical', 0).startFrame;

const W_SPEND = getWordTiming('spend', 0).startFrame;
const W_SCREEN = getWordTiming('screen', 0).startFrame;
const W_MOVED = getWordTiming('moved', 0).startFrame;
const W_PRICE = getWordTiming('price', 0).startFrame;
const W_EXISTING = getWordTiming('existing', 0).startFrame;

const W_MANSION = getWordTiming('mansion', 0).startFrame;
const W_ZIP = getWordTiming('zip', 0).startFrame;
const W_INDUSTRY = getWordTiming('industry', 0).startFrame;
const W_POWER = getWordTiming('power', 0).startFrame;

const W_CATCH = getWordTiming('catch', 0).startFrame;
const W_PARADISE = getWordTiming('paradise', 0).startFrame;
const W_NOBODY = getWordTiming('nobody', 0).startFrame;
const W_FRIEND = getWordTiming('friend', 0).startFrame;
const W_DATE = getWordTiming('date', 0).startFrame;
const W_HANDSHAKE = getWordTiming('handshake', 0).startFrame;
const W_ANGLE = getWordTiming('angle', 0).startFrame;

const W_OVERNIGHT = getWordTiming('overnight', 0).startFrame;
const W_COUNTRY = getWordTiming('country', 0).startFrame;
const W_GOVERN = getWordTiming('govern', 0).startFrame;
const W_LUNCH = getWordTiming('lunch', 0).startFrame;

export class SceneDirector {
  root = new THREE.Group();
  private pool = new CanvasPool();
  private actors: ActorCard[] = [];
  private fxCards: FxSpriteCard[] = [];
  private sun: THREE.DirectionalLight;
  private hemi: THREE.HemisphereLight;
  private fog = new THREE.Fog('#b8d4ef', 26, 260);
  private sky: ReturnType<typeof buildSkyAndClouds>;

  private envBedroom: ReturnType<typeof buildBedroomEnv>;
  private envKitchen: ReturnType<typeof buildKitchenEnv>;
  private envWashington: ReturnType<typeof buildWashingtonEnv>;
  private envScale: ReturnType<typeof buildScaleWealthEnv>;
  private envSpending: ReturnType<typeof buildSpendingEnv>;
  private envBuying: ReturnType<typeof buildBuyingValleyEnv>;
  private envCatch: ReturnType<typeof buildCatchCourtyardEnv>;
  private envCountry: ReturnType<typeof buildCountryPodiumEnv>;

  private envMap: Record<SceneId, THREE.Group>;
  private currentLighting: LightingPresetName = 'day';

  getActiveLighting(): LightingPresetName {
    return this.currentLighting;
  }

  constructor() {
    this.sun = new THREE.DirectionalLight('#fff4e2', 2.8);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    this.sun.shadow.camera.near = 0.5;
    this.sun.shadow.camera.far = 65;
    const d = 14;
    this.sun.shadow.camera.left = -d;
    this.sun.shadow.camera.right = d;
    this.sun.shadow.camera.top = d;
    this.sun.shadow.camera.bottom = -d;
    this.sun.shadow.bias = -0.00025;
    this.sun.shadow.normalBias = 0.015;
    this.root.add(this.sun);
    this.root.add(this.sun.target);

    this.hemi = new THREE.HemisphereLight('#dcecff', '#b49a78', 0.55);
    this.root.add(this.hemi);

    this.sky = buildSkyAndClouds();
    this.root.add(this.sky.skyMesh);
    for (const c of this.sky.clouds) this.root.add(c);

    this.envBedroom = buildBedroomEnv();
    this.envKitchen = buildKitchenEnv();
    this.envWashington = buildWashingtonEnv();
    this.envScale = buildScaleWealthEnv();
    this.envSpending = buildSpendingEnv();
    this.envBuying = buildBuyingValleyEnv();
    this.envCatch = buildCatchCourtyardEnv();
    this.envCountry = buildCountryPodiumEnv();

    this.envMap = {
      bedroom_awakening: this.envBedroom.group,
      kitchen_lockdown: this.envKitchen.group,
      washington_alert: this.envWashington.group,
      scale_of_wealth: this.envScale.group,
      endless_spending: this.envSpending.group,
      buying_everything: this.envBuying.group,
      the_real_catch: this.envCatch.group,
      governing_yourself: this.envCountry.group,
    };

    for (const grp of Object.values(this.envMap)) {
      this.root.add(grp);
    }

    for (let i = 0; i < 8; i++) this.actors.push(new ActorCard(this.root));
    for (let i = 0; i < 6; i++) this.fxCards.push(new FxSpriteCard(this.root));
  }

  private applyLighting(
    presetName: LightingPresetName,
    scene: THREE.Scene,
    camPos: THREE.Vector3,
    camLook: THREE.Vector3,
  ) {
    this.currentLighting = presetName;
    const L = LIGHT_PRESETS[presetName];
    const W = WORLD_LOOK[presetName];

    TONE_UNIFORMS.uLitCol.value.set(...L.lit);
    TONE_UNIFORMS.uShadeCol.value.set(...L.shade);
    TONE_UNIFORMS.uShadeLift.value.set(...L.lift);
    TONE_UNIFORMS.uLambert.value = L.lambert;
    TONE_UNIFORMS.uSideK.value = L.sideK;
    TONE_UNIFORMS.uTerm.value = L.term;
    TONE_UNIFORMS.uBounce.value.set(...W.bounce);
    TONE_UNIFORMS.uSat.value = W.sat;

    CHAR_UNIFORMS.uCharTint.value.set(...L.charTint);
    CHAR_UNIFORMS.uCharShade.value = L.charShade;
    CHAR_UNIFORMS.uGrad.value = L.charGrad;
    CHAR_UNIFORMS.uBodyGrad.value = L.bodyGrad;
    CHAR_UNIFORMS.uSideTint.value.set(...L.sideTint);

    this.sun.color.set(L.sunCol);
    this.sun.intensity = L.sunI;
    this.sun.shadow.bias = L.bias;
    this.sun.shadow.normalBias = L.normalBias;
    this.hemi.color.set(L.sky);
    this.hemi.groundColor.set(L.ground);
    this.hemi.intensity = L.hemiI;

    const az = (L.az * Math.PI) / 180;
    const el = (L.el * Math.PI) / 180;
    const sx = Math.cos(el) * Math.sin(az);
    const sy = Math.sin(el);
    const sz = Math.cos(el) * Math.cos(az);
    this.sun.position.set(
      camLook.x + sx * 24,
      camLook.y + sy * 24,
      camLook.z + sz * 24,
    );
    this.sun.target.position.copy(camLook);
    this.sun.target.updateMatrixWorld();

    // Sky stops inverted through neutral tone map
    const stops = W.sky.c;
    untone(stops[0], this.sky.skyMat.uniforms.c0.value);
    untone(stops[1], this.sky.skyMat.uniforms.c1.value);
    untone(stops[2], this.sky.skyMat.uniforms.c2.value);
    untone(stops[3], this.sky.skyMat.uniforms.c3.value);
    untone(stops[4], this.sky.skyMat.uniforms.c4.value);
    this.sky.skyMesh.position.copy(camPos);
    this.sky.cloudMat.color.set(W.cloud.lit);

    untone(L.fog, this.fog.color);
    this.fog.near = L.fogNear;
    this.fog.far = L.fogFar;
    scene.fog = this.fog;
    scene.background = this.fog.color;
  }

  private placeActor(
    idx: number,
    role: OutfitRole,
    pose: CharacterPoseState,
    pos: [number, number, number],
    camPos: THREE.Vector3,
    opts: {
      seed?: number;
      scale?: number;
      mirror?: boolean;
      crown?: boolean;
      alertRed?: boolean;
      groundY?: number;
    } = {},
  ) {
    const actor = this.actors[idx];
    if (!actor) return;
    const seed = opts.seed ?? idx + 1;
    const qStride = Math.round(pose.stridePhase * 16);
    const qMouth = Math.round(pose.mouthOpen * 6);
    const qL = Math.round(pose.leftArmAngle * 10);
    const qR = Math.round(pose.rightArmAngle * 10);
    const qLean = Math.round(pose.leanAngle * 12);
    const qTilt = Math.round(pose.headTilt * 12);
    const key = `${role}|${pose.expression}|${pose.facing}|${qStride}|${qMouth}|${pose.blink ? 1 : 0}|${qL}|${qR}|${qLean}|${qTilt}|${pose.prop ?? 'none'}|${opts.crown ? 1 : 0}|${opts.alertRed ? 1 : 0}|${seed}`;

    actor.pose(
      this.pool,
      key,
      (p: Pen) =>
        drawCartoonCharacter(p, role, pose, {
          seed,
          crown: opts.crown,
          alertRed: opts.alertRed,
        }),
      pos,
      camPos,
      {
        scale: opts.scale ?? 1,
        squash: pose.squash,
        mirror: opts.mirror,
        groundY: opts.groundY ?? 0,
      },
    );
  }

  private placeFx(
    idx: number,
    key: string,
    draw: (p: Pen) => void,
    pos: [number, number, number],
    size: [number, number],
    camPos: THREE.Vector3,
    soft = false,
  ) {
    const fx = this.fxCards[idx];
    if (!fx) return;
    fx.pose(this.pool, key, draw, pos, size, camPos, soft);
  }

  /**
   * Pure deterministic frame update called by Remotion ThreeCanvas on every frame.
   */
  update(
    sceneId: SceneId,
    frame: number,
    camera: THREE.PerspectiveCamera,
    threeScene: THREE.Scene,
  ): CameraShotState {
    // 1. Evaluate deterministic camera
    const camState = evaluateCameraForScene(sceneId, frame);
    camera.position.set(...camState.pos);
    camera.fov = camState.fov;
    camera.updateProjectionMatrix();
    camera.up.set(Math.sin(camState.roll), Math.cos(camState.roll), 0);
    camera.lookAt(...camState.look);

    const camPos = camera.position;
    const camLook = new THREE.Vector3(...camState.look);

    // 2. Toggle active environment
    for (const [id, grp] of Object.entries(this.envMap)) {
      grp.visible = id === sceneId;
    }

    // 3. Reset all actors and FX cards before posing active ones
    for (const a of this.actors) a.hide();
    for (const f of this.fxCards) f.hide();

    // 4. Determine scene lighting (with dynamic intra-scene transitions where appropriate)
    const sceneDef = SCENE_TIMELINE.find((s) => s.sceneId === sceneId)!;
    let lightMode: LightingPresetName = sceneDef.lighting;
    if (sceneId === 'scale_of_wealth' && frame < W_TRILLION_S4 - 12) {
      lightMode = 'day';
    } else if (sceneId === 'the_real_catch' && frame < W_NOBODY - 6) {
      lightMode = 'golden';
    }
    this.applyLighting(lightMode, threeScene, camPos, camLook);

    // Subtle cloud drift across frames
    this.sky.clouds.forEach((c, idx) => {
      const ang = (idx / 8) * Math.PI * 2 + frame * 0.0005;
      c.position.set(Math.cos(ang) * 95, 24 + (idx % 3) * 8, Math.sin(ang) * 95);
      c.lookAt(camPos.x, c.position.y, camPos.z);
    });

    // 5. Pose specific scene deterministically from frame & word timings
    switch (sceneId) {
      case 'bedroom_awakening':
        this.poseBedroom(frame, camPos);
        break;
      case 'kitchen_lockdown':
        this.poseKitchen(frame, camPos);
        break;
      case 'washington_alert':
        this.poseWashington(frame, camPos);
        break;
      case 'scale_of_wealth':
        this.poseScaleWealth(frame, camPos);
        break;
      case 'endless_spending':
        this.poseSpending(frame, camPos);
        break;
      case 'buying_everything':
        this.poseBuying(frame, camPos);
        break;
      case 'the_real_catch':
        this.poseCatch(frame, camPos);
        break;
      case 'governing_yourself':
        this.poseCountry(frame, camPos);
        break;
    }

    // 6. Flush Canvas2D pool & bind textures
    this.pool.flush();
    for (const a of this.actors) a.bind();
    for (const f of this.fxCards) f.bind();

    return camState;
  }

  private poseBedroom(frame: number, camPos: THREE.Vector3) {
    const grabP = frameRangeProgress(frame, W_GRAB - 4, W_BANKING, smootherstep);
    const shockOn = frame >= W_12;
    const trilOn = frame >= W_TRILLION_1;

    let action: CharacterAction = 'idle';
    let expr: CharacterPoseState['expression'] = 'sleepy';
    if (frame >= W_WAKE && frame < W_GRAB) {
      action = 'jump';
      expr = 'calm';
    } else if (frame >= W_GRAB && frame < W_12) {
      action = 'look';
      expr = 'calm';
    } else if (shockOn) {
      action = 'surprised';
      expr = 'shocked';
    }

    const pose = evaluateCharacterPose(frame, action, {
      seed: 1,
      expression: expr,
      facing: 1,
      actionStartFrame: trilOn ? W_TRILLION_1 : shockOn ? W_12 : W_WAKE,
      prop: grabP > 0.35 ? 'phone' : 'none',
    });

    const hx = lerp(-0.85, -0.24, grabP);
    const hz = lerp(-0.4, 0.12, grabP);
    this.placeActor(0, 'hero_pajamas', pose, [hx, 0, hz], camPos, { seed: 1 });

    // Giant phone rises into view when grabbed so viewer clearly sees the 12 zeros
    const phone = this.envBedroom.phone;
    const phoneLift = frameRangeProgress(frame, W_GRAB, W_BANKING + 6, smootherstep);
    phone.position.set(
      lerp(0.6, 0.24, phoneLift),
      lerp(0.82, 1.42, phoneLift),
      lerp(-1.9, 0.36, phoneLift),
    );
    phone.rotation.set(0, lerp(0, -0.2, phoneLift), 0);
    const sScale = lerp(0.55, 0.88, phoneLift);
    phone.scale.setScalar(sScale);

    const zeroProgress = frameRangeProgress(frame, W_ONE, W_ZEROS + 8, smootherstep);
    const zeros = Math.round(zeroProgress * 12);
    const ctx = this.envBedroom.phoneScreenCanvas.getContext('2d')!;
    drawBankingScreen(ctx, 384, 640, {
      mode: 'counting',
      zeroCount: zeros,
      pulse: 0,
    });
    this.envBedroom.phoneScreenTex.needsUpdate = true;

    if (trilOn && frame < W_TRILLION_1 + 22) {
      const k = beatImpulse(frame, W_TRILLION_1, 3, 18);
      this.placeFx(
        0,
        'ring_gold',
        (p) => fxRingBurst(p, '#fde047'),
        [0.35, 1.5, 0.45],
        [1.4 * k + 0.3, 1.4 * k + 0.3],
        camPos,
      );
    }
  }

  private poseKitchen(frame: number, camPos: THREE.Vector3) {
    const s2 = SCENE_TIMELINE[1].startFrame;
    const walkP = frameRangeProgress(frame, s2, W_COFFEE + 4, smootherstep);
    const locked = frame >= W_LOCKS;
    const alertPulse = frame >= W_PROBLEMS ? 0.5 + 0.5 * Math.sin(frame * 0.55) : 0;

    let action: CharacterAction = 'walk';
    let expr: CharacterPoseState['expression'] = 'calm';
    let prop: CharacterPoseState['prop'] = 'mug';

    if (frame >= W_COFFEE && frame < W_LOCKS) {
      action = 'idle';
      expr = frame >= W_FRAUD ? 'surprised' : 'calm';
    } else if (locked) {
      action = 'scared';
      expr = 'shocked';
      prop = 'none';
    }

    const pose = evaluateCharacterPose(frame, action, {
      seed: 1,
      expression: expr,
      facing: 1,
      actionStartFrame: locked ? W_LOCKS : s2,
      prop,
    });
    this.placeActor(
      0,
      'hero_pajamas',
      pose,
      [lerp(-1.1, -0.45, walkP), 0, 0.45],
      camPos,
      { seed: 1 },
    );

    // Update counter phone screen
    const ctx = this.envKitchen.phoneCanvas.getContext('2d')!;
    drawBankingScreen(ctx, 384, 640, {
      mode: locked ? 'locked' : 'counting',
      zeroCount: 12,
      pulse: alertPulse,
    });
    this.envKitchen.phoneTex.needsUpdate = true;

    // Giant 3D padlock slams down onto the phone on "locks"
    const lockObj = this.envKitchen.padlock;
    if (frame >= W_LOCKS - 6) {
      lockObj.visible = true;
      const slam = springOvershoot(frame, W_LOCKS - 2, 14, 2.2, 5.2);
      lockObj.position.set(
        0.95,
        lerp(4.0, 1.38, slam) + impactShake(frame, W_LOCKS, 0.06, 6),
        -0.42,
      );
      lockObj.scale.setScalar(lerp(0.48, 0.78, slam));
    } else {
      lockObj.visible = false;
    }

    if (locked && frame < W_LOCKS + 18) {
      const k = beatImpulse(frame, W_LOCKS, 2, 16);
      this.placeFx(
        0,
        'ring_red',
        (p) => fxRingBurst(p, '#ef4444'),
        [0.95, 1.5, -0.35],
        [1.8 * k + 0.4, 1.8 * k + 0.4],
        camPos,
      );
    }
  }

  private poseWashington(frame: number, camPos: THREE.Vector3) {
    if (frame < W_WASHINGTON - 8) {
      // Part A: Hero holding ringing, bouncing phone
      const buzz = Math.sin(frame * 2.2) * 0.04;
      const pose = evaluateCharacterPose(frame, 'scared', {
        seed: 1,
        expression: 'scared',
        facing: 0,
        actionStartFrame: W_BLOWING,
        prop: 'phone',
      });
      this.placeActor(0, 'hero_pajamas', pose, [buzz, 0, 0], camPos, {
        seed: 1,
        alertRed: true,
      });
      const pulse = (frame % 12) / 12;
      this.placeFx(
        0,
        `alert_call_${Math.round(pulse * 2)}`,
        (p) => fxAlertCall(p, pulse),
        [0.85, 1.9, 0.2],
        [0.95, 0.75],
        camPos,
      );
      this.placeFx(
        1,
        `alert_call2_${Math.round(pulse * 2)}`,
        (p) => fxAlertCall(p, 1 - pulse),
        [-0.85, 2.1, 0.1],
        [0.85, 0.68],
        camPos,
      );
      return;
    }

    // Part B: Federal Reserve Marble Plaza with panicked officials
    const brokeProgress = frameRangeProgress(frame, W_BROKE, W_BROKE + 14, smootherstep);
    this.envWashington.crackedPillar.rotation.z = -0.32 * brokeProgress;
    this.envWashington.beaconMat.emissiveIntensity =
      1.2 + 1.4 * Math.abs(Math.sin(frame * 0.45));

    const pDir = evaluateCharacterPose(frame, frame >= W_BROKE ? 'scared' : 'angry', {
      seed: 2,
      expression: frame >= W_BROKE ? 'shocked' : 'angry',
      facing: -1,
      actionStartFrame: W_FEDERAL,
      prop: 'phone',
    });
    this.placeActor(0, 'fed_director', pDir, [-1.4, 0, 0.8], camPos, {
      seed: 2,
      alertRed: true,
    });

    const pAna1 = evaluateCharacterPose(frame, 'run', {
      seed: 3,
      expression: 'scared',
      facing: 1,
      actionStartFrame: W_FEDERAL,
      prop: 'clipboard',
    });
    const runX = -2.8 + Math.sin(frame * 0.12) * 1.4;
    this.placeActor(1, 'fed_analyst', pAna1, [runX, 0, 1.6], camPos, { seed: 3 });

    const pAna2 = evaluateCharacterPose(frame, 'point', {
      seed: 4,
      expression: 'surprised',
      facing: -1,
      actionStartFrame: W_FEDERAL,
    });
    this.placeActor(2, 'fed_analyst', pAna2, [1.8, 0, 1.1], camPos, {
      seed: 4,
      mirror: true,
    });

    if (frame >= W_BROKE && frame < W_BROKE + 20) {
      const k = beatImpulse(frame, W_BROKE, 2, 16);
      this.placeFx(
        0,
        'ring_broke',
        (p) => fxRingBurst(p, '#ef4444'),
        [0, 2.4, -0.5],
        [2.6 * k + 0.5, 2.6 * k + 0.5],
        camPos,
      );
    }
  }

  private poseScaleWealth(frame: number, camPos: THREE.Vector3) {
    const s4 = SCENE_TIMELINE[3].startFrame;

    // Monument emergence animations synced to words
    const wallRise = springOvershoot(frame, W_LEGAL, 14);
    this.envScale.wall.position.y = lerp(-3.6, 0, wallRise);

    const milRise = springOvershoot(frame, W_MILLION_S4 - 4, 16);
    this.envScale.millionGroup.scale.setScalar(Math.max(0.001, milRise));

    const bilRise = springOvershoot(frame, W_BILLION_S4 - 4, 20);
    this.envScale.billionGroup.scale.set(1, Math.max(0.001, bilRise), 1);

    const triRise = springOvershoot(frame, W_TRILLION_S4 - 4, 26);
    this.envScale.trillionGroup.scale.set(1, Math.max(0.001, triRise), 1);
    this.envScale.globe.rotation.y = (frame - W_TRILLION_S4) * 0.03;

    // Hero runs & hits brick wall at W_WALL, then walks along & stares up in awe
    let hx = -3.4;
    let action: CharacterAction = 'idle';
    let expr: CharacterPoseState['expression'] = 'calm';

    if (frame < W_HITS) {
      hx = lerp(-3.4, -2.5, frameRangeProgress(frame, s4, W_HITS));
      action = 'happy';
      expr = 'happy';
    } else if (frame < W_WALL + 4) {
      hx = lerp(-2.5, -2.05, frameRangeProgress(frame, W_HITS, W_WALL));
      action = 'run';
      expr = 'surprised';
    } else if (frame < W_MILLION_S4) {
      hx = -2.18;
      action = 'react';
      expr = 'dizzy';
    } else if (frame < W_BILLION_S4) {
      hx = lerp(-1.8, 0.4, frameRangeProgress(frame, W_MILLION_S4, W_BILLION_S4));
      action = 'walk';
      expr = 'calm';
    } else if (frame < W_TRILLION_S4) {
      hx = lerp(0.4, 3.0, frameRangeProgress(frame, W_BILLION_S4, W_TRILLION_S4));
      action = 'point';
      expr = 'surprised';
    } else {
      hx = 3.0;
      action = 'surprised';
      expr = 'shocked';
    }

    const pose = evaluateCharacterPose(frame, action, {
      seed: 1,
      expression: expr,
      facing: 1,
      actionStartFrame: frame >= W_WALL ? W_WALL : s4,
    });
    this.placeActor(0, 'hero_coat', pose, [hx, 0, 0.6], camPos, { seed: 1 });

    // Dizzy cartoon stars when hitting the brick wall
    if (frame >= W_WALL && frame < W_MILLION_S4 + 6) {
      const phase = ((frame - W_WALL) / 18) % 1;
      const bucket = Math.round(phase * 12);
      this.placeFx(
        0,
        `stars_${bucket}`,
        (p) => fxStars(p, phase),
        [hx, 2.25, 0.7],
        [0.9, 0.65],
        camPos,
      );
    }

    // Bowing lobbyists around $1B skyscraper
    if (frame >= W_BILLION_S4 - 8) {
      for (let i = 0; i < 2; i++) {
        const lPose = evaluateCharacterPose(frame, 'idle', {
          seed: 10 + i,
          expression: 'smug',
          facing: -1,
        });
        this.placeActor(
          1 + i,
          'lobbyist',
          lPose,
          [4.3 + i * 2.5, 0, 0.4],
          camPos,
          { seed: 10 + i, scale: 0.92 },
        );
      }
    }

    if (frame >= W_GEOPOLITICAL && frame < W_GEOPOLITICAL + 22) {
      const k = beatImpulse(frame, W_GEOPOLITICAL, 3, 18);
      this.placeFx(
        1,
        'geo_ring',
        (p) => fxRingBurst(p, '#fde047'),
        [2.2, 10.5, -5.0],
        [6.5 * k + 1.0, 6.5 * k + 1.0],
        camPos,
      );
    }
  }

  private poseSpending(frame: number, camPos: THREE.Vector3) {
    const s5 = SCENE_TIMELINE[4].startFrame;
    const t = (frame - s5) / FPS;

    // Spin sun & moon overhead showing days flying by
    this.envSpending.sunMoonArm.rotation.z = t * 1.9;

    // Cash fountain particles via InstancedMesh
    const count = 45;
    for (let i = 0; i < count; i++) {
      const life = ((t * 1.4 + i / count) % 1 + 1) % 1;
      const ang = i * 2.399;
      const rad = 0.5 + life * 3.8;
      const py = 0.5 + Math.sin(life * Math.PI) * 3.4;
      _pos.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad * 0.6 + 0.5);
      _euler.set(life * 6 + i, i * 0.7 + t * 3, life * 4);
      _quat.setFromEuler(_euler);
      _scale.set(1.2, 1.2, 1.2);
      _mat4.compose(_pos, _quat, _scale);
      this.envSpending.cashParticles.setMatrixAt(i, _mat4);
    }
    this.envSpending.cashParticles.instanceMatrix.needsUpdate = true;

    // Update giant unmoving balance display
    const ctx = this.envSpending.screenCanvas.getContext('2d')!;
    drawBankingScreen(ctx, 768, 384, {
      mode: 'unmoved',
      zeroCount: 12,
      pulse: 0,
    });
    this.envSpending.screenTex.needsUpdate = true;

    // Floating price tags pop one by one between W_PRICE and W_EXISTING
    this.envSpending.priceTags.forEach((tag, idx) => {
      const popFrame = W_PRICE + idx * 9;
      if (frame < popFrame) {
        tag.visible = true;
        tag.position.y = 1.6 + (idx % 2) * 0.5 + Math.sin(t * 3 + idx) * 0.14;
        tag.rotation.y = t * 1.1 + idx;
        tag.scale.setScalar(1);
      } else if (frame < popFrame + 10) {
        const u = (frame - popFrame) / 10;
        tag.visible = true;
        tag.scale.setScalar(1 + u * 0.5);
        this.placeFx(
          idx,
          `pop_tag_${idx}`,
          (p) => fxRingBurst(p, '#f87171'),
          [tag.position.x, tag.position.y, tag.position.z],
          [1.2 * (1 - u) + 0.4, 1.2 * (1 - u) + 0.4],
          camPos,
        );
      } else {
        tag.visible = false;
      }
    });

    const heroAction: CharacterAction =
      frame >= W_SCREEN && frame < W_PRICE
        ? 'point'
        : frame >= W_SPEND
          ? 'happy'
          : 'idle';
    const pose = evaluateCharacterPose(frame, heroAction, {
      seed: 1,
      expression: 'happy',
      facing: 1,
      actionStartFrame: s5,
      prop: 'money',
    });
    this.placeActor(0, 'hero_suit', pose, [0, 0, 1.1], camPos, { seed: 1 });
  }

  private poseBuying(frame: number, camPos: THREE.Vector3) {
    const s6 = SCENE_TIMELINE[5].startFrame;

    // Ownership flags pop onto mansion first, then entire ZIP code
    this.envBuying.flags.forEach((flag, idx) => {
      const trigger = idx === 0 ? W_MANSION - 4 : W_ZIP - 4 + idx * 2;
      const s = springOvershoot(frame, trigger, 12);
      flag.visible = s > 0.01;
      flag.scale.setScalar(Math.max(0.01, s));
    });

    // Wind turbines spin smoothly
    const t = (frame - s6) / FPS;
    this.envBuying.turbines.forEach((rotor, idx) => {
      rotor.rotation.z = t * (2.6 + idx * 0.4);
    });

    // Power grid cables surge with emissive bloom on "power grid"
    const powerOn = frame >= W_POWER ? 1 : 0.2;
    this.envBuying.cableMat.emissiveIntensity =
      powerOn * (1.5 + 0.6 * Math.sin(frame * 0.35));

    const pose = evaluateCharacterPose(
      frame,
      frame >= W_INDUSTRY ? 'point' : 'happy',
      {
        seed: 1,
        expression: 'smug',
        facing: 1,
        actionStartFrame: W_MANSION,
      },
    );
    this.placeActor(0, 'hero_coat', pose, [-0.8, 0, 2.2], camPos, { seed: 1 });
  }

  private poseCatch(frame: number, camPos: THREE.Vector3) {
    const s7 = SCENE_TIMELINE[6].startFrame;
    const isTwilight = frame >= W_NOBODY - 6;

    const heroAction: CharacterAction =
      frame >= W_HANDSHAKE
        ? 'react'
        : frame >= W_NOBODY
          ? 'look'
          : frame >= W_PARADISE
            ? 'happy'
            : 'idle';
    const heroExpr: CharacterPoseState['expression'] = isTwilight
      ? 'deadpan'
      : frame >= W_CATCH
        ? 'calm'
        : 'happy';

    const heroPose = evaluateCharacterPose(frame, heroAction, {
      seed: 1,
      expression: heroExpr,
      facing: 0,
      actionStartFrame: s7,
    });
    this.placeActor(0, 'hero_coat', heroPose, [0, 0, 0.2], camPos, { seed: 1 });

    // Friend on right with hidden contract behind back
    const friendIn = springOvershoot(frame, W_NOBODY - 4, 16);
    if (friendIn > 0.02) {
      const fPose = evaluateCharacterPose(
        frame,
        frame >= W_FRIEND ? 'talk' : 'idle',
        {
          seed: 5,
          expression: 'sly',
          facing: -1,
          actionStartFrame: W_FRIEND,
          prop: 'contract',
        },
      );
      this.placeActor(
        1,
        'friend',
        fPose,
        [lerp(3.2, 1.35, friendIn), 0, 0.3],
        camPos,
        { seed: 5 },
      );
    }

    // Café date on left with dollar-sign eyes
    const dateIn = springOvershoot(frame, W_NOBODY, 16);
    if (dateIn > 0.02) {
      const dPose = evaluateCharacterPose(
        frame,
        frame >= W_DATE ? 'talk' : 'idle',
        {
          seed: 6,
          expression: 'sly',
          facing: 1,
          actionStartFrame: W_DATE,
        },
      );
      this.placeActor(
        2,
        'date',
        dPose,
        [lerp(-3.2, -1.45, dateIn), 0, 0.3],
        camPos,
        { seed: 6 },
      );
    }

    // Geometric protractor angle overlay on "handshake comes with an angle"
    if (frame >= W_HANDSHAKE) {
      const k = springOvershoot(frame, W_ANGLE - 4, 14);
      this.placeFx(
        0,
        'angle_fx',
        fxAngleOverlay,
        [0.45, 1.65, 0.5],
        [1.1 * k + 0.3, 1.1 * k + 0.3],
        camPos,
      );
    }
  }

  private poseCountry(frame: number, camPos: THREE.Vector3) {
    const s8 = SCENE_TIMELINE[7].startFrame;

    // Podium rises as hero turns into a mid-sized country
    const rise = springOvershoot(frame, W_OVERNIGHT, 20);
    this.envCountry.podium.position.y = lerp(-0.6, 0, rise);

    // Update giant clock face ticking up to 12:00 lunch
    const minP = frameRangeProgress(frame, s8, W_LUNCH + 10);
    drawClockFace(
      this.envCountry.clockCanvas.getContext('2d')!,
      256,
      256,
      minP,
    );
    this.envCountry.clockTex.needsUpdate = true;

    const atLunch = frame >= W_LUNCH - 8;
    const heroPose = evaluateCharacterPose(
      frame,
      atLunch ? 'idle' : frame >= W_GOVERN ? 'surprised' : 'talk',
      {
        seed: 1,
        expression: atLunch ? 'deadpan' : frame >= W_GOVERN ? 'scared' : 'surprised',
        facing: 0,
        actionStartFrame: atLunch ? W_LUNCH - 8 : s8,
        talkWithVoiceover: !atLunch,
        prop: atLunch ? 'sandwich' : 'none',
      },
    );
    if (atLunch) {
      heroPose.rightArmAngle = -1.25;
      heroPose.leftArmAngle = 0.25;
    }
    this.placeActor(0, 'hero_suit', heroPose, [0, 0.8, 0], camPos, {
      seed: 1,
      crown: true,
      groundY: 0.8,
    });

    // 4 clamoring ministers around the sovereign podium
    const ministerSlots: [number, number, CharacterPoseState['prop']][] = [
      [-1.7, 0.8, 'clipboard'],
      [1.7, 0.8, 'mic'],
      [-2.3, -0.3, 'contract'],
      [2.3, -0.3, 'mic'],
    ];
    ministerSlots.forEach(([mx, mz, prop], idx) => {
      const mIn = springOvershoot(frame, W_COUNTRY - 6 + idx * 4, 14);
      if (mIn <= 0.02) return;
      const mPose = evaluateCharacterPose(
        frame,
        frame >= W_GOVERN ? 'talk' : 'walk',
        {
          seed: 20 + idx,
          expression: idx % 2 === 0 ? 'angry' : 'talk',
          facing: mx < 0 ? 1 : -1,
          actionStartFrame: W_GOVERN,
          prop,
        },
      );
      this.placeActor(
        1 + idx,
        'minister',
        mPose,
        [mx * mIn, 0, mz],
        camPos,
        { seed: 20 + idx, scale: 0.94 },
      );
    });
  }

  dispose() {
    this.pool.dispose();
  }
}
