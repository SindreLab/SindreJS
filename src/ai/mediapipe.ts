/** MediaPipe Tasks Vision. Callers own model/WASM assets and must close each task. */
import {
  FilesetResolver, FaceDetector, FaceLandmarker, GestureRecognizer, HandLandmarker,
  HolisticLandmarker, ImageClassifier, ImageEmbedder, ImageSegmenter,
  InteractiveSegmenter, InteractiveSegmenterLegacy, ObjectDetector, PoseLandmarker,
} from "@mediapipe/tasks-vision";

export type VisionTaskKind = "face" | "hand" | "pose";
export type VisionTask = FaceLandmarker | HandLandmarker | PoseLandmarker;

export { FaceDetector, FaceLandmarker, GestureRecognizer, HandLandmarker,
  HolisticLandmarker, ImageClassifier, ImageEmbedder, ImageSegmenter,
  InteractiveSegmenter, InteractiveSegmenterLegacy, ObjectDetector, PoseLandmarker };

export const visionTaskKinds = [
  "faceDetector", "faceLandmarker", "gestureRecognizer", "handLandmarker",
  "holisticLandmarker", "imageClassifier", "imageEmbedder", "imageSegmenter",
  "interactiveSegmenter", "interactiveSegmenterLegacy", "objectDetector", "poseLandmarker",
] as const;

const filesets = new Map<string, ReturnType<typeof FilesetResolver.forVisionTasks>>();
function visionFileset(wasmPath: string) {
  let pending = filesets.get(wasmPath);
  if (!pending) {
    pending = FilesetResolver.forVisionTasks(wasmPath).catch((error: unknown) => {
      filesets.delete(wasmPath);
      throw error;
    });
    filesets.set(wasmPath, pending);
  }
  return pending;
}

export const createFaceDetector = async (wasmPath: string, options: Parameters<typeof FaceDetector.createFromOptions>[1]) =>
  FaceDetector.createFromOptions(await visionFileset(wasmPath), options);
export const createFaceLandmarker = async (wasmPath: string, options: Parameters<typeof FaceLandmarker.createFromOptions>[1]) =>
  FaceLandmarker.createFromOptions(await visionFileset(wasmPath), options);
export const createGestureRecognizer = async (wasmPath: string, options: Parameters<typeof GestureRecognizer.createFromOptions>[1]) =>
  GestureRecognizer.createFromOptions(await visionFileset(wasmPath), options);
export const createHandLandmarker = async (wasmPath: string, options: Parameters<typeof HandLandmarker.createFromOptions>[1]) =>
  HandLandmarker.createFromOptions(await visionFileset(wasmPath), options);
export const createHolisticLandmarker = async (wasmPath: string, options: Parameters<typeof HolisticLandmarker.createFromOptions>[1]) =>
  HolisticLandmarker.createFromOptions(await visionFileset(wasmPath), options);
export const createImageClassifier = async (wasmPath: string, options: Parameters<typeof ImageClassifier.createFromOptions>[1]) =>
  ImageClassifier.createFromOptions(await visionFileset(wasmPath), options);
export const createImageEmbedder = async (wasmPath: string, options: Parameters<typeof ImageEmbedder.createFromOptions>[1]) =>
  ImageEmbedder.createFromOptions(await visionFileset(wasmPath), options);
export const createImageSegmenter = async (wasmPath: string, options: Parameters<typeof ImageSegmenter.createFromOptions>[1]) =>
  ImageSegmenter.createFromOptions(await visionFileset(wasmPath), options);
export const createInteractiveSegmenter = async (wasmPath: string, options: Parameters<typeof InteractiveSegmenter.createFromOptions>[1]) =>
  InteractiveSegmenter.createFromOptions(await visionFileset(wasmPath), options);
export const createInteractiveSegmenterLegacy = async (wasmPath: string, options: Parameters<typeof InteractiveSegmenterLegacy.createFromOptions>[1]) =>
  InteractiveSegmenterLegacy.createFromOptions(await visionFileset(wasmPath), options);
export const createObjectDetector = async (wasmPath: string, options: Parameters<typeof ObjectDetector.createFromOptions>[1]) =>
  ObjectDetector.createFromOptions(await visionFileset(wasmPath), options);
export const createPoseLandmarker = async (wasmPath: string, options: Parameters<typeof PoseLandmarker.createFromOptions>[1]) =>
  PoseLandmarker.createFromOptions(await visionFileset(wasmPath), options);

/** Compatibility with the original three-landmarker API. */
export async function createVisionLandmarker(kind: VisionTaskKind, {
  wasmPath, modelAssetPath, runningMode = "IMAGE",
}: { wasmPath: string; modelAssetPath: string; runningMode?: "IMAGE" | "VIDEO" }): Promise<VisionTask> {
  const options = { baseOptions: { modelAssetPath }, runningMode };
  switch (kind) {
    case "face": return createFaceLandmarker(wasmPath, options);
    case "hand": return createHandLandmarker(wasmPath, options);
    case "pose": return createPoseLandmarker(wasmPath, options);
  }
}
