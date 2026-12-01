import * as THREE from 'three';
import { NOINK } from '../rendering/ink';
import { twoTone } from '../rendering/shade';
import {
  drawBankingScreen,
  drawClockFace,
  paintedBrickTexture,
  paintedCloudTexture,
  paintedGrassTexture,
  paintedMarbleTexture,
  paintedTileTexture,
  paintedWoodTexture,
} from '../rendering/paint';

export const matToon = (
  color: THREE.ColorRepresentation,
  options: {
    map?: THREE.Texture;
    emissive?: THREE.ColorRepresentation;
    emissiveIntensity?: number;
    liftK?: number;
    side?: THREE.Side;
  } = {},
): THREE.MeshLambertMaterial => {
  const m = new THREE.MeshLambertMaterial({
    color,
    map: options.map ?? null,
    emissive: options.emissive ?? 0x000000,
    emissiveIntensity: options.emissiveIntensity ?? 1,
    side: options.side ?? THREE.FrontSide,
  });
  return twoTone(m, options.liftK ?? 1);
};

export const setShadows = (obj: THREE.Object3D, cast = true, receive = true) => {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = cast;
      c.receiveShadow = receive;
    }
  });
  return obj;
};

/** Composite Bedroom Environment: Wood floor, warm walls, window frame + rays, bed, nightstand, lamp */
export function buildBedroomEnv(): {
  group: THREE.Group;
  phone: THREE.Group;
  phoneScreenMat: THREE.MeshBasicMaterial;
  phoneScreenCanvas: HTMLCanvasElement;
  phoneScreenTex: THREE.CanvasTexture;
} {
  const group = new THREE.Group();
  const woodTex = paintedWoodTexture('bedroom_wood', '#c78c54', '#704422', [4, 4]);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    matToon('#ffffff', { map: woodTex }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Rug
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(4.2, 0.04, 3.2),
    matToon('#e76f51'),
  );
  rug.position.set(0.2, 0.02, 0.4);
  group.add(rug);

  // Back & side walls
  const wallMat = matToon('#f4e8d1');
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(14, 6.5, 0.3), wallMat);
  backWall.position.set(0, 3.25, -2.8);
  group.add(backWall);

  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 6.5, 14), wallMat);
  leftWall.position.set(-4.6, 3.25, 0);
  group.add(leftWall);

  // Window with sky pane & mullions
  const winGroup = new THREE.Group();
  winGroup.position.set(-1.6, 2.5, -2.62);
  const winFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.4, 2.0, 0.14),
    matToon('#5c3d28'),
  );
  const winPane = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 1.7),
    new THREE.MeshBasicMaterial({ color: '#bae6fd' }),
  );
  winPane.position.z = 0.08;
  winPane.layers.set(NOINK);
  const barH = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.08, 0.18),
    matToon('#5c3d28'),
  );
  const barV = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 1.75, 0.18),
    matToon('#5c3d28'),
  );
  winGroup.add(winFrame, winPane, barH, barV);
  group.add(winGroup);

  // Composite Bed (7 parts)
  const bed = new THREE.Group();
  bed.position.set(-1.35, 0, -1.65);
  const bedBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.42, 2.8),
    matToon('#7c4d2b'),
  );
  bedBase.position.y = 0.21;
  const headboard = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 1.25, 0.18),
    matToon('#5e371c'),
  );
  headboard.position.set(0, 0.625, -1.35);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.28, 2.6),
    matToon('#f8fafc'),
  );
  mattress.position.y = 0.56;
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.32, 1.75),
    matToon('#3b82f6'),
  );
  blanket.position.set(0, 0.59, 0.42);
  const pillowL = new THREE.Mesh(
    new THREE.BoxGeometry(0.76, 0.18, 0.5),
    matToon('#ffffff'),
  );
  pillowL.position.set(-0.48, 0.78, -0.95);
  const pillowR = pillowL.clone();
  pillowR.position.x = 0.48;
  bed.add(bedBase, headboard, mattress, blanket, pillowL, pillowR);
  group.add(bed);

  // Composite Nightstand + Alarm Lamp (5 parts)
  const stand = new THREE.Group();
  stand.position.set(0.6, 0, -2.0);
  const standBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.85, 0.72, 0.72),
    matToon('#8d5832'),
  );
  standBody.position.y = 0.36;
  const drawer = new THREE.Mesh(
    new THREE.BoxGeometry(0.68, 0.24, 0.06),
    matToon('#b67847'),
  );
  drawer.position.set(0, 0.48, 0.36);
  const lampStem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.12, 0.35, 12),
    matToon('#e2e8f0'),
  );
  lampStem.position.y = 0.9;
  const lampShade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.26, 0.28, 16),
    matToon('#fde047', { emissive: '#fef08a', emissiveIntensity: 0.4 }),
  );
  lampShade.position.y = 1.15;
  stand.add(standBody, drawer, lampStem, lampShade);
  group.add(stand);

  // Oversized stylized smartphone prop (4 parts)
  const phoneScreenCanvas = document.createElement('canvas');
  phoneScreenCanvas.width = 384;
  phoneScreenCanvas.height = 640;
  const phoneScreenTex = new THREE.CanvasTexture(phoneScreenCanvas);
  phoneScreenTex.colorSpace = THREE.SRGBColorSpace;
  drawBankingScreen(phoneScreenCanvas.getContext('2d')!, 384, 640, {
    mode: 'counting',
    zeroCount: 0,
    pulse: 0,
  });
  phoneScreenTex.needsUpdate = true;

  const phone = new THREE.Group();
  const phoneCase = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.94, 0.055),
    matToon('#1e293b'),
  );
  const phoneScreenMat = new THREE.MeshBasicMaterial({
    map: phoneScreenTex,
    toneMapped: false,
  });
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.47, 0.84),
    phoneScreenMat,
  );
  screen.position.z = 0.03;
  screen.layers.set(NOINK);
  const camBump = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.18, 0.02),
    matToon('#334155'),
  );
  camBump.position.set(0.13, 0.32, -0.03);
  phone.add(phoneCase, screen, camBump);
  phone.position.set(0.6, 0.82, -1.9);
  group.add(phone);

  setShadows(group, true, true);
  return { group, phone, phoneScreenMat, phoneScreenCanvas, phoneScreenTex };
}

