import { expect, test } from "@playwright/test";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { SindreThemeProvider } from "sindre/ui/theme";
import { resolveSindreTheme, sindreThemePresets } from "sindre/ui/theme/tokens";

const path = "/iframe.html?id=designsystem-themeworkbench--workbench&viewMode=story";

test("theme scope renders deterministically on the server and resolves nested axes", () => {
  expect(new Set(Object.values(sindreThemePresets).map((p) => JSON.stringify(p))).size).toBe(6);
  const parent = resolveSindreTheme({
    theme: "premium", mode: "dark", density: "compact", brandColor: "#ef0", fontFamily: "monospace", shadow: "none",
  });
  expect(resolveSindreTheme({ radius: "sharp" }, parent)).toMatchObject({
    theme: "premium", mode: "dark", density: "compact", radius: "sharp",
    material: "elevated", motion: "spring", brandColor: "#eeff00", fontFamily: "monospace", shadow: "none",
  });
  expect(resolveSindreTheme({ theme: "studio", brandColor: "url(invalid)" }, parent)).toMatchObject({
    theme: "studio", mode: "dark", density: "compact", radius: "sharp", material: "solid", brandColor: null,
  });
  const tree = createElement(SindreThemeProvider, { theme: "modern", mode: "system" },
    createElement(SindreThemeProvider, { density: "compact" }, "预览"));
  const html = renderToString(tree);
  expect(renderToString(tree)).toBe(html);
  expect(html.match(/data-sindre-mode="system"/g)).toHaveLength(2);
  expect(html).toContain('data-sindre-density="normal"');
  expect(html).toContain('data-sindre-density="compact"');
});

test("preset, axes, brand, nested scope and one button override stay independent", async ({ page }) => {
  await page.goto(path);
  await expect(page.getByRole("heading", { name: "主题工作台" })).toBeVisible();
  const stage = page.getByTestId("theme-live"), nested = page.getByTestId("theme-nested");
  const main = stage.getByRole("button", { name: "保存检查" });
  const pill = stage.getByRole("button", { name: "胶囊覆盖" });
  const regular = stage.getByRole("button", { name: "查看截面" });
  await expect(stage).toHaveAttribute("data-sindre-theme", "studio");
  await expect(main).toHaveCSS("border-radius", "3px");
  await page.getByLabel("主题预设").selectOption("premium");
  await expect(stage).toHaveAttribute("data-sindre-density", "comfortable");
  await expect(stage).toHaveAttribute("data-sindre-motion-profile", "spring");
  await expect(main).toHaveCSS("border-radius", "12px");
  await page.getByLabel("密度").selectOption("normal");
  await page.getByLabel("圆角").selectOption("rounded");
  await page.getByLabel("材质").selectOption("glass");
  await page.getByLabel("动效").selectOption("mechanical");
  await page.getByLabel("品牌色").fill("#f3b831");
  await expect(stage).toHaveAttribute("data-sindre-theme", "premium");
  await expect(stage).toHaveAttribute("data-sindre-material", "glass");
  await expect(stage).toHaveAttribute("data-sindre-motion-profile", "mechanical");
  await expect(stage).toHaveAttribute("data-sindre-density", "normal");
  await expect(nested).toHaveAttribute("data-sindre-density", "compact");
  await expect(nested).toHaveAttribute("data-sindre-motion-profile", "mechanical");
  expect(await nested.evaluate(el=>getComputedStyle(el).getPropertyValue("--sindre-accent").trim())).toBe("#f3b831");
  await expect(main).toHaveCSS("border-radius", "7px");
  await expect(pill).toHaveCSS("border-radius", "999px");
  await expect(main).toHaveCSS("background-color", "rgb(243, 184, 49)");
  await expect(main).toHaveCSS("color", "rgb(0, 0, 0)");
  await page.getByText("字体与阴影", { exact: true }).click();
  await page.getByLabel("字体", { exact: true }).selectOption("ui-monospace, monospace");
  await page.getByLabel("阴影", { exact: true }).selectOption("none");
  await expect(main).toHaveCSS("font-family", "ui-monospace, monospace");
  await expect(main).toHaveCSS("box-shadow", "none");
  await regular.click();
  await expect(stage.getByRole("status")).toHaveText("查看截面 24");
  await main.click();
  await expect(stage.getByRole("status")).toHaveText("检查已保存");
  await page.getByRole("button", { name: "恢复示例" }).click();
  await expect(stage).toHaveAttribute("data-sindre-theme", "studio");
  await expect(main).toHaveCSS("border-radius", "3px");
});

