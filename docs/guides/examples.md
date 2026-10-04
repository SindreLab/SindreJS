# 首版调用示例

```ts
import { loadJSON, createHttpClient, readSSEStream } from "sindrejs/general";
import { bunFileStore } from "sindrejs/general/bun";
import { canvasToImage, drawAnnotation } from "sindrejs/utils_2d";
import { loadGLTF, fitCameraToObject } from "sindrejs/utils_3d";
import { createVisionLandmarker } from "sindrejs/ai/mediapipe";
import { createWebOnnxRunner } from "sindrejs/ai/onnx/web";

const settings = await loadJSON<Settings>("settings.json", bunFileStore());
const http = createHttpClient({ baseURL: "https://example.com/api/" });
const result = await http.get<Result>("items");

const point = canvasToImage({ x: 80, y: 50 }, { scale: 2, offsetX: 10, offsetY: 10 });
drawAnnotation(ctx, { kind: "keypoint", ...point }, { scale: 2, offsetX: 10, offsetY: 10 });

const gltf = await loadGLTF("/model.glb");
scene.add(gltf.scene);
fitCameraToObject(camera, gltf.scene);

const face = await createVisionLandmarker("face", {
  wasmPath: "/mediapipe/wasm", modelAssetPath: "/models/face.task",
});
try { console.log(face.detect(image)); } finally { face.close(); }

const onnx = await createWebOnnxRunner("/models/detector.onnx");
try { console.log(await onnx.run({ input: tensor })); } finally { await onnx.release(); }
```

示例中的 `Settings`、`Result`、`ctx`、`scene`、`camera`、`image` 与 `tensor` 由调用方提供。模型输入、输出名称、预处理和后处理以该模型的文档为准。Web 模型/WASM 的静态路径需要应用部署，不能假设包自动提供。
