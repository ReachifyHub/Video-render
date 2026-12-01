import * as THREE from 'three';
import { NOINK } from '../rendering/ink';
import { blobMaterial, CARD_CONSTANTS, cardShade } from '../rendering/cardshade';
import { fxContactBlob, Pen } from './toon';

interface PoolEntry {
  cv: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
  w: number;
  h: number;
}

export interface DrawRequest {
  key: string;
  w: number;
  h: number;
  scale: number;
  draw: (p: Pen) => void;
  tex?: THREE.CanvasTexture;
}

const makeEntry = (w: number, h: number): PoolEntry => {
  const cv = document.createElement('canvas');
  cv.width = w;
  cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, tex, w, h };
};

export class CanvasPool {
  private live = new Map<string, PoolEntry>();
  private free: PoolEntry[] = [];
  private reqs: DrawRequest[] = [];

  request(
    key: string,
    w: number,
    h: number,
    scale: number,
    draw: (p: Pen) => void,
  ): DrawRequest {
    const req: DrawRequest = { key: `${w}x${h}|${key}`, w, h, scale, draw };
    this.reqs.push(req);
    return req;
  }

  flush() {
    const want = new Map<string, DrawRequest[]>();
    for (const r of this.reqs) {
      const list = want.get(r.key);
      if (list) list.push(r);
      else want.set(r.key, [r]);
    }
    for (const [key, entry] of this.live) {
      if (!want.has(key)) {
        this.live.delete(key);
        this.free.push(entry);
      }
    }
    for (const [key, list] of want) {
      let entry = this.live.get(key);
      if (!entry) {
        const sample = list[0];
        const idx = this.free.findIndex(
          (x) => x.w === sample.w && x.h === sample.h,
        );
        entry =
          idx >= 0
            ? this.free.splice(idx, 1)[0]
            : makeEntry(sample.w, sample.h);
        const g = entry.cv.getContext('2d')!;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.clearRect(0, 0, entry.w, entry.h);
        g.setTransform(sample.scale, 0, 0, sample.scale, 0, 0);
        sample.draw(new Pen(g));
        entry.tex.needsUpdate = true;
        this.live.set(key, entry);
      }
      for (const r of list) r.tex = entry.tex;
    }
    this.reqs = [];
  }

  dispose() {
    for (const e of this.live.values()) e.tex.dispose();
    for (const e of this.free) e.tex.dispose();
    this.live.clear();
    this.free = [];
  }
}

const BLANK_TEX: THREE.Texture = (() => {
  if (typeof document === 'undefined') {
    return new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 2, 2);
  }
  const c = document.createElement('canvas');
  c.width = 2;
  c.height = 2;
  return new THREE.CanvasTexture(c);
})();

export const SU = 0.00215; // 1000 design units = 2.15 m tall adult cartoon character
const BODY_GEO = (() => {
  const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU);
  g.translate(0, (975 - 500) * SU, 0);
  return g;
})();

const FX_GEO = new THREE.PlaneGeometry(1, 1);

export class ActorCard {
  mesh: THREE.Mesh;
  blob: THREE.Mesh;
  mat: THREE.MeshLambertMaterial;
  dmat: THREE.MeshDepthMaterial;
  req: DrawRequest | null = null;
  blobReq: DrawRequest | null = null;

