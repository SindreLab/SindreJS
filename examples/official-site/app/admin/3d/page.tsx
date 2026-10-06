"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Download, Plus, Redo2, RefreshCw, RotateCcw, Save, Trash2, Undo2, Upload, X } from "lucide-react";
import { create_history, create_safe_storage, debounce, download_blob, HttpError, load, save_file_with_picker, to_slug } from "sindrejs/general";
import { save as save3d, save_blob as save3d_blob } from "sindrejs/general/3d";
import { admin_api as api, admin_error_message } from "../../lib/admin-client";
import { is_scene_document, MAX_SCENE_COORDINATE, MAX_SCENE_POINTS, type Scene, type ScenePoint } from "../../lib/scene";
import { dispose_object, get_catmull_rom_points, get_path_cache, get_polyline_length, get_surface_path, load_model, set_camera_to_object } from "sindrejs/utils3d";
import { use_unsaved_changes_guard } from "sindrejs/utilsui/react";
// The example installs three at runtime; SindreJS keeps it an optional peer.
import * as THREE from "three";
import type { Object3D } from "three";
import { AdminTopbar } from "../../components/admin-topbar";

type Point = ScenePoint;
const initialPoints: Point[] = [[-1.8, 0, -1], [-.7, .8, 0], [.4, -.2, 1], [1.8, .7, .2]];
const MAX_MODEL_BYTES = 100 * 1024 * 1024;
const MAX_SCENE_FILE_BYTES = 64_000;
const sceneDraftKey = "sindrejs:scene-draft";
type SceneDraft = { sceneId: string; name: string; points: Point[]; updatedAt: string };
const browserStorage = create_safe_storage();
function readSceneDraft(): SceneDraft | null { try { const value = JSON.parse(browserStorage.get(sceneDraftKey) ?? "null") as Partial<SceneDraft> | null; return value && typeof value.sceneId === "string" && typeof value.name === "string" && Array.isArray(value.points) && typeof value.updatedAt === "string" ? value as SceneDraft : null; } catch { return null; } }
function removeSceneDraft() { browserStorage.remove(sceneDraftKey); }

