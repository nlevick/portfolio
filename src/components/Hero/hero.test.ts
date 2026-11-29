import { afterEach, expect, test, vi } from 'vitest';
import { initHero } from './hero';

afterEach(() => {
  vi.unstubAllGlobals();
  document.body.replaceChildren();
});

test('the wave control pauses and resumes the wave and updates its accessible name', () => {
  document.body.innerHTML = `
    <section id="top">
      <canvas class="sky-grain"></canvas>
      <div class="waterline">
        <svg><g id="sky-wave-position"></g></svg>
        <button class="wave-toggle" aria-label="Pause wave" hidden></button>
      </div>
    </section>
  `;
  vi.stubGlobal('ResizeObserver', class { observe() {} });

  initHero();

  const wave = document.querySelector('.waterline')!;
  const toggle = document.querySelector<HTMLButtonElement>('.wave-toggle')!;
  expect(toggle.hidden).toBe(false);
  expect(toggle.getAttribute('aria-label')).toBe('Pause wave');

  toggle.click();
  expect(wave.hasAttribute('data-paused')).toBe(true);
  expect(toggle.getAttribute('aria-label')).toBe('Play wave');

  toggle.click();
  expect(wave.hasAttribute('data-paused')).toBe(false);
  expect(toggle.getAttribute('aria-label')).toBe('Pause wave');
});
