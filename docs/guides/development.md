# 开发与验证

## 环境与安装

- Bun 1.4+：负责安装依赖、类型检查、测试和构建。
- Node.js 20+：仅用于 `bun run test:node` 的编译产物回归测试。
- 先在仓库根目录执行 `bun install`。官网是独立的 Next.js 应用，还需要在 `examples/official-site` 执行一次 `bun install`。

不要把所有可选生态依赖装进根包。只使用通用模块时，安装 `sindrejs` 即可；ONNX、MediaPipe、Three.js、LangChain 等适配器按对应文档单独安装。

## 根包检查

建议按下面的顺序执行，避免根包构建清理 `dist/` 时影响官网对本地包的解析：

```bash
bun run check
bun run check:isolated
bun test
bun run build
bun run test:node
```

- `check`：检查仓库源码的 TypeScript 类型。
- `check:isolated`：编译一个只导入 `sindrejs/general` 和 `sindrejs/utilsagent/sse` 的最小消费者，确认通用入口不会把 3D、ONNX、LangChain 或其他可选依赖带进类型解析。
- `test`：运行 Bun 下的模块和适配器行为测试。
- `build`：生成 `dist/`，也是官网本地 workspace 依赖使用的构建产物。
- `test:node`：先构建，再用 Node.js 加载 `dist/`，验证核心 API、3D 场景和 UI 服务端渲染。

浏览器构建工具中应优先导入明确的子路径，确认文件系统分支不会在浏览器执行，且未使用的 AI/3D 依赖没有进入 bundle。ONNX Web、ONNX Node、MediaPipe、TF.js 和 Three.js 仍需要分别用真实的小模型或小场景做集成验证；没有模型的测试不能声称推理结果正确。

## 官网开发

官网目录是 `examples/official-site`，使用 Bun + React + Next.js。根包构建完成后：

```bash
cd examples/official-site
bun install
bun run check
bun run dev -- --port 5000
```

打开 `http://localhost:5000/`；后台入口是 `/admin/login`，本地默认账号为 `admin`，密码为 `sindrejs-dev`。生产环境必须设置 `SINDREJS_ADMIN_PASSWORD` 和 `SINDREJS_ADMIN_SECRET`，可选设置 `SINDREJS_DATA_DIR`、`SINDREJS_TRUST_PROXY`。后台数据默认保存在 `.data/`，备份通过设置页导出，不要把真实数据提交到 Git。

官网生产构建也要顺序执行：

```bash
bun run build
bun run start
```

## 发布前检查

1. 更新根 `package.json` 的版本和对应变更说明。
2. 运行上面的根包检查，并确认官网 `bun run check`、`bun run build` 通过。
3. 查看包内容：`npm pack --dry-run`；确认没有测试、官网源码、密钥或本地数据。
4. 发布时使用 `npm publish`，并确认 npm 的 `latest` 版本和安装结果：`npm view sindrejs version`、`npm install sindrejs@latest`。
5. 发布令牌只通过 npm 登录或环境变量提供，任务结束后撤销临时令牌；不要把令牌写进 shell 历史、文档或仓库。

提交时文档和代码一起更新。新增公共 API 要同时补类型、测试、模块文档和至少一个最小示例；依赖只放在实际模块中。
