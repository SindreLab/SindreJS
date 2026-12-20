/** Deterministic synthetic height field. No patient data, network, timers or animation loop. */
function point(rad: number, angle: number): [number, number] {
  const r =
    rad *
    (1 + 0.13 * Math.sin(3 * angle + 0.8) + 0.06 * Math.cos(5 * angle - 0.4));
  const x = Math.cos(angle) * r,
    y = Math.sin(angle) * r;
  const z = 1 - rad ** 1.55 + 0.12 * (1 - rad) * Math.sin(angle * 2 + rad * 3);
  return [
    350 + 235 * x + 85 * y + 20 * (1 - rad),
    321 + 68 * y - 41 * x - 155 * z,
  ];
}
function line(r: number) {
  return Array.from({ length: 180 }, (_, i) =>
    point(r, (i * Math.PI) / 90)
      .map((v) => v.toFixed(2))
      .join(","),
  ).join(" ");
}
const rings = Array.from({ length: 41 }, (_, i) => line((i + 1) / 41));
export function Surface({
  section,
  lines,
  base,
  grid,
  mode,
}: {
  section: number;
  lines: boolean;
  base: boolean;
  grid: boolean;
  mode: string;
}) {
  const active = Math.max(0, Math.min(40, section - 1));
  return (
    <svg
      className="sw-surface"
      viewBox="0 0 700 480"
      role="img"
      aria-label="合成曲面的等高线和当前选中的截面"
    >
      <defs>
        <pattern
          id="grid"
          width="30"
          height="30"
          patternUnits="userSpaceOnUse"
          patternTransform="matrix(1,-.16,.6,.4,4,0)"
        >
          <path d="M30 0H0V30" fill="none" stroke="#a8b9b1" strokeWidth=".65" />
        </pattern>
      </defs>
      {grid && <path d="M5 307L460 150 695 341 261 473Z" fill="url(#grid)" />}
      {base && (
        <polygon
          points={rings[40]}
          fill="#d6e4da"
          stroke="#758e7f"
          strokeWidth="1.5"
        />
      )}
      {base &&
        [...rings]
          .reverse()
          .map((pts, i) => (
            <polygon
              key={i}
              points={pts}
              fill={
                "hsl(" +
                (139 + i * 0.18) +
                " " +
                (15 + i * 0.12) +
                "% " +
                (81 + i * 0.25) +
                "%)"
              }
              stroke="none"
            />
          ))}
      {lines &&
        rings.map((pts, i) => (
          <polygon
            key={i}
            points={pts}
            fill="none"
            stroke={i % 5 === 0 ? "#526e60" : "#819a89"}
            strokeWidth={i % 5 === 0 ? 1.5 : 0.75}
            opacity={mode === "轮廓" ? 1 : 0.76}
          />
        ))}
      {lines && (
        <>
          <polygon
            points={rings[active]}
            fill="none"
            stroke="#12745c"
            strokeWidth="3"
          />
          <path
            d={`M${point((active + 1) / 41, -0.7).join(" ")} L547 132H601`}
            fill="none"
            stroke="#14785a"
            strokeWidth="1.25"
          />
          <circle
            cx={point((active + 1) / 41, -0.7)[0]}
            cy={point((active + 1) / 41, -0.7)[1]}
            r="3.5"
            fill="#14785a"
          />
          <text
            x="553"
            y="124"
            fontSize="12"
            fill="#215844"
            fontFamily="monospace"
          >
            S / {String(section).padStart(2, "0")}
          </text>
        </>
      )}
    </svg>
  );
}
