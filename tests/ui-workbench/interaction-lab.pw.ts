import { test, expect, type Page } from "@playwright/test";
import { mkdir, readFile } from "node:fs/promises";
import { resolve } from "node:path";

const route = "/iframe.html?id=controls-interaction-lab--workbench&viewMode=story";
const path = resolve(".ui-artifacts/interaction-lab");
const base = process.env.SINDRE_UI_URL ?? "http://127.0.0.1:6128";
const go = async (page: Page) => {
  await page.goto(base + route);
  await expect(page.getByRole("heading", { name: "截面快照" })).toBeVisible();
};
const snap = async (page: Page, name: string) => {
  await mkdir(path,{recursive:true});
  await page.screenshot({ path: resolve(path,name), animations: "allow" });
};

test("exposes the real primitives; toggles alter geometry, count and downloaded JSON", async ({ page }) => {
  const errors: string[]=[];
  page.on("pageerror", e=>errors.push(e.message));
  await go(page);
  const primary = page.getByRole("button",{name:"导出快照"});
  const scope = page.getByRole("progressbar",{name:"已选图层"});
  await expect(scope).toHaveAttribute("aria-valuenow","3");
  await snap(page,"desktop-1920x1080.png");
  const core = page.getByRole("button",{name:/内轮廓/});
  await core.press("Space");
  await expect(core).toHaveAttribute("aria-pressed","false");
  await expect(scope).toHaveAttribute("aria-valuenow","2");
  await expect(page.locator(".il-figure polygon")).toHaveCount(2);
  const name = page.getByRole("textbox",{name:"文件名"});
  await name.fill("   ");
  await expect(name).toHaveAttribute("aria-invalid","true");
  await expect(primary).toBeDisabled();
  await name.fill("sample-section");
  await name.press("Tab");
  const labels=page.getByRole("switch",{name:"包含图层名称"}); await expect(page.locator(".il-figure svg [data-layer-label]")).toHaveCount(2);
  await expect(labels).toBeFocused(); await labels.press("Space");
  await expect(labels).not.toBeChecked();
  await expect(page.locator(".il-figure svg [data-layer-label]")).toHaveCount(0);
  await primary.press("Enter");
  const modal=page.getByRole("dialog",{name:"导出快照"});
  await expect(modal).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(modal).toBeHidden(); await expect(primary).toBeFocused();
  await primary.click();
  const [dl]=await Promise.all([page.waitForEvent("download"), modal.getByRole("button",{name:"保存 JSON"}).click()]);
  expect(dl.suggestedFilename()).toBe("sample-section.json");
  const json=JSON.parse(await readFile((await dl.path())!, "utf8"));
  expect(json.layers.map((v:{id:string})=>v.id)).toEqual(["outline","section"]);
  expect(json.layers.every((v:{points:number[][];name?:string})=>v.points.length===96 && v.name===undefined)).toBe(true);
  await expect(page.getByText("已生成 sample-section.json")).toBeVisible();
  await expect(page.locator("vite-error-overlay")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("Radix tabs, menu and tooltip retain keyboard ownership, portal and focus return", async ({page})=>{
  await go(page);
  const first=page.getByRole("tab",{name:"导出设置"}), second=page.getByRole("tab",{name:"显示设置"});
  const indicator=page.locator('[data-sindre-part="tab-indicator"]');
  const left=await indicator.boundingBox(); expect(left).toBeTruthy();
  await first.press("ArrowRight");
  await expect(second).toBeFocused(); await expect(second).toHaveAttribute("aria-selected","true");
  await expect(page.getByRole("tabpanel",{name:"显示设置"})).toBeVisible();
  await expect.poll(async()=>Math.round((await indicator.boundingBox())!.x)).toBeGreaterThan(left!.x+5);
  const slider=page.getByRole("slider",{name:"线宽"});
  await slider.press("End"); await slider.press("ArrowLeft");
  await expect(slider).toHaveValue("3.5"); await expect(page.locator(".il-figure polygon").first()).toHaveAttribute("stroke-width","3.5");
  await slider.press("Home"); await expect(slider).toHaveValue("1");
  await page.getByRole("switch",{name:"预览加载态"}).check();
  await expect(page.getByRole("status",{name:"图层加载态示例"})).toHaveAttribute("aria-busy","true");
  await expect(page.locator('[data-sindre-part="skeleton"]')).toHaveAttribute("aria-hidden","true");
  const trigger=page.getByRole("button",{name:"更多图层操作"});
  await trigger.press("ArrowDown"); await expect(page.getByRole("menu")).toBeVisible();
  expect(await page.getByRole("menu").evaluate(el=>Boolean(el.closest(".il-portals")))).toBe(true);
  await page.keyboard.press("End"); await expect(page.getByRole("menuitem",{name:"清空图层选择"})).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(trigger).toBeFocused(); await expect(page.getByRole("button",{name:"导出快照"})).toBeDisabled();
  await trigger.press("Space"); await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("Escape"); await expect(page.getByRole("menu")).toBeHidden(); await expect(trigger).toBeFocused();
  await trigger.press("Shift+Tab");
  const reset=page.getByRole("button",{name:"还原默认值"});
  await expect(reset).toBeFocused(); await expect(page.getByRole("tooltip")).toContainText("还原默认值");
  await page.keyboard.press("Escape"); await expect(page.getByRole("tooltip")).toBeHidden();
  await reset.press("Space"); await expect(page.getByRole("button",{name:"导出快照"})).toBeEnabled();
});

test("collapsed panel really removes descendants from focus and phone controls fit", async ({page})=>{
  for(const width of [1920, 1024, 700, 390, 320]){
    await page.setViewportSize({width, height:width>700?1080:844});
    await go(page);
    const button=page.getByRole("button",{name:"收起图层栏"});
    await button.press("Enter");
    await expect(page.getByRole("button",{name:"展开图层栏"})).toHaveAttribute("aria-expanded","false");
    await expect(page.getByRole("complementary",{name:"图层栏"})).toHaveCount(0);
    await expect(page.getByRole("button",{name:/外轮廓/})).toHaveCount(0);
    expect(await page.locator(".il-layers").evaluate(el => el.inert)).toBe(true);
    await page.getByRole("button",{name:"导出快照"}).focus(); await page.keyboard.press("Tab");
    await expect(page.getByRole("tab",{name:"导出设置"})).toBeFocused();
    await page.getByRole("button",{name:"展开图层栏"}).press("Enter");
    await expect(page.getByRole("button",{name:/外轮廓/})).toBeVisible();
    expect(await page.locator(".il-layers").evaluate(el => el.inert)).toBe(false);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth+1)).toBe(true);
    if(width===390) await snap(page,"mobile-390x844.png");
  }
});

test("press feedback really deactivates on touch cancellation before any command runs", async ({ browser })=>{
  const ctx=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844},deviceScaleFactor:1});
  try{
    const page=await ctx.newPage(); await go(page);
    const primary=page.getByRole("button",{name:"导出快照"}); const close=page.getByRole("button",{name:"收起图层栏"});
    const client=await ctx.newCDPSession(page);
    for(const button of [primary,close]){
      const box=(await button.boundingBox())!;const tp=[{x:box.x+box.width/2,y:box.y+box.height/2}];
      await client.send("Input.dispatchTouchEvent",{type:"touchStart",touchPoints:tp});
      await expect(button).toHaveAttribute("data-sindre-contact","held");
      await client.send("Input.dispatchTouchEvent",{type:"touchCancel",touchPoints:[]});
      await expect(button).toHaveAttribute("data-sindre-contact","released");
    }
    await expect(page.getByRole("dialog")).toBeHidden();await expect(close).toHaveAttribute("aria-expanded","true");
    await primary.tap(); await expect(page.getByRole("dialog",{name:"导出快照"})).toBeVisible();
    await page.getByRole("button",{name:"取消"}).tap();await expect(page.getByRole("dialog")).toBeHidden();
  }finally{await ctx.close();}
});

