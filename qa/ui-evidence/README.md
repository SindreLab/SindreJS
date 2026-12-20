# 共享工作台控件：验收证据

**独立技术/视觉评审：89 / 100，超过 85 分门槛。产品负责人审美签收：待确认。** 结论适用于本 PR 的共享动作、弹窗及其工作台消费样例，不代表 OralCloud、SindreStudio 或整套 SindreJS 的所有界面已经验收。

证据来源：[精确源码 cb37ff6b](https://github.com/SindreYang/SindreJS/commit/cb37ff6bf8a6bb48bc3296e02eb5f9ecb3998cf5)，2026-12-20，Windows / Microsoft Edge 159.0.4402.55，桌面 1920×1080，DPR 1，静态 Storybook 11.0.7。没有上传病例、日志、trace、账户信息；截图仅有程序生成示例。

## 先看图

![合成曲面检查工作台，1920×1080](01-workspace-1920x1080.png)

| 实际状态 | 原始截图 |
| --- | --- |
| 同一套控件在浅/深两个宿主、默认/禁用/加载 | [查看](02-states-default-disabled-loading.png) |
| 键盘焦点 / 指针悬停 / 鼠标按住 | [焦点](03-keyboard-focus.png) · [悬停](04-pointer-hover.png) · [按住未松开](05-pointer-held.png) |
| 选择态 / 小桌面 / 窄屏 | [选中](06-selected.png) · [1536×864](07-workspace-1536.png) · [390×844](07-workspace-390.png) |
| 真实 WebGL 场景 / 消费方错误恢复 | [32,768 面探针](08-scene3d.png) · [失败重试](09-consumer-retry.png) |

## 复核而非自评

| 项目 | 得分 / 满分 |
| --- | --- |
| 整体视觉 | 18 / 20 |
| 表面材质与层次 | 17 / 20 |
| 按压与交互 | 14 / 15 |
| 视觉一致性 | 14 / 15 |
| 布局利用率 | 9 / 10 |
| 动效 | 9 / 10 |
| 易用性 | 4 / 5 |
| 渲染性能 | 4 / 5 |

第一轮在真实浏览器中发现：截面滑块没有可访问名称；加载时操作文案消失；归档取消后紧接着打开密码输入，有时被前一个原生 dialog 的延迟 close 事件误关。修复后复测。最终独立快切复核：原生 8/8、不完整宿主 6/6、完整 Radix 6/6；两种宿主 Tab/Enter/选中和样式隔离亦已实测。

## 构建与性能

- TypeScript 常规与隔离入口检查通过；Bun 原有回归 **77/77**、Node 对发行构建回归 **43/43**，两者有重叠，不相加。Playwright **11/11**，包括三种宿主、密码输入、程序关闭竞争、reduced motion、按住截图、双主题与 WebGL。独立消费者解包真实 tarball，从公开入口执行 Vite 生产构建，并检查 CSS 没被摇掉。
- [WebGL 原始结果](gpu.json)：Edge 上 ANGLE/D3D11 报告 **RTX 4060**，真实 `sindre/3d/react → Scene3D`、32,768 三角面、840×420 渲染窗口。24 次只影响侧边 UI 的操作新增 **0** 个按需渲染帧。持续转动时按静/动交替采 6 段，每段 55 帧；静止操作区 P95 **16.8 / 17.0 / 16.9 ms**，操作区交互 P95 **17.2 / 16.9 / 17.1 ms**。独立复点 6 次计数也保持 3→3。
- 深色是实际消费宿主的 token 示例，不是宣称全工作台已经提供深色主题。该 3D story 有一个 `THREE.Clock deprecated` 兼容提示；本次不改 Three.js/R3F。上述帧间隔不代表整套牙科应用、大病例、4090 或其他平台的 FPS。没有替代人审或发布。
- [复现命令、Story ID、消费契约](../../docs/guides/ui-acceptance.md) · [项目级准入规则](../../AGENTS.md)
