# `src/utils_ui`

可选 React 入口 `react.tsx` 提供异步状态组件与通知容器。`markdown.tsx` 单独导出 `MarkdownView`（GitHub 风格表格、任务列表、代码块）、`CodeBlock`（复制按钮）和 `EmptyState`。Studio 可以传入自有主题与文案；以后视实际复用情况考虑对话框、文件选择和图像/模型查看器。

```tsx
import { MarkdownView } from "sindrejs/utils_ui/markdown";
<MarkdownView source={answer} className="studio-markdown" />
```

## 注意

- 不读取 Studio 路由、令牌或全局单例状态。
- SSR 中不要在模块顶层访问 `window`、`document` 或 Canvas；交互事件由组件处理。
- 组件提供标签、角色与键盘行为，CSS 不污染宿主全局样式。
- Markdown 不执行原始 HTML；不要打开 `rehype-raw`。代码复制由用户点击触发，需安全上下文的 Clipboard API。Markdown 样式由宿主的 `className` 提供。
- React 是 peer dependency；不应让只导入 `general` 的项目加载 React。
