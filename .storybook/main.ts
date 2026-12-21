import type { StorybookConfig } from "@storybook/react-vite";
import tailwind from "@tailwindcss/vite";

const config: StorybookConfig = {
  framework: "@storybook/react-vite",
  stories: ["../examples/ui-workbench/*.stories.tsx"],
  addons: [],
  async viteFinal(config) {
    config.plugins = [...(config.plugins ?? []), tailwind()];
    return config;
  },
};
export default config;
