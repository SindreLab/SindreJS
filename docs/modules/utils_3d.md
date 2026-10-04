# `src/utils_3d`

基于 Three.js 封装常用流程：GLB/GLTF、PLY、STL、OBJ 加载、自动居中及相机适配、屏幕射线拾取、对象与材质/贴图资源释放。实现放在 `algorithms.ts`，`index.ts` 统一导出。新增命名：`get_gltf/get_ply/get_stl/get_obj`、`set_camera_to_object`、`get_picked_object`、`dispose_object`。旧名称暂作兼容别名。依赖 `three` 由使用者安装。

## 注意

- `get_gltf` 返回 glTF 场景及调用者可访问的原始结果；PLY/STL 返回 `BufferGeometry`，OBJ 返回 `Object3D`。`general.load/save` 按扩展名调用这些算法及相应导出器。
- 把“移出场景”和“释放 GPU 资源”分开；共享材质/纹理不能盲目销毁。
- 转换点或射线前更新世界矩阵，屏幕坐标需提供视口尺寸与 DOM 元素实际矩形。
- Studio 当前 3D 主引擎含 SculptGL；首版不迁移 SculptGL 内部状态或复制整个引擎。GLB 与其他网格格式的转换需逐格式验证。
