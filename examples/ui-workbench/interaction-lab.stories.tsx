import type { Meta, StoryObj } from "@storybook/react-vite";
import { InteractionLab } from "./interaction-lab";
export default { title: "Controls/Interaction Lab", component: InteractionLab } satisfies Meta<typeof InteractionLab>;
export const Workbench: StoryObj<typeof InteractionLab> = { render: () => <InteractionLab/> };
