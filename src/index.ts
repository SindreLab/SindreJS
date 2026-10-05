import { lazy_module } from "./general/lazy.js";

/** Select a module without loading unrelated engines or platform bindings. */
const modules = {
  general: lazy_module(() => import("./general/index.js")),
  utils2d: lazy_module(() => import("./utils2d/index.js")),
  utils3d: lazy_module(() => import("./utils3d/index.js")),
  utils3d_react: lazy_module(() => import("./utils3d/react.js")),
  utils_ui_react: lazy_module(() => import("./utils_ui/react.js")),
  utils_ui_toast: lazy_module(() => import("./utils_ui/toast/index.js")),
  utils_ui_progress: lazy_module(() => import("./utils_ui/progress/index.js")),
  utils_ui_video: lazy_module(() => import("./utils_ui/video/index.js")),
  utils_ui_widgets: lazy_module(() => import("./utils_ui/widgets/index.js")),
  utils_ui_dialog: lazy_module(() => import("./utils_ui/dialog/index.js")),
  utils_ui_list: lazy_module(() => import("./utils_ui/list/index.js")),
  utils_ui_markdown: lazy_module(() => import("./utils_ui/markdown.js")),
  utils_ui_dnd: lazy_module(() => import("./utils_ui/dnd/index.js")),
  utils_ui_swiper: lazy_module(() => import("./utils_ui/swiper/index.js")),
  utils_agent: lazy_module(() => import("./utils_agent/index.js")),
  ai: lazy_module(() => import("./ai/index.js")),
} as const;

export function load_module<K extends keyof typeof modules>(name: K): ReturnType<(typeof modules)[K]> {
  return modules[name]() as ReturnType<(typeof modules)[K]>;
}

export { lazy_module } from "./general/lazy.js";
