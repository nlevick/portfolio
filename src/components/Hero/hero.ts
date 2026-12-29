import { clamp } from '../../easing';
import { createArrival } from '../Depth/depth';
import type { Place } from '../Header/header';
import {
  createPassage,
  measureRise,
  type Passage,
  type PassageView,
} from './passage';
import { createStars, measureStage, type SceneName } from './stars';

const FRAME_LENGTH = 30;
const SPEED_CHANGE = 2.5;
const LAYER_SPEEDS = [1.5, 2, 2.6];
const RISE_SPREADS = [1, 1.25, 1.55];
const RISE_ORIGIN = '62% 60%';
const RISE_CATCH_UP_TIME = 40;
const NAME_FOCUS = [0.564, 0.494];
// --reach in Hero.css uses the same query, so the page keeps its height when the dive turns on.
const DIVE =
  '(width > 46rem) and (height >= 500px) and (prefers-reduced-motion: no-preference)';
const AT_REST: PassageView = {
  travel: 0,
  nameSize: 1,
  nameOpacity: 1,
  veil: 0,
  floor: 1,
  arrived: 1,
  landed: 1,
  shown: undefined,
  isCovered: false,
};

export function initHero(placeControls: (place: Place | undefined) => void) {
  const root = document.documentElement;
  const page = document.querySelector('main');
  const hero = document.getElementById('top');
  const work = document.getElementById('work');
  const arrival = work?.querySelector<HTMLElement>('.arrival');
  const firstProject = arrival?.querySelector<HTMLElement>('section');
  const sky = hero?.querySelector<HTMLImageElement>('.sky');
  const canvas = hero?.querySelector<HTMLCanvasElement>('.stars');
  const layers = hero?.querySelectorAll<HTMLElement>('.layer');
  const identity = hero?.querySelector<HTMLElement>('.hero-identity');
  const toggle = hero?.querySelector<HTMLButtonElement>('.stars-toggle');

  if (
    !page ||
    !hero ||
    !work ||
    !arrival ||
    !firstProject ||
    !sky ||
    !canvas ||
    !layers ||
    !identity ||
    !toggle
  )
    return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const dive = window.matchMedia(DIVE);
  const placeFirstProject = createArrival(firstProject);
  let placeTarget: ReturnType<typeof createArrival> | undefined;
  let passage: Passage | undefined;
  let risen: number | undefined;
  let stars: ReturnType<typeof createStars> | undefined;
  let scene: SceneName | undefined;
  let diveLength = 1;
  let time = 0;
  let speed = 0;
  let lastFrame = 0;
  let frame = 0;
  let isPaused = false;
  let canStart = false;

  const isCovered = () => hero.hasAttribute('data-covered');

  const measureDive = () => {
    diveLength = Math.max(1, arrival.offsetHeight - firstProject.offsetHeight);
  };

  const measureScroll = () => window.scrollY / diveLength;

  const measureRiseGoal = () => clamp(window.scrollY, 0, work.offsetTop);

  const isTraveling = () =>
    passage
      ? !passage.isSettled(measureScroll())
      : risen !== undefined && risen !== measureRiseGoal();

  const readMotion = () => {
    const travel = passage?.readView().travel ?? 0;
    const isOnTrip = passage?.isOnTrip() ?? false;
    if (!risen) return { travel, lift: 0, part: 0, isOnTrip };

    const overflow = Math.max(0, hero.clientHeight - window.innerHeight);
    return {
      travel,
      lift: Math.max(0, risen - overflow),
      part: risen / work.offsetTop,
      isOnTrip,
    };
  };

  const shouldRun = () =>
    (!!passage || risen !== undefined) &&
    !document.hidden &&
    (isTraveling() ||
      (!isCovered() &&
        !page.hasAttribute('inert') &&
        (stars ? !isPaused || speed > 0 : canStart)));

  const scheduleFrame = () => {
    if (!frame && shouldRun()) frame = requestAnimationFrame(advance);
  };

  const showView = (view: PassageView) => {
    layers.forEach((layer, index) => {
      layer.style.scale = view.travel
        ? String(Math.exp(view.travel * LAYER_SPEEDS[index]))
        : '';
    });
    identity.style.scale = view.travel ? String(view.nameSize) : '';
    identity.style.opacity = String(view.nameOpacity);
    hero.style.setProperty('--veil', String(view.veil));
    hero.toggleAttribute('data-moving', view.travel > 0);
    hero.toggleAttribute('data-covered', view.isCovered);
    work.style.setProperty('--floor', String(view.floor));
    work.toggleAttribute('data-away', view.arrived < 0.9);
    placeFirstProject(view.arrived);

    page.toggleAttribute('data-passage', view.shown !== undefined);
    page.style.setProperty('--shown', String(view.shown ?? 1));
    placeTarget?.(view.landed);
    if (view.shown === undefined) {
      placeTarget = undefined;
      page.querySelector('[data-target]')?.removeAttribute('data-target');
    }
  };

  const showPassage = (current: Passage) => {
    showView(current.readView());
    placeControls(current.choosePlace());
  };

  const showRise = () => {
    const { lift, part } = readMotion();
    const { nameOpacity, opened } = measureRise(part);
    layers.forEach((layer, index) => {
      layer.style.scale = part ? String(1 + opened * RISE_SPREADS[index]) : '';
    });
    identity.style.translate = lift ? `0 ${-lift}px` : '';
    identity.style.opacity = String(nameOpacity);
    hero.toggleAttribute('data-moving', part > 0);
  };

  const followScroll = (step: number) => {
    const goal = measureRiseGoal();
    const gap = goal - (risen ?? goal);
    risen =
      Math.abs(gap) < 0.5
        ? goal
        : goal - gap * Math.exp((-step * 1000) / RISE_CATCH_UP_TIME);
    showRise();
  };

  const endTrip = (current: Passage) => {
    current.cancelTrip();
    showPassage(current);
  };

  const advance = (now: number) => {
    frame = 0;
    if (!shouldRun()) return;

    const canTravel = isTraveling();
    if (!stars && !canTravel && scene) {
      stars = createStars(canvas, scene);
      showStars();
      resumeStars();
      return;
    }
    if (canTravel || now - lastFrame >= FRAME_LENGTH) {
      const step = Math.min(0.1, (now - lastFrame) / 1000);
      const change = step * SPEED_CHANGE;
      lastFrame = now;
      speed =
        isPaused || !stars
          ? Math.max(0, speed - change)
          : Math.min(1, speed + change);
      time += step * speed;

      if (passage && canTravel) {
        passage.stepPassage(now, step, measureScroll());
        showPassage(passage);
      } else if (canTravel) followScroll(step);
      if (!isCovered() && !passage?.isArriving())
        stars?.drawStars(time, readMotion());
    }
    scheduleFrame();
  };

  const resumeStars = () => {
    if (!frame) lastFrame = performance.now();
    scheduleFrame();
  };

  const placeOrigins = () => {
    if (!scene) return;

    const { clientWidth: width, clientHeight: height } = hero;
    const [x, y] = measureStage(scene, width, height).focus;
    for (const layer of layers)
      layer.style.transformOrigin = passage ? `${x}px ${y}px` : RISE_ORIGIN;
    identity.style.transformOrigin = `${NAME_FOCUS[0] * width - identity.offsetLeft}px ${
      NAME_FOCUS[1] * height - identity.offsetTop
    }px`;
  };

  const showStars = () => {
    if (!stars) return;

    stars.resizeStars(hero.clientWidth, hero.clientHeight);
    stars.drawStars(time, readMotion());
    canvas.setAttribute('data-ready', '');
  };

  const fitStars = () => {
    if (reducedMotion.matches) return;

    const nextScene = (/stars-(phone|wide)/.exec(sky.currentSrc)?.[1] ??
      'desktop') as SceneName;
    if (scene !== nextScene) stars = undefined;
    scene = nextScene;
    placeOrigins();
    showStars();
    resumeStars();
  };

  const fitDive = () => {
    measureDive();
    if (passage && isCovered() && window.scrollY < diveLength) {
      window.scrollTo({ top: diveLength, behavior: 'instant' });
    }
    resumeStars();
  };

  const checkCover = () => {
    if (!passage) {
      hero.toggleAttribute(
        'data-covered',
        work.getBoundingClientRect().top < -0.3 * hero.clientHeight
      );
    }
    resumeStars();
  };

  const chooseMotion = () => {
    root.toggleAttribute('data-dive', dive.matches);
    passage?.landTrip();
    measureDive();
    passage = dive.matches ? createPassage(measureScroll()) : undefined;
    risen = passage || reducedMotion.matches ? undefined : measureRiseGoal();
    showView(AT_REST);
    identity.style.translate = '';
    if (passage) showPassage(passage);
    else if (risen !== undefined) showRise();
    placeOrigins();
    checkCover();
  };

  toggle.addEventListener('click', () => {
    isPaused = !isPaused;
    toggle.toggleAttribute('data-paused', isPaused);
    const label = isPaused ? 'Play the stars' : 'Pause the stars';
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
    resumeStars();
  });

  work.addEventListener('focusin', ({ target }) => {
    if (
      target !== work &&
      work.hasAttribute('data-away') &&
      measureScroll() < 1 &&
      firstProject.contains(target as Node)
    ) {
      work.scrollIntoView();
    }
  });

  new ResizeObserver(fitStars).observe(hero);
  new ResizeObserver(fitDive).observe(arrival);
  sky.addEventListener('load', fitStars);
  reducedMotion.addEventListener('change', () => {
    chooseMotion();
    fitStars();
  });
  dive.addEventListener('change', chooseMotion);
  document.addEventListener('visibilitychange', resumeStars);
  window.addEventListener('scroll', checkCover, { passive: true });
  toggle.hidden = false;
  chooseMotion();

  const startStars = () => {
    canStart = true;
    resumeStars();
  };

  const startPassage = (hash: string, scroll = 0) => {
    if (!passage) return false;

    const { arrived } = passage.readView();
    const now = performance.now();

    if (!hash) {
      const to = scroll / diveLength;
      endTrip(passage);
      resumeStars();
      if (arrived < 0.5 || to >= 0.5) return false;
      passage.startTrip(now, 'home', to, () =>
        window.scrollTo({ top: scroll, behavior: 'instant' })
      );
    } else {
      const section = document.querySelector<HTMLElement>(hash);
      if (!section || arrived >= 0.5) return false;
      passage.startTrip(now, section === work ? 'first' : 'later', 1, () => {
        section.scrollIntoView({ behavior: 'instant' });
        if (section === work) return;
        section.setAttribute('data-target', '');
        placeTarget = createArrival(section);
      });
    }
    resumeStars();
    return true;
  };

  return { startPassage, startStars, resumeStars };
}