/** Composite Kitchen Environment + Giant 3D Padlock */
export function buildKitchenEnv(): {
  group: THREE.Group;
  padlock: THREE.Group;
  counterPhone: THREE.Group;
  phoneCanvas: HTMLCanvasElement;
  phoneTex: THREE.CanvasTexture;
  mug: THREE.Group;
} {
  const group = new THREE.Group();
  const tileTex = paintedTileTexture('kit_tile', '#f3ece0', '#cfe0e8', [5, 5]);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    matToon('#ffffff', { map: tileTex }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(14, 6.5, 0.3),
    matToon('#e6f0ec'),
  );
  backWall.position.set(0, 3.25, -2.4);
  group.add(backWall);

  // Kitchen Counter Island (5 parts)
  const island = new THREE.Group();
  island.position.set(0.6, 0, -0.75);
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.96, 1.15),
    matToon('#3d6b82'),
  );
  cab.position.y = 0.48;
  const top = new THREE.Mesh(
    new THREE.BoxGeometry(3.34, 0.1, 1.28),
    matToon('#f8fafc'),
  );
  top.position.y = 1.01;
  island.add(cab, top);

  // Espresso Coffee Maker (5 parts)
  const maker = new THREE.Group();
  maker.position.set(-0.65, 1.06, -0.15);
  const mBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.12, 0.44),
    matToon('#334155'),
  );
  mBase.position.y = 0.06;
  const mCol = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.56, 0.28),
    matToon('#dc2626'),
  );
  mCol.position.set(0, 0.36, -0.06);
  const mHead = new THREE.Mesh(
    new THREE.BoxGeometry(0.48, 0.22, 0.46),
    matToon('#e2e8f0'),
  );
  mHead.position.set(0, 0.58, 0.02);
  const carafe = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.22, 16),
    matToon('#78350f'),
  );
  carafe.position.set(0, 0.22, 0.08);
  maker.add(mBase, mCol, mHead, carafe);
  island.add(maker);

  // Ceramic Coffee Mug
  const mug = new THREE.Group();
  mug.position.set(-0.1, 1.06, 0.16);
  const mugBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.09, 0.08, 0.18, 16),
    matToon('#fef08a'),
  );
  mugBody.position.y = 0.09;
  const mugHandle = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.018, 8, 16),
    matToon('#fef08a'),
  );
  mugHandle.position.set(0.09, 0.09, 0);
  mug.add(mugBody, mugHandle);
  island.add(mug);

  // Counter Phone
  const phoneCanvas = document.createElement('canvas');
  phoneCanvas.width = 384;
  phoneCanvas.height = 640;
  const phoneTex = new THREE.CanvasTexture(phoneCanvas);
  phoneTex.colorSpace = THREE.SRGBColorSpace;
  const counterPhone = new THREE.Group();
  counterPhone.position.set(0.35, 1.12, 0.25);
  counterPhone.rotation.x = -0.35;
  const pBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.72, 0.05),
    matToon('#0f172a'),
  );
  const pScr = new THREE.Mesh(
    new THREE.PlaneGeometry(0.36, 0.64),
    new THREE.MeshBasicMaterial({ map: phoneTex, toneMapped: false }),
  );
  pScr.position.z = 0.028;
  pScr.layers.set(NOINK);
  counterPhone.add(pBody, pScr);
  island.add(counterPhone);
  group.add(island);

  // Giant 3D Fraud Padlock (4 parts)
  const padlock = new THREE.Group();
  padlock.position.set(0.85, 1.5, 0.25);
  const lockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.82, 0.68, 0.28),
    matToon('#ef4444', { emissive: '#991b1b', emissiveIntensity: 0.35 }),
  );
  const lockBand = new THREE.Mesh(
    new THREE.BoxGeometry(0.86, 0.14, 0.3),
    matToon('#fbbf24'),
  );
  lockBand.position.y = 0.14;
  const shackle = new THREE.Mesh(
    new THREE.TorusGeometry(0.24, 0.07, 12, 24, Math.PI),
    matToon('#cbd5e1'),
  );
  shackle.position.y = 0.34;
  const keyhole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.07, 0.07, 0.3, 12),
    matToon('#1e293b'),
  );
  keyhole.rotation.x = Math.PI / 2;
  keyhole.position.y = -0.05;
  padlock.add(lockBody, lockBand, shackle, keyhole);
  padlock.visible = false;
  group.add(padlock);

  setShadows(group, true, true);
  return { group, padlock, counterPhone, phoneCanvas, phoneTex, mug };
}

