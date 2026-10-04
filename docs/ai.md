# `src/ai`

各后端独立入口。首版只封装加载、推理和释放的稳定流程，不承诺模型结构、输入尺寸、颜色顺序和输出标签一致。

| 文件 | 后端 | 首版能力 |
| --- | --- | --- |
| `mediapipe.ts` | `@mediapipe/tasks-vision` | Vision fileset、Face/Hand/Pose Landmarker 的生命周期 |
| `tfjs.ts` | `@tensorflow/tfjs` | GraphModel 加载、推理、输入张量与输出释放 |
| `onnx/web.ts` | `onnxruntime-web` | Web ONNX 会话、执行与资源释放 |
| `onnx/node.ts` | `onnxruntime-node` | Node 原生 ONNX 会话、执行与资源释放 |

## 注意

- 模型路径、WASM 文件地址与 WebGPU 等执行配置由调用者提供；不从第三方 CDN 隐式下载模型。
- MediaPipe 视频任务的帧时间戳必须单调；实时识别需要在 UI 性能允许时使用 Worker。不能假设其同步推理不会阻塞主线程。
- TF.js 推理中创建的张量必须回收；不要回收调用者传入或仍在使用的张量。
- ONNX Web 与 Node 是不同的安装包。会话可释放，输入输出 tensor 的所有权在 API 文档与实现中保持明确。
- Bun 对 `onnxruntime-node` 原生绑定的适配不能从 Node 兼容性推断，必须单独运行验证。
