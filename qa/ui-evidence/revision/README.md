# 曲面检查视觉修订

**技术回归通过，产品视觉未签收。** 初版独立分数只记录当时技术和视觉抽查，不作为这一稿的通过依据。

[1920×1080 同屏对照](comparison-1920x1080.png) · [新版整图](workspace-after-1920x1080.png) · [旧版整图](../01-workspace-1920x1080.png) · [按钮原尺寸 1×](button-states-1x.png) · [390×844 浏览器截图](workspace-390x844.png)

- 参考 [SindreStudio 的三维工作区](https://github.com/SindreYang/SindreStudio/blob/37573f39da33fdbee133b7db3b0b003815f1b0a3/src/app/studio/3d/page.tsx) 与 [按当前工具显示参数](https://github.com/SindreYang/SindreStudio/blob/37573f39da33fdbee133b7db3b0b003815f1b0a3/src/components/studio3d/ui/toolbar/tools/panels/SplinePanel.tsx)。这里只取布局、控制职责与使用场景，不复制产品代码，也未改下游。
- 去掉宣传页首屏、装饰点阵和重复说明。相同截面检查任务，新稿用已有 Scene3D 渲染可拖转的 10,976 面合成样件；网格只作为淡化刻度、哑光试块只留一条蓝色选中截面。桌面模型视口从纵向 98 px 处进入，实际尺寸 1,438×954。
- 默认按钮保留 1 px 薄底边。鼠标实际按住时约下移 1 px、收外底边、以浅内阴影表示按入；按压图没有键盘焦点环。键盘焦点、宿主主题、减少动效、表单和弹窗行为单独验收。没有 API 或依赖变动。

## 技术复验

- 精确源码提交 [`0d23aceb`](https://github.com/SindreYang/SindreJS/commit/0d23acebe1af0fa031111ffa8a6b283edd2b0be0)，Storybook 静态预览、TypeScript、独立 tarball 消费构建通过；Windows Edge 159 **11/11**。覆盖拖转与复位、键盘切截面、保存后刷新回到原设置、三种宿主弹窗、按钮状态、桌面与 390 px 截屏。
- [真实按压与布局记录](visual-check.json)无页面错误。有一条现有 `THREE.Clock` 弃用提醒。实际 RTX 4060 / WebGL2 的 [独立 32,768 面性能样例](gpu.json)，24 次纯控件操作新增 0 个按需渲染帧。不是大型生产模型或全部下游体验的性能保证，也不是手机真机兼容结论。
- 对照图取同一任务和尺寸：旧版是程序绘制的 SVG，新版是可互动的合成 WebGL 样件。不是同一网格的渲染精度对比。没有病例、账户、网络请求记录或实际订单。

独立设计意见见 PR 记录；审美和实际业务适用性仍由产品负责人确认。离线复看图即可，未部署新站点。