/** Composite Washington / Federal Reserve Marble Plaza */
export function buildWashingtonEnv(): {
  group: THREE.Group;
  crackedPillar: THREE.Group;
  beaconMat: THREE.MeshLambertMaterial;
} {
  const group = new THREE.Group();
  const marbleTex = paintedMarbleTexture('fed_marble', [8, 8]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(45, 45),
    matToon('#ffffff', { map: marbleTex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Federal Reserve Facade (10+ parts)
  const fed = new THREE.Group();
  fed.position.set(0, 0, -4.5);
  const steps = new THREE.Mesh(
    new THREE.BoxGeometry(12.5, 0.8, 5.2),
    matToon('#e2dcd2'),
  );
  steps.position.y = 0.4;
  const hallBody = new THREE.Mesh(
    new THREE.BoxGeometry(10.8, 5.2, 3.6),
    matToon('#dcd4c8'),
  );
  hallBody.position.set(0, 3.4, -0.6);
  fed.add(steps, hallBody);

  // Pediment roof
  const roof = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 6.8, 2.2, 4),
    matToon('#cbd5e1'),
  );
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(1.25, 1, 0.5);
  roof.position.set(0, 7.0, 0.3);
  fed.add(roof);

  // 6 fluted columns
  for (let i = 0; i < 6; i++) {
    const x = -4.2 + i * 1.68;
    const col = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.36, 5.0, 12),
      matToon('#f8f5ef'),
    );
    col.position.set(x, 3.3, 1.5);
    fed.add(col);
  }

  // Glowing emergency alarm beacon on roof
  const beaconMat = matToon('#ef4444', {
    emissive: '#ef4444',
    emissiveIntensity: 1.8,
  });
  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.45, 16, 16),
    beaconMat,
  );
  beacon.position.set(0, 8.2, 0.5);
  fed.add(beacon);
  group.add(fed);

  // Central Cracking Ledger Pillar in front of steps
  const crackedPillar = new THREE.Group();
  crackedPillar.position.set(0, 0, -0.9);
  const pBase = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.6, 1.4),
    matToon('#d6cfc4'),
  );
  pBase.position.y = 0.3;
  const pLower = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.5, 1.8, 12),
    matToon('#f1ede4'),
  );
  pLower.position.y = 1.5;
  const pUpper = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.45, 1.8, 12),
    matToon('#f1ede4'),
  );
  pUpper.position.y = 3.3;
  const pCap = new THREE.Mesh(
    new THREE.BoxGeometry(1.2, 0.35, 1.2),
    matToon('#fbbf24'),
  );
  pCap.position.y = 4.35;
  crackedPillar.add(pBase, pLower, pUpper, pCap);
  group.add(crackedPillar);

  setShadows(group, true, true);
  return { group, crackedPillar, beaconMat };
}

