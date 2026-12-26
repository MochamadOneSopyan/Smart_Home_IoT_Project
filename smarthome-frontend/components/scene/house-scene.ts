import * as THREE from 'three';
import { buildBedroom } from './bedroom';
import { D, H, W, WALL, ball, box, cylinder, forgetMaterials, group, motionSensor, paint, mesh } from './kit';
import { buildLivingRoom } from './living-room';

export interface HouseState {
  night: boolean;
  lamp: boolean;
  lampColor: string;
  motion: boolean;
  alarm: boolean;
  /** 0 = gelap total, 1 = paling terang. */
  brightness: number;
}

export type Anchor = 'lamp' | 'window' | 'sensor';
export type AnchorPositions = Record<Anchor, { x: number; y: number }>;

export interface HouseInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface HouseSceneOptions {
  canvas: HTMLCanvasElement;
  state: HouseState;
  reducedMotion: boolean;
  onAnchors: (positions: AnchorPositions, settled: boolean) => void;
}

const TURN_SECONDS = 1.9;
const SUN = new THREE.Color('#fff0cf');
const MOON = new THREE.Color('#9db4ff');
const SKY_DAY = new THREE.Color('#e4f4ff');
const SKY_NIGHT = new THREE.Color('#aaa9ff');
const GROUND_DAY = new THREE.Color('#f3c48a');
const GROUND_NIGHT = new THREE.Color('#7a5a86');
const SHADE_OFF = new THREE.Color('#fff4e0');

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function glowTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d');
  if (context) {
    const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    gradient.addColorStop(0, 'rgba(255,255,255,0.85)');
    gradient.addColorStop(0.25, 'rgba(255,255,255,0.32)');
    gradient.addColorStop(1, 'rgba(255,255,255,0)');
    context.fillStyle = gradient;
    context.fillRect(0, 0, size, size);
  }
  return new THREE.CanvasTexture(canvas);
}

function buildGarden() {
  const garden = new THREE.Group();
  const radius = 5.75;
  garden.add(
    cylinder(radius, radius, 0.22, paint('#5fb36b', 1), { at: [0, -0.21, 0], cast: false }, 96),
    cylinder(radius + 0.02, radius - 0.35, 0.34, paint('#8a5a44', 1), { at: [0, -0.49, 0], cast: false }, 96),
    box(W + WALL * 2 + 0.1, 0.12, D * 2 + 0.24, paint('#d9cfc4', 1), { at: [0, -0.12, 0] }, 0.03)
  );
  const bushes: [number, number, number][] = [
    [-4.15, 1.6, 0.42],
    [-4.35, 0.8, 0.3],
    [4.2, -1.5, 0.42],
    [4.4, -0.7, 0.3],
    [4.1, 2.7, 0.28],
    [-4.1, -2.7, 0.28]
  ];
  for (const [x, z, r] of bushes) {
    garden.add(ball(r, paint('#3f9a5a', 1), { at: [x, r * 0.6 - 0.1, z] }));
    garden.add(ball(r * 0.7, paint('#4fae68', 1), { at: [x + r * 0.7, r * 0.45 - 0.1, z + r * 0.4] }));
  }
  for (const side of [-1, 1]) {
    garden.add(
      group(
        [side * 4.45, -0.1, side * -0.35],
        cylinder(0.07, 0.1, 1.1, paint('#8a5a44'), { at: [0, 0.55, 0] }, 12),
        ball(0.62, paint('#3f9a5a', 1), { at: [0, 1.5, 0] }),
        ball(0.44, paint('#4fae68', 1), { at: [0.3, 1.95, 0.1] })
      )
    );
  }
  return garden;
}