export default function ThreeWorkspacePage() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modelCanvasRef = useRef<HTMLCanvasElement>(null); const modelRef = useRef<Object3D | null>(null);
  const dragRef = useRef<{ index: number; pointerId: number; startX: number; startY: number; start: Point[]; started: boolean } | null>(null);
  const historyRef = useRef<ReturnType<typeof create_history<Point[]>> | null>(null);
  if (!historyRef.current) historyRef.current = create_history(initialPoints, { limit: 100, equals: pointsEqual });
  const [, refreshHistory] = useState(0);
  const [sceneId, setSceneId] = useState("scene-main"); const [sceneUpdatedAt, setSceneUpdatedAt] = useState(""); const [sceneName, setSceneName] = useState("主路径演示"); const [savedSceneName, setSavedSceneName] = useState("主路径演示"); const [savedPoints, setSavedPoints] = useState<Point[]>(initialPoints); const [selected, setSelected] = useState(0); const [length, setLength] = useState(0); const [modelInfo, setModelInfo] = useState("未导入模型"); const [modelFile, setModelFile] = useState(""); const [modelBusy, setModelBusy] = useState(false); const [sceneSaving, setSceneSaving] = useState(false); const [reloadNeeded, setReloadNeeded] = useState(false); const [modelRevision, setModelRevision] = useState(0); const [notice, setNotice] = useState("正在加载场景…");
  const history = historyRef.current;
  const points = history.get();
  const pointsRef = useRef(points);
  pointsRef.current = points;
  const selectedRef = useRef(selected);
  selectedRef.current = selected;
  const sampledRef = useRef(get_catmull_rom_points(initialPoints, 96));
  const dirty = sceneName !== savedSceneName || JSON.stringify(points) !== JSON.stringify(savedPoints);
  const saveLocalDraft = useMemo(() => debounce((draft: SceneDraft) => { if (!browserStorage.set(sceneDraftKey, JSON.stringify(draft))) setNotice("本地场景草稿无法保存，请检查浏览器存储权限"); }, 700), []);
  const saveScene = useCallback(async () => { if (sceneSaving || !dirty) return; setSceneSaving(true); setNotice("保存中…"); try { const result = await api.post<{ scene: Scene }>("/api/admin/scenes", { id: sceneId, updatedAt: sceneUpdatedAt, name: sceneName, points }); saveLocalDraft.cancel(); removeSceneDraft(); setSceneId(result.scene.id); setSceneUpdatedAt(result.scene.updatedAt); setSavedSceneName(result.scene.name); setSavedPoints(result.scene.points); setReloadNeeded(false); setNotice(`已通过 general 保存 ${result.scene.name}`); } catch (error) { if (error instanceof HttpError && error.status === 409) { setReloadNeeded(true); setNotice("检测到场景版本冲突，请重新加载最新版本"); } else setNotice(admin_error_message(error, "保存场景")); } finally { setSceneSaving(false); } }, [dirty, points, saveLocalDraft, sceneId, sceneName, sceneSaving, sceneUpdatedAt]);
  useEffect(() => { sampledRef.current = get_catmull_rom_points(points, 96); setLength(get_polyline_length(sampledRef.current)); }, [points]);
  useEffect(() => { if (dirty) saveLocalDraft({ sceneId, name: sceneName, points: clonePoints(points), updatedAt: sceneUpdatedAt }); }, [dirty, points, saveLocalDraft, sceneId, sceneName, sceneUpdatedAt]);
  useEffect(() => () => saveLocalDraft.cancel(), [saveLocalDraft]);
  async function reloadScene(recover = false) { if (!recover && dirty && !window.confirm("当前场景有未保存修改，确定重新加载服务器版本吗？")) return; setNotice("正在重新加载场景…"); try { const { scene } = await api.get<{ scene: Scene }>("/api/admin/scenes"); const draft = recover ? readSceneDraft() : null; const canRecover = draft?.sceneId === scene.id && draft.updatedAt === scene.updatedAt && is_scene_document(draft); const restore = Boolean(canRecover && draft && window.confirm("发现本地未提交的 3D 场景草稿，是否恢复？")); const nextPoints = restore && draft ? draft.points : scene.points; setSceneId(scene.id); setSceneUpdatedAt(scene.updatedAt); setSceneName(restore && draft ? draft.name : scene.name); setSavedSceneName(scene.name); history.reset(clonePoints(nextPoints)); refreshHistory((value) => value + 1); setSavedPoints(clonePoints(scene.points)); setSelected((current) => Math.min(current, nextPoints.length - 1)); setReloadNeeded(false); setNotice(restore ? "已恢复本地 3D 草稿" : `已加载最新版本 ${scene.name}`); } catch (error) { setNotice(admin_error_message(error, "读取场景")); } }
  useEffect(() => { void reloadScene(true); }, []);
  use_unsaved_changes_guard(dirty);
  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") { event.preventDefault(); void saveScene(); return; }
      const target = event.target as HTMLElement | null;
      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target?.isContentEditable) return;
      if (!(event.ctrlKey || event.metaKey)) return;
      if (event.key.toLowerCase() === "z") { event.preventDefault(); event.shiftKey ? redo() : undo(); }
      else if (event.key.toLowerCase() === "y") { event.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [history, saveScene]);
  useEffect(() => {
    const canvas = canvasRef.current; if (!canvas) return;
    const surfaceMesh = create_demo_mesh(); const surfacePath = get_surface_path([[-2, 0, -1.5], [2, 0, 1.5]], false, get_path_cache(), () => surfaceMesh); const context = canvas.getContext("2d"); if (!context) return;
    let frame = 0; let rotation = 0; const resize = () => { const rect = canvas.getBoundingClientRect(); const ratio = Math.min(window.devicePixelRatio, 2); canvas.width = rect.width * ratio; canvas.height = rect.height * ratio; context.setTransform(ratio, 0, 0, ratio, 0, 0); }; resize(); window.addEventListener("resize", resize);
    const project = (point: Point) => { const [x, y, z] = point; const c = Math.cos(rotation), s = Math.sin(rotation); const rx = x * c - z * s; const rz = x * s + z * c; const scale = 105 / (5.4 - rz); return [canvas.clientWidth / 2 + rx * scale, canvas.clientHeight / 2 - y * scale] as const; };
    const selectPoint = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const x = event.clientX - rect.left, y = event.clientY - rect.top;
      let hit = -1, distance = 18;
      pointsRef.current.forEach((point, index) => { const [px, py] = project(point); const next = Math.hypot(px - x, py - y); if (next <= distance) { hit = index; distance = next; } });
      if (hit >= 0) {
        setSelected(hit);
        dragRef.current = { index: hit, pointerId: event.pointerId, startX: x, startY: y, start: clonePoints(history.get()), started: false };
        canvas.setPointerCapture(event.pointerId);
      }
    };
    const movePoint = (event: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.pointerId !== event.pointerId) return;
      const point = drag.start[drag.index]!;
      const dx = event.clientX - canvas.getBoundingClientRect().left - drag.startX;
      const dy = event.clientY - canvas.getBoundingClientRect().top - drag.startY;
      const c = Math.cos(rotation), s = Math.sin(rotation);
      const rz = point[0] * s + point[2] * c;
      const scale = 105 / Math.max(1, 5.4 - rz);
      const next = drag.start.map((item, index) => index === drag.index ? [bound(point[0] + dx / scale), bound(point[1] - dy / scale), point[2]] as Point : item);
      if (!drag.started) { history.commit(clonePoints(next)); drag.started = true; }
      else history.replace(clonePoints(next));
      refreshHistory((value) => value + 1);
    };
    const endPoint = (event: PointerEvent) => {
      if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
      if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    };
    canvas.addEventListener("pointerdown", selectPoint);
    canvas.addEventListener("pointermove", movePoint);
    canvas.addEventListener("pointerup", endPoint);
    canvas.addEventListener("pointercancel", endPoint);
    const draw = () => { const currentPoints = pointsRef.current; const sampled = sampledRef.current; const currentSelected = selectedRef.current; const width = canvas.clientWidth, height = canvas.clientHeight; context.clearRect(0, 0, width, height); context.fillStyle = "#101b35"; context.fillRect(0, 0, width, height); context.strokeStyle = "#34456d"; context.lineWidth = 1; for (let x = -4; x <= 4; x += .5) { const a = project([x, -.65, -2]), b = project([x, -.65, 2]); context.beginPath(); context.moveTo(...a); context.lineTo(...b); context.stroke(); } for (let z = -2; z <= 2; z += .5) { const a = project([-4, -.65, z]), b = project([4, -.65, z]); context.beginPath(); context.moveTo(...a); context.lineTo(...b); context.stroke(); } context.strokeStyle = "#9dc0ff"; context.lineWidth = 3; context.beginPath(); sampled.forEach((point, index) => { const projected = project(point); if (index === 0) context.moveTo(...projected); else context.lineTo(...projected); }); context.stroke(); context.strokeStyle = "#ff8f70"; context.lineWidth = 2; context.beginPath(); surfacePath.forEach((point, index) => { const projected = project(point); if (index === 0) context.moveTo(...projected); else context.lineTo(...projected); }); context.stroke(); currentPoints.forEach((point, index) => { const [x, y] = project(point); context.fillStyle = index === currentSelected ? "#ffffff" : "#ffd166"; context.beginPath(); context.arc(x, y, index === currentSelected ? 8 : 5, 0, Math.PI * 2); context.fill(); }); const [mx, my] = project([0, 0, 0]); context.fillStyle = "#3f7cff"; context.beginPath(); context.arc(mx, my, 25, 0, Math.PI * 2); context.fill(); context.fillStyle = "#bcd1ff"; context.font = "12px sans-serif"; context.fillText("SindreJS 3D Path", 18, 28); rotation += .006; frame = requestAnimationFrame(draw); }; draw();
    return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); canvas.removeEventListener("pointerdown", selectPoint); canvas.removeEventListener("pointermove", movePoint); canvas.removeEventListener("pointerup", endPoint); canvas.removeEventListener("pointercancel", endPoint); };
  }, []);
  useEffect(() => {
    const canvas = modelCanvasRef.current; const object = modelRef.current; if (!canvas) return; if (!object) { canvas.width = canvas.width; return; }
    try {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      const scene = new THREE.Scene(); scene.background = new THREE.Color("#101b35"); scene.add(new THREE.HemisphereLight(0xffffff, 0x34456d, 2)); const light = new THREE.DirectionalLight(0xffffff, 3); light.position.set(4, 6, 5); scene.add(light); scene.add(object);
      const camera = new THREE.PerspectiveCamera(45, 1, .01, 1000); camera.position.set(3, 2, 5); const resize = () => { const rect = canvas.getBoundingClientRect(); renderer.setSize(rect.width, rect.height, false); camera.aspect = rect.width / Math.max(rect.height, 1); camera.updateProjectionMatrix(); }; resize(); window.addEventListener("resize", resize); set_camera_to_object(camera, object, 1.35);
      let frame = 0; const animate = () => { object.rotation.y += .004; renderer.render(scene, camera); frame = requestAnimationFrame(animate); }; animate();
      return () => { cancelAnimationFrame(frame); window.removeEventListener("resize", resize); scene.remove(object); renderer.dispose(); };
    } catch (error) { setNotice(`模型预览失败：${error instanceof Error ? error.message : "WebGL 不可用"}`); }
  }, [modelRevision]);
  useEffect(() => () => { if (modelRef.current) dispose_object(modelRef.current, { textures: true }); }, []);
  function commitPoints(next: Point[]) { history.commit(clonePoints(next)); refreshHistory((value) => value + 1); }
  function updatePoint(axis: number, value: string) { const number = Number(value); if (!Number.isFinite(number)) return; commitPoints(points.map((point, index) => index === selected ? point.map((item, itemIndex) => itemIndex === axis ? bound(number) : item) as Point : point)); }
  function addPoint() { if (points.length >= MAX_SCENE_POINTS) { setNotice(`控制点不能超过 ${MAX_SCENE_POINTS} 个`); return; } const last = points.at(-1) ?? [0, 0, 0]; commitPoints([...points, [last[0] + .5, last[1], last[2]]]); setSelected(points.length); }
  function removePoint() { if (points.length <= 2) return; commitPoints(points.filter((_, index) => index !== selected)); setSelected(Math.max(0, selected - 1)); }
  function undo() { if (history.can_undo()) { history.undo(); refreshHistory((value) => value + 1); setNotice("已撤销上一步编辑"); } }
  function redo() { if (history.can_redo()) { history.redo(); refreshHistory((value) => value + 1); setNotice("已恢复下一步编辑"); } }
  function resetPoints() { if (dirty && window.confirm("放弃未保存的场景修改并恢复到上次保存状态吗？")) { saveLocalDraft.cancel(); removeSceneDraft(); history.reset(clonePoints(savedPoints)); refreshHistory((value) => value + 1); setSceneName(savedSceneName); setNotice("已恢复上次保存的状态"); } }
  async function exportScene() { const filename = `${to_slug(sceneName, "sindrejs-scene")}.json`; const value = { id: sceneId, name: sceneName, points, updatedAt: sceneUpdatedAt }; try { await save_file_with_picker(value, { suggestedName: filename, types: [{ description: "JSON scene", accept: { "application/json": [".json"] } }] }); setNotice("已通过 general 导出 3D 场景 JSON"); } catch (error) { if (error instanceof DOMException && error.name === "AbortError") { setNotice("已取消场景导出"); return; } if (error instanceof Error && error.message.includes("File System Access")) { download_blob(JSON.stringify(value), filename, "application/json"); setNotice("当前浏览器不支持文件选择器，已改用下载方式导出场景"); return; } setNotice(`场景导出失败：${error instanceof Error ? error.message : "无法写入文件"}`); } }
  async function importScene(file: File) { try { const value = await load<unknown>(file, { maxBytes: MAX_SCENE_FILE_BYTES }); if (!is_scene_document(value)) throw new Error("场景文件格式无效"); if (dirty && !window.confirm("当前场景有未保存修改，确定导入并覆盖吗？")) return; history.commit(clonePoints(value.points)); refreshHistory((current) => current + 1); setSelected((current) => Math.min(current, value.points.length - 1)); setSceneName(value.name); setReloadNeeded(false); setNotice("已通过 general 导入 3D 场景 JSON；保存后写入后台"); } catch (error) { setNotice(`场景导入失败：${error instanceof Error ? error.message : "文件无法读取"}`); } }
  function clearModel() { if (modelRef.current) dispose_object(modelRef.current, { textures: true }); modelRef.current = null; setModelFile(""); setModelInfo("未导入模型"); setModelRevision((value) => value + 1); setNotice("已通过 utils3d 释放模型资源"); }
  async function exportModel() {
    if (!modelRef.current) return;
    try {
      await save_file_with_picker(modelRef.current, { suggestedName: `${modelFile.split(".")[0] || "sindrejs-model"}.glb`, types: [{ description: "GLB model", accept: { "model/gltf-binary": [".glb"] } }] }, save3d);
      setNotice("已通过 sindrejs/general/3d 导出 GLB 模型");
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") { setNotice("已取消模型导出"); return; }
      if (error instanceof Error && error.message.includes("File System Access")) { try { const filename = `${modelFile.split(".")[0] || "sindrejs-model"}.glb`; download_blob(await save3d_blob(modelRef.current, filename), filename); setNotice("当前浏览器不支持文件选择器，已改用下载方式导出模型"); } catch (fallbackError) { setNotice(`模型导出失败：${fallbackError instanceof Error ? fallbackError.message : "无法下载模型"}`); } return; }
      setNotice(`模型导出失败：${error instanceof Error ? error.message : "无法写入文件"}`);
    }
  }
  async function importModel(file: File) { if (file.size > MAX_MODEL_BYTES) { setNotice("模型导入失败：文件不能超过 100 MB"); return; } setModelBusy(true); setNotice(`正在解析 ${file.name}…`); try { const loaded = await load_model(await file.arrayBuffer(), file.name); if (modelRef.current) dispose_object(modelRef.current, { textures: true }); modelRef.current = loaded.object; setModelFile(file.name); setModelInfo(`${file.name} · ${loaded.format.toUpperCase()} · ${loaded.meshes} 个网格 · ${loaded.vertices} 个顶点`); setModelRevision((value) => value + 1); setNotice(`已通过 utils3d 解析并载入 ${file.name}`); } catch (error) { setNotice(`模型导入失败：${error instanceof Error ? error.message : "格式不受支持"}；已保留当前模型`); } finally { setModelBusy(false); } }
  const activePoint = points[selected] ?? points[0];
  return <main className="admin-shell"><AdminTopbar section="3D WORKSPACE" /><div className="three-workspace"><div className="editor-toolbar"><div><span className="admin-kicker">UTILS3D PLAYGROUND</span><h1>3D 工作台</h1><p>编辑控制点，导入模型，实时观察样条路径和网格表面最短路径。</p></div><div className="editor-actions"><button className="admin-secondary" onClick={() => void reloadScene()} disabled={sceneSaving}><RefreshCw size={15} />重新加载</button><button className="admin-secondary" onClick={() => void exportScene()} disabled={sceneSaving}><Download size={15} />导出 JSON</button><label className="admin-secondary"><Upload size={15} />导入 JSON<input hidden type="file" accept="application/json,.json" onChange={(event) => { const file = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (file) void importScene(file); }} /></label><button className="admin-secondary" onClick={undo} disabled={!history.can_undo()}><Undo2 size={15} />撤销</button><button className="admin-secondary" onClick={redo} disabled={!history.can_redo()}><Redo2 size={15} />重做</button><button className="admin-secondary" onClick={resetPoints} disabled={!dirty || sceneSaving}><RotateCcw size={15} />重置</button><button className="admin-primary" onClick={() => void saveScene()} disabled={!dirty || sceneSaving}><Save size={15} />{sceneSaving ? "保存中…" : "保存场景"}</button></div></div><div className="admin-notice" role="status">{notice}{dirty && <span className="editor-dirty"> · 有未保存修改</span>}{reloadNeeded && <button className="draft-clear" onClick={() => void reloadScene()} disabled={sceneSaving}>重新加载最新版本</button>}</div><div className="three-grid"><section className="three-canvas-card"><canvas ref={canvasRef} aria-label="SindreJS 3D 场景" /><div className="three-legend"><span><i className="legend-blue" />样条路径</span><span><i className="legend-yellow" />控制点</span><span><i className="legend-surface" />表面最短路径</span></div><div className="model-import"><div className="model-import-row"><label>导入模型<input type="file" accept=".glb,.gltf,.ply,.stl,.obj" disabled={modelBusy} onChange={(event) => { const file = event.target.files?.[0]; event.currentTarget.value = ""; if (file) void importModel(file); }} /></label><div className="model-actions">{modelFile && <button className="icon-danger" onClick={clearModel} disabled={modelBusy} aria-label="清除模型"><X size={15} /></button>}{modelFile && <button className="admin-secondary" onClick={() => void exportModel()} disabled={modelBusy}>导出 GLB</button>}</div></div><small>{modelBusy ? "正在解析模型…" : modelInfo}</small></div><canvas ref={modelCanvasRef} className="model-canvas" aria-label="导入模型预览" /></section><aside className="three-inspector"><span className="admin-kicker">SCENE INSPECTOR</span><label className="scene-name-label">场景名称<input maxLength={100} value={sceneName} onChange={(event) => setSceneName(event.target.value)} /></label><div className="point-toolbar"><h2>控制点</h2><button className="admin-secondary" onClick={addPoint} disabled={points.length >= MAX_SCENE_POINTS}><Plus size={14} />添加</button></div><div className="point-list">{points.map((point, index) => <button className={`point-item ${index === selected ? "selected" : ""}`} key={`${index}-${point.join("-")}`} onClick={() => setSelected(index)}><strong>P{index + 1}</strong><span>{point.map((value) => value.toFixed(2)).join(" / ")}</span></button>)}</div><div className="point-editor"><div className="point-editor-head"><strong>P{selected + 1} 坐标</strong><button className="icon-danger" onClick={removePoint} disabled={points.length <= 2} aria-label="删除控制点"><Trash2 size={15} /></button></div>{activePoint.map((value, axis) => <label key={axis}>{["X", "Y", "Z"][axis]}<input type="number" min={-1000000} max={1000000} step="0.1" value={value} onChange={(event) => updatePoint(axis, event.target.value)} /></label>)}</div><div className="three-stat"><strong>{points.length}</strong><span>控制点</span></div><div className="three-stat"><strong>{length.toFixed(2)}</strong><span>样条长度</span></div></aside></div></div></main>;
}

function pointsEqual(a: Point[], b: Point[]) { return JSON.stringify(a) === JSON.stringify(b); }
function bound(value: number) { return Math.max(-MAX_SCENE_COORDINATE, Math.min(MAX_SCENE_COORDINATE, value)); }
function clonePoints(points: Point[]): Point[] { return points.map((point) => [...point] as Point); }

function create_demo_mesh() {
  const size = 5; const verts = new Float32Array(size * size * 3); const faces: number[] = [];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const index = (y * size + x) * 3; verts[index] = x - 2; verts[index + 1] = 0.15 * Math.sin(x * 1.4) * Math.cos(y * 1.2); verts[index + 2] = y - 2; }
  for (let y = 0; y < size - 1; y++) for (let x = 0; x < size - 1; x++) { const a = y * size + x; faces.push(a, a + 1, a + size + 1, a + size); }
  return { faces: new Uint32Array(faces), verts, nbFaces: faces.length / 4, nbVerts: verts.length / 3 };
}
