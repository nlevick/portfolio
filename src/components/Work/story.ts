const FADE_TIME = 320;

export function initStories(closeStory: () => void) {
  const root = document.documentElement;
  const page = document.querySelector('main');
  const layer = document.querySelector<HTMLElement>('.story-layer');
  const scroller = layer?.querySelector<HTMLElement>('.story-scroll');
  const closeButton = layer?.querySelector<HTMLButtonElement>('.story-close');

  if (!page || !layer || !scroller || !closeButton) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const placeholder = document.createComment('open story');
  let shownStory: HTMLElement | undefined;
  let fade: Animation | undefined;
  let isEdgePressed = false;

  const emptyLayer = () => {
    const story = scroller.querySelector('.study');
    if (story) placeholder.replaceWith(story);
    layer.hidden = true;
    fade?.cancel();
    fade = undefined;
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
    layer.hidden = false;
    scroller.scrollTop = 0;
  };

  const createFade = () => {
    const animation = layer.animate(
      { opacity: [0, 1] },
      { duration: FADE_TIME, fill: 'both' }
    );
    animation.addEventListener('finish', () => {
      if (!shownStory) emptyLayer();
    });
    return animation;
  };

  const fadeLayer = () => {
    if (reducedMotion.matches) {
      if (!shownStory) emptyLayer();
      return;
    }
    fade ??= createFade();
    fade.updatePlaybackRate(shownStory ? 1 : -1);
    fade.play();
  };

  const lockPage = (isLocked: boolean) => {
    if (isLocked && !root.hasAttribute('data-story'))
      root.style.setProperty(
        '--scrollbar',
        `${Math.max(0, window.innerWidth - root.clientWidth)}px`
      );
    root.toggleAttribute('data-story', isLocked);
    page.toggleAttribute('inert', isLocked);
    layer.toggleAttribute('inert', !isLocked);
  };

  const showStory = (story: HTMLElement | undefined) => {
    if (story === shownStory) return;

    shownStory = story;
    for (const video of document.querySelectorAll('video')) video.pause();
    lockPage(!!story);
    if (story) fillLayer(story);
    fadeLayer();
  };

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
