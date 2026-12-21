import type { Meta, StoryObj } from "@storybook/react-vite";
import { SindreThemeProvider, type ThemeMode, type ThemeMotion, type ThemeName } from "sindre/ui/theme";
import "sindre/ui/theme.css";
import { InteractionLab } from "./interaction-lab";

type Settings = { theme: ThemeName; mode: ThemeMode; motion: ThemeMotion };
export default {
  title: "Controls/Interaction Lab",
  args: { theme: "studio", mode: "light", motion: "mechanical" },
  argTypes: {
    theme: { name: "主题", control: "select", options: ["modern", "premium", "studio", "minimal", "enterprise", "creative"] },
    mode: { name: "模式", control: "select", options: ["light", "dark", "system"] },
    motion: { name: "动效", control: "select", options: ["subtle", "spring", "mechanical", "none"] },
  },
} satisfies Meta<Settings>;
export const Workbench: StoryObj<Settings> = {
  render: (settings) => <SindreThemeProvider {...settings}><InteractionLab /></SindreThemeProvider>,
};
