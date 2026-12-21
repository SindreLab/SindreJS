import { expect, test, type Page } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
const dir = resolve(".ui-artifacts/evidence");
const story = (id: string) => "/iframe.html?id=" + id + "&viewMode=story";
const issueLog = new WeakMap<Page, string[]>();
async function visit(page: Page, id: string, name: string) {
  const errors: string[] = [];
  issueLog.set(page, errors);
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(story(id));
  await expect(page.getByRole("heading", { name, exact: true })).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}
async function snap(page: Page, name: string) {
  await mkdir(dir, { recursive: true });
  await page.screenshot({ path: resolve(dir, name + ".png") });
}
test.afterEach(async ({ page }) => {
  expect(issueLog.get(page) ?? []).toEqual([]);
});
test("real workspace: modes, camera content, layers, range, save/re-entry and modal focus", async ({
  page,
}) => {
  await visit(page, "workbench-contour-review--workspace", "曲面检查");
  const viewport = page.getByRole("region", { name: "模型视图" });
  const canvas = viewport.locator("canvas");
  await expect(canvas).toHaveAttribute("data-review-camera", /\d+\.\d+/);
  const initialCamera = await canvas.getAttribute("data-review-camera");
  await snap(page, "01-workspace-1920x1080");
  const rect = await canvas.boundingBox();
  if (!rect || !initialCamera) throw Error("No working 3D viewport");
  await page.mouse.move(rect.x + rect.width * 0.54, rect.y + rect.height * 0.53);
  await page.mouse.down();
  await page.mouse.move(rect.x + rect.width * 0.64, rect.y + rect.height * 0.49, { steps: 8 });
  await page.mouse.up();
  await expect.poll(() => canvas.getAttribute("data-review-camera")).not.toBe(initialCamera);
  await page.getByRole("button", { name: "复位视图" }).click();
  await expect(canvas).toHaveAttribute("data-review-camera", initialCamera);
  const viewModes = page.getByRole("group", { name: "视图模式" });
  const solid = viewModes.getByRole("button", { name: "实体", exact: true });
  const mode = viewModes.getByRole("button", { name: "轮廓", exact: true });
  await expect(solid).toHaveAttribute("aria-pressed", "true");
  const solidBox = await solid.boundingBox();
  const outlineBox = await mode.boundingBox();
  if (!solidBox || !outlineBox) throw Error("View mode controls unavailable");
  expect(solidBox.width).toBeCloseTo(outlineBox.width, 0);
  expect(solidBox.height).toBeCloseTo(outlineBox.height, 0);
  await mode.click();
  await expect(mode).toHaveAttribute("aria-pressed", "true");
  await expect(solid).toHaveAttribute("aria-pressed", "false");
  const slider = page.getByRole("slider", { name: "截面位置" });
  await slider.focus();
  await slider.press("ArrowRight");
  await expect(slider).toHaveValue("25");
  const lines = page.getByRole("checkbox", { name: "等高线" });
  await expect(viewport.getByText("截面 25", { exact: true })).toBeVisible();
  await lines.uncheck();
  await expect(lines).not.toBeChecked();
  await expect(viewport.getByText("截面 25", { exact: true })).not.toBeVisible();
  await lines.check();
  const save = page.getByRole("button", { name: "保存检查" });
  await save.click();
  await expect(page.getByRole("status")).toHaveText("检查已保存在本次会话中");
  await page.reload();
  await expect(slider).toHaveValue("25");
  await expect(mode).toHaveAttribute("aria-pressed", "true");
  await expect(lines).toBeChecked();
  await expect(page.getByRole("status")).toHaveText("检查已保存在本次会话中");
  const help = page.getByRole("button", { name: "查看快捷说明" });
  await help.click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(help).toBeFocused();
});
test("button physics, keyboard, selected, disabled and loading use a real browser press", async ({
  page,
}) => {
  await visit(page, "controls-actions--states", "操作控件");
  const button = page.getByRole("button", { name: "确认检查" }),
    toggle = page.getByRole("button", { name: "参考线" });
  await snap(page, "02-states-default-disabled-loading");
  await page.keyboard.press("Tab");
  await expect(button).toBeFocused();
  await expect(button).toHaveCSS("outline-style", "solid");
  await snap(page, "03-keyboard-focus");
  await button.press("Enter");
  await expect(page.getByRole("status")).toHaveText("已执行 1 次");
  await button.press("Space");
  await expect(page.getByRole("status")).toHaveText("已执行 2 次");
  const normal = await button.evaluate(
    (e) => getComputedStyle(e).backgroundColor,
  );
  await button.hover();
  await expect
    .poll(() => button.evaluate((e) => getComputedStyle(e).backgroundColor))
    .not.toBe(normal);
  await snap(page, "04-pointer-hover");
  const hoverShadow = await button.evaluate((e) => getComputedStyle(e).boxShadow);
  await page.mouse.down();
  try {
    await expect
      .poll(() =>
        button.evaluate(
          (e) => new DOMMatrix(getComputedStyle(e).transform).m42,
        ),
      )
      .toBeCloseTo(1, 1);
    const heldShadow = await button.evaluate((e) => getComputedStyle(e).boxShadow);
    expect(heldShadow).toContain("inset");
    expect(heldShadow).not.toBe(hoverShadow);
    expect(
      await button.evaluate((e) => getComputedStyle(e).transitionDuration),
    ).toBe("0.1s");
    await snap(page, "05-pointer-held");
  } finally {
    await page.mouse.up();
  }
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await snap(page, "06-selected");
  for (const name of ["无法提交", "生成预览"]) {
    const target = page.getByRole("button", { name });
    await expect(target).toBeDisabled();
    const box = await target.boundingBox();
    if (!box) throw Error("missing box");
    await page.mouse.click(box.x + 4, box.y + 4);
  }
  await expect(page.getByRole("status")).toHaveText("已执行 3 次");
  await expect(page.getByRole("button", { name: "生成预览" })).toHaveAttribute(
    "aria-busy",
    "true",
  );
});
test("primary contact trace is one short press signal, never a focus or hover glow", async ({ page }) => {
  await visit(page, "controls-actions--states", "操作控件");
  const primary = page.getByRole("button", { name: "确认检查" });
  const state = () => primary.locator("[data-sindre-action-label]").evaluate((el) => {
    const effect = getComputedStyle(el, "::after");
    return { name: effect.animationName, opacity: Number(effect.opacity), duration: effect.animationDuration };
  });
  await primary.evaluate((el) => {
    el.addEventListener("animationstart", (e) => {
      if (e.animationName !== "sindre-primary-actuation") return;
      el.dataset.traceStarts = String(Number(el.dataset.traceStarts ?? "0") + 1);
    });
  });
  await page.keyboard.press("Tab");
  await expect(primary).toBeFocused();
  expect(await state()).toMatchObject({ name: "none", opacity: 0 });
  // Space holds the real button down; its action still runs only once on release.
  await page.keyboard.down("Space");
  try {
    await expect(primary).toHaveAttribute("data-trace-starts", "1");
    expect(await state()).toMatchObject({ name: "sindre-primary-actuation", duration: "0.12s" });
    await expect.poll(async () => (await state()).opacity).toBe(0);
    await expect(primary).toHaveAttribute("data-trace-starts", "1");
  } finally {
    await page.keyboard.up("Space");
  }
  await expect(page.getByRole("status")).toHaveText("已执行 1 次");
  await primary.hover();
  expect(await state()).toMatchObject({ name: "none", opacity: 0 });
  // A second press restarts the trace, not a loop while held.
  await page.mouse.down();
  try {
    await expect(primary).toHaveAttribute("data-trace-starts", "2");
    await expect.poll(async () => (await state()).opacity).toBe(0);
    await expect(primary).toHaveAttribute("data-trace-starts", "2");
  } finally {
    await page.mouse.up();
  }
  await expect(page.getByRole("status")).toHaveText("已执行 2 次");
  for (const name of ["参考线", "无法提交", "生成预览"]) {
    const target = page.getByRole("button", { name });
    const box = await target.boundingBox();
    if (!box) throw Error("Expected visible state control");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    try {
      expect(await target.locator("[data-sindre-action-label]").evaluate(
        (el) => getComputedStyle(el, "::after").animationName,
      )).toBe("none");
    } finally {
      await page.mouse.up();
    }
  }
  await expect(page.getByRole("status")).toHaveText("已执行 2 次");
});
test("primary contact trace responds to touch and commits once", async ({ browser }) => {
  const context = await browser.newContext({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  try {
    const page = await context.newPage();
    const base = process.env.SINDRE_UI_URL ?? "http://127.0.0.1:6128";
    await page.goto(new URL(story("workbench-contour-review--workspace"), base).href);
    const save = page.getByRole("button", { name: "保存检查" });
    await expect(save).toBeVisible();
    const rect = await save.boundingBox();
    if (!rect) throw Error("Expected visible touch action");
    const client = await context.newCDPSession(page);
    const touchPoint = { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
    const getSignal = () => save.locator("[data-sindre-action-label]").evaluate(
      (el) => getComputedStyle(el, "::after").animationName,
    );
    await save.evaluate((el) => {
      el.addEventListener("click", () => { el.dataset.touchActions = String(Number(el.dataset.touchActions ?? "0") + 1); });
    });
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touchPoint] });
    await expect.poll(getSignal).toBe("sindre-primary-actuation");
    await client.send("Input.dispatchTouchEvent", { type: "touchCancel", touchPoints: [] });
    await expect.poll(getSignal).toBe("none");
    await expect(page.getByRole("status")).toHaveText("未保存");
    await client.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [touchPoint] });
    try {
      await expect.poll(getSignal).toBe("sindre-primary-actuation");
    } finally {
      await client.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
    }
    await expect(page.getByRole("status")).toHaveText("检查已保存在本次会话中");
    await expect(save).toHaveAttribute("data-touch-actions", "1");
    await expect.poll(getSignal).toBe("none");
  } finally {
    await context.close();
  }
});
test("reduced motion keeps focus/selection but runs neither spinner nor press movement", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await visit(page, "controls-actions--states", "操作控件");
  const target = page.getByRole("button", { name: "确认检查" });
  await target.hover();
  await page.mouse.down();
  try {
    await expect(target).toHaveCSS("transform", "none");
    await expect(target).toHaveCSS("transition-duration", "0s");
    expect(await target.locator("[data-sindre-action-label]").evaluate(
      (el) => getComputedStyle(el, "::after").animationName,
    )).toBe("none");
    await expect(page.locator("[data-sindre-action-spinner]")).toHaveCSS(
      "animation-name",
      "none",
    );
  } finally {
    await page.mouse.up();
  }
  await page.emulateMedia({ reducedMotion: "no-preference", forcedColors: "active" });
  await target.hover();
  await page.mouse.down();
  try {
    expect(await target.locator("[data-sindre-action-label]").evaluate(
      (el) => getComputedStyle(el, "::after").animationName,
    )).toBe("none");
  } finally {
    await page.mouse.up();
  }
});
for (const [w, h] of [
  [1536, 864],
  [390, 844],
] as const)
  test("layout keeps controls reachable at " + w, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await visit(page, "workbench-contour-review--workspace", "曲面检查");
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
    const save = page.getByRole("button", { name: "保存检查" }),
      a = await save.boundingBox();
    expect(a?.width).toBeGreaterThan(35);
    await expect(page.locator(".sw-viewport canvas")).toHaveAttribute("data-review-camera", /\d+\.\d+/);
    await snap(page, "07-workspace-" + w);
    const cb = page.getByRole("checkbox", { name: "模型表面" });
    await cb.uncheck();
    await expect(cb).not.toBeChecked();
  });
