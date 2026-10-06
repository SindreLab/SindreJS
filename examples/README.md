# SindreJS 示例项目

这里的每个子目录都是一个独立的小项目，目标是用最少代码掌握一个实际用法。

命名约定：仓库和项目名使用 `SindreJS`；npm 包名和导入路径使用 `sindre`；示例内部统一使用 `sindre` 作为模块命名空间。

| 示例 | 运行环境 | 重点 API |
| --- | --- | --- |
| [01-general-bun](01-general-bun) | Bun / Node.js | `load`、`save`、`to_slug`、`create_history` |
| [02-canvas-2d](02-canvas-2d) | 浏览器 + Bun | `get_image_point`、`show_annotation`、Canvas 坐标变换 |
| [03-sse-stream](03-sse-stream) | Bun 服务端 + 浏览器 | `get_agent_sse`、`read_sse_stream` |

## 使用方式

每个项目都只声明 `sindre` 运行时依赖，因此复制到任意目录后也能独立安装：

```bash
cd examples/01-general-bun
bun install
bun run start
```

仓库内示例默认使用已发布版本，例如 `^0.1.1`；如果要针对当前 checkout 调试源码，可以临时改成 `file:../..`，但这会读取仓库根包的开发依赖，不建议作为日常上手方式。

示例刻意不直接导入 `sindre/ai` 或 `sindre/general/3d`。需要 ONNX、MediaPipe 或 Three.js 时，请先阅读对应模块文档，并只安装实际使用的 peer dependency。
