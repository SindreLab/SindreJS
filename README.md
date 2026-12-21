# SindreJS

面向 Web 的 TypeScript 工具库，重点是桌面和移动浏览器中的组件、交互和 3D 工作台。不提供原生 App 框架；现有 Node.js / Bun 工具入口继续保留。

| 入口 | 用途 |
| --- | --- |
| `sindre` | `load_module()` 全局惰性加载器、`lazy_module()` 与 `lazy_keyed()` 包装器 |
| `sindre/general` | 自动读写（含 `.env`）、Axios 请求与传输、Pino 日志、ZIP、加解密、SSE、流式任务生命周期与异步工具；不主动加载 3D/ONNX |
| `sindre/general/3d` | 显式启用 Three.js 的 GLB/GLTF/PLY/STL/OBJ 读写，避免普通 Webpack 入口扫描 3D 依赖 |
| `sindre/2d` | Canvas 2D 标注几何与绘制 |
| `sindre/3d` | Three.js 模型/场景工具、样条、表面路径与局部塑形 |
| `sindre/3d/react` | React Three Fiber 场景和 Drei 模型、控制器、辅助组件 |
| `sindre/ai` | AI 聚合入口；前端按单一引擎使用时优先选择下面的明确子入口 |
| `sindre/ai/mediapipe` | MediaPipe Tasks Vision |
| `sindre/ai/mediapipe/audio` | MediaPipe Tasks Audio |
| `sindre/ai/mediapipe/text` | MediaPipe Tasks Text |
| `sindre/ai/mediapipe/genai` | MediaPipe Tasks GenAI |
| `sindre/ai/tfjs` | TensorFlow.js 推理 |
| `sindre/ai/onnx/web`、`sindre/ai/onnx/node` | ONNX Runtime Web / Node |
| `sindre/ui/actions`、`sindre/ui/controls.css` | [可复用操作按钮、分组与 Storybook 视觉验收](docs/guides/ui-acceptance.md) |
| `sindre/ui/theme`、`sindre/ui/theme.css` | [六套可组合的 Web 主题、独立模式与品牌覆盖](docs/guides/theme-workbench.md) |
| `sindre/ui/react` | shadcn/ui Provider、React 通知与状态组件 |
| `sindre/ui/toast` | Sonner 操作通知 |
| `sindre/ui/progress` | NProgress 顶部进度条与异步任务跟踪 |
| `sindre/ui/video` | Vidstack 统一视频播放器，字幕、封面和流媒体 |
| `sindre/ui/widgets` | 对话框、圆形容错头像、复制按钮与状态 hooks |
| `sindre/ui/dialog` | 复用对话框的确认与输入请求队列 |
| `sindre/ui/canvas` | Canvas/WebGL 容器尺寸、像素比例和指针坐标 |
| `sindre/ui/panel` | 桌面侧栏与窄屏对话框切换 |
| `sindre/ui/list` | 分页请求、无限滚动与分页控件 |
| `sindre/ui/markdown` | Tailwind Markdown、代码块与空状态组件 |
| `sindre/ui/markdown/lite` | 不依赖 Markdown 生态的轻量预览，适合后台和日志 |
| `sindre/ui/dnd` | dnd-kit 可排序列表和底层拖放 API |
| `sindre/ui/swiper` | Swiper React 轮播、导航、分页与响应式布局 |
| `sindre/agent` | LangChain 消息、多模态 Agent、流式与 SSE |
| `sindre/agent/sse` | 不依赖 LangChain 的 SSE 响应封装 |

先读 [docs/README.md](docs/README.md) 了解目录分工、运行环境和限制。安装并检查：

可运行的快速上手项目见 [examples](examples/README.md)，其中包含 Bun、Canvas 2D 和 SSE 三个独立示例；完整的 Next.js 前后端官网示例见 [examples/official-site](examples/official-site/README.md)。

```sh
bun install
bun run check
bun run check:isolated
bun test
bun run build
```

默认安装只带 6 个直接运行依赖：Axios 请求、fflate 压缩、Pino 日志及其 Pino Roll 文件轮转插件、clsx 条件类名和 tailwind-merge 样式冲突合并。每项职责只维护一套实现，不为减少包名重写浏览器、可访问组件或成熟库已经解决的问题。

React、Lucide、Three.js、Sonner、Vidstack 和 AI 引擎等是按入口选用的宿主依赖。例如常规 React UI 用 React/Lucide，3D 用 Three.js，浏览器 ONNX 用 `onnxruntime-web`。已有 shadcn/Radix 的项目可通过 [UI 宿主接口](docs/modules/ui.md) 复用自己的组件。Storybook 与 Playwright 只用于维护和验收，不会打入发行包，也不会随用户安装。

### 主题和按钮

按钮沿用应用自己的 shadcn 主题；未接入主题时使用一套中性默认，不自带品牌皮肤。Storybook 提供浅色、深色两个宿主示例，可对照、单看或跟随系统。
`ActionButton` 有普通、主要、危险、轻量四种样式；显式导入 `sindre/ui/controls.css` 后可用按压回位、主按钮单次扫光和忙态指示。[查看适用范围、可覆盖变量和实拍](docs/guides/ui-acceptance.md#主题与按钮动效)。

前端从明确子入口导入，例如 `sindre/ui/actions`、`sindre/ui/panel` 或 `sindre/ai/onnx/web`。3D、媒体和推理应随功能按需加载；不要用聚合 `sindre/ai` 或 Node 专用入口作为普通浏览器页面的默认入口。

安装：

```sh
npm install sindre
```

```ts
import { load_module } from "sindre";
const { get_canvas_point } = await load_module("2d");
const { get_face_detector } = await load_module("ai");
```