for (const id of ["consumer-contract", "partial-host", "complete-host"])
  test(
    "consumer " +
      id +
      ": hold, retry, owner close, restore focus, form & intent",
    async ({ page }) => {
      await visit(page, "controls-actions--" + id, "消费方契约");
      const launch = page.getByRole("button", { name: "提交样例" });
      await launch.click();
      let dialog = page.getByRole("dialog");
      await expect(dialog).toBeVisible();
      const submit = dialog.getByRole("button", { name: "提交", exact: true });
      await submit.click();
      await expect(submit).toBeDisabled();
      await page.keyboard.press("Escape");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByText("提交失败，原输入已保留")).toBeVisible();
      await dialog.getByRole("button", { name: "重试" }).click();
      await expect(dialog).not.toBeVisible();
      await expect(page.getByRole("status")).toContainText(
        "提交成功；提交次数 2",
      );
      await expect(launch).toBeFocused();
      await launch.click();
      await page.keyboard.press("Escape");
      await expect(dialog).not.toBeVisible();
      await expect(launch).toBeFocused();
      await page.getByRole("button", { name: "输入口令" }).click();
      dialog = page.getByRole("dialog");
      const field = dialog.getByLabel("本次口令");
      await expect(field).toHaveAttribute("type", "password");
      await field.fill("  ");
      await field.press("Enter");
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole("button", { name: "确定" })).toBeDisabled();
      await field.fill("test-only");
      await field.press("Enter");
      await expect(dialog).not.toBeVisible();
      await expect(page.getByRole("status")).toContainText("输入已提交");
      for (const [name, tone] of [
        ["移除副本", "danger"],
        ["归档副本", "primary"],
      ]) {
        await page.getByRole("button", { name, exact: true }).click();
        dialog = page.getByRole("dialog", { name: "确认操作" });
        await expect(
          dialog.getByRole("button", { name: "继续" }),
        ).toHaveAttribute("data-tone", tone);
        await dialog.getByRole("button", { name: "取消" }).click();
      }
    },
  );
