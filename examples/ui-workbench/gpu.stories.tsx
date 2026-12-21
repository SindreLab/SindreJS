import { memo, useEffect, useRef, useState, type RefObject } from "react";
import type { Mesh } from "three";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { Scene3D, useFrame, useThree } from "sindre/3d/react";
import { ActionButton, ActionGroup } from "sindre/ui/actions";
export default { title: "Performance/Workbench canvas" } satisfies Meta;
type ProbeProps = {
  continuous: boolean;
  record: RefObject<HTMLOutputElement | null>;
};
function MeshProbe({ continuous, record }: ProbeProps) {
  const mesh = useRef<Mesh>(null);
  const count = useRef(0);
  const { gl, invalidate } = useThree();
  useEffect(() => {
    const node = record.current;
    if (!node) return;
    const ctx = gl.getContext(),
      ext = ctx.getExtension("WEBGL_debug_renderer_info");
    node.dataset.renderer = ext
      ? String(ctx.getParameter(ext.UNMASKED_RENDERER_WEBGL))
      : "unreported";
    node.dataset.api = String(ctx.getParameter(ctx.VERSION));
    invalidate();
  }, [gl, invalidate, record, continuous]);
  useFrame((_state, delta) => {
    const node = record.current;
    if (node) {
      node.dataset.frames = String(++count.current);
      node.dataset.triangles = String(gl.info.render.triangles);
      node.dataset.lastFrame = String(performance.now());
    }
    if (continuous && mesh.current) {
      mesh.current.rotation.y += Math.min(delta, 0.1) * 0.4;
      invalidate();
    }
  });
  return (
    <mesh ref={mesh}>
      <torusKnotGeometry args={[1.2, 0.37, 512, 32]} />
      <meshStandardMaterial color="#51896b" roughness={0.7} />
    </mesh>
  );
}
const Canvas = memo(function Canvas(props: ProbeProps) {
  return (
    <Scene3D
      className="sw-benchcanvas"
      frameloop="demand"
      controls={false}
      dpr={1}
      camera={{ position: [3, 2, 4.5], fov: 45 }}
      fallback={<p>WebGL 不可用</p>}
    >
      <MeshProbe {...props} />
    </Scene3D>
  );
});
function Probe() {
  const [continuous, setContinuous] = useState(false),
    [active, setActive] = useState(false),
    [busy, setBusy] = useState(false);
  const record = useRef<HTMLOutputElement>(null);
  return (
    <main className="sw-fixture">
      <h1>工作台渲染探针</h1>
      <p>
        真实 Scene3D
        按需渲染，无扫描数据。开始转动会主动刷新；参照线与忙态仅影响相邻 UI。
      </p>
      <ActionGroup aria-label="渲染操作">
        <ActionButton
          aria-pressed={continuous}
          onClick={() => setContinuous(!continuous)}
        >
          连续转动
        </ActionButton>
        <ActionButton aria-pressed={active} onClick={() => setActive(!active)}>
          参照线
        </ActionButton>
        <ActionButton tone="primary" onClick={() => setBusy(!busy)}>切换忙态</ActionButton>
        <ActionButton loading={busy}>后台任务</ActionButton>
      </ActionGroup>
      <output ref={record} data-gpu-probe="" aria-label="浏览器渲染记录" />
      <Canvas record={record} continuous={continuous} />
    </main>
  );
}
export const DemandMode: StoryObj = { render: () => <Probe /> };
