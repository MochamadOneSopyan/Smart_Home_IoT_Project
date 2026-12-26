import * as THREE from 'three';
import {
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
  sleepingCat,
  wallWithWindow,
  windowFrame,
  type WindowHole
} from './kit';

const HOLE: WindowHole = { from: 1.25, to: 3.15, sill: 0.95, top: 2.62 };

function curtain(z: number, material: THREE.Material) {
  const folds = new THREE.Group();
  for (let i = 0; i < 5; i += 1) {
    folds.add(cylinder(0.06, 0.075, 2.15, material, { at: [i % 2 ? 0.03 : 0, 1.72, z + (i - 2) * 0.095] }, 14));
  }
  folds.position.x = -W / 2 + 0.12;
  return folds;
}

/** Kamar tidur: tampil saat malam. */
export function buildBedroom(shade: THREE.Material, bulb: THREE.Material) {
  const room = new THREE.Group();
  const white = paint('#ece9ff', 0.7);
  const walnut = paint('#6b4038', 0.6);

  room.add(plankFloor(['#7b4d43', '#6f443c', '#85564a', '#754940']));
  room.add(box(W, H, WALL / 2, paint('#9188cf'), { at: [0, H / 2, -WALL / 4] }, 0.005));
  room.add(wallWithWindow(paint('#9d95d8'), HOLE), windowFrame(white, HOLE, 1));
  room.add(box(W, 0.14, 0.04, paint('#8e88dd'), { at: [0, 0.07, 0.02] }, 0.01));

  // Tirai
  const velvet = paint('#c8517f', 1);
  room.add(curtain(HOLE.from - 0.24, velvet), curtain(HOLE.to + 0.24, velvet));
  room.add(
    cylinder(0.022, 0.022, 2.75, paint('#e8b65a', 0.35, 0.5), {
      at: [-W / 2 + 0.13, 2.82, (HOLE.from + HOLE.to) / 2],
      rot: [Math.PI / 2, 0, 0]
    })
  );

  // Karpet bulat
  room.add(
    cylinder(1.35, 1.35, 0.03, paint('#c9c2f2', 1), { at: [0.2, 0.015, 2.75], cast: false }, 64),
    cylinder(1.18, 1.18, 0.034, paint('#7a6fc0', 1), { at: [0.2, 0.018, 2.75], cast: false }, 64)
  );

  // Tempat tidur
  const bed = group(
    [-0.35, 0, 1.32],
    box(2.1, 0.26, 2.4, walnut, { at: [0, 0.24, 0] }, 0.05),
    box(2.2, 1.15, 0.16, paint('#c8517f', 1), { at: [0, 0.8, -1.18] }, 0.08),
    box(2.0, 0.24, 2.3, white, { at: [0, 0.46, 0.02] }, 0.1),
    box(2.1, 0.22, 1.55, paint('#f0a24e', 1), { at: [0, 0.54, 0.44] }, 0.1),
    box(2.12, 0.1, 0.34, paint('#ffe1b3', 1), { at: [0, 0.63, -0.3] }, 0.05),
    box(0.82, 0.2, 0.5, white, { at: [-0.48, 0.66, -0.78], rot: [-0.3, 0, 0] }, 0.1),
    box(0.82, 0.2, 0.5, white, { at: [0.48, 0.66, -0.78], rot: [-0.3, 0, 0] }, 0.1),
    box(0.5, 0.2, 0.34, paint('#c8517f', 1), { at: [0.02, 0.72, -0.56], rot: [-0.4, 0, 0] }, 0.09)
  );
  for (const x of [-0.92, 0.92]) {
    for (const z of [-1.05, 1.05]) bed.add(cylinder(0.05, 0.04, 0.14, walnut, { at: [x, 0.07, z] }, 12));
  }
  const pet = sleepingCat();
  pet.cat.position.set(0.42, 0.65, 0.66);
  pet.cat.rotation.y = 0.2;
  pet.cat.scale.setScalar(1.18);
  bed.add(pet.cat);
  room.add(bed);

  // Nakas dan lampu tidur
  room.add(
    group(
      [1.22, 0, 0.42],
      box(0.62, 0.52, 0.5, walnut, { at: [0, 0.32, 0] }, 0.04),
      box(0.52, 0.18, 0.02, paint('#87574b'), { at: [0, 0.42, 0.25] }, 0.01),
      ball(0.02, paint('#e8b65a', 0.35, 0.5), { at: [0, 0.42, 0.27] }),
      cylinder(0.11, 0.13, 0.03, white, { at: [0, 0.6, 0] }),
      cylinder(0.04, 0.06, 0.3, white, { at: [0, 0.75, 0] }),
      mesh(new THREE.SphereGeometry(0.25, 36, 18, 0, Math.PI * 2, 0, Math.PI / 2), shade, {
        at: [0, 0.88, 0],
        scale: [1, 0.85, 1],
        cast: false
      }),
      box(0.2, 0.03, 0.14, paint('#8fd0ee'), { at: [0.17, 0.6, 0.15], rot: [0, 0.3, 0] }, 0.008)
    )
  );

  // Lemari
  const wardrobe = group(
    [2.42, 0, 0.36],
    box(1.24, 2.35, 0.6, walnut, { at: [0, 1.2, 0] }, 0.04),
    box(0.56, 2.05, 0.03, paint('#87574b'), { at: [-0.3, 1.24, 0.31] }, 0.015),
    box(0.56, 2.05, 0.03, paint('#87574b'), { at: [0.3, 1.24, 0.31] }, 0.015),
    cylinder(0.014, 0.014, 0.28, paint('#e8b65a', 0.35, 0.5), { at: [-0.07, 1.2, 0.35] }, 10),
    cylinder(0.014, 0.014, 0.28, paint('#e8b65a', 0.35, 0.5), { at: [0.07, 1.2, 0.35] }, 10),
    box(0.6, 0.26, 0.4, paint('#c8517f', 1), { at: [-0.22, 2.51, 0] }, 0.03),
    box(0.42, 0.2, 0.34, paint('#ffe1b3', 1), { at: [0.36, 2.48, 0] }, 0.03)
  );
  room.add(wardrobe);

  // Teleskop menghadap jendela
  const brass = paint('#e8b65a', 0.35, 0.5);
  const tube = group(
    [0, 1.22, 0],
    cylinder(0.085, 0.07, 0.9, white, { rot: [0, 0, Math.PI / 2] }),
    cylinder(0.105, 0.105, 0.14, brass, { at: [-0.45, 0, 0], rot: [0, 0, Math.PI / 2] }),
    cylinder(0.045, 0.045, 0.16, brass, { at: [0.5, 0, 0], rot: [0, 0, Math.PI / 2] })
  );
  tube.rotation.z = -0.42;
  const telescope = group([-2.3, 0, 3.05], tube, ball(0.07, brass, { at: [0, 1.14, 0] }));
  for (let i = 0; i < 3; i += 1) {
    const leg = new THREE.Group();
    leg.position.y = 1.12;
    leg.rotation.y = (i * Math.PI * 2) / 3 + 0.4;
    const shin = new THREE.Group();
    shin.rotation.z = 0.3;
    shin.add(cylinder(0.02, 0.016, 1.17, walnut, { at: [0, -0.585, 0] }, 10));
    leg.add(shin);
    telescope.add(leg);
  }
  telescope.rotation.y = -0.12;
  room.add(telescope);

  // Rangkaian lampu hias
  const points: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i += 1) {
    const t = i / 60;
    const sag = Math.abs(Math.sin(t * Math.PI * 3)) * 0.26;
    points.push(new THREE.Vector3(-W / 2 + 0.15 + t * 4.15, H - 0.24 - sag, 0.06));
  }
  const wire = new THREE.CatmullRomCurve3(points);
  room.add(mesh(new THREE.TubeGeometry(wire, 90, 0.008, 5), paint('#2a2660'), { cast: false }));
  const bulbGeometry = new THREE.SphereGeometry(0.036, 12, 10);
  for (let i = 1; i < 24; i += 1) {
    const at = wire.getPointAt(i / 24);
    room.add(mesh(bulbGeometry, bulb, { at: [at.x, at.y - 0.045, at.z], cast: false, receive: false }));
  }

  // Poster rasi bintang (Biduk)
  const stars: [number, number][] = [
    [-0.34, 0.12],
    [-0.18, 0.17],
    [-0.06, 0.1],
    [0.06, 0.02],
    [0.1, -0.16],
    [0.3, -0.18],
    [0.32, 0.02]
  ];
  const poster = group(
    [-0.35, 1.93, 0.03],
    box(1.05, 0.66, 0.04, brass, {}, 0.01),
    box(0.97, 0.58, 0.02, paint('#1c1950'), { at: [0, 0, 0.02] }, 0.005)
  );
  for (const [x, y] of stars) poster.add(ball(0.02, bulb, { at: [x, y, 0.035], scale: [1, 1, 0.4], cast: false }));
  stars.forEach(([x, y], i) => {
    const [nextX, nextY] = i === stars.length - 1 ? stars[3] : stars[i + 1];
    const length = Math.hypot(nextX - x, nextY - y);
    poster.add(
      box(length, 0.006, 0.004, white, {
        at: [(x + nextX) / 2, (y + nextY) / 2, 0.033],
        rot: [0, 0, Math.atan2(nextY - y, nextX - x)],
        cast: false
      }, 0.001)
    );
  });
  room.add(poster);

  // Tumpukan buku, sandal, tanaman
  const stack = group(
    [1.95, 0, 2.35],
    box(0.42, 0.07, 0.3, paint('#c8517f'), { at: [0, 0.035, 0] }, 0.01),
    box(0.38, 0.06, 0.28, paint('#8fd0ee'), { at: [0.01, 0.1, 0], rot: [0, 0.3, 0] }, 0.01),
    box(0.34, 0.06, 0.25, paint('#ffe1b3'), { at: [0, 0.16, 0], rot: [0, -0.15, 0] }, 0.01)
  );
  room.add(stack);
  for (const x of [0.02, 0.26]) {
    room.add(box(0.15, 0.07, 0.34, paint('#c8517f', 1), { at: [x, 0.07, 3.15], rot: [0, 0.12, 0] }, 0.03));
  }
  const plant = leafyPlant('#e8b65a', '#3f8f7c', 0.95, 11);
  plant.position.set(2.72, 0, 1.35);
  room.add(plant);
  room.add(books(['#c8517f', '#8fd0ee', '#ffe1b3'], 1.0, 0.585, 0.25));

  return {
    room,
    pet,
    lampAt: new THREE.Vector3(1.22, 0.98, 0.42),
    windowAt: new THREE.Vector3(-W / 2, 1.85, (HOLE.from + HOLE.to) / 2),
    sensorAt: new THREE.Vector3(1.3, H - 0.42, 0.08)
  };
}