test("host examples switch independently and follow the browser color scheme", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await visit(page, "controls-actions--states", "操作控件");
  const picker = page.getByLabel("显示方式");
  const light = page.locator('[data-theme=light]');
  const dark = page.locator('[data-theme=dark]');
  await expect(light).toBeVisible();
  await expect(dark).toBeVisible();
  await light.getByRole("button", { name: "应用", exact: true }).click();
  await picker.selectOption("dark");
  await expect(light).toBeHidden();
  await expect(dark).toBeVisible();
  await picker.selectOption("system");
  await expect(light).toBeVisible();
  await expect(dark).toBeHidden();
  await expect(light).toContainText("已应用 1 次");
  await page.emulateMedia({ colorScheme: "dark" });
  await expect(light).toBeHidden();
  await expect(dark).toBeVisible();
});
test("host theme stays scoped and a real button ref/form contract survives consumption", async ({
  page,
}) => {
  await visit(page, "controls-actions--states", "操作控件");
  const primary = page.getByRole("button", { name: "确认检查" });
  const light = page.getByRole("region", { name: "浅色宿主" }),
    dark = page.getByRole("region", { name: "深色宿主" });
  const a = light.getByRole("button", { name: "应用" }),
    b = dark.getByRole("button", { name: "应用" });
  expect(await a.evaluate((e) => getComputedStyle(e).backgroundColor)).not.toBe(
    await b.evaluate((e) => getComputedStyle(e).backgroundColor),
  );
  await dark.getByRole("button", { name: "定位主按钮" }).click();
  await expect(b).toBeFocused();
  await b.press("Enter");
  await expect(dark.getByText("已应用 1 次")).toBeVisible();
  await expect(light.getByText("已应用 0 次")).toBeVisible();
  const colors = await page.evaluate(() => {
    const native = document.createElement("button");
    native.textContent = "Adjacent native control";
    document.body.append(native);
    const before = getComputedStyle(native).backgroundColor;
    document
      .querySelector<HTMLElement>(".sw-states")!
      .style.setProperty("--sindre-accent", "rgb(31, 62, 138)");
    return [before, getComputedStyle(native).backgroundColor];
  });
  expect(colors[1]).toBe(colors[0]);
  await expect(primary).toHaveCSS("background-color", "rgb(31, 62, 138)");
});
test("a delayed native close never cancels the next request; method=dialog still closes", async ({
  page,
}) => {
  await visit(
    page,
    "controls-dialog-lifecycle--replace-in-one-turn",
    "弹窗连续切换",
  );
  for (let i = 0; i < 5; i++) {
    await page.getByRole("button", { name: "打开第一项" }).click();
    await page.getByRole("button", { name: "立即切换到第二项" }).click();
    // Wait for the native close event queue (two paint frames), not an arbitrary timeout.
    await page.evaluate(
      () =>
        new Promise<void>((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await expect(page.getByRole("dialog", { name: "第二项" })).toBeVisible();
    await page.getByRole("button", { name: "原生表单关闭" }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
  }
});
