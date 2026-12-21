# 主题与交互：浏览器验收

运行代码：`7aec4e388119858e477f89e69ff950f5376e34ce`。本目录仅存同一构建的浏览器截图和原速录屏，全部为合成样例。

## 看一眼再动手

- [六套主题 · 浅色 1920×1080](theme-six-light-1920x1080.png) / [深色 1920×1080](theme-six-dark-1920x1080.png)
- [自定义主题和组件局部覆盖](theme-custom-1920x1080.png) / [390×844 触屏尺寸](theme-mobile-390x844.png)
- [Studio 交互工位 · 浅色](interaction-studio-1920x1080.png) / [深色](interaction-studio-dark-1920x1080.png) / [390×844](interaction-390x844.png)
- [实机交互原速录屏](interaction-studio-realtime.mp4)：Edge，1280×720，25 fps，4.72 秒。实际切换开关、键盘调整滑块、打开并退出导出确认。

在本仓库运行 `bun install --frozen-lockfile`、`bun run storybook`。打开 Storybook 的 **DesignSystem / ThemeWorkbench** 或 **Controls / Interaction Lab**。前者可切预设、预览配色和各独立轴、实际按下普通及主要按钮；后者可操作图层、线宽和导出确认。

## 边界和结果

- 6 套主题：Modern、Premium、Studio、Minimal、Enterprise、Creative；浅色、深色和跟系统是显示模式。4 档动效：Subtle、Spring、Mechanical、None。系统「减少动态效果」始终优先。
- 14 条交互路径由共享组件、语义样式槽和宿主 Radix 原语组成，不等于 14 个新增组件；运行包不引入新依赖。
- 联合版本 `0d6c470`：Windows Edge 26/26、Bun 77/77、Node 43/43、TypeScript、静态 Storybook、真实 tarball 消费者构建。WebGL 2 / RTX 4060 32,768 三角面场景上，24 次 UI 操作未增加按需渲染帧。此探针不是业务场景帧率承诺。
- 最终运行代码 `7aec4e3`：浅品牌色开关拇指可读性补丁及主题受影响回归，Edge 13/13；静态 Storybook 和真实 tarball 消费重新构建通过。主题回归涵盖 6×浅/深主操作对比、跟随系统、嵌套、局部覆盖；交互回归涵盖键盘、触屏模拟、减少动态效果和高对比。
- 维护者审美验收仍待完成。未测试下游产品的真实大工件、低配设备或原生应用。
