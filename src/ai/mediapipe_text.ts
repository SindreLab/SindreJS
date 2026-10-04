import { FilesetResolver, LanguageDetector, TextClassifier, TextEmbedder } from "@mediapipe/tasks-text";

export { LanguageDetector, TextClassifier, TextEmbedder };

export const textTaskKinds = ["languageDetector", "textClassifier", "textEmbedder"] as const;

export async function createLanguageDetector(
  wasmPath: string, options: Parameters<typeof LanguageDetector.createFromOptions>[1],
): Promise<LanguageDetector> {
  return LanguageDetector.createFromOptions(await FilesetResolver.forTextTasks(wasmPath), options);
}
export async function createTextClassifier(
  wasmPath: string, options: Parameters<typeof TextClassifier.createFromOptions>[1],
): Promise<TextClassifier> {
  return TextClassifier.createFromOptions(await FilesetResolver.forTextTasks(wasmPath), options);
}
export async function createTextEmbedder(
  wasmPath: string, options: Parameters<typeof TextEmbedder.createFromOptions>[1],
): Promise<TextEmbedder> {
  return TextEmbedder.createFromOptions(await FilesetResolver.forTextTasks(wasmPath), options);
}
