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
  `import {createElement} from "react";import{createRoot}from"react-dom/client";import {ActionButton} from "sindre/ui/actions";import "sindre/ui/controls.css";
createRoot(document.querySelector("#app")).render(createElement(ActionButton,{tone:"primary",type:"submit"},"Submit"));`,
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
assert(
  (await Promise.all(css.map((n) => readFile(join(assets, n), "utf8"))))
    .join("")
    .includes("data-sindre-action"),
);
console.log(
  "Pass: packed public actions + scoped stylesheet survive a production consumer build.",
);
