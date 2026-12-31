/** Small deterministic variations in a pen line. Coordinates stay close to their
 * original positions so adjacent calendar cells keep their gaps and hit areas. */
export function penPoint(
  x: number,
  y: number,
  scale = 1,
  pass = 0,
): [number, number] {
  return [
    x + scale * (2.5 * Math.sin(y * 0.047 + 0.8) +
      1.4 * Math.sin((x + y) * 0.081) + pass * 1.3 * Math.cos(y * 0.026)),
    y + scale * (2.4 * Math.sin(x * 0.049 - 0.5) +
      1.3 * Math.sin((x - y) * 0.075) + pass * 1.4 * Math.sin(x * 0.031)),
  ];
}

const format = ([x, y]: [number, number]) =>
  `${x.toFixed(2)} ${y.toFixed(2)}`;

/** A continuous, slightly imperfect loop, with a second pass available for ink. */
export function penCircle(
  cx: number,
  cy: number,
  radius: number,
  scale = 1,
  pass = 0,
): string {
  const count = Math.max(24, Math.min(120, Math.ceil(radius * 0.38)));
  const points = Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2;
    return penPoint(
      cx + Math.cos(angle) * radius,
      cy + Math.sin(angle) * radius,
      scale,
      pass,
    );
  });
  const midpoint = (a: [number, number], b: [number, number]): [number, number] =>
    [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  return `M${format(midpoint(points[count - 1], points[0]))} ${points.map((p, i) => `Q${format(p)} ${format(midpoint(p, points[(i + 1) % count]))}`).join(" ")} Z`;
}

/** A curved, hand-drawn line using the same bounded variation. */
export function penLine(x1: number, y1: number, x2: number, y2: number, scale = 0.4) {
  const [cx, cy] = penPoint((x1 + x2) / 2, (y1 + y2) / 2, scale);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} Q${cx.toFixed(2)} ${cy.toFixed(2)} ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/** Pen-shaped annular wedge. Angles use the calendar's noon-as-zero convention.
 * For dense calendars the variation is reduced to protect very small gaps. */
export function penSector(
  cx: number, cy: number, inner: number, outer: number,
  start: number, end: number, scale = 1,
) {
  const count = Math.max(4, Math.ceil(Math.abs(end - start) * outer / 1150));
  const point = (r: number, degrees: number) => {
    const a = (degrees - 90) * Math.PI / 180;
    return format(penPoint(cx + r * Math.cos(a), cy + r * Math.sin(a), scale));
  };
  const points = [
    ...Array.from({ length: count + 1 }, (_, i) => point(outer, start + (end - start) * i / count)),
    ...Array.from({ length: count + 1 }, (_, i) => point(inner, end - (end - start) * i / count)),
  ];
  return `M${points.join(" L")} Z`;
}
