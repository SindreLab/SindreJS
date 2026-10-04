# `src/utils_ui`

React UI 以宿主应用安装的 **shadcn/ui + Tailwind CSS 4** 为核心：`react.tsx` 提供异步状态、通知容器与 `SindreUIProvider`，`markdown.tsx` 导出 Markdown、代码块、空状态；`shadcn.tsx` 提供组件映射，`styles.ts` 提供 `cn()`。项目不复制宿主的 shadcn 源码或全局主题。

```tsx
import { MarkdownView } from "sindrejs/utils_ui/markdown";
<MarkdownView source={answer} className="studio-markdown" />
```

在 Studio 等宿主项目中先配置 Tailwind，并使用 shadcn CLI 安装 `button alert empty skeleton`，然后把已安装组件交给库：

```tsx
import { SindreUIProvider, AsyncStatus } from "sindrejs/utils_ui/react";
import { EmptyState, MarkdownView } from "sindrejs/utils_ui/markdown";
import { Button } from "@/components/ui/button";
import { Alert, AlertAction, AlertDescription } from "@/components/ui/alert";
import { Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";

const components = { Button, Alert, AlertAction, AlertDescription,
  Empty, EmptyHeader, EmptyTitle, EmptyDescription, EmptyContent, Skeleton };

<SindreUIProvider components={components}>
  <AsyncStatus busy={loading} error={errorMessage}>
    <MarkdownView source={answer} />
    <EmptyState title="暂无结果" />
  </AsyncStatus>
</SindreUIProvider>;
```

上例的 `@/` 是宿主项目的路径别名，应使用该项目 `components.json` 中的真实别名。Tailwind 4 的宿主样式文件中显式添加 `@source "../node_modules/sindrejs/dist/utils_ui";`（按 CSS 文件所在目录调整相对路径），才能生成依赖包里的工具类。主题颜色使用 shadcn 的 `background/foreground/muted/border/primary` 等语义变量。无 Provider 时保留基础标记作为兼容回退。

## 注意

- 不读取 Studio 路由、令牌或全局单例状态。
- SSR 中不要在模块顶层访问 `window`、`document` 或 Canvas；交互事件由组件处理。
- 组件提供标签、角色与键盘行为，CSS 不污染宿主全局样式。
- Markdown 不执行原始 HTML；不要打开 `rehype-raw`。代码复制由用户点击触发，需安全上下文的 Clipboard API。Markdown 样式由宿主的 `className` 提供。
- React 和 Tailwind CSS 是 UI 宿主依赖；`general` 不加载 React。shadcn/ui 的 Button、Alert、Empty、Skeleton 源文件由宿主项目的 CLI 安装，库通过 Provider 组合使用。
