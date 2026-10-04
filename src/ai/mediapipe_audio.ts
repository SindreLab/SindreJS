import { AudioClassifier, FilesetResolver } from "@mediapipe/tasks-audio";

export { AudioClassifier };

/** MediaPipe Tasks Audio currently exposes AudioClassifier in the JS package. */
export async function createAudioClassifier(
  wasmPath: string,
  options: Parameters<typeof AudioClassifier.createFromOptions>[1],
): Promise<AudioClassifier> {
  const fileset = await FilesetResolver.forAudioTasks(wasmPath);
  return AudioClassifier.createFromOptions(fileset, options);
}
