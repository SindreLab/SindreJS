/** Browser ONNX Runtime; configure WASM/WebGPU assets before creating a session. */
import * as ort from "onnxruntime-web";

export async function createWebOnnxRunner(
  model: string | Uint8Array,
  options?: ort.InferenceSession.SessionOptions,
) {
  const session = typeof model === "string"
    ? await ort.InferenceSession.create(model, options)
    : await ort.InferenceSession.create(model, options);
  let closed = false;
  return {
    session,
    get inputNames() { return session.inputNames; },
    get outputNames() { return session.outputNames; },
    run(feeds: ort.InferenceSession.OnnxValueMapType) {
      if (closed) throw new Error("ONNX runner is released");
      return session.run(feeds);
    },
    async release() { if (!closed) { closed = true; await session.release(); } },
  };
}
