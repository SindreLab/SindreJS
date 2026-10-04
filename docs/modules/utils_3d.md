# `src/utils_3d`

基于 Three.js 封装常用流程：GLB/GLTF、PLY、STL、OBJ 加载、自动居中及相机适配、屏幕射线拾取、对象与材质/贴图资源释放。实现放在 `algorithms.ts`，`index.ts` 统一导出。新增命名：`get_gltf/get_ply/get_stl/get_obj`、`set_camera_to_object`、`get_picked_object`、`dispose_object`。旧名称暂作兼容别名。依赖 `three` 由使用者安装。

React 应用可以按需安装 `react@19`、`three`、`@react-three/fiber@9`、`@react-three/drei@10`，从 `sindrejs/utils_3d/react` 导入 `Scene3D`、`Model3D` 和 `preload_model`。该入口还导出 Canvas、OrbitControls、Grid、Center、Bounds、Environment、Html、相机 Gizmo 和 R3F hooks，便于组合自定义场景；hooks 只能在 Canvas 内调用。模型组件支持 `.glb/.gltf`，PLY/STL/OBJ 继续由 `sindrejs/utils_3d` 或通用 `load` 处理。

```tsx
import { Scene3D, Model3D, preload_model } from "sindrejs/utils_3d/react";

function Viewer() {
  return <>
    <button onMouseEnter={() => preload_model("/models/example.glb")}>预加载模型</button>
    <Scene3D className="h-96 w-full" grid fallback={<p>无法显示 3D 场景</p>}>
      <Model3D src="/models/example.glb" center />
    </Scene3D>
  </>;
}
```

## 注意

- `get_gltf` 返回 glTF 场景及调用者可访问的原始结果；PLY/STL 返回 `BufferGeometry`，OBJ 返回 `Object3D`。`general.load/save` 按扩展名调用这些算法及相应导出器。
- 把“移出场景”和“释放 GPU 资源”分开；共享材质/纹理不能盲目销毁。
- 转换点或射线前更新世界矩阵，屏幕坐标需提供视口尺寸与 DOM 元素实际矩形。
- Studio 当前 3D 主引擎含 SculptGL；首版不迁移 SculptGL 内部状态或复制整个引擎。GLB 与其他网格格式的转换需逐格式验证。
- React 组件需要客户端 WebGL 与一个有明确高度的容器。GLTF 路径和资源由宿主部署；加载时由组件内 Suspense 暂时保持空场景，应用可自行包裹错误边界。`Clone` 让同一缓存模型可在多个位置使用，勿对缓存对象直接执行 `dispose_object`。
