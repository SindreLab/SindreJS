# 工作台控件与视觉验收

**先用实际工作台验收整套操作，再组合已通过的共享控件。** Storybook 可检查图层、三维截面、按压、弹窗重试与窄屏。[查看本轮 1920×1080 同屏对照和原尺寸按钮](../../qa/ui-evidence/apple-refinement/README.md)。

## 用到自己的应用

```tsx
import "sindre/ui/controls.css"; // 可选：工作台质感；只作用于带标记的 Sindre 控件
import { ActionButton, ActionGroup } from "sindre/ui/actions";

<ActionGroup aria-label="视图模式">
  <ActionButton aria-pressed={view === "solid"} onClick={() => setView("solid")}>实体</ActionButton>
  <ActionButton aria-pressed={view === "outline"} onClick={() => setView("outline")}>轮廓</ActionButton>
</ActionGroup>
<ActionButton tone="primary" loading={saving} onClick={save}>保存检查</ActionButton>
```

- 没有宿主主题时有中性默认值；使用 `SindreUIProvider` 时沿用宿主 Button。保持原生 button 的 `type`、`ref`、表单属性和 ARIA。图标按钮要提供可读名称。ActionGroup 是一组原生 Tab 停靠点，不伪装成单选或工具栏。
- 普通、主要、危险、轻量操作分别用 `neutral | primary | danger | quiet`。选中态用 `aria-pressed`；加载保留文字、宽度并禁止再次按下。降低动画偏好时仍有非动效反馈。不加载可选 CSS 时沿用 shadcn/Tailwind，库没有隐式注入全局样式。
- 在产品根节点或一小块容器覆盖 CSS 变量即可。默认优先读取宿主 shadcn 的 `--background`、`--foreground`、`--primary`、`--ring`、`--radius`。更精细可覆写 `--sindre-accent / --sindre-on-accent`、`--sindre-danger / --sindre-on-danger`、`--sindre-selected / --sindre-selected-ink`、`--sindre-control-height / --sindre-control-padding / --sindre-control-radius`、`--sindre-focus`、`--sindre-press` 与 `--sindre-transition`，不要求 fork。
- `CopyButton`、`PaginationControls`、`PageHeader` 的返回按钮、`AdaptivePanel` 的窄屏入口、Markdown 代码复制、`DialogProvider` 走同一控件。面向拖拽的手柄不叠加点击位移动画。

### 主题与按钮动效

**主题由宿主管理。** 库没有附带品牌主题包；没有宿主变量时，控件用一套中性默认。Storybook 的两个宿主示例可浅深对照、单独查看或跟随系统，跟随系统不会增加第三套主题。应用已有 shadcn 时沿用其 CSS 变量；要局部改品牌色、圆角或节奏，在容器设置上面的 `--sindre-*` 变量，不用改组件源码。

| 反馈 | 什么情况下可用 |
| --- | --- |
| 按压下沉并回位 | 显式导入样式的共享按钮，约 1px；普通、主要、危险、轻量四种语义样式都可用 |
| 120ms 单次内侧扫光 | 启用、非切换类的 `tone="primary"`。长按不常亮，焦点或悬停不触发 |
| 800ms 往复忙态指示 | `loading` 按钮，不代表任务完成百分比；保留文字、禁止重复执行 |

悬停、焦点、选中和禁用是状态，不算新动效。减少动态效果时停位移、扫光和忙态动画，但保留静态反馈；高对比度模式不扫光。普通 HTML 按钮或宿主自有按钮不会自动接入这些效果。看 [1× 原速动效和分帧](../../qa/ui-evidence/primary-motion/README.md)，或在 Storybook → Controls / Actions → States 实际按压。

### 一个真实消费形状

原型来自 DentalCloud：订单提交中不允许误关，失败留在原处；删除与归档可以显示同一标题，但操作意图不同。下游已经选择维护本地实现，本次只抽取契约，不修改它的依赖或代码。示例使用虚构编号，不发网络请求。

