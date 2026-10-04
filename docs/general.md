# `src/general`

## 放什么

`index.ts`：Result、重试/取消、安全 JSON、基于 `fetch` 的 HTTP、SSE 帧解析、`loadText`/`loadJSON`/`saveText`/`saveJSON`。`node.ts`：Node 文件存储适配器。`bun.ts`：Bun 文件存储适配器。

`load/save` 的第一个参数是路径或键，必须显式提供 `store`；读/写 URL 应使用 HTTP API。`TextStore` 接口使浏览器本地存储、测试内存存储等可后续接入。保存 JSON 只接收可序列化数据；读取 JSON 使用解析和异常信息，不吞错。

## 注意

- HTTP 不自动重试 POST 等非幂等请求；调用者决定是否重试。鉴权头只由应用按可信目标注入，不在库内读取本地令牌。
- SSE 必须支持 UTF-8 分片、CRLF、多个 `data:` 行、空行完成帧、尾包与取消；不能把每个网络分块当成一条消息。
- 写文件的原子替换、目录创建与权限策略不要靠假定所有平台相同。首版 `saveText` 为普通覆盖写入，原子保存另行设计。
- 不将 `Bun.*` 放入通用入口。
