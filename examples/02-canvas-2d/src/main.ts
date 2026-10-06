import { get_annotation_hit, get_image_point, show_annotation, type Annotation } from "sindrejs/utils2d";

const canvas = document.querySelector<HTMLCanvasElement>("#canvas")!;
const status = document.querySelector<HTMLParagraphElement>("#status")!;
const context = canvas.getContext("2d")!;
const transform = { scale: 1, offsetX: 0, offsetY: 0 };
const annotation: Annotation = { kind: "rect", x: 180, y: 110, width: 260, height: 160 };

function draw() {
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#eef3fb";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#dce8ff";
  context.fillRect(40, 40, 640, 340);
  show_annotation(context, annotation, transform, { stroke: "#165dff", lineWidth: 3 });
}

canvas.addEventListener("click", (event) => {
  const bounds = canvas.getBoundingClientRect();
  const imagePoint = get_image_point(
    { x: event.clientX - bounds.left, y: event.clientY - bounds.top },
    transform,
  );
  const hit = get_annotation_hit(annotation, imagePoint);
  status.textContent = hit ? "命中：矩形标注" : `未命中：(${imagePoint.x.toFixed(0)}, ${imagePoint.y.toFixed(0)})`;
});

draw();