```tsx
<DialogBox open={open} onOpenChange={setOpen} dismissible={!busy} title="确认操作"
  footer={<><ActionButton disabled={busy} onClick={cancel}>返回</ActionButton>
           <ActionButton tone="danger" loading={busy} onClick={submit}>移除</ActionButton></>}>
  {content}
</DialogBox>
```

`dismissible={false}` 阻止用户 Esc、遮罩和关闭入口，受控业务仍能主动关闭。完整 shadcn 宿主须透传 DialogContent 的自动焦点 / Escape / outside 事件；支持 `showCloseButton` 时忙态隐藏 X。不完整映射回落为原生 dialog。无宿主时原生 close 事件不能误关刚打开的下一项。`useDialog().prompt({title, input_type:"password", input_label:"本次口令", required:true})` 让 Enter 和点击遵守同一必填规则。

参考：[真实消费的提交与删除](https://github.com/SindreYang/DentalCloud/blob/04fdc4d7311c52c454a85f481e48f7d8a492f7ac/frontend/src/app/orders/page.tsx#L326-L350)、[旧 bridge](https://github.com/SindreYang/DentalCloud/blob/c8d113b94516b6a0e5b19077be197ddc220d6c2e/frontend/src/components/SindreDialogBridge.tsx#L13-L30)。这里不引入病例、订单实体、特定文案 CSS 规则或后端。

## 开发 / 验收

```sh
bun install --frozen-lockfile
bun run storybook            # 127.0.0.1:6127；不自动登录或发布
bun run storybook:build      # 产物 storybook-static/
bun run storybook:serve      # 127.0.0.1:6128；不对外监听
```

静态构建消费发布包的真实公共入口；开发预览运行时不要同时删除 dist。要在干净环境跑浏览器测试，先安装与该锁文件对应的 Chromium（`bunx playwright install chromium`），再 `bun run test:ui`。如果已有系统 Edge 可设置 `SINDRE_UI_CHANNEL=msedge`。用 `SINDRE_UI_URL=http://127.0.0.1:6128` 指向一个现成的静态预览时不重复启动。完整原图写到 `.ui-artifacts/evidence/`，失败 trace 写到同级 test-results；不要把本机路径/trace/真实业务数据贴进公开材料。

| Story ID（iframe.html?id=…） | 验收内容 |
| --- | --- |
| `workbench-contour-review--workspace` | 真实 WebGL：拖转、复位、实体/轮廓、图层、截面；保存设置后刷新复原；桌面与窄屏 |
| `controls-actions--states` | 主题对照/切换、真实按压、键盘、禁用、加载和减少动画 |
| `controls-actions--consumer-contract` | 无宿主：忙时阻止误关、失败留窗并重试、匹配语义操作、必填口令 |
| `controls-actions--partial-host` / `--complete-host` | 不完整映射回退 / 真 Radix 宿主，对照完全相同的消费流程 |
| `controls-dialog-lifecycle--replace-in-one-turn` | 同一事件循环换窗，旧 close 不得取消新请求，原生 method=dialog 仍可关闭 |

[Storybook React/Vite](https://storybook.js.org/docs/get-started/frameworks/react-vite)、[Playwright 截图](https://playwright.dev/docs/test-snapshots)、[shadcn Button](https://ui.shadcn.com/docs/components/button)、[Radix Dialog](https://www.radix-ui.com/primitives/docs/components/dialog)、[WAI 按钮键盘语义](https://www.w3.org/WAI/ARIA/apg/patterns/button/) 是本仓验收对照。使用项目锁定版本，不需要第三方截图托管、付费账户或社区 MCP。

## 发布包与 3D 性能复核

运行 `bun run test:ui:package` 测真实 tarball：将其解包到一个独立消费者，用 Vite 生产构建并验证显式导入的 CSS 未被 tree-shaking 删除。`performance-workbench-canvas--demand-mode` 直接使用 `sindre/3d/react` 的 Scene3D 与合成 32,768 三角面；测试记录真实 WebGL 适配器、24 次外部操作的额外渲染帧、六段交替实测的帧间隔，输出 `.ui-artifacts/evidence/gpu.json`。没测真实 WebGL 的环境不能拿该项性能分，单个样例不代表下游产品的一切负载。
