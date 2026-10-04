import {
  Box3, PerspectiveCamera, Raycaster, Vector2, Vector3,
  type BufferGeometry, type Material, type Mesh, type Object3D, type Texture,
} from "three";
import { GLTFLoader, type GLTF } from "three/addons/loaders/GLTFLoader.js";

export async function get_ply(data: ArrayBuffer): Promise<BufferGeometry> {
  const { PLYLoader } = await import("three/addons/loaders/PLYLoader.js");
  return new PLYLoader().parse(data);
}

export async function get_stl(data: ArrayBuffer): Promise<BufferGeometry> {
  const { STLLoader } = await import("three/addons/loaders/STLLoader.js");
  return new STLLoader().parse(data);
}

export async function get_obj(text: string): Promise<Object3D> {
  const { OBJLoader } = await import("three/addons/loaders/OBJLoader.js");
  return new OBJLoader().parse(text);
}

/** Preserve the full glTF result, including animation, material, and scene hierarchy. */
export async function get_gltf(source: string | ArrayBuffer, resourcePath = ""): Promise<GLTF> {
  const loader = new GLTFLoader();
  return withProgressEvent(() => typeof source === "string" ? loader.loadAsync(source)
    : loader.parseAsync(source, resourcePath));
}

let progressUsers = 0;
let installedProgress: typeof ProgressEvent | undefined;

async function withProgressEvent<T>(operation: () => Promise<T>): Promise<T> {
  if (typeof ProgressEvent !== "undefined" && ProgressEvent !== installedProgress) return operation();
  if (!progressUsers++) {
    installedProgress = class NodeProgressEvent extends Event {
      readonly lengthComputable: boolean;
      readonly loaded: number;
      readonly total: number;
      constructor(type: string, init: ProgressEventInit = {}) {
        super(type);
        this.lengthComputable = init.lengthComputable ?? false;
        this.loaded = init.loaded ?? 0;
        this.total = init.total ?? 0;
      }
    } as typeof ProgressEvent;
    Object.defineProperty(globalThis, "ProgressEvent", { value: installedProgress, configurable: true });
  }
  try { return await operation(); }
  finally {
    if (!--progressUsers) {
      if (globalThis.ProgressEvent === installedProgress) Reflect.deleteProperty(globalThis, "ProgressEvent");
      installedProgress = undefined;
    }
  }
}

/** Move a perspective camera so the complete object fits vertically and horizontally. */
export function set_camera_to_object(
  camera: PerspectiveCamera, object: Object3D, padding = 1.2,
): { center: Vector3; distance: number } {
  if (!Number.isFinite(padding) || padding <= 0) throw new RangeError("padding must be positive");
  if (!Number.isFinite(camera.aspect) || camera.aspect <= 0 ||
      !Number.isFinite(camera.fov) || camera.fov <= 0 || camera.fov >= 180) {
    throw new RangeError("camera needs a valid aspect ratio and FOV");
  }
  object.updateWorldMatrix(true, true);
  const box = new Box3().setFromObject(object);
  if (box.isEmpty()) throw new Error("object has no measurable bounds");
  const center = box.getCenter(new Vector3());
  const size = box.getSize(new Vector3());
  const verticalFov = camera.fov * Math.PI / 180;
  const horizontalFov = 2 * Math.atan(Math.tan(verticalFov / 2) * camera.aspect);
  const distance = padding * Math.max(
    size.y / (2 * Math.tan(verticalFov / 2)),
    size.x / (2 * Math.tan(horizontalFov / 2)),
  ) + size.z / 2;
  const direction = camera.position.clone().sub(center);
  if (direction.lengthSq() === 0) direction.set(0, 0, 1);
  camera.position.copy(center).add(direction.normalize().multiplyScalar(Math.max(distance, 0.001)));
  camera.near = Math.max(0.001, distance / 1000);
  camera.far = Math.max(camera.near + 1, distance + size.length() * 2);
  camera.lookAt(center);
  camera.updateProjectionMatrix();
  return { center, distance };
}

/** Pointer coordinates are CSS pixels relative to the viewport's DOM rectangle. */
export function get_picked_object(
  clientX: number, clientY: number, viewport: Element,
  camera: PerspectiveCamera, objects: Object3D[],
) {
  const rect = viewport.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  camera.updateMatrixWorld();
  const point = new Vector2(
    ((clientX - rect.left) / rect.width) * 2 - 1,
    -((clientY - rect.top) / rect.height) * 2 + 1,
  );
  const raycaster = new Raycaster();
  raycaster.setFromCamera(point, camera);
  return raycaster.intersectObjects(objects, true)[0] ?? null;
}

/** Only call when this object owns its geometry/materials (shared resources must survive). */
export function dispose_object(object: Object3D, { textures = false } = {}): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  const maps = new Set<Texture>();
  object.traverse((item) => {
    const mesh = item as Mesh;
    if (mesh.geometry) geometries.add(mesh.geometry);
    if (mesh.material) {
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        materials.add(material);
        if (textures) {
          for (const value of Object.values(material)) {
            if (value && typeof value === "object" && (value as Texture).isTexture) maps.add(value as Texture);
          }
        }
      }
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
  for (const map of maps) map.dispose();
}
