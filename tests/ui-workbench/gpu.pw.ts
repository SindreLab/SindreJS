import { expect, test } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

test("real Scene3D: CSS interactions do not schedule demand frames, alternating frame samples", async ({
  page,
  browser,
}) => {
  test.setTimeout(65000);
  await page.goto(
    "/iframe.html?id=performance-workbench-canvas--demand-mode&viewMode=story",
  );
  const probe = page.locator("[data-gpu-probe]");
  await expect(probe).toHaveAttribute("data-renderer", /.+/, {
    timeout: 15000,
  });
  const play = page.getByRole("button", { name: "连续转动" }),
    toggle = page.getByRole("button", { name: "参照线" }),
    busy = page.getByRole("button", { name: "切换忙态" });
  await play.click();
  await expect
    .poll(async () => Number(await probe.getAttribute("data-triangles")))
    .toBeGreaterThan(30000);
  await play.click();
  await page.waitForFunction(
    () =>
      performance.now() -
        Number(
          document.querySelector<HTMLElement>("[data-gpu-probe]")?.dataset
            .lastFrame,
        ) >
      220,
  );
  await busy.evaluate((button) => {
    button.addEventListener("animationstart", (e) => {
      if (e.animationName !== "sindre-primary-actuation") return;
      button.dataset.traceStarts = String(Number(button.dataset.traceStarts ?? "0") + 1);
    });
  });
  const initial = Number(await probe.getAttribute("data-frames"));
  for (let i = 0; i < 12; i++) {
    await toggle.click();
    await busy.click({ delay: 75 });
  }
  // Give CSS transitions / the UI-only activity indicator more than one animation period.
  await page.waitForTimeout(900);
  const after = Number(await probe.getAttribute("data-frames"));
  expect(after - initial).toBe(0);
  await expect(busy).toHaveAttribute("data-trace-starts", "12");
  const idleExtra = after - initial;
  await play.click();
  const samples: {
    mode: string;
    count: number;
    p50ms: number;
    p95ms: number;
  }[] = [];
  for (const mode of [
    "rest",
    "interact",
    "interact",
    "rest",
    "rest",
    "interact",
  ]) {
    const result = await Promise.all([
      page.evaluate(async () => {
        const out = document.querySelector<HTMLElement>("[data-gpu-probe]")!;
        const d: number[] = [];
        let prev = +out.dataset.lastFrame!;
        await new Promise<void>((done) => {
          const start = performance.now();
          function poll() {
            const now = +out.dataset.lastFrame!;
            if (now > prev) {
              d.push(now - prev);
              prev = now;
            }
            if (performance.now() - start < 900) requestAnimationFrame(poll);
            else done();
          }
          requestAnimationFrame(poll);
        });
        d.sort((a, b) => a - b);
        const q = (p: number) =>
          Math.round((d[Math.floor((d.length - 1) * p)] ?? 0) * 100) / 100;
        return { count: d.length, p50ms: q(0.5), p95ms: q(0.95) };
      }),
      mode === "interact"
        ? (async () => {
            for (let i = 0; i < 7; i++) {
              await toggle.click();
              if (i % 3 === 0) await busy.click({ delay: 75 });
            }
          })()
        : Promise.resolve(),
    ]);
    expect(result[0].count).toBeGreaterThan(3);
    samples.push({ mode, ...result[0] });
  }
  await play.click();
  const report = {
    browser: browser.version(),
    renderer: await probe.getAttribute("data-renderer"),
    api: await probe.getAttribute("data-api"),
    triangles: Number(await probe.getAttribute("data-triangles")),
    cssOnly24ActionsExtraFrames: idleExtra,
    primaryTracesDuringDemandCheck: 12,
    samples,
    scope:
      "Synthetic 1920×1080 browser, 1x DPR, 840×420 scene; alternating observations, not a whole product or a 4090 FPS guarantee.",
  };
  const dir = resolve(".ui-artifacts/evidence");
  await mkdir(dir, { recursive: true });
  await writeFile(resolve(dir, "gpu.json"), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report));
});
