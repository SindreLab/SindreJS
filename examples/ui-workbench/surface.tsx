import { memo, useEffect, useLayoutEffect, useMemo, useRef, type ComponentRef } from "react";
import { Line } from "@react-three/drei";
import { BufferGeometry, Float32BufferAttribute, OrthographicCamera } from "three";
import { Grid, OrbitControls, Scene3D, useFrame, useThree } from "sindre/3d/react";

export const SECTION_COUNT = 41;
export const SECTION_STEP_MM = 0.25;
const SEGMENTS = 112;
const RADIAL_STEPS = 48;
export const SAMPLE_TRIANGLES = SEGMENTS * (2 * RADIAL_STEPS + 2);
const HEIGHT = (SECTION_COUNT - 1) * SECTION_STEP_MM / 5;
const BASE = -0.085;
const CAMERA_POSITION: [number, number, number] = [8, 6.7, 11];
const TARGET: [number, number, number] = [0, 0.62, 0];
const CAMERA = { position: CAMERA_POSITION, near: 0.1, far: 65 };
type Point = [number, number, number];
export type SurfaceMode = "实体" | "轮廓";

interface SurfaceProps {
  section: number;
  lines: boolean;
  base: boolean;
  grid: boolean;
  mode: SurfaceMode;
  reset: number;
}

/** 一个闭合的合成校验块；一场景单位等于 5 mm，截面与网格共用同一高度函数。 */
function surfacePoint(r: number, angle: number, y = HEIGHT * (1 - r ** 1.8)): Point {
  const spread = r * (1 + 0.12 * Math.cos(3 * angle - 0.55) + 0.035 * Math.sin(5 * angle));
  return [
    3.55 * spread * Math.cos(angle) - 0.28 * (1 - r),
    y,
    2.56 * spread * Math.sin(angle) + 0.145 * (1 - r),
  ];
}

function makeSample() {
  const positions: number[] = surfacePoint(0, 0);
  const indices: number[] = [];
  const angle = (part: number) => 2 * Math.PI * part / SEGMENTS;
  for (let step = 1; step <= RADIAL_STEPS; step += 1) {
    for (let i = 0; i < SEGMENTS; i += 1) {
      positions.push(...surfacePoint(step / RADIAL_STEPS, angle(i)));
      const outer = 1 + (step - 1) * SEGMENTS;
      const next = (i + 1) % SEGMENTS;
      if (step === 1) indices.push(0, outer + next, outer + i);
      else {
        const inner = outer - SEGMENTS;
        indices.push(inner + i, inner + next, outer + i, inner + next, outer + next, outer + i);
      }
    }
  }
  const rim = 1 + (RADIAL_STEPS - 1) * SEGMENTS;
  const lower = positions.length / 3;
  const center = lower + SEGMENTS;
  for (let i = 0; i < SEGMENTS; i += 1) {
    const next = (i + 1) % SEGMENTS;
    positions.push(...surfacePoint(1, angle(i), BASE));
    indices.push(rim + i, rim + next, lower + i, rim + next, lower + next, lower + i);
    indices.push(center, lower + i, lower + next);
  }
  positions.push(0, BASE, 0);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

const sections: Point[][] = Array.from({ length: SECTION_COUNT }, (_, index) => {
  const ratio = index / (SECTION_COUNT - 1);
  const radius = Math.max(0.003, (1 - ratio) ** (1 / 1.8));
  return Array.from({ length: SEGMENTS + 1 }, (_, i) =>
    surfacePoint(radius, 2 * Math.PI * i / SEGMENTS, HEIGHT * ratio + 0.014),
  );
});

function makeContextLines(mode: SurfaceMode) {
  const positions: number[] = [];
  // 实体模式仅保留少量参考线，轮廓模式才显示全部截面。
  for (let ring = 0; ring < sections.length; ring += mode === "实体" ? 5 : 1) {
    const points = sections[ring];
    for (let i = 0; i < SEGMENTS; i += 1) positions.push(...points[i], ...points[i + 1]);
  }
  return new BufferGeometry().setAttribute("position", new Float32BufferAttribute(positions, 3));
}

function ReviewCamera({ reset }: { reset: number }) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const { camera, gl, invalidate, size } = useThree();
  const fit = Math.max(1, Math.min(size.width / 9.5, size.height / 7.2));
  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    const orbit = controls.current;
    const damping = orbit?.enableDamping;
    if (orbit) {
      orbit.enableDamping = false;
      orbit.update();
    }
    camera.position.fromArray(CAMERA_POSITION);
    camera.zoom = fit;
    camera.updateProjectionMatrix();
    if (orbit) {
      orbit.target.fromArray(TARGET);
      orbit.update();
      orbit.enableDamping = damping ?? true;
    }
    invalidate();
  }, [camera, fit, invalidate, reset]);
  useFrame(() => {
    // 供浏览器验收读取，同一窗口的初次绘制与相机更新；不更新 React 状态。
    const current = camera.position.toArray().map((v) => v.toFixed(4)).join(",");
    if (gl.domElement.dataset.reviewCamera !== current) gl.domElement.dataset.reviewCamera = current;
  });
  return (
    <OrbitControls ref={controls} makeDefault target={TARGET} minZoom={fit * 0.5}
      maxZoom={fit * 4} maxPolarAngle={Math.PI * 0.50} minPolarAngle={0.12}
      enableDamping dampingFactor={0.14} zoomSpeed={0.7} />
  );
}

function ReviewModel({ section, lines, base, grid, mode, reset }: SurfaceProps) {
  const sample = useMemo(makeSample, []);
  const context = useMemo(() => makeContextLines(mode), [mode]);
  useEffect(() => () => sample.dispose(), [sample]);
  useEffect(() => () => context.dispose(), [context]);
  return (
    <>
      <ReviewCamera reset={reset} />
      <directionalLight position={[-6, 5, -2]} intensity={0.85} color="#eef3fa" />
      {grid && (
        <Grid args={[13, 13]} position={[0, BASE - 0.014, 0]}
          cellSize={1} cellThickness={0.45} cellColor="#bac2cc"
          sectionSize={2} sectionThickness={0.8} sectionColor="#a6b1be"
          fadeFrom={0} fadeDistance={6.35} fadeStrength={1.55} />
      )}
      {base && mode === "实体" && (
        <mesh>
          <primitive object={sample} attach="geometry" />
          <meshStandardMaterial color="#b3b8be" roughness={0.58} metalness={0.02} />
        </mesh>
      )}
      {lines && (
        <>
          <lineSegments>
            <primitive object={context} attach="geometry" />
            <lineBasicMaterial color={mode === "实体" ? "#647080" : "#8494a7"} transparent opacity={mode === "实体" ? 0.24 : 0.61} depthWrite={false} />
          </lineSegments>
          <Line points={sections[section - 1]} color="#225fae" lineWidth={2.5} depthWrite={false} renderOrder={1} />
        </>
      )}
    </>
  );
}

/** 使用库的真实场景入口。默认按需渲染，侧栏无关操作不要求重新绘制。 */
export const Surface = memo(function Surface(props: SurfaceProps) {
  return (
    <Scene3D className="sw-surface" controls={false} orthographic camera={CAMERA}
      frameloop="demand" dpr={[1, 1.5]}
      fallback={<p className="sw-no-scene">校验块 S-04 三维视图。截面与图层信息请看旁边的面板。</p>}>
      <ReviewModel {...props} />
    </Scene3D>
  );
});
