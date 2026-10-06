import { get_agent_sse, type SseAgentEvent } from "sindrejs/utilsagent/sse";

async function* fake_events(): AsyncGenerator<SseAgentEvent> {
  for (const text of ["你好，", "这是一个", "SindreJS SSE 示例。"]) {
    await Bun.sleep(250);
    yield { type: "text", text };
  }
  yield { type: "done", message: { content: "你好，这是一个 SindreJS SSE 示例。" }, messages: [] };
}

const html = `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>SindreJS SSE</title></head>
<body style="font:16px system-ui,sans-serif;max-width:680px;margin:48px auto;padding:0 20px">
<h1>SSE 流式响应</h1><button id="start">开始流式响应</button><button id="stop" disabled>停止</button>
<pre id="output" style="white-space:pre-wrap;background:#f3f5f8;padding:20px;border-radius:10px"></pre>
<script type="module">
  import { read_sse_stream } from "https://esm.sh/sindrejs@0.1.1/general";
  let controller;
  const output = document.querySelector("#output");
  document.querySelector("#start").onclick = async () => {
    controller = new AbortController();
    document.querySelector("#stop").disabled = false;
    output.textContent = "";
    try {
      const response = await fetch("/api/stream", { signal: controller.signal });
      for await (const event of read_sse_stream(response, { signal: controller.signal })) {
        if (event.type === "text") output.textContent += event.text;
      }
    } catch (error) { if (!controller.signal.aborted) output.textContent += "\\n\n请求失败：" + error; }
    document.querySelector("#stop").disabled = true;
  };
  document.querySelector("#stop").onclick = () => controller?.abort();
</script></body></html>`;

Bun.serve({
  port: 4183,
  fetch(request) {
    const path = new URL(request.url).pathname;
    if (path === "/") return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
    if (path === "/api/stream") return get_agent_sse(fake_events(), request.signal);
    return new Response("Not found", { status: 404 });
  },
});

console.log("SSE example: http://localhost:4183");
