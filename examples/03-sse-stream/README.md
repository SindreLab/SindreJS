# 03 · SSE 流式响应

这个示例不需要 LangChain 或模型服务，使用一个假的 Agent 事件流展示完整链路：

- 服务端用 `sindrejs/utilsagent/sse` 把异步事件转换成标准 SSE `Response`。
- 浏览器端用 `sindrejs/general` 的 `read_sse_stream` 逐条读取事件。
- `AbortController` 可以随时取消读取。

```bash
bun install
bun run start
```

打开 `http://localhost:4183`，点击“开始流式响应”。实际接入模型时，只需要把服务端的 `fake_events()` 换成自己的异步 Agent 流。
