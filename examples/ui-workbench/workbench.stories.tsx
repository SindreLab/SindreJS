import { useId, useState, type CSSProperties } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Box, Check, CircleHelp, Focus, Grid2X2, Layers2, ScanLine } from "lucide-react";
import { ActionButton, ActionGroup } from "sindre/ui/actions";
import { CopyButton, DialogBox } from "sindre/ui/widgets";
import { SAMPLE_TRIANGLES, SECTION_COUNT, SECTION_STEP_MM, Surface, type SurfaceMode } from "./surface";

const meta = {
  title: "Workbench/Contour review",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;

type Review = { section: number; mode: SurfaceMode; lines: boolean; base: boolean; grid: boolean };
const STORAGE = "sindrejs-storybook:contour-review";
const INITIAL: Review = { section: 24, mode: "实体", lines: true, base: true, grid: true };

function readSession(): { view: Review; saved: boolean } {
  try {
    const raw = sessionStorage.getItem(STORAGE);
    if (raw) {
      const { section, mode, lines, base, grid } = JSON.parse(raw) as Partial<Review>;
      if (
        typeof section === "number" && Number.isInteger(section) && section > 0 && section <= SECTION_COUNT &&
        (mode === "实体" || mode === "轮廓") &&
        typeof lines === "boolean" && typeof base === "boolean" && typeof grid === "boolean"
      ) return { view: { section, mode, lines, base, grid }, saved: true };
    }
  } catch { /* 隐私模式或无效旧值仍可操作。 */ }
  return { view: INITIAL, saved: false };
}

function Workbench() {
  const [review, setReview] = useState(readSession);
  const [reset, setReset] = useState(0);
  const [open, setOpen] = useState(false);
  const [storageError, setStorageError] = useState(false);
  const positionId = useId();
  const view = review.view;
  const slice = String(view.section).padStart(2, "0");
  const height = ((view.section - 1) * SECTION_STEP_MM).toFixed(2);
  const progress = { "--sw-range-progress": `${(view.section - 1) / (SECTION_COUNT - 1) * 100}%` } as CSSProperties;
  const display = [
    { key: "base", label: "模型表面", icon: Layers2 },
    { key: "lines", label: "等高线", icon: ScanLine },
    { key: "grid", label: "参考网格", icon: Grid2X2 },
  ] as const;
  const change = (next: Partial<Review>) => {
    setReview((current) => ({ view: { ...current.view, ...next }, saved: false }));
    setStorageError(false);
  };
  const save = () => {
    try {
      sessionStorage.setItem(STORAGE, JSON.stringify(view));
      setReview({ view, saved: true });
      setStorageError(false);
    } catch {
      setStorageError(true);
    }
  };

  return (
    <main className="sw-app">
      <header className="sw-shellbar">
        <div className="sw-document">
          <span className="sw-document-icon" aria-hidden="true"><Layers2 size={18} strokeWidth={1.7} /></span>
          <h1>曲面检查</h1>
          <span aria-hidden="true" className="sw-document-sep" />
          <span className="sw-filename">校验块 S-04</span>
        </div>
        <div className="sw-header-actions">
          <ActionButton tone="quiet" aria-label="查看快捷说明" title="使用说明" onClick={() => setOpen(true)}>
            <CircleHelp size={16} aria-hidden="true" />
          </ActionButton>
          <ActionButton tone="primary" onClick={save}>
            <Check size={15} strokeWidth={2} aria-hidden="true" />
            保存检查
          </ActionButton>
        </div>
      </header>

      <div className="sw-tools" role="group" aria-label="画布操作">
        <span className="sw-tool-caption">视图</span>
        <ActionGroup aria-label="视图模式">
          {(["实体", "轮廓"] as const).map((mode) => (
            <ActionButton key={mode} aria-pressed={view.mode === mode} onClick={() => change({ mode })}>
              {mode}
            </ActionButton>
          ))}
        </ActionGroup>
        <span className="sw-divider" aria-hidden="true" />
        <ActionButton tone="quiet" onClick={() => setReset((count) => count + 1)}>
          <Focus size={15} strokeWidth={1.75} aria-hidden="true" />
          复位视图
        </ActionButton>
      </div>

      <div className="sw-board">
        <section className="sw-viewport" aria-label="模型视图">
          <Surface {...view} reset={reset} />
          <span className="sw-viewtag">正交视图</span>
          {view.lines && (
            <div className="sw-section-key">
              <i aria-hidden="true" />
              <span>截面 {slice}</span>
              <b>{height} mm</b>
            </div>
          )}
        </section>

        <aside className="sw-rail" aria-labelledby="sw-layer-heading">
          <h2 className="sw-section-title" id="sw-layer-heading">场景</h2>
          <div className="sw-model-row">
            <Box size={17} strokeWidth={1.7} aria-hidden="true" />
            <span><b>校验块 S-04</b><small>三角网格</small></span>
          </div>
          <fieldset>
            <legend>显示</legend>
            {display.map(({ key, label, icon: Icon }) => (
              <label key={key} className="sw-layer">
                <Icon size={15} strokeWidth={1.65} aria-hidden="true" />
                <span>{label}</span>
                <input type="checkbox" checked={view[key]} onChange={(e) => change({ [key]: e.target.checked })} />
              </label>
            ))}
          </fieldset>
        </aside>

        <aside className="sw-inspector" aria-labelledby="sw-section-heading">
          <h2 className="sw-section-title" id="sw-section-heading">截面参数</h2>
          <div className="sw-inspector-fields">
            <div className="sw-inspector-index">
              <span>当前截面</span>
              <p><b>{slice}</b><small> / {SECTION_COUNT}</small></p>
            </div>
            <div className="sw-range">
              <div><label htmlFor={positionId}>截面位置</label><output htmlFor={positionId} aria-hidden="true">{height} mm</output></div>
              <input id={positionId} type="range" min="1" max={SECTION_COUNT} value={view.section} style={progress}
                aria-valuetext={`第 ${view.section} 个截面，${height} 毫米`}
                onChange={(e) => change({ section: Number(e.target.value) })} />
              <div className="sw-range-labels" aria-hidden="true"><span>0</span><span>10 mm</span></div>
            </div>
            <dl className="sw-readouts">
              <div><dt>截面间距</dt><dd>{SECTION_STEP_MM.toFixed(2)} mm</dd></div>
            </dl>
            <CopyButton value={`S-04 / S-${slice}`} label="复制截面编号" />
          </div>
        </aside>
      </div>

      <footer className="sw-foot">
        <span role="status">{storageError ? "当前标签页无法保存检查" : review.saved ? "检查已保存在本次会话中" : "未保存"}</span>
        <span className="sw-model-meta">{SAMPLE_TRIANGLES.toLocaleString("zh-CN")} 面<span aria-hidden="true">·</span>合成样件</span>
      </footer>

      <DialogBox open={open} onOpenChange={setOpen} title="视图操作"
        footer={<ActionButton tone="primary" onClick={() => setOpen(false)}>知道了</ActionButton>}>
        <p>拖动旋转视图，滚轮缩放。用 Tab 切换控件，方向键调整截面。保存会记住本标签页的截面、模式和图层设置。</p>
      </DialogBox>
    </main>
  );
}
export const Workspace: Story = { render: () => <Workbench /> };
