import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { MarkdownView, EmptyState } from "../src/utils_ui/markdown.tsx";
import * as vision from "../src/ai/mediapipe.ts";
import * as audio from "../src/ai/mediapipe_audio.ts";
import * as text from "../src/ai/mediapipe_text.ts";
import * as genai from "../src/ai/mediapipe_genai.ts";

test("Markdown renders GFM and code while escaping raw HTML", () => {
  const html = renderToStaticMarkup(<MarkdownView source={'| 项目 | 值 |\n| --- | --- |\n| A | 1 |\n\n```ts\nconst a = 1\n```\n\n<script>alert(1)</script>'} />);
  expect(html).toContain("<table>");
  expect(html).toContain("const a = 1");
  expect(html).toContain("复制代码");
  expect(html).not.toContain("<script>");
  expect(renderToStaticMarkup(<EmptyState title="暂无数据" />)).toContain("暂无数据");
});

test("all JS MediaPipe task classes have creators", () => {
  expect(vision.visionTaskKinds).toHaveLength(12);
  for (const kind of vision.visionTaskKinds) {
    const creator = `create${kind[0]!.toUpperCase()}${kind.slice(1)}` as keyof typeof vision;
    expect(typeof vision[creator]).toBe("function");
  }
  expect(typeof audio.createAudioClassifier).toBe("function");
  for (const kind of text.textTaskKinds) {
    const creator = `create${kind[0]!.toUpperCase()}${kind.slice(1)}` as keyof typeof text;
    expect(typeof text[creator]).toBe("function");
  }
  expect(typeof genai.createLlmInference).toBe("function");
});