test("native switch uses the matching foreground for pale and dark brands, without losing its form behavior", async ({page})=>{
  await go(page);
  const control=page.getByRole("switch",{name:"包含图层名称"});
  for(const [track,ink] of [["#f3e88a","#212121"],["#173769","#ffffff"]]){
    await control.evaluate((el,[bg,fg])=>{
      el.style.setProperty("--sindre-accent",bg); el.style.setProperty("--sindre-on-accent",fg);
      el.style.setProperty("transition","none");
    },[track,ink]);
    await expect(control).toBeChecked();
    const ratio=await control.evaluate(el=>{
      const c=document.createElement("canvas").getContext("2d")!;
      const luminance=(css: string) => {
        c.clearRect(0,0,1,1);c.fillStyle=css;c.fillRect(0,0,1,1);
        return Array.from(c.getImageData(0,0,1,1).data).slice(0,3).reduce((v,n,i)=>{
          const x=n/255;return v+[.2126,.7152,.0722][i]!*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
        },0);
      };
      const a=luminance(getComputedStyle(el).backgroundColor), b=luminance(getComputedStyle(el,"::before").backgroundColor);
      return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);
    });
    expect(ratio).toBeGreaterThanOrEqual(3);
    await control.press("Space"); await expect(control).not.toBeChecked();
    await control.press("Space"); await expect(control).toBeChecked();
  }
});