export class HouseScene {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(22, 1, 0.1, 100);
  private house = new THREE.Group();
  private hemisphere = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  private sky = new THREE.DirectionalLight('#ffffff', 1);
  private lampLight = new THREE.PointLight('#ffffff', 0, 12, 1.25);
  private alarmLight = new THREE.PointLight('#ff2338', 0, 12, 1.2);
  private glow: THREE.Sprite;
  private shade = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.8 });
  private fairyBulb = new THREE.MeshBasicMaterial({ color: '#ffdf9a' });
  private lens = new THREE.MeshStandardMaterial({ color: '#dfe5ee', roughness: 0.3 });
  private beamMaterial = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide
  });
  private living;
  private bedroom;
  private livingRoot = new THREE.Group();
  private bedroomRoot = new THREE.Group();

  private state: HouseState;
  private turn: number;
  private turnFrom: number;
  private turnTo: number;
  private turnStart = -Infinity;
  private lampLevel: number;
  private lampColor: THREE.Color;
  private brightness: number;
  private alarmLevel = 0;
  private motionLevel = 0;
  private drag = 0;
  private dragTarget = 0;
  private frame = 0;
  private frameCount = 0;
  private shadowPose = Infinity;
  private running = false;
  private lastTime = 0;
  private width = 1;
  private height = 1;
  private scratch = new THREE.Vector3();

  constructor(private options: HouseSceneOptions) {
    const { canvas, state } = options;
    this.state = state;
    this.turn = this.turnFrom = this.turnTo = state.night ? 1 : 0;
    this.lampLevel = state.lamp ? 1 : 0;
    this.lampColor = new THREE.Color(state.lampColor);
    this.brightness = state.brightness;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.toneMapping = THREE.NeutralToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;

    this.living = buildLivingRoom(this.shade);
    this.bedroom = buildBedroom(this.shade, this.fairyBulb);
    this.livingRoot.add(this.living.room);
    this.livingRoot.position.z = WALL / 2;
    this.bedroomRoot.add(this.bedroom.room);
    this.bedroomRoot.position.z = -WALL / 2;
    this.bedroomRoot.rotation.y = Math.PI;

    for (const [root, at] of [
      [this.livingRoot, this.living.sensorAt],
      [this.bedroomRoot, this.bedroom.sensorAt]
    ] as const) {
      const sensor = motionSensor(this.lens);
      sensor.position.copy(at);
      const beam = mesh(new THREE.ConeGeometry(1.7, 3.1, 48, 1, true), this.beamMaterial, { cast: false, receive: false });
      beam.position.set(at.x - 0.35, at.y - 1.35, at.z + 1.0);
      beam.rotation.set(-0.62, 0, -0.18);
      root.add(sensor, beam);
    }

    this.glow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })
    );
    this.glow.scale.setScalar(2.1);

    this.house.add(this.livingRoot, this.bedroomRoot, buildGarden(), this.lampLight, this.alarmLight, this.glow);
    this.lampLight.castShadow = true;
    this.lampLight.shadow.mapSize.set(512, 512);
    this.lampLight.shadow.bias = -0.004;
    this.lampLight.shadow.radius = 4;

    this.sky.position.set(-6.2, 8.2, 5.2);
    this.sky.castShadow = true;
    this.sky.shadow.mapSize.set(2048, 2048);
    this.sky.shadow.bias = -0.0006;
    this.sky.shadow.normalBias = 0.025;
    const shadowCamera = this.sky.shadow.camera;
    shadowCamera.left = shadowCamera.bottom = -7;
    shadowCamera.right = shadowCamera.top = 7;
    shadowCamera.near = 1;
    shadowCamera.far = 24;

    this.scene.add(this.house, this.hemisphere, this.sky);
    this.applyFrame(0);
  }

  setState(next: HouseState) {
    if (next.night !== this.state.night) {
      this.turnFrom = this.turn;
      this.turnTo = next.night ? 1 : 0;
      this.turnStart = this.options.reducedMotion ? -Infinity : performance.now();
    }
    this.state = next;
  }

  setDrag(radians: number) {
    this.dragTarget = THREE.MathUtils.clamp(radians, -0.55, 0.55);
  }

  /** Pas-kan rumah ke area kosong di antara elemen antarmuka. */
  resize(width: number, height: number, insets: HouseInsets) {
    if (width < 2 || height < 2) return;
    this.width = width;
    this.height = height;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height, false);

    const freeWidth = Math.max(width - insets.left - insets.right, 120);
    const freeHeight = Math.max(height - insets.top - insets.bottom, 120);
    const tangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    const metersPerPixel = Math.max(11.1 / freeWidth, 7.1 / freeHeight);
    const distance = (metersPerPixel * height) / 2 / tangent;
    const direction = new THREE.Vector3(0.44, 0.46, 1).normalize();
    this.camera.aspect = width / height;
    this.camera.position.copy(direction.multiplyScalar(distance)).add(this.scratch.set(0, 1.0, 0));
    this.camera.far = distance + 40;
    this.camera.lookAt(0, 1.0, 0);
    const shiftX = (insets.right - insets.left) / 2;
    const shiftY = (insets.bottom - insets.top) / 2;
    this.camera.setViewOffset(width, height, shiftX, shiftY, width, height);
    this.camera.updateProjectionMatrix();
    if (!this.running) this.renderOnce();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.frame = requestAnimationFrame(this.tick);
  }

  stop() {
    this.running = false;
    cancelAnimationFrame(this.frame);
  }

  /** Langsung ke keadaan akhir tanpa animasi. */
  settle() {
    this.turnStart = -Infinity;
    this.applyFrame(1000);
    this.renderOnce();
  }

  dispose() {
    this.stop();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
        for (const material of [object.material].flat()) material.dispose();
      }
    });
    this.glow.material.map?.dispose();
    this.glow.material.dispose();
    forgetMaterials();
    this.renderer.dispose();
  }

  private tick = (now: number) => {
    if (!this.running) return;
    this.frame = requestAnimationFrame(this.tick);
    const delta = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    this.applyFrame(delta);
    this.renderOnce();
  };

  private renderOnce() {
    // Bayangan dihitung ulang tiap frame hanya selama rumah berputar atau lampu berubah
    const pose = this.house.rotation.y + this.lampLevel;
    this.frameCount += 1;
    if (Math.abs(pose - this.shadowPose) > 0.0005 || this.frameCount % 12 === 0) {
      this.renderer.shadowMap.needsUpdate = true;
      this.shadowPose = pose;
    }
    this.renderer.render(this.scene, this.camera);
    this.reportAnchors();
  }

  private applyFrame(delta: number) {
    const now = performance.now();
    const { state } = this;
    const progress = THREE.MathUtils.clamp((now - this.turnStart) / 1000 / TURN_SECONDS, 0, 1);
    this.turn = THREE.MathUtils.lerp(this.turnFrom, this.turnTo, ease(progress));
    const night = this.turn;

    const follow = (current: number, target: number, speed: number) =>
      THREE.MathUtils.lerp(current, target, 1 - Math.exp(-speed * delta));
    this.lampLevel = follow(this.lampLevel, state.lamp ? 1 : 0, 9);
    this.brightness = follow(this.brightness, state.brightness, 4);
    this.motionLevel = follow(this.motionLevel, state.motion ? 1 : 0, 6);
    this.alarmLevel = follow(this.alarmLevel, state.alarm ? 1 : 0, 8);
    this.drag = follow(this.drag, this.dragTarget, 7);
    this.lampColor.lerp(new THREE.Color(state.lampColor), 1 - Math.exp(-8 * delta));

    this.house.rotation.y = night * Math.PI + this.drag;

    // Langit: matahari berganti bulan, kekuatannya mengikuti sensor cahaya
    const sunPower = 1.7 + this.brightness * 2.1;
    this.sky.color.lerpColors(SUN, MOON, night);
    this.sky.intensity = THREE.MathUtils.lerp(sunPower, 1.15, night);
    this.hemisphere.color.lerpColors(SKY_DAY, SKY_NIGHT, night);
    this.hemisphere.groundColor.lerpColors(GROUND_DAY, GROUND_NIGHT, night);
    this.hemisphere.intensity = THREE.MathUtils.lerp(1.6 + this.brightness * 0.75, 1.55, night);

    // Hanya lampu di ruangan yang sedang terlihat yang menyala
    const showingNight = night > 0.5;
    const facing = Math.abs(night - 0.5) * 2;
    const lampAt = showingNight ? this.bedroom.lampAt : this.living.lampAt;
    const root = showingNight ? this.bedroomRoot : this.livingRoot;
    root.updateMatrix();
    this.lampLight.position.copy(lampAt).applyMatrix4(root.matrix);
    this.glow.position.copy(this.lampLight.position);
    this.lampLight.color.copy(this.lampColor);
    this.lampLight.intensity = this.lampLevel * facing * THREE.MathUtils.lerp(6, 12, night);
    this.shade.color.lerpColors(SHADE_OFF, this.lampColor, this.lampLevel * 0.5);
    this.shade.emissive.copy(this.lampColor);
    this.shade.emissiveIntensity = this.lampLevel * 0.95;
    this.glow.material.color.copy(this.lampColor);
    this.glow.material.opacity = this.lampLevel * facing * THREE.MathUtils.lerp(0.45, 0.8, night);

    // Alarm dan sensor gerak
    const pulse = this.options.reducedMotion ? 0.7 : 0.5 + Math.sin(now / 130) * 0.5;
    this.alarmLight.position.set(0, H - 0.3, showingNight ? -1.6 : 1.6);
    this.alarmLight.intensity = this.alarmLevel * (6 + pulse * 26);
    const alert = Math.max(this.motionLevel, this.alarmLevel);
    this.lens.emissive.set('#ff3b3b');
    this.lens.emissiveIntensity = alert * (1.2 + pulse);
    this.beamMaterial.color.set(state.alarm ? '#ff4b55' : '#ffffff');
    this.beamMaterial.opacity = this.motionLevel * 0.16;

    // Kehidupan kecil: ekor kucing, napas, lampu hias, jam dinding
    const calm = this.options.reducedMotion ? 0 : 1;
    this.living.pet.tail.rotation.y = Math.sin(now / 700) * 0.35 * calm;
    this.living.pet.head.rotation.y = follow(
      this.living.pet.head.rotation.y,
      state.motion ? 0.9 : Math.sin(now / 2600) * 0.3 * calm,
      5
    );
    this.bedroom.pet.body.scale.y = 0.62 + Math.sin(now / 950) * 0.022 * calm;
    this.fairyBulb.color.set('#ffdf9a').multiplyScalar(0.35 + night * 0.65);
    const clock = new Date();
    const minutes = clock.getMinutes() + clock.getSeconds() / 60;
    this.living.minuteHand.rotation.z = (-minutes / 60) * Math.PI * 2;
    this.living.hourHand.rotation.z = (-((clock.getHours() % 12) + minutes / 60) / 12) * Math.PI * 2;
  }

  private reportAnchors() {
    const night = this.turn > 0.5;
    const room = night ? this.bedroom : this.living;
    const root = night ? this.bedroomRoot : this.livingRoot;
    root.updateWorldMatrix(true, false);
    const project = (point: THREE.Vector3) => {
      this.scratch.copy(point).applyMatrix4(root.matrixWorld).project(this.camera);
      return { x: ((this.scratch.x + 1) / 2) * this.width, y: ((1 - this.scratch.y) / 2) * this.height };
    };
    const settled = this.turn < 0.02 || this.turn > 0.98;
    this.options.onAnchors(
      { lamp: project(room.lampAt), window: project(room.windowAt), sensor: project(room.sensorAt) },
      settled
    );
  }
}
