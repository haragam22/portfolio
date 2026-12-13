/**
 * One /fly world in three.js (spec §5.3): the act's exported scene (public/fly/act<n>/), lit by the
 * same HDRI and sun as the film, with each project's screen drawn from the film frame at its hold.
 * Loaded lazily: only /fly imports this module.
 */
import {
  Light,
  type Material,
  ACESFilmicToneMapping,
  Box3,
  PlaneGeometry,
  Raycaster,
  Vector2,
  Vector3,
  AgXToneMapping,
  BufferGeometry,
  Color as Tint,
  DirectionalLight,
  EquirectangularReflectionMapping,
  Float32BufferAttribute,
  FogExp2,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  WebGLRenderer,
  type Object3D,
  Texture,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import type { Vec3 } from './controls';

export interface ScenePose {
  id: string;
  frame: number;
  pos: Vec3;
  look: Vec3;
  fov: number;
}
export interface SceneInfo {
  act: number;
  exposure: number;
  sun: { dir: Vec3; color: Vec3; energy: number };
  sky: { file: string | null; rotZ: number; strength: number; background?: string };
  water: string[];
  poses: ScenePose[];
  screens: Record<string, [Vec3, Vec3, Vec3, Vec3]>;
  textures: Record<string, string>;
  /** The film's haze as fog (the browser has no volumes), sRGB hex. */
  fog?: { color: string; density: number };
  /** Mirror tint for calm water, sRGB hex. */
  waterTint?: string;
  /** Scales the sky's lighting (Act III: the film keeps its night street darker than the HDRI). */
  envScale?: number;
  /** Scales the act's lamps (glTF's light units do not match Cycles' exactly). */
  lightScale?: number;
}
export interface World {
  renderer: WebGLRenderer;
  scene: Scene;
  camera: PerspectiveCamera;
  info: SceneInfo;
  /** One mesh per project screen; `userData.id` is the project id. */
  screens: Mesh[];
  /** The project whose screen is under a point (-1..1 each), within reach, or null. */
  pick(x: number, y: number): string | null;
  /** Brighten one screen (the one under the pointer); null for none. */
  highlight(id: string | null): void;
  dispose(): void;
}

export const base = (act: number) => `/fly/act${act}/`;

/** Two triangles through four world corners (loop BL, BR, TR, TL), UVs so the image sits upright,
 *  lifted `lift` metres along the face normal (the film's screens sit 2 mm proud of their bezels: enough
 *  for a ray tracer, not for a depth buffer at 20 m). */
export function quadGeometry(c: readonly [Vec3, Vec3, Vec3, Vec3], lift = 0): BufferGeometry {
  const [a, b, , d] = c;
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const v = [d[0] - a[0], d[1] - a[1], d[2] - a[2]];
  const n = [
    (u[1] ?? 0) * (v[2] ?? 0) - (u[2] ?? 0) * (v[1] ?? 0),
    (u[2] ?? 0) * (v[0] ?? 0) - (u[0] ?? 0) * (v[2] ?? 0),
    (u[0] ?? 0) * (v[1] ?? 0) - (u[1] ?? 0) * (v[0] ?? 0),
  ];
  const len = Math.hypot(...n) || 1;
  const g = new BufferGeometry();
  g.setAttribute(
    'position',
    new Float32BufferAttribute(
      c.flatMap((p) => p.map((x, i) => x + ((n[i] ?? 0) / len) * lift)),
      3,
    ),
  );
  g.setAttribute('uv', new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  g.computeVertexNormals();
  return g;
}

export async function loadWorld(
  canvas: HTMLCanvasElement,
  act: number,
  onProgress: (done: number) => void,
): Promise<World> {
  const info = (await (await fetch(`${base(act)}scene.json`)).json()) as SceneInfo;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = typeof AgXToneMapping === 'number' ? AgXToneMapping : ACESFilmicToneMapping;
  renderer.toneMappingExposure = 2 ** info.exposure;
  renderer.shadowMap.enabled = true;

  const scene = new Scene();
  const fog = info.fog;
  if (fog) scene.fog = new FogExp2(new Tint(fog.color), fog.density);

  // Progress: the model is most of the download; the sky and screens are small.
  let gltfPart = 0;
  let skyPart = 0;
  const report = () => onProgress(Math.min(1, 0.8 * gltfPart + 0.2 * skyPart));

  const skyP: Promise<Texture | null> = info.sky.file
    ? new HDRLoader().loadAsync(`${base(act)}${info.sky.file}`, (e) => {
        skyPart = e.total ? e.loaded / e.total : 0;
        report();
      })
    : Promise.resolve(null);
  const gltfP = new GLTFLoader().loadAsync(`${base(act)}world.glb`, (e) => {
    gltfPart = e.total ? e.loaded / e.total : 0;
    report();
  });
  const tex = new TextureLoader();
  const screenTex = Object.fromEntries(
    await Promise.all(
      Object.entries(info.textures).map(
        async ([id, f]) => [id, await tex.loadAsync(`${base(act)}${f}`)] as const,
      ),
    ),
  );
  const bgP: Promise<Texture | null> = info.sky.background
    ? tex.loadAsync(`${base(act)}${info.sky.background}`)
    : Promise.resolve(null);
  const [sky, gltf, bg] = await Promise.all([skyP, gltfP, bgP]);
  onProgress(1);

  if (sky) {
    sky.mapping = EquirectangularReflectionMapping;
    const pm = new PMREMGenerator(renderer);
    scene.environment = pm.fromEquirectangular(sky).texture;
    pm.dispose();
    scene.environmentIntensity = info.sky.strength * (info.envScale ?? 1);
  }
  if (bg) {
    bg.mapping = EquirectangularReflectionMapping;
    bg.colorSpace = SRGBColorSpace;
  }
  // A foggy world shows its fog, not the lighting photo (the film hides the HDRI from the camera).
  scene.background = fog ? new Tint(fog.color) : (bg ?? sky);
  // Blender's world rotation is about its z (up): three's y.
  scene.environmentRotation.y = info.sky.rotZ;
  scene.backgroundRotation.y = info.sky.rotZ;
  scene.backgroundIntensity = info.sky.strength;

  const sun = new DirectionalLight(new Tint(...info.sun.color), info.sun.energy);
  const [dx, dy, dz] = info.sun.dir;
  sun.position.set(-dx * 200, -dy * 200, -dz * 200);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 90, bottom: -90, near: 1, far: 500 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.0005;
  scene.add(sun, sun.target);

  const water: Mesh[] = [];
  gltf.scene.traverse((o: Object3D) => {
    // The film's lamps, as glTF carries them, light the street brighter than the film did.
    if (o instanceof Light) o.intensity *= info.lightScale ?? 1;
    if (!(o instanceof Mesh)) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (info.water.includes(o.name)) water.push(o);
  });
  scene.add(gltf.scene);
  // Calm water: a true mirror of the scene, tinted toward the film's dark sea.
  for (const w of water) {
    w.visible = false;
    w.updateWorldMatrix(true, false);
    const box = new Box3().setFromObject(w);
    const size = box.getSize(new Vector3());
    const mirror = new Reflector(new PlaneGeometry(size.x, size.z), {
      ...(info.waterTint ? { color: new Tint(info.waterTint) } : {}),
      textureWidth: Math.round(canvas.clientWidth * 0.75) || 1024,
      textureHeight: Math.round(canvas.clientHeight * 0.75) || 576,
    });
    mirror.rotation.x = -Math.PI / 2;
    mirror.position.set((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    scene.add(mirror);
  }

  const screens = Object.entries(info.screens).map(([id, c]) => {
    const map = screenTex[id];
    if (map) map.colorSpace = SRGBColorSpace;
    const m = new Mesh(
      quadGeometry(c, 0.01),
      new MeshBasicMaterial({
        map: map ?? null,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      }),
    );
    m.userData.id = id;
    scene.add(m);
    return m;
  });

  const start = info.poses[0];
  const camera = new PerspectiveCamera(start?.fov ?? 40, 1, 0.1, 2000);
  if (start) {
    camera.position.set(...start.pos);
    camera.lookAt(...start.look);
  }
  // Compile every shader and upload every texture now, behind the progress bar: otherwise each
  // object first seen mid-glide stalls a frame (Act III: up to 0.9 s).
  scene.traverse((o: Object3D) => {
    if (!(o instanceof Mesh)) return;
    for (const m of [o.material].flat() as Material[])
      for (const v of Object.values(m)) if (v instanceof Texture) renderer.initTexture(v);
  });
  await renderer.compileAsync(scene, camera);

  const ray = new Raycaster();
  const at = new Vector2();
  return {
    renderer,
    scene,
    camera,
    info,
    screens,
    pick(x, y) {
      at.set(x, y);
      ray.setFromCamera(at, camera);
      const hit = ray.intersectObjects(screens, false)[0];
      return hit && hit.distance < 60 ? String(hit.object.userData.id) : null;
    },
    highlight(id) {
      screens.forEach((m) =>
        (m.material as MeshBasicMaterial).color.setScalar(m.userData.id === id ? 1.3 : 1),
      );
    },
    dispose() {
      scene.traverse((o: Object3D) => {
        if (o instanceof Mesh) {
          o.geometry.dispose();
          const mats = Array.isArray(o.material) ? o.material : [o.material];
          mats.forEach((m: MeshBasicMaterial) => {
            m.map?.dispose();
            m.dispose();
          });
        }
      });
      scene.environment?.dispose();
      renderer.dispose();
    },
  };
}
