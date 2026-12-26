import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

/** Ukuran satu ruangan (meter). Dinding belakang di z = 0, dinding kiri di x = -W / 2. */
export const W = 6.4;
export const D = 4.4;
export const H = 3.2;
export const WALL = 0.14;

type Vec3 = [number, number, number];

interface MeshOptions {
  at?: Vec3;
  rot?: Vec3;
  scale?: Vec3;
  cast?: boolean;
  receive?: boolean;
}

const materials = new Map<string, THREE.MeshStandardMaterial>();

/** Material polos yang dipakai ulang supaya jumlah shader tetap kecil. */
export function paint(color: string, roughness = 0.85, metalness = 0): THREE.MeshStandardMaterial {
  const key = `${color}/${roughness}/${metalness}`;
  const cached = materials.get(key);
  if (cached) return cached;
  const material = new THREE.MeshStandardMaterial({ color, roughness, metalness });
  materials.set(key, material);
  return material;
}

export function forgetMaterials() {
  materials.clear();
}

export function mesh(
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], cast = true, receive = true }: MeshOptions = {}
) {
  const result = new THREE.Mesh(geometry, material);
  result.position.set(...at);
  result.rotation.set(...rot);
  result.scale.set(...scale);
  result.castShadow = cast;
  result.receiveShadow = receive;
  return result;
}

export function box(w: number, h: number, d: number, material: THREE.Material, options?: MeshOptions, radius = 0.04) {
  const safeRadius = Math.min(radius, w / 2.01, h / 2.01, d / 2.01);
  return mesh(new RoundedBoxGeometry(w, h, d, 3, safeRadius), material, options);
}

export function cylinder(
  top: number,
  bottom: number,
  height: number,
  material: THREE.Material,
  options?: MeshOptions,
  segments = 40
) {
  return mesh(new THREE.CylinderGeometry(top, bottom, height, segments), material, options);
}

export function ball(radius: number, material: THREE.Material, options?: MeshOptions) {
  return mesh(new THREE.SphereGeometry(radius, 28, 20), material, options);
}

export function group(at: Vec3, ...children: THREE.Object3D[]) {
  const result = new THREE.Group();
  result.position.set(...at);
  result.add(...children);
  return result;
}

export interface WindowHole {
  from: number;
  to: number;
  sill: number;
  top: number;
}

/** Dinding kiri dengan lubang jendela sungguhan, jadi cahaya matahari dan bulan benar-benar masuk. */
export function wallWithWindow(material: THREE.Material, hole: WindowHole) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0).lineTo(D, 0).lineTo(D, H).lineTo(0, H).closePath();
  const opening = new THREE.Path();
  opening
    .moveTo(hole.from, hole.sill)
    .lineTo(hole.from, hole.top)
    .lineTo(hole.to, hole.top)
    .lineTo(hole.to, hole.sill)
    .closePath();
  shape.holes.push(opening);
  const geometry = new THREE.ExtrudeGeometry(shape, { depth: WALL / 2, bevelEnabled: false });
  geometry.rotateY(-Math.PI / 2);
  // Lapisan dalam mengikuti warna ruangan, lapisan luar sama untuk seluruh rumah
  return group(
    [-W / 2, 0, 0],
    mesh(geometry, material),
    mesh(geometry, paint('#f4ece0'), { at: [-WALL / 2, 0, 0] })
  );
}

export function windowFrame(material: THREE.Material, hole: WindowHole, bars: number) {
  const frame = new THREE.Group();
  const width = hole.to - hole.from;
  const height = hole.top - hole.sill;
  const centerZ = (hole.from + hole.to) / 2;
  const centerY = (hole.sill + hole.top) / 2;
  const x = -W / 2 - WALL / 2;
  const t = 0.07;
  frame.add(
    box(WALL + 0.06, t, width + t, material, { at: [x, hole.top, centerZ] }, 0.01),
    box(WALL + 0.3, t, width + 0.24, material, { at: [x + 0.12, hole.sill, centerZ] }, 0.02),
    box(WALL + 0.06, height, t, material, { at: [x, centerY, hole.from] }, 0.01),
    box(WALL + 0.06, height, t, material, { at: [x, centerY, hole.to] }, 0.01),
    box(0.05, 0.045, width, material, { at: [x, centerY + height * 0.18, centerZ] }, 0.01)
  );
  for (let i = 1; i <= bars; i += 1) {
    frame.add(box(0.05, height, 0.045, material, { at: [x, centerY, hole.from + (width * i) / (bars + 1)] }, 0.01));
  }
  return frame;
}

/** Papan lantai dengan sedikit variasi warna per papan. */
export function plankFloor(colors: string[]) {
  const floor = new THREE.Group();
  const rows = 11;
  const depth = D / rows;
  for (let row = 0; row < rows; row += 1) {
    let x = -W / 2;
    let index = row * 3;
    let length = 1.1 + ((row * 7) % 5) * 0.35;
    while (x < W / 2 - 0.01) {
      const size = Math.min(length, W / 2 - x);
      floor.add(
        mesh(new THREE.BoxGeometry(size - 0.012, 0.08, depth - 0.012), paint(colors[index % colors.length], 0.7), {
          at: [x + size / 2, -0.04, row * depth + depth / 2],
          cast: false
        })
      );
      x += size;
      index += 1;
      length = 1.9;
    }
  }
  return floor;
}

