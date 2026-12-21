import { useId, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { ArrowRight, Check, RotateCcw } from "lucide-react";
import { ActionButton, ActionGroup } from "sindre/ui/actions";
import {
  SindreThemeProvider, resolveSindreTheme, sindreThemePresets,
  type SindreThemeOptions, type ThemeName,
} from "sindre/ui/theme";
import "sindre/ui/theme.css";
import "./theme-workbench.css";

export default { title: "DesignSystem/ThemeWorkbench" } satisfies Meta;
type Choice<T extends string> = readonly [T, string];

const themeNames = [
  ["modern", "Modern"], ["premium", "Premium"], ["studio", "Studio"],
  ["minimal", "Minimal"], ["enterprise", "Enterprise"], ["creative", "Creative"],
] as const;
const modes = [
  ["light", "浅色"], ["dark", "深色"], ["system", "跟随系统"],
] as const;
const densities = [
  ["compact", "紧凑"], ["normal", "常规"], ["comfortable", "舒适"],
] as const;
const radii = [
  ["sharp", "锐角"], ["rounded", "圆角"], ["soft", "柔和"],
] as const;
const materials = [
  ["flat", "平面"], ["elevated", "浮层"], ["glass", "玻璃 · 半透"], ["solid", "实体"],
] as const;
const motions = [
  ["subtle", "轻微"], ["spring", "弹性"], ["mechanical", "机械"], ["none", "关闭"],
] as const;
const presetDescriptions: Record<ThemeName, string> = {
  modern: "常规密度 · 平面",
  premium: "舒适密度 · 浮层",
  studio: "紧凑密度 · 实体",
  minimal: "紧凑密度 · 无动效",
  enterprise: "常规密度 · 实体",
  creative: "舒适密度 · 半透明",
};
const capsule = { "--sindre-control-radius": "999px" } as CSSProperties;
const iconProps = { size: 16, strokeWidth: 1.7, "aria-hidden": true } as const;

function ChoiceField<T extends string>({
  label, value, options, fallback, onChange,
}: {
  label: string;
  value?: T;
  options: readonly Choice<T>[];
  fallback?: T;
  onChange: (value: T | undefined) => void;
}) {
  const id = useId();
  const defaultLabel = options.find(([key]) => key === fallback)?.[1];
  return (
    <div className="stw-field">
      <label htmlFor={id}>{label}</label>
      <select
        id={id}
        value={value ?? ""}
        onChange={(e) => onChange(e.currentTarget.value === "" ? undefined : e.currentTarget.value as T)}
      >
        {defaultLabel && <option value="">随预设：{defaultLabel}</option>}
        {options.map(([key, name]) => <option key={key} value={key}>{name}</option>)}
      </select>
    </div>
  );
}

function SurfaceActions({ title, preview = false }: { title: string; preview?: boolean }) {
  const [step, setStep] = useState<"none" | "inspect" | "saved">("none");
  return (
    <section className="stw-instrument" aria-label={title}>
      <div className="stw-instrument-head">
        <div><h3>{title}</h3><p>校验块 S-04</p></div>
        <span className="stw-section-number">24 <span>/ 41</span></span>
      </div>
      <div className="stw-measure">
        <span>截面位置</span><span>5.75 <small>mm</small></span>
      </div>
      <ActionGroup aria-label={title + "操作"}>
        <ActionButton onClick={() => setStep("inspect")}><ArrowRight {...iconProps} />查看截面</ActionButton>
        <ActionButton tone="primary" onClick={() => setStep("saved")}><Check {...iconProps} />保存检查</ActionButton>
        {preview && <ActionButton tone="quiet" style={capsule} onClick={() => setStep("inspect")}>胶囊覆盖</ActionButton>}
      </ActionGroup>
      <p className="stw-result" role="status">
        {step === "saved" ? "检查已保存" : step === "inspect" ? "查看截面 24" : "可按压试用"}
      </p>
    </section>
  );
}

function ThemeDemo() {
  const [current, set] = useState<SindreThemeOptions>({
    theme: "studio",
    mode: "light",
  });
  const value = resolveSindreTheme(current);
  const original = sindreThemePresets[value.theme];
  function change<K extends keyof SindreThemeOptions>(key: K, option: SindreThemeOptions[K]) {
    set((prev) => ({ ...prev, [key]: option }));
  }
  return (
    <main className="stw-shell">
      <header className="stw-header">
        <div><h1>主题工作台</h1><p>切换样式，再实际按下同一套组件。</p></div>
        <ActionButton tone="quiet" onClick={() => set({ theme: "studio", mode: "light" })}>
          <RotateCcw {...iconProps} />恢复示例
        </ActionButton>
      </header>
      <div className="stw-layout">
        <section className="stw-settings" aria-label="样式设置">
          <h2>样式设置</h2>
          <ChoiceField label="主题预设" value={value.theme} options={themeNames}
            onChange={(theme) => set((prev) => ({ theme, mode: prev.mode }))} />
          <ChoiceField label="显示模式" value={value.mode} options={modes} onChange={(v) => change("mode", v)} />
          <ChoiceField label="密度" value={current.density} fallback={original.density} options={densities} onChange={(v) => change("density", v)} />
          <ChoiceField label="圆角" value={current.radius} fallback={original.radius} options={radii} onChange={(v) => change("radius", v)} />
          <ChoiceField label="材质" value={current.material} fallback={original.material} options={materials} onChange={(v) => change("material", v)} />
          <ChoiceField label="动效" value={current.motion} fallback={original.motion} options={motions} onChange={(v) => change("motion", v)} />
          <label className="stw-field">
            <span>品牌色</span>
            <input type="color" value={current.brandColor ?? "#245b79"} onChange={(e) => change("brandColor", e.currentTarget.value)} />
          </label>
          {current.brandColor && <ActionButton tone="quiet" onClick={() => change("brandColor", null)}>恢复预设色</ActionButton>}
          <details className="stw-advanced">
            <summary>字体与阴影</summary>
            <ChoiceField label="字体" value={current.fontFamily ?? ""} options={[
              ["", "宿主默认"], ["ui-monospace, monospace", "等宽"],
            ]} onChange={(v) => change("fontFamily", v ?? null)} />
            <ChoiceField label="阴影" value={current.shadow ?? ""} options={[
              ["", "材质默认"], ["none", "取消"], ["0 1px 4px #15243b50", "低矮"],
            ]} onChange={(v) => change("shadow", v ?? null)} />
          </details>
        </section>
        <section className="stw-preview" aria-label="实际组件预览">
          <div className="stw-caption"><h2>当前组合</h2><span>普通按钮 · 主要操作</span></div>
          <SindreThemeProvider {...current} className="stw-plate" data-testid="theme-live">
            <SurfaceActions title="曲面检查" preview />
            <SindreThemeProvider density="compact" className="stw-nested" data-testid="theme-nested">
              <span>局部密度：紧凑</span>
              <ActionButton>测量</ActionButton>
            </SindreThemeProvider>
          </SindreThemeProvider>
          <div className="stw-caption stw-presets-caption"><h2>预设对照</h2><span>同一组件，不另造样式</span></div>
          <div className="stw-presets">
            {themeNames.map(([key, name]) => (
              <SindreThemeProvider key={key} theme={key} mode={value.mode} className="stw-plate stw-mini">
                <p>{presetDescriptions[key]}</p>
                <SurfaceActions title={name} />
              </SindreThemeProvider>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}

export const Workbench: StoryObj = { render: () => <ThemeDemo /> };
