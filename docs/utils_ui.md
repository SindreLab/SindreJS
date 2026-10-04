# `src/utils_ui`

可选 React 入口 `react.tsx`。首版提供可访问的异步状态组件与通知容器的基础接口；Studio 可以传入自有主题与文案。以后视实际复用情况考虑对话框、文件选择和图像/模型查看器。

## 注意

- 不读取 Studio 路由、令牌或全局单例状态。
- SSR 中不要在模块顶层访问 `window`、`document` 或 Canvas；交互事件由组件处理。
- 组件提供标签、角色与键盘行为，CSS 不污染宿主全局样式。
- React 是 peer dependency；不应让只导入 `general` 的项目加载 React。
