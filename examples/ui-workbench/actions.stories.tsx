import { useRef, useState, useSyncExternalStore } from "react";
import { radixHost } from "./radix-host";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ActionButton, ActionGroup } from "sindre/ui/actions";
import { SindreUIProvider, type ShadcnComponents } from "sindre/ui/react";
import { DialogBox, CopyButton } from "sindre/ui/widgets";
import { DialogProvider, useDialog } from "sindre/ui/dialog";

export default { title: "Controls/Actions" } satisfies Meta;
type Story = StoryObj;
function StatesView() {
  const [pressed, setPressed] = useState(false),
    [count, setCount] = useState(0);
  return (
    <div className="sw-states">
      <h1>操作控件</h1>
      <p>四种按钮样式。按压反馈通用；主按钮才有单次扫光，忙态进度条只表示正在处理。</p>
      <div className="sw-specimen">
        <div className="sw-field">
          <small>主要操作</small>
          <ActionButton tone="primary" onClick={() => setCount((c) => c + 1)}>
            确认检查
          </ActionButton>
        </div>
        <div className="sw-field">
          <small>切换</small>
          <ActionButton
            aria-pressed={pressed}
            onClick={() => setPressed(!pressed)}
          >
            参考线
          </ActionButton>
        </div>
        <div className="sw-field">
          <small>禁用</small>
          <ActionButton disabled onClick={() => setCount((c) => c + 1)}>
            无法提交
          </ActionButton>
        </div>
        <div className="sw-field">
          <small>加载</small>
          <ActionButton
            tone="primary"
            loading
            onClick={() => setCount((c) => c + 1)}
          >
            生成预览
          </ActionButton>
        </div>
        <div className="sw-field">
          <small>危险操作</small>
          <ActionButton tone="danger" onClick={() => setCount((c) => c + 1)}>
            移除副本
          </ActionButton>
        </div>
      </div>
      <HostThemePreview />
      <p role="status">已执行 {count} 次</p>
    </div>
  );
}
type HostTheme = "light" | "dark";
type HostThemeView = HostTheme | "compare" | "system";
const systemQuery = "(prefers-color-scheme: dark)";
function subscribeTheme(update: () => void) {
  const theme = window.matchMedia(systemQuery);
  theme.addEventListener("change", update);
  return () => theme.removeEventListener("change", update);
}
function getSystemTheme(): HostTheme {
  return window.matchMedia(systemQuery).matches ? "dark" : "light";
}
function HostThemePreview() {
  const [view, setView] = useState<HostThemeView>("compare");
  const system = useSyncExternalStore(subscribeTheme, getSystemTheme, (): HostTheme => "light");
  const active = view === "system" ? system : view;
  return (
    <>
      <div className="sw-theme-picker">
        <h2>宿主主题预览</h2>
        <label>
          显示方式
          <select value={view} onChange={(e) => setView(e.target.value as HostThemeView)}>
            <option value="compare">浅深对照</option>
            <option value="light">浅色</option>
            <option value="dark">深色</option>
            <option value="system">跟随系统</option>
          </select>
        </label>
      </div>
      <div className="sw-theme-grid">
        {(["light", "dark"] as const).map((theme) => (
          <ThemeCard key={theme} theme={theme} hidden={active !== "compare" && active !== theme} />
        ))}
      </div>
    </>
  );
}
function ThemeCard({ theme, hidden }: { theme: HostTheme; hidden: boolean }) {
  const [selected, setSelected] = useState(false),
    [total, setTotal] = useState(0);
  const ref = useRef<HTMLButtonElement>(null);
  const name = theme === "light" ? "浅色宿主" : "深色宿主";
  return (
    <section className="sw-theme-card" aria-label={name} data-theme={theme} hidden={hidden}>
      <h2>{name}</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setTotal((n) => n + 1);
        }}
      >
        <ActionGroup aria-label={name + "操作"}>
          <ActionButton ref={ref} type="submit" tone="primary">
            应用
          </ActionButton>
          <ActionButton
            aria-pressed={selected}
            onClick={() => setSelected(!selected)}
          >
            辅助线
          </ActionButton>
          <ActionButton tone="quiet" onClick={() => ref.current?.focus()}>
            定位主按钮
          </ActionButton>
        </ActionGroup>
      </form>
      <p>已应用 {total} 次</p>
    </section>
  );
}
export const States: Story = { render: () => <StatesView /> };

