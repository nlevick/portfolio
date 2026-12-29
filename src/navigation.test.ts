import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { assembleHtml } from '../scripts/assemble-html';

vi.mock('./components/Hero/stars', () => ({
  createStars: () => ({ resizeStars() {}, drawStars() {} }),
  measureStage: () => ({ focus: [0, 0] }),
}));

vi.mock('./components/Hero/entrance', () => ({ playEntrance: async () => {} }));

beforeEach(() => {
  vi.resetModules();
  document.documentElement.innerHTML = assembleHtml();
  vi.spyOn(
    document.getElementById('top')!,
    'offsetHeight',
    'get'
  ).mockReturnValue(800);
  window.history.replaceState(null, '', window.location.pathname);
  Element.prototype.scrollIntoView = vi.fn(() => {
    vi.stubGlobal('scrollY', 1000);
  });
  HTMLImageElement.prototype.decode = () => new Promise(() => {});
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private notify: (entries: object[]) => void) {}
      observe() {
        this.notify([{ contentRect: new DOMRect() }]);
      }
    }
  );
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
    }
  );
  vi.useFakeTimers({
    toFake: [
      'requestAnimationFrame',
      'performance',
      'setTimeout',
      'clearTimeout',
    ],
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function startPage(hasMotion: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('no-preference') === hasMotion,
    addEventListener() {},
  }));
  await import('./main');
  await vi.advanceTimersByTimeAsync(100);
  await vi.dynamicImportSettled();
}

test.each([
  ['the motion on', true],
  ['reduced motion', false],
])(
  'a navigation button reaches its section, updates the address, and moves focus with %s',
  async (_, hasMotion) => {
    await startPage(hasMotion);
    expect(document.documentElement.hasAttribute('data-dive')).toBe(hasMotion);

    for (const place of ['opening', 'page']) {
      for (const hash of ['#work', '#process', '#about']) {
        vi.stubGlobal('scrollY', place === 'opening' ? 0 : 1000);
        window.dispatchEvent(new Event('scroll'));
        await vi.advanceTimersByTimeAsync(3000);
        expect(document.documentElement.dataset.place).toBe(place);

        const section = document.querySelector<HTMLElement>(hash)!;
        const scrollIntoView = vi
          .mocked(Element.prototype.scrollIntoView)
          .mockClear();
        const link = document.querySelector<HTMLAnchorElement>(
          `.site-nav a[href="${hash}"]`
        )!;
        link.focus();
        const isLeftToBrowser = link.dispatchEvent(
          new MouseEvent('click', { bubbles: true, cancelable: true })
        );
        await vi.advanceTimersByTimeAsync(3000);

        const hasDive = hasMotion && place === 'opening';
        expect(isLeftToBrowser).toBe(!hasDive);
        expect(scrollIntoView.mock.contexts).toEqual(hasDive ? [section] : []);
        expect(window.location.hash).toBe(hash);
        expect(document.activeElement).toBe(section);
      }
    }
  }
);

test('a second navigation button pressed during a dive adds no extra step for Back', async () => {
  await startPage(true);
  const steps = window.history.length;

  document
    .querySelector<HTMLAnchorElement>('.site-nav a[href="#work"]')!
    .click();
  await vi.advanceTimersByTimeAsync(400);
  document
    .querySelector<HTMLAnchorElement>('.site-nav a[href="#process"]')!
    .click();
  await vi.advanceTimersByTimeAsync(3000);

  expect(window.location.hash).toBe('#process');
  expect(window.history.length).toBe(steps + 1);
});
