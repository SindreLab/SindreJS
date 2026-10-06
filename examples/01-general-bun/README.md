# 01 · 文件、JSON 与撤销历史

这个示例只使用 `sindrejs/general`，演示一段常见的本地配置流程：

1. 用 `save` 写入 JSON。
2. 用 `load` 自动解析 JSON。
3. 用 `to_slug` 生成可用于 URL 的标识。
4. 用 `create_history` 实现轻量撤销/重做。

```bash
bun install
bun run start
```

运行后会在项目目录生成 `.tmp/settings.json`，该文件已被 Git 忽略。
