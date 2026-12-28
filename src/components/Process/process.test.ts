import { afterEach, expect, test, vi } from 'vitest';
import { assembleHtml } from '../../../scripts/assemble-html';
import { initProcess } from './process';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

test('contours scale uniformly and wide connectors follow the activity rows on resize', () => {
  const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');
  document.body.append(page.getElementById('process')!);
  let resize!: (width: number, height: number) => void;
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(callback: ResizeObserverCallback) {
        resize = (width, height) =>
          callback(
            [
              {
                contentRect: new DOMRect(0, 0, width, height),
              } as ResizeObserverEntry,
            ],
            this as ResizeObserver
          );
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  );
  initProcess();
  const wide = document.querySelector('.wide')!;
  const compact = document.querySelector('.compact')!;
  for (const art of [wide, compact]) {
    expect(art.getAttribute('preserveAspectRatio')).toBe('xMidYMid meet');
  }
  const [, , width, height] = compact.getAttribute('viewBox')!.split(' ');
  expect(width).toBe(height);
  for (const [w, h] of [
    [400, 600],
    [600, 300],
  ]) {
    resize(w, h);
    const box = wide.getAttribute('viewBox')!;
    const [left, top, vw, vh] = box.split(' ').map(Number);
    expect(vw / vh).toBeCloseTo(w / h);
    const dots = wide.querySelectorAll('.connector circle:first-of-type');
    expect(dots).toHaveLength(8);
    dots.forEach((dot, i) => {
      const x = Number(dot.getAttribute('cx'));
      const y = Number(dot.getAttribute('cy'));
      expect(x).toBeCloseTo(i < 4 ? left + vw - 20 : left + 20);
      expect((y - top) / vh).toBeCloseTo(((i % 4) + 0.5) / 4);
      expect(dot.previousElementSibling!.getAttribute('d')).toMatch(
        `M${x} ${y} `
      );
    });
    resize(0, h);
    resize(w, 0);
    expect(wide.getAttribute('viewBox')).toBe(box);
  }
});
