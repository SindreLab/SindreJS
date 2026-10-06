import * as sindre from "sindrejs/general";

const file = `${import.meta.dir}/../.tmp/settings.json`;
const initial = { title: "我的 SindreJS 笔记", theme: "light" };

await sindre.save(initial, file);
const settings = await sindre.load<typeof initial>(file);
const history = sindre.create_history(settings, { limit: 10 });

history.commit({ ...settings, theme: "dark" });
history.commit({ ...history.get(), title: "我的第一个工具箱" });

console.log("settings:", await sindre.load(file));
console.log("slug:", sindre.to_slug(history.get().title));
console.log("current:", history.get());
console.log("undo:", history.undo());
console.log("redo available:", history.can_redo());
