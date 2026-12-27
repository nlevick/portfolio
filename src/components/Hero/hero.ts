import { createStars, type SceneName } from './stars';

const FRAME_LENGTH = 30;
const SPEED_CHANGE = 2.5;

export function initHero() {
  const hero = document.getElementById('top');
  const work = document.getElementById('work');
  const sky = hero?.querySelector<HTMLImageElement>('.sky');
  const canvas = hero?.querySelector<HTMLCanvasElement>('.stars');
  const toggle = hero?.querySelector<HTMLButtonElement>('.stars-toggle');

  if (!hero || !work || !sky || !canvas || !toggle) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let stars: ReturnType<typeof createStars> | undefined;
  let scene: SceneName | undefined;
  let time = 0;
  let speed = 0;
  let lastFrame = 0;
  let frame = 0;
  let isPaused = false;
  let isCovered = false;

  const shouldRun = () =>
    !!stars && !reducedMotion.matches && !document.hidden && !isCovered && (!isPaused || speed > 0);

  const scheduleFrame = () => {
    if (!frame && shouldRun()) frame = requestAnimationFrame(advance);
  };

  const advance = (now: number) => {
    frame = 0;
    if (!shouldRun()) return;

    if (now - lastFrame >= FRAME_LENGTH) {
      const step = Math.min(0.1, (now - lastFrame) / 1000);
      const change = step * SPEED_CHANGE;
      lastFrame = now;
      speed = isPaused ? Math.max(0, speed - change) : Math.min(1, speed + change);
      time += step * speed;
      stars?.drawStars(time, 0);
    }
    scheduleFrame();
  };

  const resumeStars = () => {
    if (!frame) lastFrame = performance.now();
    scheduleFrame();
  };

  const fitStars = () => {
    if (reducedMotion.matches) return;

    const nextScene = (/stars-(phone|wide)/.exec(sky.currentSrc)?.[1] ?? 'desktop') as SceneName;
    if (!stars || scene !== nextScene) stars = createStars(canvas, nextScene);
    scene = nextScene;
    stars.resizeStars(hero.clientWidth, hero.clientHeight);
    stars.drawStars(time, 0);
    canvas.setAttribute('data-ready', '');
    resumeStars();
  };

  const checkCover = () => {
    isCovered = work.getBoundingClientRect().top < -0.3 * hero.clientHeight;
    hero.toggleAttribute('data-covered', isCovered);
    resumeStars();
  };

  toggle.addEventListener('click', () => {
    isPaused = !isPaused;
    toggle.toggleAttribute('data-paused', isPaused);
    const label = isPaused ? 'Play the stars' : 'Pause the stars';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    resumeStars();
  });

  new ResizeObserver(fitStars).observe(hero);
  sky.addEventListener('load', fitStars);
  reducedMotion.addEventListener('change', fitStars);
  document.addEventListener('visibilitychange', resumeStars);
  window.addEventListener('scroll', checkCover, { passive: true });
  toggle.hidden = false;
  checkCover();
}
