import { clamp, ease } from '../../easing';

const SLIDE = 14.5;
const TEXT_RISE = 14;
const LATE_FADE = 320;
const FADE_IN = [{ opacity: 0 }, {}];
const LIT = 0.6;
const LINES = [
  '.opening .intro > *',
  '.opening > figure',
  '.cards',
  '.content > *',
  '.copyright',
  ':scope > :is(h2, p, .map)',
].join();

const settle = (from: number, to: number, amount: number) =>
  1 - (1 - clamp((amount - from) / (to - from))) ** 3;

export function createArrival(section: HTMLElement) {
  const waves = [
    ...section.querySelectorAll<HTMLImageElement>('.waves [data-from]'),
  ];
  const glows = section.querySelectorAll<HTMLElement>('.waves .glow');
  const lines = [...section.querySelectorAll<HTMLElement>(LINES)];

  const holdLateWaves = async (lateWaves: HTMLImageElement[]) => {
    section.setAttribute('data-late', '');
    await Promise.all(lateWaves.map((wave) => wave.decode().catch(() => {})));
    section.removeAttribute('data-late');
    for (const wave of waves) wave.animate(FADE_IN, LATE_FADE);
    for (const level of [section.previousElementSibling, section])
      level?.animate(FADE_IN, {
        delay: LATE_FADE,
        duration: LATE_FADE,
        fill: 'backwards',
        pseudoElement: '::before',
      });
  };

  return (amount: number) => {
    const isPlaced = amount === 1;
    const lateWaves = waves.filter(
      (wave) => !isPlaced && !wave.style.willChange && !wave.complete
    );
    if (lateWaves.length) void holdLateWaves(lateWaves);

    for (const wave of waves) {
      const distance =
        Number(wave.dataset.from) * SLIDE * (1 - settle(0, 0.85, amount));
      wave.style.willChange = isPlaced ? '' : 'transform, opacity';
      wave.style.translate = isPlaced ? '' : `${distance}vw`;
      wave.style.opacity = isPlaced ? '' : String(ease(0, 0.35, amount));
    }
    for (const glow of glows) {
      glow.toggleAttribute('data-unlit', amount < LIT);
      glow.toggleAttribute('data-gone', !amount);
    }
    lines.forEach((line, index) => {
      const from = Math.min(0.6, 0.3 + 0.1 * index);
      line.style.opacity = isPlaced
        ? ''
        : String(ease(from, from + 0.4, amount));
      line.style.translate = isPlaced
        ? ''
        : `0 ${TEXT_RISE * (1 - settle(from, from + 0.4, amount))}px`;
    });
  };
}

export function watchGlows() {
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries)
        target.toggleAttribute('data-seen', isIntersecting);
    },
    { rootMargin: '0px 0px -25%' }
  );

  for (const glow of document.querySelectorAll('.waves .glow'))
    observer.observe(glow);
}
