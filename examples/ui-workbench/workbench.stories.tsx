import { useState } from "react";
import type { Meta, StoryObj } from "@storybook/react-vite";
import {
  Activity,
  Box,
  Check,
  ChevronRight,
  CircleHelp,
  Crosshair,
  Grid2X2,
  Layers,
  SlidersHorizontal,
  SquareStack,
} from "lucide-react";
import { ActionButton, ActionGroup } from "sindre/ui/actions";
import { CopyButton, DialogBox } from "sindre/ui/widgets";
import { Surface } from "./surface";

const meta = {
  title: "Workbench/Contour review",
  parameters: { layout: "fullscreen" },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
function Workbench() {
  const [section, setSection] = useState(24),
    [mode, setMode] = useState("实体"),
    [grid, setGrid] = useState(true);
  const [lines, setLines] = useState(true),
    [base, setBase] = useState(true),
    [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false),
    [saved, setSaved] = useState(false);
  const values = [
    { name: "等高线", checked: lines, change: setLines, icon: Activity },
    { name: "模型表面", checked: base, change: setBase, icon: Layers },
    { name: "参考网格", checked: grid, change: setGrid, icon: Grid2X2 },
  ];
  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      await new Promise((resolve) => setTimeout(resolve, 650));
      setSaved(true);
    } finally {
      setSaving(false);
    }
  };
  return (
    <main className="sw-app">
      <div className="sw-shellbar">
        <span className="sw-brand">
          <span className="sw-badge">
            <Layers size={19} />
          </span>
          Sindre<span className="sw-wordmark">Workbench</span>
        </span>
        <span className="sw-slash">/</span>
        <span className="sw-crumb">组件工作台</span>
        <ChevronRight size={14} />
        <strong>曲面检查</strong>
        <span className="sw-end">
          LOCAL <i /> 本地示例
        </span>
      </div>
      <div className="sw-page">
        <header className="sw-intro">
          <div>
            <p className="sw-kicker">
              <span>03</span> GEOMETRY SYSTEMS
            </p>
            <h1>曲面检查</h1>
            <p>查看模型轮廓，比较不同截面并保存检查状态。</p>
          </div>
          <div className="sw-header-actions">
            <ActionButton
              tone="quiet"
              aria-label="查看快捷说明"
              onClick={() => setOpen(true)}
            >
              <CircleHelp size={16} />
              使用说明
            </ActionButton>
            <ActionButton tone="primary" onClick={save} loading={saving}>
              <Check size={16} />
              {saved ? "已保存" : "保存检查"}
            </ActionButton>
          </div>
        </header>
        <div className="sw-board">
          <aside className="sw-rail">
            <div className="sw-section-title">
              <Layers size={15} />
              场景图层
            </div>
            <div className="sw-project">
              <span className="sw-file">
                <Box size={19} />
              </span>
              <span>
                <b>试块 S-04</b>
                <small>REFERENCE SURFACE</small>
              </span>
            </div>
            <fieldset>
              <legend>显示内容</legend>
              {values.map(({ name, checked, change, icon: Icon }) => (
                <label key={name} className="sw-layer">
                  <Icon size={16} />
                  <span>{name}</span>
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={(e) => {
                      change(e.target.checked);
                      setSaved(false);
                    }}
                  />
                </label>
              ))}
            </fieldset>
            <div className="sw-railfoot">
              <small>数据来源</small>
              <b>程序生成样例</b>
              <span>仅用于组件与交互验收</span>
            </div>
          </aside>
          <section className="sw-viewport" aria-label="模型视图">
            <div className="sw-viewbar">
              <b>
                <Crosshair size={15} />
                模型视图
              </b>
              <ActionGroup aria-label="视图模式">
                {["实体", "轮廓"].map((v) => (
                  <ActionButton
                    key={v}
                    aria-pressed={mode === v}
                    onClick={() => {
                      setMode(v);
                      setSaved(false);
                    }}
                  >
                    {v}
                  </ActionButton>
                ))}
              </ActionGroup>
            </div>
            <div className="sw-frame">
              <div className="sw-framehead">
                <i /> 正交视图 <span>ISO / 01</span>
              </div>
              <Surface
                base={base && mode !== "轮廓"}
                lines={lines}
                grid={grid}
                section={section}
                mode={mode}
              />
              <div className="sw-coordinates">
                <span>X</span> <span>Y</span> <span>Z</span>
              </div>
              <div className="sw-scale">10 mm</div>
            </div>
            <div className="sw-bottom">
              <span>
                <i /> 视图就绪
              </span>
              <span>
                41 条轮廓<span className="sw-sep">/</span>单位 mm
              </span>
            </div>
          </section>
          <aside className="sw-inspector">
            <div className="sw-section-title">
              <SlidersHorizontal size={15} />
              截面参数
            </div>
            <div className="sw-index">
              <small>当前截面</small>
              <b>
                {String(section).padStart(2, "0")}
                <em>/ 41</em>
              </b>
            </div>
            <label className="sw-range" htmlFor="sw-section-position">
              截面位置{" "}
              <output aria-hidden="true">
                {Math.round((section / 41) * 100)}%
              </output>
              <input
                id="sw-section-position"
                aria-label="截面位置"
                type="range"
                min="1"
                max="41"
                value={section}
                onChange={(e) => {
                  setSection(Number(e.target.value));
                  setSaved(false);
                }}
              />
            </label>
            <div className="sw-readouts">
              <div>
                <span>显示模式</span>
                <b>{mode}</b>
              </div>
              <div>
                <span>轮廓间隔</span>
                <b>0.25 mm</b>
              </div>
              <div>
                <span>样例编号</span>
                <b>S-04</b>
              </div>
            </div>
            <CopyButton value={`S-04 / S-${section}`} label="复制截面编号" />
            <p className="sw-hint">切换图层或拖动滑块，画布会同步更新。</p>
          </aside>
        </div>
        <div className="sw-foot">
          <span>
            <SquareStack size={14} /> SindreJS <b>/</b> UI 组件库
          </span>
          <span role="status">
            {saving
              ? "正在保存当前检查"
              : saved
                ? "检查已保存在本次会话中"
                : "合成数据 · 本地预览"}
          </span>
        </div>
      </div>
      <DialogBox
        open={open}
        onOpenChange={setOpen}
        title="曲面检查说明"
        description="这是一个可操作的公共组件示例。"
        footer={
          <ActionButton tone="primary" onClick={() => setOpen(false)}>
            知道了
          </ActionButton>
        }
      >
        <p>
          用 Tab
          切换操作，用空格切换图层，用方向键调整截面。保存只影响本次会话。
        </p>
      </DialogBox>
    </main>
  );
}
export const Workspace: Story = { render: () => <Workbench /> };
