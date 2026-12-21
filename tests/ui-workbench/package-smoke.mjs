// Resolve only published subpaths from an unpacked tarball, not the source checkout.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdir, mkdtemp, readdir, writeFile, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { build } from "vite";
const dest = resolve(".ui-artifacts/pack");
await mkdir(dest, { recursive: true });
const root = await mkdtemp(join(dest, "consumer-"));
execFileSync("bun", ["pm", "pack", "--destination", root], {
  stdio: "ignore",
  windowsHide: true,
});
const archive = (await readdir(root)).find((n) => n.endsWith(".tgz"));
assert(archive);
const installed = join(root, "node_modules", "sindre");
await mkdir(installed, { recursive: true });
execFileSync(
  "tar",
  ["-xf", join(root, archive), "-C", installed, "--strip-components=1"],
  { stdio: "ignore", windowsHide: true },
);
await writeFile(
  join(root, "package.json"),
  JSON.stringify({ name: "ui-consumer-smoke", type: "module" }),
);
await writeFile(
  join(root, "index.html"),
  '<div id="app"></div><script type="module" src="./entry.js"></script>',
);
await writeFile(
  join(root, "entry.js"),
  `import {createElement} from "react";import{createRoot}from"react-dom/client";import {ActionButton,IconButton} from "sindre/ui/actions";import {SindreThemeProvider} from "sindre/ui/theme";import "sindre/ui/theme.css";import "sindre/ui/interactions.css";
createRoot(document.querySelector("#app")).render(createElement(SindreThemeProvider,{theme:"enterprise"},createElement(ActionButton,{tone:"primary",type:"submit"},"Submit"),createElement(IconButton,{"aria-label":"Refresh"},"↻")));`,
);
await build({
  root,
  configFile: false,
  logLevel: "error",
  build: { outDir: "bundle" },
});
const assets = join(root, "bundle", "assets"),
  css = (await readdir(assets)).filter((n) => n.endsWith(".css"));
assert(css.length);
const bundleCss = (await Promise.all(css.map((n) => readFile(join(assets,n),"utf8")))).join("");
assert(bundleCss.includes("data-sindre-action"));
assert(bundleCss.includes("data-sindre-theme"));
assert(bundleCss.includes("data-sindre-part"));
const manifest = JSON.parse(await readFile(join(installed,"package.json"),"utf8"));
assert(!("radix-ui" in (manifest.dependencies ?? {})));
assert(!("radix-ui" in (manifest.peerDependencies ?? {})));
console.log(
  "Pass: packed actions, theme and interaction styles survive a production consumer build without a Radix runtime dependency.",
);
