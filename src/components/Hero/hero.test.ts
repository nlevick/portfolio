import { afterEach, expect, test, vi } from 'vitest';
import { initHero } from './hero';

const { drawStars } = vi.hoisted(() => ({ drawStars: vi.fn() }));
vi.mock('./stars', () => ({
  createStars: () => ({ resizeStars() {}, drawStars }),
  measureStage: () => ({ focus: [0, 0] }),
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

test('the control stops and restarts the stars and updates its accessible name', () => {
  document.body.innerHTML = `
    <main>
      <section id="top">
        <img class="sky" alt="" />
        <canvas class="stars"></canvas>
        <div class="hero-identity"></div>
        <button class="stars-toggle" aria-label="Pause the stars" hidden></button>
      </section>
      <section id="work"><div class="arrival"><section></section></div></section>
    </main>
  `;
  vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'performance'] });
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
  }));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      constructor(private notify: () => void) {}
      observe() {
        this.notify();
      }
    }
  );

  const countDraws = (time: number) => {
    drawStars.mockClear();
    vi.advanceTimersByTime(time);
    return drawStars.mock.calls.length;
  };

  initHero(() => {})!.startStars();
  const toggle = document.querySelector<HTMLButtonElement>('.stars-toggle')!;
  expect(toggle.hidden).toBe(false);
  expect(countDraws(1000)).toBeGreaterThan(0);

  toggle.click();
  expect(toggle.getAttribute('aria-label')).toBe('Play the stars');
  countDraws(1000);
  expect(countDraws(1000)).toBe(0);

  toggle.click();
  expect(toggle.getAttribute('aria-label')).toBe('Pause the stars');
  expect(countDraws(1000)).toBeGreaterThan(0);
});
