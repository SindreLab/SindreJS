# `sindrejs/general`

只用一个入口导入，不再有 `/node` 或 `/bun` 子入口。Node/Bun 的本地路径在调用时动态使用文件系统；浏览器使用 `File`、`Blob`、`Response`、HTTP(S) URL 或 File System Access 文件句柄。

## 自动读写

```ts
import { load, save, success, error } from "sindrejs/general";

const settings = await load<{ theme: string }>("settings.json");
await save("settings.json", { theme: "dark" });
await save("notes.md", "Hello");
const image = await load<Uint8Array>("photo.png");
await save("copy.png", image);

const result = success(settings); // { success: true, value: settings }
const failed = error(new Error("failed")); // { success: false, error }
```

`.json` 或 JSON MIME 自动解析/序列化；常见文本扩展名和 `text/*` 自动读取为字符串；其他类型返回 `Uint8Array`。`save()` 接受文本、JSON 可序列化值、`Uint8Array`、`ArrayBuffer` 或 `Blob`。Node/Bun 的保存会创建父目录。浏览器字符串路径用于网络读取，本地保存需传入 `FileSystemFileHandle`，并由应用触发浏览器选文件对话框。`load()` 还接受 `Response` 和 `File`。不通过扩展名猜测 CSV、YAML 等内部结构，只返回原文本。

`Result` 的辅助函数现在是 `success(value)` 和 `error(reason)`；判别字段为 `result.success`。`safeParseJSON()` 也返回这种结构。旧 `ok/err`、`loadText/loadJSON/saveText/saveJSON` 和显式文件适配器已移除。

## 下载与上传

```ts
import { downloadFile, downloadFiles, uploadFile, zipFolder, uploadZip, save } from "sindrejs/general";

const file = await downloadFile("https://example.com/report.pdf");
await save(`/tmp/${file.name}`, file.data); // Node/Bun
const many = await downloadFiles(urls, { concurrency: 3, signal });
await uploadFile("https://example.com/upload", fileInput.files![0]);
const archive = await zipFolder("./assets"); // Node/Bun 目录，或浏览器 File[]
await uploadZip("https://example.com/upload", "./assets", { filename: "assets.zip" });
```

`downloadFile()` 返回 `{ name, data, contentType }`，不会自动覆盖磁盘文件；`downloadFiles()` 按输入顺序返回，默认最多三个并发。`uploadFile()` 使用 `multipart/form-data`，可传 `File`、`Blob`、字节或本地路径，并接受 `fieldName`、`filename`、`fields`、`headers`、`signal` 和自定义 `fetch`。本地路径按原始字节上传。不要自己设置 multipart 的 `Content-Type` 边界。`uploadZip()` 可直接上传现成 `.zip` 文件、`Blob`，或先压缩目录、`File[]` 再上传；服务器必须提供相应上传端点。`zipFolder()` 保留相对路径、跳过符号链接。压缩包与下载内容当前都在内存中，大文件应改用流式方案。

## 加解密

```ts
import { encrypt, decrypt, save, load } from "sindrejs/general";

await save("secret.enc", await encrypt("秘密", password));
const plain = new TextDecoder().decode(await decrypt(await load<Uint8Array>("secret.enc"), password));
```

使用 Web Crypto 的 PBKDF2-SHA-256（210000 次）从密码派生 AES-256-GCM 密钥，每次随机生成 16 字节 salt 和 12 字节 IV。文件头为 `SJS1`，随后是 salt、IV、密文与认证标签。密码错误或数据损坏会抛错；解密返回 `Uint8Array`。应用自行保管密码。浏览器 Web Crypto 需要安全上下文。

## 其他功能

`sleep()`、`retry()` 支持 `AbortSignal`；`createHttpClient()` 提供 `request/get/post` 与 `HttpError`；`SSEDecoder` 和 `readSSEStream()` 处理流式 UTF-8、CRLF、多行 `data:` 和取消。HTTP 不自动重试非幂等请求。URL 上传下载受服务端鉴权与浏览器 CORS 配置约束。
