# 主题工作台

SindreJS 提供一个可选的主题范围。原来不使用主题的项目不用改；主题不会接管网站的 `html`、`body` 或 shadcn 的全局变量。

```tsx
import { SindreThemeProvider } from "sindre/ui/theme";
import "sindre/ui/theme.css";

<SindreThemeProvider theme="studio">
  <Workspace />
</SindreThemeProvider>
```

## 选预设，或自己组合

| 主题 | 默认组合 | 适合 |
| --- | --- | --- |
| Modern · 现代简约 | 常规、圆角、平面、轻微 | SaaS 与管理系统 |
| Premium · 精致质感 | 舒适、柔和、浮层、弹性 | 重视材质和按压手感的界面 |
| Studio · 专业工作台 | 紧凑、锐角、实体、机械 | CAD、3D 编辑与密集工具区 |
| Minimal · 极简 | 紧凑、锐角、平面、无动效 | 开发工具、数据平台 |
| Enterprise · 商务 | 常规、圆角、实体、轻微 | 订单与企业后台 |
| Creative · 创意 | 舒适、柔和、半透、弹性 | 官网、产品展示和营销页面 |

显示模式独立提供 `light / dark / system`。跟随系统是同一主题的模式，不是另一套主题；由 CSS 继承和系统偏好实现，不读取本地存储，也不在服务端猜测系统设置。按需选 `compact / normal / comfortable`、`sharp / rounded / soft`、`flat / elevated / glass / solid` 和 `subtle / spring / mechanical / none`。Glass 提供有边缘的半透明表面，不强制在整个窗口或 3D 画布上模糊。

```tsx
import type { CSSProperties } from "react";
import { SindreThemeProvider, type SindreThemeOptions } from "sindre/ui/theme";
import { ActionButton } from "sindre/ui/actions";

const orderTheme = {
  theme: "enterprise",
  mode: "system",
  density: "compact",
  radius: "rounded",
  motion: "mechanical",
  brandColor: "#246750",
  fontFamily: 'system-ui, "Segoe UI", sans-serif',
  shadow: "0 1px 3px #10202c2b",
} satisfies SindreThemeOptions;

<SindreThemeProvider {...orderTheme}>
  <ActionButton>查看订单</ActionButton>
  <ActionButton
    tone="primary"
    style={{ "--sindre-control-radius": "999px" } as CSSProperties}
  >
    保存订单
  </ActionButton>
</SindreThemeProvider>
```

**优先级：默认 → 预设 → 本层配置 → 组件局部变量。** 只设单轴的子 Provider 继承父范围其余设置；显式换预设的子范围使用新预设的组合，仍继承当前显示模式，除非同时指定 mode。品牌色接受 `#RGB` 和 `#RRGGBB`，主按钮文字在黑白中选对比高的那个；更特殊的色彩可成对设置 `--sindre-accent` 和 `--sindre-on-accent`。在 Provider 上传 `null` 可清除继承的品牌、字体或阴影。

常用变量：`--sindre-canvas/panel/surface/ink/edge/hover`、`--sindre-accent/on-accent`、`--sindre-control-height/padding/radius`、`--sindre-font-family`、`--sindre-rest-shadow`。服务端获取配置可从 `sindre/ui/theme/tokens` 导入 `resolveSindreTheme`，不加载 React 或访问浏览器。

## 试用与边界

`bun run storybook` → **DesignSystem / ThemeWorkbench / Workbench**。当前组合和六个预设共用同一对可按压的普通按钮、主要操作，可改模式、品牌、材质或字体后再试。触屏检查用 390px 浏览器模拟，紧凑模式也至少给共享按钮 44px 高。对话框或弹出层如果由宿主挂到 body 外层，请把 portal container 指向主题范围内；不强制接管第三方 portal。布局由应用继续组合现有 PageHeader、AdaptivePanel 和工作区，不把 CAD 或订单版式写成主题必选。

预设是对用户提供参考的功能提炼：Modern 的轻分隔、Premium 的分组与克制高光、Studio 的画布优先、Minimal 的黑白层级、Enterprise 的易扫读数据、Creative 的局部半透强调面。没有引入参考图的品牌或素材。新主题的明暗语义色使用 CSS `light-dark()`；不支持该函数的旧浏览器保留浅色回退。
