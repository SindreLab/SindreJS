import { lazy_module } from "./general/lazy.js";

/** Select a module without loading unrelated engines or platform bindings. */
const modules = {
  general: lazy_module(() => import("./general/index.js")),
  "2d": lazy_module(() => import("./2d/index.js")),
  "3d": lazy_module(() => import("./3d/index.js")),
  "3d_react": lazy_module(() => import("./3d/react.js")),
  "ui_react": lazy_module(() => import("./ui/react.js")),
  "ui_toast": lazy_module(() => import("./ui/toast/index.js")),
  "ui_progress": lazy_module(() => import("./ui/progress/index.js")),
  "ui_video": lazy_module(() => import("./ui/video/index.js")),
  "ui_widgets": lazy_module(() => import("./ui/widgets/index.js")),
  "ui_dialog": lazy_module(() => import("./ui/dialog/index.js")),
  "ui_canvas": lazy_module(() => import("./ui/canvas/index.js")),
  "ui_panel": lazy_module(() => import("./ui/panel/index.js")),
  "ui_list": lazy_module(() => import("./ui/list/index.js")),
  "ui_markdown": lazy_module(() => import("./ui/markdown.js")),
  "ui_dnd": lazy_module(() => import("./ui/dnd/index.js")),
  "ui_swiper": lazy_module(() => import("./ui/swiper/index.js")),
  agent: lazy_module(() => import("./agent/index.js")),
  ai: lazy_module(() => import("./ai/index.js")),
} as const;

export function load_module<K extends keyof typeof modules>(name: K): ReturnType<(typeof modules)[K]> {
  return modules[name]() as ReturnType<(typeof modules)[K]>;
}

export { lazy_module, lazy_keyed } from "./general/lazy.js";