/** Scale of Wealth Plaza: Brick Wall, $1M Sports Car & Villa, $1B Skyscraper, $1T Golden Spire + Globe */
export function buildScaleWealthEnv(): {
  group: THREE.Group;
  wall: THREE.Group;
  millionGroup: THREE.Group;
  billionGroup: THREE.Group;
  trillionGroup: THREE.Group;
  globe: THREE.Group;
} {
  const group = new THREE.Group();
  const marbleTex = paintedMarbleTexture('scale_plaza', [12, 12]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(80, 80),
    matToon('#ffffff', { map: marbleTex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Brick Wall ("Your brain still hits a wall")
  const wall = new THREE.Group();
  wall.position.set(-1.6, 0, 0);
  const brickTex = paintedBrickTexture('wall_brick', '#c85842', '#e5d8c8', [2, 2]);
  const wallMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 3.4, 3.2),
    matToon('#ffffff', { map: brickTex }),
  );
  wallMesh.position.y = 1.7;
  const wallCap = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 0.2, 3.35),
    matToon('#cbd5e1'),
  );
  wallCap.position.y = 3.45;
  wall.add(wallMesh, wallCap);
  group.add(wall);

  // $1M Sports Car & Mini Villa
  const millionGroup = new THREE.Group();
  millionGroup.position.set(1.6, 0, 0);
  const car = new THREE.Group();
  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.42, 0.85),
    matToon('#ef4444'),
  );
  chassis.position.y = 0.34;
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 0.34, 0.72),
    matToon('#bae6fd'),
  );
  cabin.position.set(-0.08, 0.68, 0);
  car.add(chassis, cabin);
  for (const [wx, wz] of [
    [-0.55, 0.44],
    [0.55, 0.44],
    [-0.55, -0.44],
    [0.55, -0.44],
  ]) {
    const w = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.18, 0.14, 14),
      matToon('#1e293b'),
    );
    w.rotation.x = Math.PI / 2;
    w.position.set(wx, 0.18, wz);
    car.add(w);
  }
  millionGroup.add(car);
  group.add(millionGroup);

  // $1B Corporate Skyscraper Tower
  const billionGroup = new THREE.Group();
  billionGroup.position.set(5.6, 0, -1.5);
  const bBase = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.6, 2.6),
    matToon('#475569'),
  );
  bBase.position.y = 0.3;
  const bShaft = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 6.2, 2.0),
    matToon('#38bdf8'),
  );
  bShaft.position.y = 3.7;
  const bCrown = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.9, 1.4),
    matToon('#94a3b8'),
  );
  bCrown.position.y = 7.25;
  const bSpire = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.12, 1.4, 8),
    matToon('#e2e8f0'),
  );
  bSpire.position.y = 8.4;
  billionGroup.add(bBase, bShaft, bCrown, bSpire);
  group.add(billionGroup);

  // $1T Colossal Golden Geopolitical Spire & Orbiting Globe
  const trillionGroup = new THREE.Group();
  trillionGroup.position.set(2.2, 0, -6.0);
  const tPlinth = new THREE.Mesh(
    new THREE.CylinderGeometry(3.4, 4.0, 1.2, 8),
    matToon('#1e293b'),
  );
  tPlinth.position.y = 0.6;
  const tObelisk = new THREE.Mesh(
    new THREE.CylinderGeometry(1.1, 2.5, 16.0, 6),
    matToon('#f59e0b', { emissive: '#d97706', emissiveIntensity: 0.45 }),
  );
  tObelisk.position.y = 9.2;
  const tRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.3, 0.16, 10, 32),
    matToon('#fef08a', { emissive: '#fde047', emissiveIntensity: 1.5 }),
  );
  tRing.position.y = 19.2;
  tRing.rotation.x = 0.65;
  trillionGroup.add(tPlinth, tObelisk, tRing);

  const globe = new THREE.Group();
  globe.position.set(0, 19.2, 0);
  const ocean = new THREE.Mesh(
    new THREE.SphereGeometry(1.85, 24, 24),
    matToon('#2563eb'),
  );
  const land1 = new THREE.Mesh(
    new THREE.SphereGeometry(1.88, 12, 12, 0, 1.4, 0.6, 1.1),
    matToon('#4ade80'),
  );
  const land2 = new THREE.Mesh(
    new THREE.SphereGeometry(1.88, 12, 12, 2.8, 1.2, 0.9, 1.0),
    matToon('#4ade80'),
  );
  globe.add(ocean, land1, land2);
  trillionGroup.add(globe);
  group.add(trillionGroup);

  setShadows(group, true, true);
  return { group, wall, millionGroup, billionGroup, trillionGroup, globe };
}

