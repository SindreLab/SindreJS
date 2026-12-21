import { useCallback, useId, useState, type CSSProperties, type HTMLAttributes } from "react";
import { Download, Ellipsis, Eye, Layers3, PanelLeftClose, PanelLeftOpen, RotateCcw } from "lucide-react";
import { DropdownMenu, Tabs, Tooltip } from "radix-ui";
import { ActionButton, IconButton } from "sindre/ui/actions";
import { AsyncStatus, SindreUIProvider } from "sindre/ui/react";
import { DialogBox } from "sindre/ui/widgets";
import { ToastHost, show_toast } from "sindre/ui/toast";
import { radixHost } from "./radix-host";
import "sindre/ui/interactions.css";
import "./interaction-lab.css";

// The SVG and the exported JSON read exactly the same fixture coordinates.
const layers = [
  { id: "outline", name: "外轮廓", size: 1 },
  { id: "section", name: "截面线", size: .75 },
  { id: "core", name: "内轮廓", size: .43 },
] as const;
const points = (size: number) => Array.from({ length: 96 }, (_, i) => {
  const a = i * Math.PI / 48, r = 1 + .12 * Math.cos(3*a-.6) + .085*Math.sin(2*a+.55);
  return [+(156+size*94*r*Math.cos(a)).toFixed(2), +(90+size*69*r*Math.sin(a)).toFixed(2)];
});
const vectors = layers.map(layer => ({ ...layer, points: points(layer.size) }));
const full = layers.map(layer => layer.id as string);
const cssVars = (values: Record<string, number | string>) => values as CSSProperties;
const skeletonHost = { ...radixHost, Skeleton: (props: HTMLAttributes<HTMLSpanElement>) => <span {...props}/> };