test("explicit none starts no surface or skeleton keyframes in its own host scope",async({page})=>{
  await go(page);
  // Exercise the public CSS composition contract on a local subtree, independent of the ambient story preset.
  await page.locator(".il").evaluate(el=>{
    el.setAttribute("data-sindre-motion-profile","none");
    (el as HTMLElement).style.setProperty("--sindre-primary-signal","none");
  });
  const primary=page.getByRole("button",{name:"导出快照"});
  await primary.focus(); await page.keyboard.down("Space");
  try {
    expect(await primary.locator("[data-sindre-action-label]").evaluate(el=>getComputedStyle(el,"::after").animationName)).toBe("none");
  } finally { await page.keyboard.up("Space"); }
  await page.keyboard.press("Escape"); await expect(primary).toBeFocused();
  const trigger=page.getByRole("button",{name:"更多图层操作"});
  await trigger.press("ArrowDown"); const menu=page.getByRole("menu");
  await expect(menu).toBeVisible(); await expect(menu).toHaveCSS("animation-name","none");
  await page.keyboard.press("Escape"); await expect(menu).toBeHidden(); await expect(trigger).toBeFocused();
  await page.getByRole("tab",{name:"显示设置"}).press("Space");
  await page.getByRole("switch",{name:"预览加载态"}).check();
  const skeleton=page.locator('[data-sindre-part="skeleton"]');
  expect(await skeleton.evaluate(el=>getComputedStyle(el,"::after").animationName)).toBe("none");
  const card=page.locator("figure.il-figure"); await card.hover();
  await expect(card).toHaveCSS("translate","none");
});

for(const policy of ["reduced","forced"] as const) test(policy+" motion keeps selected positions and stops decorative animations",async({page})=>{
  await page.emulateMedia(policy==="reduced"?{reducedMotion:"reduce"}:{forcedColors:"active"});
  await go(page);
  await page.getByRole("tab",{name:"显示设置"}).press("Space");
  await page.getByRole("switch",{name:"预览加载态"}).check();
  const skel=page.locator('[data-sindre-part="skeleton"]');
  expect(await skel.evaluate(el=>getComputedStyle(el,"::after").animationName)).toBe("none");
  const indicator=page.locator('[data-sindre-part="tab-indicator"]');
  await expect(indicator).toHaveCSS("transition-duration","0s");
  const reset=page.getByRole("button",{name:"还原默认值"});
  await reset.focus(); await page.keyboard.down("Space");
  await expect(reset).toHaveCSS("scale","none"); await expect(reset).toHaveCSS("transform","none");
  await page.keyboard.up("Space");
  const menu=page.getByRole("button",{name:"更多图层操作"});await menu.press("ArrowDown");
  await expect(page.getByRole("menu")).toHaveCSS("animation-name","none");
  await page.keyboard.press("Escape");await expect(menu).toBeFocused();
});