/** Endless Spending Plaza: Colossal LED Balance Screen, Cash Fountain, Day/Night Sun-Moon Arch, Price Tags */
export function buildSpendingEnv(): {
  group: THREE.Group;
  screenCanvas: HTMLCanvasElement;
  screenTex: THREE.CanvasTexture;
  sunMoonArm: THREE.Group;
  cashParticles: THREE.InstancedMesh;
  priceTags: THREE.Group[];
} {
  const group = new THREE.Group();
  const marble = paintedMarbleTexture('spend_plaza', [8, 8]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(50, 50),
    matToon('#ffffff', { map: marble }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Colossal Balance Billboard
  const screenCanvas = document.createElement('canvas');
  screenCanvas.width = 768;
  screenCanvas.height = 384;
  const screenTex = new THREE.CanvasTexture(screenCanvas);
  screenTex.colorSpace = THREE.SRGBColorSpace;
  const board = new THREE.Group();
  board.position.set(0, 0, -3.5);
  const standL = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 3.4, 0.45),
    matToon('#334155'),
  );
  standL.position.set(-2.4, 1.7, 0);
  const standR = standL.clone();
  standR.position.x = 2.4;
  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(6.6, 3.4, 0.45),
    matToon('#1e293b'),
  );
  frame.position.y = 3.8;
  const scr = new THREE.Mesh(
    new THREE.PlaneGeometry(6.1, 2.95),
    new THREE.MeshBasicMaterial({ map: screenTex, toneMapped: false }),
  );
  scr.position.set(0, 3.8, 0.24);
  scr.layers.set(NOINK);
  board.add(standL, standR, frame, scr);
  group.add(board);

  // Orbiting Sun & Moon Arm
  const sunMoonArm = new THREE.Group();
  sunMoonArm.position.set(0, 5.2, -3.8);
  const sunSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.55, 16, 16),
    matToon('#fde047', { emissive: '#fde047', emissiveIntensity: 1.5 }),
  );
  sunSphere.position.set(4.5, 0, 0);
  const moonSphere = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 16, 16),
    matToon('#e2e8f0', { emissive: '#93c5fd', emissiveIntensity: 0.9 }),
  );
  moonSphere.position.set(-4.5, 0, 0);
  sunMoonArm.add(sunSphere, moonSphere);
  group.add(sunMoonArm);

  // Cash particles (InstancedMesh > 20 items)
  const billGeo = new THREE.BoxGeometry(0.28, 0.02, 0.14);
  const billMat = matToon('#4ade80');
  const cashParticles = new THREE.InstancedMesh(billGeo, billMat, 45);
  cashParticles.frustumCulled = false;
  group.add(cashParticles);

  // Floating 3D Price Tags
  const priceTags: THREE.Group[] = [];
  const tagPositions: [number, number, number][] = [
    [-1.8, 1.9, 1.1],
    [1.8, 2.1, 0.9],
    [-1.1, 2.7, 1.8],
    [1.3, 1.5, 1.9],
  ];
  for (const [tx, ty, tz] of tagPositions) {
    const tag = new THREE.Group();
    tag.position.set(tx, ty, tz);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(0.72, 0.42, 0.08),
      matToon('#fef9c3'),
    );
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.52, 0.1, 0.1),
      matToon('#ef4444'),
    );
    stripe.position.y = 0.06;
    const hole = new THREE.Mesh(
      new THREE.TorusGeometry(0.07, 0.02, 8, 14),
      matToon('#f59e0b'),
    );
    hole.position.set(-0.28, 0.18, 0);
    tag.add(body, stripe, hole);
    group.add(tag);
    priceTags.push(tag);
  }

  setShadows(group, true, true);
  return { group, screenCanvas, screenTex, sunMoonArm, cashParticles, priceTags };
}

