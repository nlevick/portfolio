export function initProcess() {
  const wide = document.querySelector<SVGSVGElement>('.hub .wide');
  if (!wide) return;

  const connectors = Array.from(
    wide.querySelectorAll('.connector'),
    (group) => {
      const path = group.querySelector('path')!;
      const dots = group.querySelectorAll('circle');
      const side = Number(dots[0].getAttribute('cx')) > 250 ? 1 : -1;
      const row = Number(dots[0].getAttribute('cy')) / 440;
      const end = path.getAttribute('d')!.split(' ').slice(-4).join(' ');
      return { path, dots, side, row, end };
    }
  );

  new ResizeObserver(([{ contentRect }]) => {
    const { width, height } = contentRect;
    if (!width || !height) return;

    const scale = Math.min(width / 500, height / 366);
    const w = width / scale;
    const h = height / scale;
    wide.setAttribute('viewBox', `${250 - w / 2} ${220 - h / 2} ${w} ${h}`);
    for (const { path, dots, side, row, end } of connectors) {
      const x = 250 + side * (w / 2 - 20);
      const y = 220 + (row - 0.5) * h;
      path.setAttribute('d', `M${x} ${y} C${x - side * 85} ${y} ${end}`);
      for (const dot of dots) {
        dot.setAttribute('cx', String(x));
        dot.setAttribute('cy', String(y));
      }
    }
  }).observe(wide);
}