export function InteractionLab() {
  const uid = useId();
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [side, setSide] = useState(true), [tab, setTab] = useState("export");
  // React 18 does not serialize the boolean inert attribute. Set the DOM property for both 18 and 19.
  const syncPanel = useCallback((node: HTMLElement | null) => { if (node) node.inert = !side; }, [side]);
  const [selection, setSelection] = useState([...full]);
  const [file, setFile] = useState("section-01"), [width, setWidth] = useState(2);
  const [labels, setLabels] = useState(true), [busySpecimen, setBusySpecimen] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const selected = vectors.filter(v => selection.includes(v.id));
  const filename = file.trim().replace(/[\\/:*?"<>|]/g, "-");
  const ready = Boolean(filename && selected.length);
  function reset() {
    setFile("section-01"); setWidth(2); setLabels(true); setSelection([...full]); setBusySpecimen(false);
  }
  function toggleLayer(id: string) {
    setSelection(old => old.includes(id) ? old.filter(x => x !== id) : [...old,id]);
  }
  function save() {
    if (!ready) return;
    const payload = { lineWidth: width, layers: selected.map(v => ({
      id: v.id, ...(labels ? { name: v.name } : {}), points: v.points,
    })) };
    const link = document.createElement("a");
    const url = URL.createObjectURL(new Blob([JSON.stringify(payload)], { type: "application/json" }));
    link.href = url; link.download = filename + ".json"; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setConfirm(false);
    show_toast({ id: uid + "-export", title: "已生成 " + filename + ".json", description: selected.length + " 个矢量图层" });
  }
  const panelId = uid + "-layers";
  return (
    <Tooltip.Provider delayDuration={240}>
      <section className="il" aria-label="交互工位">
        <header className="il-top"><div className="il-brand"><span className="il-mark" aria-hidden="true"><Layers3 size={16}/></span>图层工作台</div>
          <span className="il-divider" aria-hidden="true"/><span className="il-document">截面快照</span>
          <div className="il-bar-actions">
            <Tooltip.Root><Tooltip.Trigger asChild>
              <IconButton aria-label="还原默认值" tone="quiet" onClick={reset}><RotateCcw size={16}/></IconButton>
            </Tooltip.Trigger><Tooltip.Portal container={portal}><Tooltip.Content data-sindre-part="tooltip" className="il-tip" sideOffset={7}>还原默认值</Tooltip.Content></Tooltip.Portal></Tooltip.Root>
            <DropdownMenu.Root><DropdownMenu.Trigger asChild>
              <IconButton aria-label="更多图层操作" tone="quiet"><Ellipsis size={18}/></IconButton>
            </DropdownMenu.Trigger><DropdownMenu.Portal container={portal}>
              <DropdownMenu.Content data-sindre-part="menu" className="il-menu" sideOffset={7} align="end">
                <DropdownMenu.Item onSelect={() => setSelection([...full])}>选中全部图层</DropdownMenu.Item>
                <DropdownMenu.Item onSelect={() => setSelection([])}>清空图层选择</DropdownMenu.Item>
              </DropdownMenu.Content></DropdownMenu.Portal></DropdownMenu.Root>
          </div>
        </header>
        <div className="il-toolbar">
          <IconButton tone="quiet" aria-controls={panelId} aria-expanded={side} aria-label={side ? "收起图层栏" : "展开图层栏"} onClick={() => setSide(!side)}>
            {side ? <PanelLeftClose size={17}/> : <PanelLeftOpen size={17}/>}
          </IconButton><h1>截面快照</h1>
          <ActionButton className="il-primary" tone="primary" disabled={!ready} onClick={() => setConfirm(true)}><Download size={14}/>导出快照</ActionButton>
        </div>
        <div className="il-body">
          <aside id={panelId} aria-label="图层栏" aria-hidden={!side} ref={syncPanel} data-sindre-part="sidebar" className="il-layers">
            <div className="il-layer-inner"><h2>图层 <span>{layers.length}</span></h2>
              {layers.map((layer, i) => <button className="il-layer" data-sindre-part="card" key={layer.id} type="button"
                aria-pressed={selection.includes(layer.id)} onClick={() => toggleLayer(layer.id)}>
                <span className="il-layer-num">0{i+1}</span><span>{layer.name}</span><Eye size={13} aria-hidden="true"/>
              </button>)}
              <small>点击图层以更改导出范围。</small>
            </div>
          </aside>
          <figure className="il-figure" data-sindre-part="card">
            <figcaption><span>截面预览</span><span>A—A</span></figcaption>
            <svg viewBox="0 0 312 185" role="img" aria-label={selected.length + " 个已选矢量图层"}>
              {selected.map(v => <g key={v.id}>
                <polygon fill="none" stroke="currentColor" strokeLinejoin="round" strokeWidth={width} vectorEffect="non-scaling-stroke" points={v.points.map(p => p.join(",")).join(" ")}/>
                {labels && <text data-layer-label="" x={v.points[0][0]-6} y={v.points[0][1]-5} textAnchor="end">{v.id}</text>}
              </g>)}
            </svg>
            <div className="il-caption"><span>{selected.length ? "平面视图" : "尚未选择图层"}</span><span>XY</span></div>
          </figure>
          <section className="il-inspect" aria-label="设置面板">
            <Tabs.Root value={tab} onValueChange={setTab}>
              <Tabs.List aria-label="快照设置" data-sindre-part="tab-list" className="il-tabs"
                style={cssVars({"--sindre-tab-count": 2, "--sindre-tab-index": tab === "export" ? 0 : 1})}>
                <span aria-hidden="true" data-sindre-part="tab-indicator"/>
                <Tabs.Trigger value="export">导出设置</Tabs.Trigger><Tabs.Trigger value="preview">显示设置</Tabs.Trigger>
              </Tabs.List>
              <Tabs.Content value="export" className="il-fields">
                <label className="il-field">文件名<input data-sindre-part="field" autoComplete="off" spellCheck={false} value={file}
                  required aria-invalid={!filename} aria-describedby={!filename ? uid+"-empty" : undefined} onChange={e => setFile(e.target.value)}/></label>
                {!filename && <small id={uid+"-empty"}>请输入文件名。</small>}
                <label className="il-switch-row"><span>包含图层名称</span><input type="checkbox" role="switch" data-sindre-part="switch"
                  checked={labels} onChange={e => setLabels(e.target.checked)}/></label>
                <section className="il-range-status"><h3>导出范围 <span>{selected.length}/{layers.length}</span></h3>
                  <div role="progressbar" aria-label="已选图层" aria-valuemin={0} aria-valuemax={layers.length}
                    aria-valuenow={selected.length} aria-valuetext={`${selected.length} / ${layers.length} 个图层`} className="il-meter">
                    <span data-sindre-part="progress-fill" style={cssVars({"--sindre-progress-fraction": selected.length/layers.length})}/>
                  </div>
                </section>
              </Tabs.Content>
              <Tabs.Content value="preview" className="il-fields">
                <label className="il-field">线宽 <span className="il-measure">{width.toFixed(1)} px</span>
                  <input aria-label="线宽" type="range" data-sindre-part="slider" min="1" max="4" step=".5" value={width}
                    onChange={e => setWidth(e.target.valueAsNumber)}/></label>
                <label className="il-switch-row"><span>预览加载态</span><input type="checkbox" role="switch" data-sindre-part="switch"
                  checked={busySpecimen} onChange={e => setBusySpecimen(e.target.checked)}/></label>
                <div className="il-preview-state"><SindreUIProvider components={skeletonHost}><AsyncStatus busy={busySpecimen} loadingLabel="图层加载态示例">
                  <span>预览就绪</span>
                </AsyncStatus></SindreUIProvider></div>
              </Tabs.Content>
            </Tabs.Root>
          </section>
        </div>
        <footer className="il-footer"><span>矢量图层 <span aria-hidden="true">/</span> JSON</span><span>仅在本地生成文件</span></footer>
        <div ref={setPortal} className="il-portals"/>
        <ToastHost closeButton position="bottom-right"/>
        <DialogBox open={confirm} onOpenChange={setConfirm} title="导出快照" description="保存当前选择的矢量图层。"
          className="il-dialog" footer={<><ActionButton onClick={() => setConfirm(false)}>取消</ActionButton>
            <ActionButton tone="primary" onClick={save}>保存 JSON</ActionButton></>}>
          <div className="il-export-line"><span>{filename}.json</span><span>{selected.length} 个图层</span></div>
        </DialogBox>
      </section>
    </Tooltip.Provider>
  );
}