/** Painted Valley: Mansion, Entire ZIP Code Neighborhood + Flags, Industrial Complex, Power Grid */
export function buildBuyingValleyEnv(): {
  group: THREE.Group;
  flags: THREE.Group[];
  turbines: THREE.Group[];
  cableMat: THREE.MeshLambertMaterial;
} {
  const group = new THREE.Group();
  const grassTex = paintedGrassTexture('valley_grass', [12, 12]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(90, 90),
    matToon('#ffffff', { map: grassTex }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Road grid
  const roadMat = matToon('#475569');
  const roadMain = new THREE.Mesh(new THREE.BoxGeometry(34, 0.04, 2.2), roadMat);
  roadMain.position.set(0, 0.02, 1.5);
  const roadCross = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.04, 28), roadMat);
  roadCross.position.set(0, 0.02, -4);
  group.add(roadMain, roadCross);

  const flags: THREE.Group[] = [];
  const makeHouse = (
    x: number,
    z: number,
    scale: number,
    wallHex: string,
    roofHex: string,
  ) => {
    const h = new THREE.Group();
    h.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(2.2 * scale, 1.5 * scale, 1.8 * scale),
      matToon(wallHex),
    );
    body.position.y = 0.75 * scale;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(1.75 * scale, 1.15 * scale, 4),
      matToon(roofHex),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 2.05 * scale;
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.45 * scale, 0.8 * scale, 0.1),
      matToon('#5c3d28'),
    );
    door.position.set(0, 0.4 * scale, 0.9 * scale);
    h.add(body, roof, door);

    // Ownership pennant flag
    const flag = new THREE.Group();
    flag.position.set(0, 2.6 * scale, 0);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 1.2, 6),
      matToon('#e2e8f0'),
    );
    pole.position.y = 0.6;
    const cloth = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.36, 0.04),
      matToon('#fbbf24', { emissive: '#f59e0b', emissiveIntensity: 0.9 }),
    );
    cloth.position.set(0.32, 1.0, 0);
    flag.add(pole, cloth);
    h.add(flag);
    flags.push(flag);
    group.add(h);
  };

  // Hero mansion + 12 neighborhood ZIP code houses
  makeHouse(0, -0.5, 1.35, '#fef3c7', '#b45309');
  const palette = [
    ['#e0f2fe', '#0284c7'],
    ['#fce7f3', '#db2777'],
    ['#dcfce7', '#16a34a'],
    ['#fef9c3', '#ca8a04'],
    ['#ede9fe', '#7c3aed'],
  ];
  const houseCoords: [number, number][] = [
    [-4.2, -0.6],
    [4.2, -0.6],
    [-8.0, -0.8],
    [8.0, -0.8],
    [-4.2, 4.4],
    [4.2, 4.4],
    [-8.2, 4.4],
    [8.2, 4.4],
    [-4.5, -5.0],
    [4.5, -5.0],
    [-8.5, -5.2],
    [8.5, -5.2],
  ];
  houseCoords.forEach(([hx, hz], idx) => {
    const [w, r] = palette[idx % palette.length];
    makeHouse(hx, hz, 0.85 + (idx % 3) * 0.08, w, r);
  });

  // Industrial Complex (left-back valley)
  const ind = new THREE.Group();
  ind.position.set(-6.5, 0, -10.5);
  const hall = new THREE.Mesh(
    new THREE.BoxGeometry(6.5, 3.2, 4.0),
    matToon('#94a3b8'),
  );
  hall.position.y = 1.6;
  ind.add(hall);
  for (let i = 0; i < 3; i++) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.32, 0.44, 3.8, 12),
      matToon('#b91c1c'),
    );
    stack.position.set(-1.8 + i * 1.8, 4.6, -0.6);
    ind.add(stack);
  }
  group.add(ind);

  // Power Grid Pylons + Glowing High-Voltage Cables + Wind Turbines (right-back valley)
  const cableMat = matToon('#38bdf8', {
    emissive: '#38bdf8',
    emissiveIntensity: 1.8,
  });
  const pylonCoords: [number, number][] = [
    [2.5, -10.0],
    [7.5, -11.5],
    [12.5, -10.5],
  ];
  pylonCoords.forEach(([px, pz]) => {
    const p = new THREE.Group();
    p.position.set(px, 0, pz);
    const tower = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.75, 6.8, 4),
      matToon('#64748b'),
    );
    tower.position.y = 3.4;
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.22, 0.22),
      matToon('#64748b'),
    );
    arm.position.y = 5.8;
    p.add(tower, arm);
    group.add(p);
  });

  for (let i = 0; i < pylonCoords.length - 1; i++) {
    const [x0, z0] = pylonCoords[i];
    const [x1, z1] = pylonCoords[i + 1];
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x0, 5.8, z0),
      new THREE.Vector3((x0 + x1) / 2, 4.9, (z0 + z1) / 2),
      new THREE.Vector3(x1, 5.8, z1),
    ]);
    const cable = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 12, 0.08, 6, false),
      cableMat,
    );
    group.add(cable);
  }

  const turbines: THREE.Group[] = [];
  for (const [tx, tz] of [
    [4.5, -15.5],
    [9.8, -16.0],
  ]) {
    const t = new THREE.Group();
    t.position.set(tx, 0, tz);
    const mast = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.28, 6.4, 10),
      matToon('#f8fafc'),
    );
    mast.position.y = 3.2;
    const rotor = new THREE.Group();
    rotor.position.set(0, 6.3, 0.2);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 2.2, 0.06),
        matToon('#f8fafc'),
      );
      blade.position.set(
        Math.sin((b * Math.PI * 2) / 3) * 1.1,
        Math.cos((b * Math.PI * 2) / 3) * 1.1,
        0,
      );
      blade.rotation.z = -(b * Math.PI * 2) / 3;
      rotor.add(blade);
    }
    t.add(mast, rotor);
    group.add(t);
    turbines.push(rotor);
  }

  setShadows(group, true, true);
  return { group, flags, turbines, cableMat };
}