test("system mode switches without applying a global theme and preset accents stay readable", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto(path);
  const stage = page.getByTestId("theme-live");
  const mode = page.getByLabel("预览配色", { exact: true });
  await mode.selectOption("system");
  const lightInk = await stage.evaluate(el => getComputedStyle(el).color);
  const save = stage.getByRole("button", { name: "保存检查" });
  const lightFill = await save.evaluate(el => getComputedStyle(el).backgroundColor);
  const sibling = page.getByRole("heading", { name: "主题工作台" });
  const outside = await sibling.evaluate(el => getComputedStyle(el).color);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(() => stage.evaluate(el => getComputedStyle(el).color)).not.toBe(lightInk);
  expect(await save.evaluate(el => getComputedStyle(el).backgroundColor)).not.toBe(lightFill);
  await expect(stage).toHaveAttribute("data-sindre-mode", "system");
  expect(await sibling.evaluate(el => getComputedStyle(el).color)).toBe(outside);
  expect(await page.locator("body").getAttribute("data-sindre-theme")).toBeNull();
  for (const appearance of ["light", "dark"] as const) {
    await mode.selectOption(appearance);
    const ratios = await page.locator(".stw-mini button[data-tone=primary]").evaluateAll((buttons) => {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      function intensity(color: string) {
        ctx.clearRect(0, 0, 1, 1);
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 1, 1);
        const pixel = ctx.getImageData(0, 0, 1, 1).data;
        return [0.2126, 0.7152, 0.0722].reduce((sum, w, i) => {
          const v = pixel[i] / 255;
          return sum + w * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
        }, 0);
      }
      return buttons.map((button) => {
        const style = getComputedStyle(button);
        const [lo, hi] = [intensity(style.backgroundColor), intensity(style.color)].sort((a,b) => a - b);
        return (hi + 0.05) / (lo + 0.05);
      });
    });
    expect(ratios).toHaveLength(6);
    expect(Math.min(...ratios)).toBeGreaterThanOrEqual(4.5);
  }
});

test("theme workbench is operable at 390px with a 44px coarse-pointer target", async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true,
    baseURL: process.env.SINDRE_UI_URL ?? "http://127.0.0.1:6128",
  });
  try {
    const page = await context.newPage();
    await page.goto(path);
    const stage = page.getByTestId("theme-live");
    const primary = stage.getByRole("button", { name: "保存检查" });
    await expect(primary).toHaveCSS("min-block-size", "44px");
    expect(await page.evaluate(() => document.documentElement.scrollWidth === innerWidth)).toBe(true);
    await primary.tap();
    await expect(stage.getByRole("status")).toHaveText("检查已保存");
  } finally {
    await context.close();
  }
});

test("motion profiles affect real primary feedback but system reduction wins", async ({ page }) => {
  await page.goto(path);
  const stage = page.getByTestId("theme-live");
  const button = stage.getByRole("button", { name: "保存检查" });
  const motion = page.getByLabel("动效", { exact: true });
  const signal = () => button.locator("[data-sindre-action-label]").evaluate(
    (el) => getComputedStyle(el, "::after").animationName,
  );
  const down = async (check: () => Promise<void>) => {
    await button.hover();
    await page.mouse.down();
    try { await check(); } finally { await page.mouse.up(); }
  };
  await motion.selectOption("mechanical");
  await down(async () => {
    await expect.poll(signal).toBe("sindre-primary-actuation");
  });
  await motion.selectOption("spring");
  await down(async () => {
    await expect.poll(() => button.evaluate(
      (el) => new DOMMatrix(getComputedStyle(el).transform).a,
    )).toBeCloseTo(0.985, 2);
    expect(await signal()).toBe("none");
  });
  await motion.selectOption("subtle");
  await down(async () => {
    await expect.poll(() => button.evaluate(
      (el) => new DOMMatrix(getComputedStyle(el).transform).m42,
    )).toBeCloseTo(1, 1);
    expect(await signal()).toBe("none");
  });
  await motion.selectOption("none");
  await down(async () => {
    await expect(button).toHaveCSS("transform", "none");
    expect(await signal()).toBe("none");
  });
  await motion.selectOption("mechanical");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await down(async () => {
    await expect(button).toHaveCSS("transform", "none");
    await expect(button).toHaveCSS("transition-duration", "0s");
    expect(await signal()).toBe("none");
  });
});
