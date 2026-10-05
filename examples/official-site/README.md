# SindreJS 官网示例

一个可本地运行的 Next.js 全栈示例。页面介绍 SindreJS 模块，在线演示通过 `get_http_client` 请求 `/api/inspect`；Route Handler 使用 `safe_parse_json` 解析 JSON，并由 `get_logger` 记录非敏感元数据。演示无需 API 密钥或外部服务。

## 运行

从仓库根目录先构建 SindreJS（需要 Bun）：

```sh
bun install
bun run build
cd examples/official-site
npm install
npm run dev
```

打开 <http://localhost:3000>。也可以在仓库根目录用 `npx tsc -p tsconfig.build.json` 构建库，然后运行示例。由于 `sindrejs` 使用本地 `file:../..` 依赖，每次改动库源码后都需要重新构建库并重启开发服务器。

## 目录

| 路径 | 用途 |
| --- | --- |
| `app/page.tsx` | 官网首屏、模块列表、页脚 |
| `app/components/playground.tsx` | 可交互的 API 演示 |
| `app/api/inspect/route.ts` | 服务端 JSON 解析接口 |
| `app/globals.css` | 布局、颜色与响应式样式 |

`POST /api/inspect` 接受 `{ "source": "{\"name\":\"SindreJS\"}" }`，成功返回 `success: true`、`data`、`meta`；输入不合法时返回 `success: false`、`error` 与 400/422 状态。输入限制为 20,000 个字符。示例接口不提供认证或持久化；如用于公开服务，请按实际部署环境配置访问控制和限流。