/** Twilight Courtyard & Café Terrace */
export function buildCatchCourtyardEnv(): { group: THREE.Group } {
  const group = new THREE.Group();
  const marble = paintedMarbleTexture('catch_marble', [8, 8]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(45, 45),
    matToon('#cbd5e1', { map: marble }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Marble Fountain (back center)
  const fountain = new THREE.Group();
  fountain.position.set(0, 0, -3.2);
  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(1.8, 1.9, 0.55, 16),
    matToon('#94a3b8'),
  );
  basin.position.y = 0.275;
  const col = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.4, 1.5, 12),
    matToon('#cbd5e1'),
  );
  col.position.y = 1.0;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(1.65, 1.65, 0.1, 16),
    matToon('#38bdf8'),
  );
  water.position.y = 0.52;
  fountain.add(basin, col, water);
  group.add(fountain);

  // Bistro Café Table on Left
  const bistro = new THREE.Group();
  bistro.position.set(-1.3, 0, 0.25);
  const tTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.58, 0.58, 0.07, 16),
    matToon('#fef2f2'),
  );
  tTop.position.y = 0.85;
  const tLeg = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.85, 8),
    matToon('#1e293b'),
  );
  tLeg.position.y = 0.425;
  const candle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.05, 0.05, 0.14, 10),
    matToon('#fef08a', { emissive: '#f59e0b', emissiveIntensity: 1.6 }),
  );
  candle.position.y = 0.95;
  bistro.add(tTop, tLeg, candle);
  group.add(bistro);

  // Warm Twilight Streetlamps
  for (const lx of [-3.4, 3.4]) {
    const lamp = new THREE.Group();
    lamp.position.set(lx, 0, -1.6);
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.11, 3.6, 8),
      matToon('#1e293b'),
    );
    post.position.y = 1.8;
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 12, 12),
      matToon('#fef08a', { emissive: '#fbbf24', emissiveIntensity: 1.8 }),
    );
    globe.position.y = 3.7;
    lamp.add(post, globe);
    group.add(lamp);
  }

  setShadows(group, true, true);
  return { group };
}

