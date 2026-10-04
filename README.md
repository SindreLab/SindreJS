# SindreJS

面向浏览器、Node.js 和 Bun 的 TypeScript 工具库。Bun 用于开发和测试；只有 `general/bun` 入口要求 Bun 运行时。

| 入口 | 用途 |
| --- | --- |
| `sindrejs/general` | 数据读取/保存、请求、SSE、异步工具 |
| `sindrejs/general/node`、`sindrejs/general/bun` | 对应运行时的文件存储适配器 |
| `sindrejs/utils_2d` | Canvas 2D 标注几何与绘制 |
| `sindrejs/utils_3d` | Three.js 模型/场景工具 |
| `sindrejs/ai/mediapipe` | MediaPipe Tasks Vision |
| `sindrejs/ai/mediapipe/audio` | MediaPipe Tasks Audio |
| `sindrejs/ai/mediapipe/text` | MediaPipe Tasks Text |
| `sindrejs/ai/mediapipe/genai` | MediaPipe Tasks GenAI |
| `sindrejs/ai/tfjs` | TensorFlow.js 推理 |
| `sindrejs/ai/onnx/web`、`sindrejs/ai/onnx/node` | ONNX Runtime Web / Node |
| `sindrejs/utils_ui/react` | React 通用 UI 组件 |
| `sindrejs/utils_ui/markdown` | Markdown、代码块与空状态组件 |
| `sindrejs/utils_agent` | LangChain 消息、多模态 Agent、流式与 SSE |

先读 [docs/README.md](docs/README.md) 了解目录分工、运行环境和限制。安装并检查：

```sh
bun install
bun run check
bun test
bun run build
```

重型依赖为可选 peer dependency，只安装实际使用的入口。例如使用 3D 入口安装 `three`，浏览器 ONNX 安装 `onnxruntime-web`。目前包标记为 `private`，尚未发布。
