# 目录与文档导航

`src` 是唯一发布代码目录；`tests` 存放行为测试；`docs` 说明目录职责、输入输出和边界；`dist` 是构建产物，不修改或提交。每个功能只在所属模块实现，不将 Studio 的路由、鉴权、业务配置复制进库。

| 目录 | 职责 | 详细文档 |
| --- | --- | --- |
| `src/general` | 跨运行时通用逻辑与文件适配器 | [general.md](general.md) |
| `src/utils_2d` | 原生 Canvas 2D 几何、标注绘制 | [utils_2d.md](utils_2d.md) |
| `src/utils_3d` | Three.js 加载、场景操作、清理 | [utils_3d.md](utils_3d.md) |
| `src/ai` | MediaPipe、TF.js、ONNX 各自独立入口 | [ai.md](ai.md) |
| `src/utils_agent` | LangChain 消息、多模态 Agent 与 SSE 输出 | [utils_agent.md](utils_agent.md) |
| `src/utils_ui` | 可复用 React UI，不含业务页面 | [utils_ui.md](utils_ui.md) |

[architecture.md](architecture.md) 说明依赖与调用方式；[development.md](development.md) 说明验证和发布门槛；[roadmap.md](roadmap.md) 列出首版与后续范围。
常见调用参见 [examples.md](examples.md)。
