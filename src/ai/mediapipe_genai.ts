import { FilesetResolver, LlmInference } from "@mediapipe/tasks-genai";

export { LlmInference };

/** Browser on-device LLM. This model is not an OpenAI-compatible remote endpoint. */
export async function createLlmInference(
  wasmPath: string, options: Parameters<typeof LlmInference.createFromOptions>[1],
): Promise<LlmInference> {
  return LlmInference.createFromOptions(await FilesetResolver.forGenAiTasks(wasmPath), options);
}