  constructor(parent: THREE.Object3D) {
    this.mat = cardShade(
      new THREE.MeshLambertMaterial({
        map: BLANK_TEX,
        alphaTest: 0.5,
        side: THREE.DoubleSide,
      }),
    );
    this.mat.alphaToCoverage = false;
    this.dmat = new THREE.MeshDepthMaterial({
      depthPacking: THREE.RGBADepthPacking,
      map: BLANK_TEX,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(BODY_GEO, this.mat);
    this.mesh.customDepthMaterial = this.dmat;
    this.mesh.onBeforeRender = (r) => {
      const rt = r.getRenderTarget();
      CARD_CONSTANTS.uPx.value = (rt ? rt.height : r.domElement.height) / 1920;
    };
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = true;
    this.mesh.visible = false;
    this.mesh.rotation.order = 'YXZ';
    this.mesh.renderOrder = 2;
    this.mesh.layers.set(NOINK);
    parent.add(this.mesh);

    this.blob = new THREE.Mesh(FX_GEO, blobMaterial(BLANK_TEX));
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.visible = false;
    this.blob.renderOrder = 0.5;
    this.blob.layers.set(NOINK);
    parent.add(this.blob);
  }

  pose(
    pool: CanvasPool,
    key: string,
    draw: (p: Pen) => void,
    pos: [number, number, number],
    camPos: THREE.Vector3,
    options: {
      scale?: number;
      squash?: [number, number];
      mirror?: boolean;
      shadowBlob?: boolean;
      groundY?: number;
    } = {},
  ) {
    const dist = Math.hypot(
      camPos.x - pos[0],
      camPos.y - pos[1],
      camPos.z - pos[2],
    );
    const [cw, ch, k] =
      dist < 3.8
        ? [1200, 2000, 2.0]
        : dist < 8.5
          ? [600, 1000, 1.0]
          : [300, 500, 0.5];

    this.req = pool.request(key, cw, ch, k, draw);
    const sc = options.scale ?? 1;
    const [sx, sy] = options.squash ?? [1, 1];
    this.mesh.position.set(pos[0], pos[1], pos[2]);
    this.mesh.rotation.set(
      0,
      Math.atan2(camPos.x - pos[0], camPos.z - pos[2]),
      0,
    );
    this.mesh.scale.set(
      sc * sx * (options.mirror ? -1 : 1),
      sc * sy,
      sc,
    );
    this.mesh.visible = true;

    if (options.shadowBlob !== false) {
      this.blobReq = pool.request('contact_blob', 256, 256, 1, fxContactBlob);
      const gy = options.groundY ?? pos[1];
      this.blob.position.set(pos[0], gy + 0.015, pos[2]);
      this.blob.scale.set(0.95 * sc, 0.95 * sc, 1);
      this.blob.visible = true;
    } else {
      this.blob.visible = false;
    }
  }

  hide() {
    this.mesh.visible = false;
    this.blob.visible = false;
    this.req = null;
  }

  bind() {
    if (this.req?.tex) {
      this.mat.map = this.req.tex;
      this.dmat.map = this.req.tex;
    }
    if (this.blobReq?.tex) {
      const bt = this.blobReq.tex;
      if (bt.generateMipmaps) {
        bt.generateMipmaps = false;
        bt.minFilter = THREE.LinearFilter;
        bt.needsUpdate = true;
      }
      (this.blob.material as THREE.MeshBasicMaterial).map = bt;
    }
  }
}

export class FxSpriteCard {
  mesh: THREE.Mesh;
  cutMat: THREE.MeshBasicMaterial;
  softMat: THREE.MeshBasicMaterial;
  req: DrawRequest | null = null;

  constructor(parent: THREE.Object3D) {
    this.cutMat = new THREE.MeshBasicMaterial({
      map: BLANK_TEX,
      alphaTest: 0.45,
      side: THREE.DoubleSide,
    });
    this.softMat = new THREE.MeshBasicMaterial({
      map: BLANK_TEX,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.mesh = new THREE.Mesh(FX_GEO, this.cutMat);
    this.mesh.visible = false;
    this.mesh.layers.set(NOINK);
    this.mesh.renderOrder = 3;
    parent.add(this.mesh);
  }

  pose(
    pool: CanvasPool,
    key: string,
    draw: (p: Pen) => void,
    pos: [number, number, number],
    size: [number, number],
    camPos: THREE.Vector3,
    soft = false,
  ) {
    this.req = pool.request(key, 256, 256, 1, draw);
    this.mesh.material = soft ? this.softMat : this.cutMat;
    this.mesh.position.set(pos[0], pos[1], pos[2]);
    this.mesh.rotation.set(
      0,
      Math.atan2(camPos.x - pos[0], camPos.z - pos[2]),
      0,
    );
    this.mesh.scale.set(size[0], size[1], 1);
    this.mesh.visible = true;
  }

  hide() {
    this.mesh.visible = false;
    this.req = null;
  }

  bind() {
    if (this.req?.tex) {
      this.cutMat.map = this.req.tex;
      this.softMat.map = this.req.tex;
    }
  }
}
