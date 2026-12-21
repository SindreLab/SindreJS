import type { Preview } from "@storybook/react-vite";
import "../examples/ui-workbench/workbench.css";
import "sindre/ui/controls.css";

const preview: Preview = {
  parameters: { layout: "fullscreen", controls: { expanded: false } },
};
export default preview;