/** The fixture imports package subpaths, never DentalCloud code/data. */
function ConsumerView() {
  const { prompt, confirm } = useDialog();
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const [message, setMessage] = useState("尚未执行"),
    [attempts, setAttempts] = useState(0);
  const start = () => {
    setFailed(false);
    setOpen(true);
    setAttempts(0);
  };
  const submit = async () => {
    if (busy) return;
    setBusy(true);
    setAttempts((c) => c + 1);
    await new Promise((r) => setTimeout(r, 550));
    if (!failed) {
      setFailed(true);
      setMessage("模拟失败，允许重试");
    } else {
      setOpen(false);
      setMessage("提交成功");
    }
    setBusy(false);
  };
  return (
    <section className="sw-fixture">
      <h1>消费方契约</h1>
      <p>通过公开入口组合：可覆盖语义色、忙时不误关、失败可重试、人工输入。</p>
      <ActionGroup aria-label="消费方操作">
        <ActionButton onClick={start}>提交样例</ActionButton>
        <ActionButton
          onClick={async () => {
            const value = await prompt({
              title: "验证操作",
              input_label: "本次口令",
              input_type: "password",
              required: true,
            });
            setMessage(value === null ? "输入已取消" : "输入已提交");
          }}
        >
          输入口令
        </ActionButton>
        <ActionButton
          onClick={async () =>
            setMessage(
              (await confirm({
                title: "确认操作",
                tone: "danger",
                confirm_label: "继续",
              }))
                ? "已移除"
                : "保留",
            )
          }
        >
          移除副本
        </ActionButton>
        <ActionButton
          onClick={async () =>
            setMessage(
              (await confirm({
                title: "确认操作",
                tone: "primary",
                confirm_label: "继续",
              }))
                ? "已归档"
                : "保留",
            )
          }
        >
          归档副本
        </ActionButton>
      </ActionGroup>
      <p role="status">
        {message}；提交次数 {attempts}
      </p>
      <DialogBox
        open={open}
        onOpenChange={setOpen}
        dismissible={!busy}
        title="提交样例"
        description="等待时禁止意外关闭。"
        footer={
          <footer>
            <CopyButton value="FIXTURE-04" label="复制编号" />
            <ActionButton disabled={busy} onClick={() => setOpen(false)}>
              返回
            </ActionButton>
            <ActionButton tone="primary" loading={busy} onClick={submit}>
              {failed ? "重试" : "提交"}
            </ActionButton>
          </footer>
        }
      >
        <p role="status">
          {busy ? "正在提交" : failed ? "提交失败，原输入已保留" : "准备提交"}
        </p>
      </DialogBox>
    </section>
  );
}
export const ConsumerContract: Story = {
  render: () => (
    <DialogProvider>
      <ConsumerView />
    </DialogProvider>
  ),
};
const Unused = () => {
  throw Error("partial dialog must fall back to native");
};
export const PartialHost: Story = {
  render: () => (
    <SindreUIProvider
      components={
        { Dialog: Unused, DialogContent: Unused } as unknown as ShadcnComponents
      }
    >
      <DialogProvider>
        <ConsumerView />
      </DialogProvider>
    </SindreUIProvider>
  ),
};

export const CompleteHost: Story = {
  render: () => (
    <SindreUIProvider components={radixHost}>
      <DialogProvider>
        <ConsumerView />
      </DialogProvider>
    </SindreUIProvider>
  ),
};
