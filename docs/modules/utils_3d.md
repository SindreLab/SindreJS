# `src/utils_3d`

基于 Three.js 封装常用流程：GLB/GLTF、PLY、STL、OBJ 加载、自动居中及相机适配、屏幕射线拾取、对象与材质/贴图资源释放。实现放在 `algorithms.ts`，`index.ts` 统一导出。公开命名：`get_gltf/get_ply/get_stl/get_obj`、`set_camera_to_object`、`get_picked_object`、`dispose_object`。依赖 `three` 由使用者安装。

React 应用可以按需安装 `react@19`、`three`、`@react-three/fiber@9`、`@react-three/drei@10`，从 `sindrejs/utils_3d/react` 导入 `Scene3D`、`Model3D` 和 `preload_model`。该入口还导出 Canvas、OrbitControls、Grid、Center、Bounds、Environment、Html、相机 Gizmo 和 R3F hooks，便于组合自定义场景；hooks 只能在 Canvas 内调用。模型组件支持 `.glb/.gltf`，PLY/STL/OBJ 继续由 `sindrejs/utils_3d` 或通用 `load` 处理。

## 样条与网格表面路径

样条采样、插点和表面最短路径由纯算法实现，不引用 Studio 的编辑器引擎。`get_catmull_rom_points` 接收局部坐标和正整数采样段数；`get_curve_insert_index` 的投影回调负责把局部点转换为屏幕点，命中失败返回 `-1`。

```ts
import { get_catmull_rom_points, get_curve_insert_index,
  get_path_cache, get_surface_path } from "sindrejs/utils_3d";

const controls: [number, number, number][] = [[0, 0, 0], [1, 0, 0], [1, 1, 0]];
const samples = get_catmull_rom_points(controls, 128, false);
const insertAt = get_curve_insert_index(mouseX, mouseY, controls.length, samples,
  (point) => project_to_screen(point));

let cache = get_path_cache();
const mesh = {
  verts: new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0]),
  faces: new Uint32Array([0, 1, 2, 0xffffffff]),
  nbVerts: 3, nbFaces: 1,
};
const path = get_surface_path(controls, false, cache, () => mesh);
// 修改 mesh 的原始 typed array 内容后：cache = get_path_cache();
```

`faces` 每面固定四个索引；三角面用 `0xffffffff` 填充第四位，四边面只沿真实边寻路。`verts` 为连续的局部坐标 `x,y,z`。缓存按数组引用复用网格拓扑；若**原地修改**网格数组，必须建立新的缓存对象，否则可能得到旧路径。控制点坐标变化会刷新相应路径段。`get_surface_path` 在未提供网格或不可达时回退为折线；最近顶点路径沿边连接，不是穿过三角形内部的测地线。样条插点的投影函数应返回 CSS 像素坐标或 `null`，与鼠标位置使用同一坐标系。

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
