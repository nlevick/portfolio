type Span = [start: number, end: number];

const ENTER_TIME = 1300;
const PAGE_OUT_TIME = 300;
const TITLE_SPAN: Span = [250, 1100];
const WAVE_SPAN: Span = [350, ENTER_TIME];
const TEXT_SPAN: Span = [750, 1100];

const EXIT_RATE = 1.1;
const TEXT_OUT_TIME = 300;
const PAGE_IN_TIME = 550;
const BACKGROUND_WAIT = 150;
const BACKGROUND_IN_TIME = 650;

const HIGHEST_TITLE = -60;
const TRAVEL = 'cubic-bezier(0.45, 0, 0.3, 1)';

type EntranceParts = {
  layer: HTMLElement;
  scroller: HTMLElement;
  waves: HTMLElement;
  closeButton: HTMLElement;
  card: HTMLElement;
  isOpening: boolean;
  land: () => void;
};

const readOpacity = (element: Element, pseudoElement?: string) =>
  Number(getComputedStyle(element, pseudoElement).opacity);

function createFader(
  element: Element,
  opacity: number,
  pseudoElement?: string
) {
  let fade = element.animate(
    { opacity: [opacity, opacity] },
    { fill: 'both', pseudoElement }
  );

  const fadeTo = (
    opacity: number,
    delay: number,
    duration: number,
    easing = 'ease'
  ) => {
    const frames = { opacity: [readOpacity(element, pseudoElement), opacity] };
    fade.cancel();
    fade = element.animate(frames, {
      delay,
      duration,
      easing,
      fill: 'both',
      pseudoElement,
    });
    return fade;
  };

  return {
    fadeTo,
    pauseFade: () => fade.pause(),
    cancelFade: () => fade.cancel(),
  };
}

function measureTitle(title: HTMLElement) {
  const text = document.createRange();
  text.selectNodeContents(title);
  const { left, top } = text.getBoundingClientRect();
  return { left, top, size: parseFloat(getComputedStyle(title).fontSize) };
}

function copyTitle(title: HTMLElement) {
  const copy = document.createElement('p');
  copy.className = 'title-copy';
  copy.textContent = title.textContent;
  copy.inert = true;
  copy.style.width = `${title.offsetWidth}px`;
  return copy;
}

export function createEntrance({
  layer,
  scroller,
  waves,
  closeButton,
  card,
  isOpening,
  land,
}: EntranceParts) {
  const cardTitle = card.querySelector('h3');
  const storyTitle = scroller.querySelector('h3');
  if (!cardTitle || !storyTitle) return;

  const from = measureTitle(cardTitle);
  const to = measureTitle(storyTitle);
  const titleBox = storyTitle.getBoundingClientRect();
  const inset = { x: to.left - titleBox.left, y: to.top - titleBox.top };
  const titleTop = Math.max(HIGHEST_TITLE, to.top);
  const placeTitle = (left: number, top: number, scale: number) =>
    `translate(${left - inset.x * scale}px, ${top - inset.y * scale}px) scale(${scale})`;

  const titleCopy = copyTitle(storyTitle);
  layer.append(titleCopy);
  for (const title of [cardTitle, storyTitle])
    title.setAttribute('data-copied', '');

  const createMotion = (
    element: Element,
    [start, end]: Span,
    transform: [string, string]
  ) =>
    element.animate(
      { transform },
      {
        delay: start,
        duration: end - start,
        endDelay: ENTER_TIME - end,
        easing: TRAVEL,
        fill: 'both',
      }
    );

  const motions = [
    createMotion(titleCopy, TITLE_SPAN, [
      placeTitle(from.left, from.top, from.size / to.size),
      placeTitle(to.left, titleTop, 1),
    ]),
    createMotion(scroller, TITLE_SPAN, [
      `translate(${from.left - to.left}px, ${from.top - titleTop}px)`,
      'none',
    ]),
    ...Array.from(waves.querySelectorAll<HTMLElement>('[data-from]'), (wave) =>
      createMotion(wave, WAVE_SPAN, [
        `translateX(${Number(wave.dataset.from) * 100}%)`,
        'none',
      ])
    ),
  ];

  const shade = createFader(layer, isOpening ? 0 : 1, '::before');
  let pageFades: Animation[] = [];
  const texts = [scroller, closeButton].map((element) =>
    createFader(element, isOpening ? 0 : 1)
  );

  const fadeToStory = (time: number) => {
    const [start, end] = TEXT_SPAN;
    shade.fadeTo(1, 0, PAGE_OUT_TIME);
    for (const text of texts)
      text.fadeTo(1, Math.max(0, start - time), end - start);
  };

  const fadeToPage = (time: number) => {
    const landing = Math.max(0, time - TITLE_SPAN[0]) / EXIT_RATE;
    const isBlack = readOpacity(layer, '::before') === 1;

    pageFades = Array.from(
      document.querySelectorAll('main .waves, .compact-name'),
      (part) =>
        part.animate(
          [{ opacity: isBlack ? 0 : readOpacity(part), offset: 0 }],
          {
            delay: landing + BACKGROUND_WAIT,
            duration: BACKGROUND_IN_TIME,
            easing: 'ease-in-out',
            fill: 'backwards',
          }
        )
    );
    for (const text of texts) text.fadeTo(0, 0, TEXT_OUT_TIME);
    shade
      .fadeTo(0, landing, PAGE_IN_TIME, 'ease-in-out')
      .addEventListener('finish', land);
  };

  const turnEntrance = (
    isOpening: boolean,
    time = Number(motions[0].currentTime)
  ) => {
    for (const motion of motions) {
      motion.updatePlaybackRate(isOpening ? 1 : -EXIT_RATE);
      motion.play();
    }
    if (isOpening) fadeToStory(time);
    else fadeToPage(time);
  };

  const holdEntrance = () => {
    for (const { pauseFade } of [shade, ...texts]) pauseFade();
    for (const pageFade of pageFades) pageFade.cancel();
    for (const motion of motions) motion.pause();
  };

  const removeEntrance = () => {
    for (const { cancelFade } of [shade, ...texts]) cancelFade();
    for (const motion of motions) motion.cancel();
    titleCopy.remove();
    for (const title of [cardTitle, storyTitle])
      title.removeAttribute('data-copied');
  };

  motions[0].addEventListener('finish', () => {
    if (motions[0].playbackRate > 0) land();
  });
  turnEntrance(isOpening, isOpening ? 0 : ENTER_TIME);

  return { turnEntrance, holdEntrance, removeEntrance };
}