/** Sovereign Balcony Podium & Mini-Country + 11:55 Clock Tower */
export function buildCountryPodiumEnv(): {
  group: THREE.Group;
  podium: THREE.Group;
  clockCanvas: HTMLCanvasElement;
  clockTex: THREE.CanvasTexture;
} {
  const group = new THREE.Group();
  const grass = paintedGrassTexture('country_grass', [10, 10]);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    matToon('#ffffff', { map: grass }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // Sovereign Podium
  const podium = new THREE.Group();
  const step1 = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 0.4, 16),
    matToon('#e2dcd2'),
  );
  step1.position.y = 0.2;
  const step2 = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 2.1, 0.4, 16),
    matToon('#f8f5ef'),
  );
  step2.position.y = 0.6;
  const carpet = new THREE.Mesh(
    new THREE.BoxGeometry(1.4, 0.04, 3.6),
    matToon('#dc2626'),
  );
  carpet.position.set(0, 0.02, 2.2);
  podium.add(step1, step2, carpet);

  // Sovereign Flagpoles flanking podium
  for (const fx of [-2.1, 2.1]) {
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.06, 3.2, 8),
      matToon('#fbbf24'),
    );
    pole.position.set(fx, 1.6, -0.5);
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 0.6, 0.05),
      matToon('#3b82f6'),
    );
    banner.position.set(fx + (fx > 0 ? 0.5 : -0.5), 2.8, -0.5);
    const crest = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      matToon('#fbbf24'),
    );
    crest.position.set(fx + (fx > 0 ? 0.5 : -0.5), 2.8, -0.46);
    podium.add(pole, banner, crest);
  }
  group.add(podium);

  // Giant Clock Tower ("before lunch" = 11:55)
  const clockCanvas = document.createElement('canvas');
  clockCanvas.width = 256;
  clockCanvas.height = 256;
  const clockTex = new THREE.CanvasTexture(clockCanvas);
  clockTex.colorSpace = THREE.SRGBColorSpace;
  drawClockFace(clockCanvas.getContext('2d')!, 256, 256, 0.5);

  const tower = new THREE.Group();
  tower.position.set(-2.35, 0, -6.2);
  const tBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.7, 5.4, 1.7),
    matToon('#d9c2a3'),
  );
  tBody.position.y = 2.7;
  const tRoof = new THREE.Mesh(
    new THREE.ConeGeometry(1.35, 1.8, 4),
    matToon('#1e3a8a'),
  );
  tRoof.rotation.y = Math.PI / 4;
  tRoof.position.y = 6.3;
  const face = new THREE.Mesh(
    new THREE.CircleGeometry(0.68, 24),
    new THREE.MeshBasicMaterial({ map: clockTex, toneMapped: false }),
  );
  face.position.set(0, 4.3, 0.87);
  face.layers.set(NOINK);
  tower.add(tBody, tRoof, face);
  group.add(tower);

  // Miniature border town houses in the background
  for (let i = 0; i < 6; i++) {
    const angle = (i / 5) * Math.PI - Math.PI;
    const r = 7.5;
    const mx = Math.cos(angle) * r;
    const mz = Math.sin(angle) * r - 2;
    const mh = new THREE.Group();
    mh.position.set(mx, 0, mz);
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(1.4, 1.1, 1.2),
      matToon('#fef3c7'),
    );
    b.position.y = 0.55;
    const rf = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 0.8, 4),
      matToon(i % 2 === 0 ? '#ef4444' : '#3b82f6'),
    );
    rf.rotation.y = Math.PI / 4;
    rf.position.y = 1.5;
    mh.add(b, rf);
    group.add(mh);
  }

  setShadows(group, true, true);
  return { group, podium, clockCanvas, clockTex };
}

export function buildSkyAndClouds(): {
  skyMesh: THREE.Mesh;
  skyMat: THREE.ShaderMaterial;
  clouds: THREE.Mesh[];
  cloudMat: THREE.MeshBasicMaterial;
} {
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      c0: { value: new THREE.Color('#b8d4ef') },
      c1: { value: new THREE.Color('#98bfe9') },
      c2: { value: new THREE.Color('#679de0') },
      c3: { value: new THREE.Color('#4d8ad8') },
      c4: { value: new THREE.Color('#3372cc') },
    },
    vertexShader: /* glsl */ `varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`,
    fragmentShader: /* glsl */ `uniform vec3 c0; uniform vec3 c1; uniform vec3 c2; uniform vec3 c3; uniform vec3 c4;
varying vec3 vDir;
void main() {
  float el = degrees(asin(clamp(vDir.y, -1.0, 1.0)));
  vec3 col = c0;
  col = mix(col, c1, smoothstep(0.0, 3.0, el));
  col = mix(col, c2, smoothstep(3.0, 8.0, el));
  col = mix(col, c3, smoothstep(8.0, 16.0, el));
  col = mix(col, c4, smoothstep(16.0, 40.0, el));
  gl_FragColor = vec4(col, 1.0);
}`,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
  });

  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(500, 32, 20), skyMat);
  skyMesh.layers.set(NOINK);

  const cloudTex = paintedCloudTexture('sky_cloud');
  const cloudMat = new THREE.MeshBasicMaterial({
    map: cloudTex,
    transparent: true,
    depthWrite: false,
    color: '#ffffff',
    fog: false,
  });

  const clouds: THREE.Mesh[] = [];
  const cloudGeo = new THREE.PlaneGeometry(18, 11);
  for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(cloudGeo, cloudMat);
    const ang = (i / 8) * Math.PI * 2;
    m.position.set(Math.cos(ang) * 95, 24 + (i % 3) * 8, Math.sin(ang) * 95);
    m.lookAt(0, m.position.y, 0);
    m.layers.set(NOINK);
    clouds.push(m);
  }

  return { skyMesh, skyMat, clouds, cloudMat };
}
