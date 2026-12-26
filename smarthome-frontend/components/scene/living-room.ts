import * as THREE from 'three';
import {
  D,
  H,
  W,
  WALL,
  ball,
  books,
  box,
  cylinder,
  group,
  leafyPlant,
  mesh,
  paint,
  plankFloor,
  sittingCat,
  wallWithWindow,
  windowFrame,
  type WindowHole
} from './kit';

const HOLE: WindowHole = { from: 0.95, to: 3.5, sill: 0.78, top: 2.72 };

/** Ruang keluarga: tampil saat siang. */
export function buildLivingRoom(shade: THREE.Material) {
  const room = new THREE.Group();
  const white = paint('#fffaf2', 0.6);
  const wood = paint('#b9743f', 0.6);

  room.add(plankFloor(['#e5b179', '#dca468', '#e9ba86', '#d99e62']));
  room.add(box(W, H, WALL / 2, paint('#ffd257'), { at: [0, H / 2, -WALL / 4] }, 0.005));
  room.add(wallWithWindow(paint('#ffe08a'), HOLE), windowFrame(white, HOLE, 2));
  room.add(box(W, 0.14, 0.04, white, { at: [0, 0.07, 0.02] }, 0.01));

  // Karpet
  room.add(
    cylinder(1.45, 1.45, 0.03, paint('#fff3dc', 1), { at: [0.1, 0.015, 2.35], cast: false }, 64),
    cylinder(1.2, 1.2, 0.034, paint('#3f8fc4', 1), { at: [0.1, 0.018, 2.35], cast: false }, 64),
    cylinder(0.95, 0.95, 0.038, paint('#fff3dc', 1), { at: [0.1, 0.021, 2.35], cast: false }, 64)
  );

  // Sofa
  const coral = paint('#ee5d44', 0.95);
  const coralLight = paint('#f7745b', 0.95);
  const sofa = group(
    [-0.35, 0, 0.62],
    box(2.5, 0.34, 0.9, coral, { at: [0, 0.32, 0] }, 0.1),
    box(2.5, 0.72, 0.26, coral, { at: [0, 0.74, -0.36] }, 0.12),
    box(0.26, 0.5, 0.92, coral, { at: [-1.22, 0.52, 0.02] }, 0.12),
    box(0.26, 0.5, 0.92, coral, { at: [1.22, 0.52, 0.02] }, 0.12),
    box(1.08, 0.18, 0.72, coralLight, { at: [-0.55, 0.55, 0.08] }, 0.08),
    box(1.08, 0.18, 0.72, coralLight, { at: [0.55, 0.55, 0.08] }, 0.08),
    box(0.46, 0.44, 0.16, paint('#2f7fb8', 1), { at: [-0.82, 0.86, -0.1], rot: [-0.25, 0.1, 0.12] }, 0.08),
    box(0.42, 0.4, 0.16, paint('#fff3dc', 1), { at: [0.84, 0.84, -0.1], rot: [-0.25, -0.1, -0.15] }, 0.08)
  );
  for (const x of [-1.1, 1.1]) {
    for (const z of [-0.32, 0.34]) sofa.add(cylinder(0.035, 0.025, 0.16, wood, { at: [x, 0.08, z] }, 12));
  }
  room.add(sofa);

  // Meja kopi, cangkir, majalah
  room.add(
    group(
      [0.05, 0, 2.2],
      cylinder(0.56, 0.56, 0.06, wood, { at: [0, 0.4, 0] }, 56),
      cylinder(0.05, 0.05, 0.36, wood, { at: [0, 0.2, 0] }),
      cylinder(0.3, 0.32, 0.03, wood, { at: [0, 0.05, 0] }),
      cylinder(0.065, 0.055, 0.11, white, { at: [0.22, 0.485, 0.1] }),
      mesh(new THREE.TorusGeometry(0.036, 0.011, 8, 18), white, { at: [0.29, 0.485, 0.1] }),
      box(0.36, 0.025, 0.26, paint('#2f7fb8'), { at: [-0.18, 0.445, 0.02], rot: [0, 0.4, 0] }, 0.008),
      box(0.3, 0.025, 0.22, paint('#ffd257'), { at: [-0.17, 0.47, 0.02], rot: [0, 0.1, 0] }, 0.008)
    )
  );

  // Lukisan matahari terbit
  const picture = group(
    [-0.95, 2.05, 0.04],
    box(1.0, 0.78, 0.05, white, {}, 0.01),
    box(0.86, 0.64, 0.02, paint('#8fd0ee'), { at: [0, 0, 0.026] }, 0.005),
    mesh(new THREE.CircleGeometry(0.17, 36), paint('#ee5d44'), { at: [0.12, 0.03, 0.038], cast: false }),
    box(0.86, 0.22, 0.012, paint('#2c8a63'), { at: [0, -0.21, 0.036] }, 0.004)
  );
  room.add(picture);

  // Jam dinding, jarumnya mengikuti jam sungguhan
  const hourHand = group([0, 0, 0.04], box(0.03, 0.14, 0.012, paint('#22384a'), { at: [0, 0.06, 0] }, 0.005));
  const minuteHand = group([0, 0, 0.052], box(0.02, 0.2, 0.012, paint('#22384a'), { at: [0, 0.09, 0] }, 0.005));
  room.add(
    group(
      [0.3, 2.2, 0.03],
      cylinder(0.27, 0.27, 0.05, wood, { rot: [Math.PI / 2, 0, 0] }),
      cylinder(0.235, 0.235, 0.055, white, { rot: [Math.PI / 2, 0, 0] }),
      hourHand,
      minuteHand
    )
  );

  // Rak buku
  const shelf = new THREE.Group();
  shelf.position.set(2.5, 0, 0.26);
  for (const x of [-0.56, 0.56]) shelf.add(box(0.05, 2.35, 0.36, wood, { at: [x, 1.175, 0] }, 0.01));
  for (const y of [0.1, 0.66, 1.22, 1.78, 2.33]) shelf.add(box(1.12, 0.045, 0.36, wood, { at: [0, y, 0] }, 0.01));
  shelf.add(
    books(['#ee5d44', '#2f7fb8', '#fff3dc', '#2c8a63', '#22384a', '#ffd257', '#ee5d44'], -0.5, 1.245, 0.02),
    books(['#2c8a63', '#fff3dc', '#2f7fb8', '#ee5d44', '#22384a'], -0.02, 1.8, 0.02),
    books(['#22384a', '#ffd257', '#2f7fb8', '#fff3dc', '#ee5d44', '#2c8a63', '#2f7fb8', '#ffd257'], -0.5, 0.685, 0.02),
    ball(0.13, paint('#3f8fc4', 0.4), { at: [-0.28, 1.95, 0.02] }),
    box(0.44, 0.3, 0.28, paint('#fff3dc'), { at: [-0.26, 0.28, 0.02] }, 0.03),
    box(0.44, 0.3, 0.28, paint('#8fd0ee'), { at: [0.26, 0.28, 0.02] }, 0.03)
  );
  const trailing = leafyPlant('#fffaf2', '#2c8a63', 0.42, 12);
  trailing.scale.setScalar(0.72);
  trailing.position.set(0.2, 2.35, 0);
  shelf.add(trailing);
  room.add(shelf);

  // Lampu lantai
  const lamp = group(
    [1.5, 0, 0.62],
    cylinder(0.2, 0.22, 0.05, paint('#22384a', 0.4), { at: [0, 0.025, 0] }),
    cylinder(0.018, 0.018, 1.55, paint('#22384a', 0.4), { at: [0, 0.8, 0] }, 12),
    mesh(new THREE.CylinderGeometry(0.17, 0.3, 0.36, 40, 1, true), shade, { at: [0, 1.66, 0], cast: false })
  );
  room.add(lamp);

  // Tanaman
  const monstera = leafyPlant('#ee5d44', '#2c8a63', 1.25, 13);
  monstera.position.set(-2.62, 0, 0.55);
  const fern = leafyPlant('#fffaf2', '#4aa56f', 0.4, 12);
  fern.scale.setScalar(0.6);
  fern.position.set(-W / 2 + 0.06, 0.81, 3.1);
  room.add(monstera, fern);

  // Kursi santai
  room.add(
    group(
      [2.35, 0, 2.5],
      (() => {
        const chair = group(
          [0, 0, 0],
          box(0.82, 0.24, 0.8, paint('#2f7fb8', 1), { at: [0, 0.38, 0] }, 0.1),
          box(0.82, 0.74, 0.22, paint('#2f7fb8', 1), { at: [0, 0.78, -0.34], rot: [-0.16, 0, 0] }, 0.1),
          box(0.4, 0.34, 0.14, paint('#ffd257', 1), { at: [0, 0.68, -0.18], rot: [-0.3, 0, 0.1] }, 0.07)
        );
        for (const x of [-0.32, 0.32]) {
          for (const z of [-0.3, 0.3]) chair.add(cylinder(0.03, 0.022, 0.28, wood, { at: [x, 0.14, z] }, 10));
        }
        chair.rotation.y = -0.85;
        return chair;
      })()
    )
  );

  const pet = sittingCat();
  pet.cat.position.set(-1.2, 0, 3.5);
  pet.cat.rotation.y = 0.55;
  pet.cat.scale.setScalar(1.12);
  room.add(pet.cat);

  return {
    room,
    pet,
    hourHand,
    minuteHand,
    lampAt: new THREE.Vector3(1.5, 1.66, 0.62),
    windowAt: new THREE.Vector3(-W / 2, 1.95, (HOLE.from + HOLE.to) / 2),
    sensorAt: new THREE.Vector3(1.55, H - 0.42, 0.08),
    depth: D
  };
}
