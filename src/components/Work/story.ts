import { createEntrance } from './story-entrance';

const FADE_TIME = 320;
const CARD_MARGIN = '50% 0px';

type Border = { waves: HTMLElement; isReady: boolean };

export function initStories(closeStory: () => void) {
  const root = document.documentElement;
  const page = document.querySelector('main');
  const layer = document.querySelector<HTMLElement>('.story-layer');
  const scroller = layer?.querySelector<HTMLElement>('.story-scroll');
  const closeButton = layer?.querySelector<HTMLButtonElement>('.story-close');

  if (!page || !layer || !scroller || !closeButton) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const wideScreen = window.matchMedia('(width > 46rem)');
  const borders = new Map<HTMLElement, Border>();
  const placeholder = document.createComment('open story');
  let shownStory: HTMLElement | undefined;
  let border: Border | undefined;
  let fade: Animation | undefined;
  let entrance: ReturnType<typeof createEntrance>;
  let openSize = '';
  let isEdgePressed = false;

  const measureWindow = () => `${window.innerWidth} ${window.innerHeight}`;

  const showBorder = () => {
    if (!shownStory || !border?.isReady) return;
    layer.setAttribute('data-bordered', '');
    if (!entrance && fade?.playState !== 'running')
      layer.setAttribute('data-lit', '');
  };

  const loadBorder = (story: HTMLElement) => {
    const loaded = borders.get(story);
    const template = story.querySelector<HTMLTemplateElement>('.story-border');
    if (loaded || !template || !wideScreen.matches) return loaded;

    const [waves] = document.importNode(template.content, true)
      .children as HTMLCollectionOf<HTMLElement>;
    const pictures = Array.from(waves.querySelectorAll('img'));
    const loading: Border = { waves, isReady: false };
    borders.set(story, loading);
    Promise.all(pictures.map((picture) => picture.decode())).then(
      () => {
        loading.isReady = true;
        showBorder();
      },
      () => borders.delete(story)
    );
    return loading;
  };

  const addBorder = (story: HTMLElement) => {
    border = loadBorder(story);
    if (border) scroller.before(border.waves);
  };

  const endEntrance = () => {
    entrance?.removeEntrance();
    entrance = undefined;
  };

  const emptyLayer = () => {
    endEntrance();
    border?.waves.remove();
    border = undefined;
    layer.removeAttribute('data-bordered');
    const story = scroller.querySelector('.study');
    if (story) placeholder.replaceWith(story);
    layer.hidden = true;
    fade?.cancel();
    fade = undefined;
  };

  const settleLayer = () => {
    endEntrance();
    if (shownStory) showBorder();
    else emptyLayer();
  };

  const fillLayer = (story: HTMLElement) => {
    if (scroller.contains(story)) return;

    emptyLayer();
    const projectName =
      story.closest('section')?.querySelector('h2')?.textContent ?? '';
    for (const project of layer.querySelectorAll('.story-project'))
      project.textContent = projectName;
    layer.setAttribute(
      'aria-label',
      story.querySelector('h3')?.textContent ?? ''
    );
    story.replaceWith(placeholder);
    scroller.append(story);
    addBorder(story);
    layer.hidden = false;
    scroller.scrollTop = 0;
    openSize = measureWindow();
  };

  const shouldEnter = () =>
    root.hasAttribute('data-dive') &&
    !!border?.isReady &&
    !fade &&
    openSize === measureWindow();

  const startEntrance = (card: HTMLElement) => {
    if (!border) return;
    entrance = createEntrance({
      layer,
      scroller,
      waves: border.waves,
      closeButton,
      card,
      isOpening: !!shownStory,
      land: settleLayer,
    });
  };

  const createFade = () => {
    const animation = layer.animate(
      { opacity: [0, 1] },
      { duration: FADE_TIME, fill: 'both' }
    );
    animation.addEventListener('finish', settleLayer);
    return animation;
  };

  const fadeLayer = () => {
    if (reducedMotion.matches) {
      fade?.cancel();
      fade = undefined;
      settleLayer();
      return;
    }
    fade ??= createFade();
    fade.updatePlaybackRate(shownStory ? 1 : -1);
    fade.play();
  };

  const lockPage = (isLocked: boolean) => {
    if (isLocked && layer.hidden)
      root.style.setProperty(
        '--scrollbar',
        `${Math.max(0, window.innerWidth - root.clientWidth)}px`
      );
    root.toggleAttribute('data-story', isLocked);
    page.toggleAttribute('inert', isLocked);
    layer.toggleAttribute('inert', !isLocked);
  };

  const showStory = (story: HTMLElement | undefined, card?: HTMLElement) => {
    const isLeavingCard = !story && !card && !!entrance && !fade;
    if (story === shownStory && !isLeavingCard) return;

    shownStory = story;
    layer.removeAttribute('data-lit');
    for (const video of document.querySelectorAll('video')) video.pause();
    lockPage(!!story);
    if (story) fillLayer(story);
    if (entrance && !fade && (story || card)) entrance.turnEntrance(!!story);
    else if (card && shouldEnter()) startEntrance(card);
    else {
      entrance?.holdEntrance();
      fadeLayer();
    }
    showBorder();
  };

  const cardObserver = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const { hash } = target as HTMLAnchorElement;
        const story = document.getElementById(hash.slice(1));
        if (isIntersecting && story) loadBorder(story);
      }
    },
    { rootMargin: CARD_MARGIN }
  );
  for (const link of page.querySelectorAll('.card a'))
    cardObserver.observe(link);

  window.addEventListener('resize', () => {
    if (entrance && openSize !== measureWindow()) settleLayer();
  });
  wideScreen.addEventListener('change', () => {
    if (!shownStory || border) return;
    addBorder(shownStory);
    showBorder();
  });

  closeButton.addEventListener('click', closeStory);
  scroller.addEventListener('pointerdown', ({ target }) => {
    isEdgePressed = target === scroller;
  });
  scroller.addEventListener('click', ({ target }) => {
    const hasSelection = !window.getSelection()?.isCollapsed;
    if (isEdgePressed && target === scroller && !hasSelection) closeStory();
  });
  document.addEventListener('keydown', ({ key }) => {
    if (key === 'Escape' && shownStory && !document.fullscreenElement)
      closeStory();
  });

  return { showStory };
}
