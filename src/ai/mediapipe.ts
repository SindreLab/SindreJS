/** MediaPipe Tasks Vision browser entry. Model and WASM paths are supplied by the app. */
import {
  FilesetResolver, FaceLandmarker, HandLandmarker, PoseLandmarker,
} from "@mediapipe/tasks-vision";

export type VisionTaskKind = "face" | "hand" | "pose";
export type VisionTask = FaceLandmarker | HandLandmarker | PoseLandmarker;

export async function createVisionLandmarker(
  kind: VisionTaskKind,
  { wasmPath, modelAssetPath, runningMode = "IMAGE" }: {
    wasmPath: string;
    modelAssetPath: string;
    runningMode?: "IMAGE" | "VIDEO";
  },
): Promise<VisionTask> {
  const fileset = await FilesetResolver.forVisionTasks(wasmPath);
  const options = { baseOptions: { modelAssetPath }, runningMode };
  switch (kind) {
    case "face": return FaceLandmarker.createFromOptions(fileset, options);
    case "hand": return HandLandmarker.createFromOptions(fileset, options);
    case "pose": return PoseLandmarker.createFromOptions(fileset, options);
  }
}
