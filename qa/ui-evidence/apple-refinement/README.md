# 曲面工作台 · 表面与控件对照

[1920×1080 新旧对照](compare-1920x1080.png) · [新版完整原图](after-1920x1080.png) · [上版完整原图](before-1920x1080.png) · [按住／焦点 1×](control-states-1x.png) · [灰阶对照](compare-gray-1920x1080.png) · [390×844 触屏模拟](after-touch-390x844.png)

旧版 `0335a81`，新版代码 `d89855c02d9d4fdbe7d34b74b8667186cde0e10b`。同一 Windows Edge 159、1920×1080、DPR 1；同一个 10,976 三角面的合成样件，机位 `[8, 6.7, 11]`、视口 `(222,98) 1438×954`、截面 24 完全相同。对照图用于看整体，完整原图可看细节。没有真实病例、实际订单或账号。触屏图是桌面浏览器模拟，不是手机真机。

## 这轮为什么这样改

- **让视线先到模型。** [Apple 的工具栏规范](https://developer.apple.com/design/human-interface-guidelines/toolbars)和[Final Cut Pro 实际工作区](https://support.apple.com/en-az/guide/final-cut-pro/ver92bd100a/12.4/mac/26.6)提供了分组和操作位置的参考。这里把实体 / 轮廓收进同一个画布上方轨道，复位放在旁边，右上角只突出保存；图标统一为 16×16、1.7px 描边。[按钮规范](https://developer.apple.com/design/human-interface-guidelines/buttons)用于核查独立的按压反馈：正常有薄底沿，鼠标按住下沉约 1px、收掉底沿并显出内阴影；键盘 Tab 的焦点圈不是按压反馈。按压 100ms、普通过渡 180ms。
- **不靠玻璃或颜色分区。** 参照 [Apple 的材质说明](https://developer.apple.com/design/human-interface-guidelines/materials)，不透明的工具带、属性区和画布靠三档中性色与细分隔区分；灰阶对照仍能识别。参照 [Logic Pro 的实际控制栏](https://support.apple.com/en-ke/guide/logicpro/lgcpe9cc403a/10.7/mac/11.0)，截面号、位置、间距按用途分组并右对齐。
- **只调样件上已经存在的一盏灯。** 固定两个截图区域内，顶面／近侧面像素亮度中值之差由 9.7 到 17.3（0–255 sRGB luma；对照为仅控件精修的 `a38caa5` 与最终版，不是模型质量指标）。仅改样件灯光的方向、强度和色温，不改几何、机位、光源数量、公共 Scene3D 或下游产品。

## 技术验收与视觉复看

- 最终 `d89855c` 的静态 Storybook、示例严格 TypeScript 及 Edge 11/11 通过。包含真实指针按住、键盘/减弱动效、窄屏、三种对话框宿主及产品消费约定。控件代码 `a38caa5` 的普通/隔离 TypeScript 和 Vite tarball 消费构建也通过；最终灯光变化只在示例。不新增依赖、不改运行时公共 API。浏览器低级数据见 [布局与控件](browser-metrics.json)。
- [独立 GPU 样例](gpu.json)为 RTX 4060 / WebGL 2 / 32,768 三角面，24 次外部控件操作新增 **0** 个按需渲染帧；交替帧采样 P95 17.1–17.6ms。仅说明此样例的控件不会驱动画布，不推断整套 Studio、DentalCloud 或大型病例的表现。保留一条既有的 `THREE.Clock` 弃用提醒，未见应用错误。
- 独立复看确认灰阶分层、分段选中与键盘焦点分明、数字对齐、原尺寸按住可辨；灯光改变未洗白顶面或遮住蓝色截面。**可以给维护者审美确认，不等于维护者已签收。** [上一轮大布局重构](../revision/README.md)作为历史对照。