export function leafyPlant(pot: string, leaf: string, height: number, leaves: number) {
  const plant = new THREE.Group();
  plant.add(cylinder(0.2, 0.15, 0.34, paint(pot), { at: [0, 0.17, 0] }));
  plant.add(cylinder(0.18, 0.18, 0.02, paint('#4a3427'), { at: [0, 0.335, 0] }));
  const blade = new THREE.SphereGeometry(0.5, 14, 10);
  for (let i = 0; i < leaves; i += 1) {
    const turn = i * 2.4;
    const rise = 0.35 + (i / leaves) * 0.65;
    const lean = 0.95 - rise * 0.62;
    const stem = new THREE.Group();
    const length = height * rise;
    stem.position.y = 0.34;
    stem.rotation.set(0, turn, 0);
    const arm = new THREE.Group();
    arm.rotation.z = -lean;
    arm.add(cylinder(0.01, 0.014, length, paint('#3d6b3f'), { at: [0, length / 2, 0] }, 6));
    arm.add(mesh(blade, paint(leaf, 0.6), { at: [0, length, 0], scale: [0.3, 0.52, 0.07], rot: [0, 0.6, 0] }));
    stem.add(arm);
    plant.add(stem);
  }
  return plant;
}

export function books(colors: string[], start: number, y: number, z: number) {
  const row = new THREE.Group();
  let x = start;
  colors.forEach((color, i) => {
    const thickness = 0.055 + ((i * 5) % 3) * 0.018;
    const height = 0.27 + ((i * 7) % 4) * 0.03;
    row.add(box(thickness, height, 0.2, paint(color), { at: [x + thickness / 2, y + height / 2, z] }, 0.008));
    x += thickness + 0.006;
  });
  return row;
}

const FUR = '#f08a3c';
const CREAM = '#ffe9cf';
const DARK = '#2b2230';

function catHead() {
  const head = new THREE.Group();
  head.add(ball(0.17, paint(FUR), { scale: [1.1, 0.95, 0.95] }));
  head.add(ball(0.085, paint(CREAM), { at: [0, -0.05, 0.12], scale: [1.15, 0.8, 0.7] }));
  head.add(ball(0.018, paint('#d8576b'), { at: [0, -0.015, 0.18], cast: false }));
  for (const side of [-1, 1]) {
    head.add(
      mesh(new THREE.ConeGeometry(0.068, 0.13, 4), paint(FUR), {
        at: [side * 0.105, 0.155, 0],
        rot: [0, Math.PI / 4, -side * 0.22]
      })
    );
  }
  return head;
}

export function sittingCat() {
  const cat = new THREE.Group();
  cat.add(ball(0.21, paint(FUR), { at: [0, 0.2, 0], scale: [0.95, 1.1, 1.05] }));
  cat.add(ball(0.13, paint(CREAM), { at: [0, 0.24, 0.12], scale: [0.9, 1.15, 0.7] }));
  const head = catHead();
  head.position.set(0, 0.52, 0.08);
  for (const side of [-1, 1]) {
    head.add(ball(0.024, paint(DARK, 0.2), { at: [side * 0.07, 0.025, 0.148], cast: false }));
    cat.add(ball(0.06, paint(CREAM), { at: [side * 0.08, 0.05, 0.2], scale: [0.9, 0.7, 1.3] }));
  }
  const tail = new THREE.Group();
  tail.position.set(0.14, 0.06, -0.14);
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.18, 0.02, -0.06),
    new THREE.Vector3(0.3, 0.14, -0.04),
    new THREE.Vector3(0.3, 0.3, 0)
  ]);
  tail.add(mesh(new THREE.TubeGeometry(curve, 20, 0.036, 10), paint(FUR)));
  tail.add(ball(0.044, paint(CREAM), { at: [0.3, 0.31, 0] }));
  cat.add(head, tail);
  return { cat, head, tail };
}

export function sleepingCat() {
  const cat = new THREE.Group();
  const body = ball(0.27, paint(FUR), { at: [0, 0.12, 0], scale: [1.25, 0.62, 1] });
  cat.add(body);
  const head = catHead();
  head.position.set(0.2, 0.13, 0.17);
  head.rotation.set(0.25, 0.5, -0.2);
  for (const side of [-1, 1]) {
    head.add(
      mesh(new THREE.TorusGeometry(0.026, 0.007, 6, 12, Math.PI), paint(DARK), {
        at: [side * 0.07, 0.03, 0.152],
        rot: [0, 0, Math.PI],
        cast: false
      })
    );
  }
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.3, 0.07, -0.02),
    new THREE.Vector3(-0.3, 0.07, 0.22),
    new THREE.Vector3(-0.08, 0.07, 0.33),
    new THREE.Vector3(0.06, 0.07, 0.33)
  ]);
  cat.add(mesh(new THREE.TubeGeometry(curve, 20, 0.046, 10), paint(FUR)));
  cat.add(ball(0.052, paint(CREAM), { at: [0.07, 0.07, 0.33] }));
  cat.add(head);
  return { cat, body };
}

/** Sensor PIR: rumah putih kecil dengan lensa yang menyala saat ada gerakan. */
export function motionSensor(lens: THREE.Material) {
  return group(
    [0, 0, 0],
    box(0.2, 0.26, 0.12, paint('#f5f6f8', 0.5), {}, 0.04),
    ball(0.075, lens, { at: [0, -0.02, 0.06], cast: false })
  );
}
