import { useState } from "react";
import { flushSync } from "react-dom";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton } from "sindre/ui/actions";
import { DialogBox } from "sindre/ui/widgets";

export default { title: "Controls/Dialog lifecycle" } satisfies Meta;
function Turnover() {
  const [task, setTask] = useState<"first" | "second" | null>(null);
  function replace() {
    flushSync(() => setTask(null));
    flushSync(() => setTask("second"));
  }
  return (
    <div className="sw-fixture">
      <h1>弹窗连续切换</h1>
      <ActionButton onClick={() => setTask("first")}>打开第一项</ActionButton>
      <DialogBox
        open={task !== null}
        title={task === "first" ? "第一项" : "第二项"}
        onOpenChange={(open) => {
          if (!open) setTask(null);
        }}
      >
        {task === "first" ? (
          <ActionButton onClick={replace}>立即切换到第二项</ActionButton>
        ) : (
          <form method="dialog">
            <ActionButton type="submit">原生表单关闭</ActionButton>
          </form>
        )}
      </DialogBox>
    </div>
  );
}
export const ReplaceInOneTurn: StoryObj = { render: () => <Turnover /> };
