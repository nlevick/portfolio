const MOVE_TIME = 1500;
const SCROLL_STOP = 150;

type SavedPlace = { scroll: number; cardHash?: string; isFromCard?: boolean };

const isPlainClick = (event: MouseEvent) =>
  !event.defaultPrevented &&
  event.button === 0 &&
  !event.altKey &&
  !event.ctrlKey &&
  !event.metaKey &&
  !event.shiftKey;

function findStory(hash: string) {
  const target = document.getElementById(hash.slice(1));
  return target?.matches(':root:not([data-full-stories]) .study')
    ? target
    : undefined;
}

const findCard = (hash: string) =>
  document.querySelector<HTMLAnchorElement>(`.card a[href="${hash}"]`);

function focusSection(hash: string) {
  const section = document.getElementById(hash.slice(1));
  if (section) section.focus({ preventScroll: true });
  else if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

function returnFocus(card: HTMLElement) {
  if (!document.activeElement?.closest('.masthead, .site-footer'))
    card.focus({ preventScroll: true });
}

const restoreScroll = ({ scroll }: SavedPlace) =>
  window.scrollTo({ top: scroll, behavior: 'instant' });

// The first project is pinned while the opening dives, so a jump that starts above Work stops short.
function jumpInsideWork(target: HTMLElement, block: ScrollLogicalPosition) {
  document.getElementById('work')?.scrollIntoView({ behavior: 'instant' });
  target.scrollIntoView({ block, behavior: 'instant' });
}

function isOffScreen(cardLink: HTMLElement) {
  const card = cardLink.closest('.card')!;
  const { top, bottom } = card.getBoundingClientRect();
  return bottom < 0 || top > window.innerHeight;
}

function jumpToStoryCard() {
  const { hash } = window.location;
  const card = findStory(hash) && findCard(hash);
  if (card) jumpInsideWork(card, 'center');
}

function saveScroll() {
  const saved: SavedPlace | null = window.history.state;
  const place: SavedPlace = { ...saved, scroll: window.scrollY };
  const card = place.cardHash && findCard(place.cardHash);
  if (card && isOffScreen(card)) delete place.cardHash;
  window.history.replaceState(place, '');
}

export function initNavigation(
  requestSection: (hash: string) => void,
  startPassage: (hash: string, scroll?: number) => boolean,
  showStory: (story: HTMLElement | undefined, card?: HTMLElement) => void
) {
  let moveEnds = 0;
  let isReturning = false;
  let isClosing = false;
  let timer = 0;

  const startMove = (isReturn: boolean) => {
    clearTimeout(timer);
    moveEnds = performance.now() + MOVE_TIME;
    isReturning = isReturn;
  };

  const showAddress = (cardLink?: HTMLElement | null) => {
    const story = findStory(window.location.hash);
    showStory(story, cardLink?.closest<HTMLElement>('.card') ?? undefined);
    // Chrome moves focus to the address's target after popstate and before the next frame.
    requestAnimationFrame(() =>
      story?.querySelector('h3')?.focus({ preventScroll: true })
    );
    return story;
  };

  const closeStory = () => {
    if (isClosing) return;

    const place: SavedPlace | null = window.history.state;
    if (place?.isFromCard) {
      isClosing = true;
      window.history.back();
      return;
    }
    const card = findCard(window.location.hash);
    window.history.replaceState(null, '', '#work');
    showStory(undefined);
    if (card) {
      jumpInsideWork(card, 'center');
      returnFocus(card);
    }
    saveScroll();
  };

  const showFullStories = () => {
    const story = findStory(window.location.hash);
    document.documentElement.setAttribute('data-full-stories', '');
    if (story) jumpInsideWork(story, 'start');
  };

  for (const link of document.querySelectorAll<HTMLAnchorElement>('.card a')) {
    link.addEventListener('click', (event) => {
      if (!isPlainClick(event) || !findStory(link.hash)) return;

      event.preventDefault();
      if (findStory(window.location.hash)) return;

      const scroll = window.scrollY;
      // Setting the position stops a smooth scroll, which otherwise carries on under an open story.
      restoreScroll({ scroll });
      const cardPlace: SavedPlace = { scroll, cardHash: link.hash };
      const storyPlace: SavedPlace = { scroll, isFromCard: true };
      window.history.replaceState(cardPlace, '');
      window.history.pushState(storyPlace, '', link.hash);
      showAddress(link);
    });
  }

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '.masthead a'
  )) {
    link.addEventListener('click', (event) => {
      if (!isPlainClick(event)) return;

      const isInStory = !!findStory(window.location.hash);
      const isMoving = performance.now() < moveEnds;
      const shouldReplace = isInStory || (isMoving && !isReturning);
      showStory(undefined);
      if (!isInStory && !isMoving) {
        const place: SavedPlace = { scroll: window.scrollY };
        window.history.replaceState(place, '');
      }
      startMove(false);
      const hasPassage = startPassage(link.hash);
      if (hasPassage || !link.hash) {
        event.preventDefault();
        const { hash, pathname, search } = window.location;
        const address = pathname + search + link.hash;
        const place: SavedPlace = { scroll: window.scrollY };
        if (shouldReplace) window.history.replaceState(place, '', address);
        else if (hash !== link.hash)
          window.history.pushState(place, '', address);
        if (!hasPassage) window.scrollTo({ top: 0 });
      } else if (shouldReplace) {
        event.preventDefault();
        window.location.replace(link.hash);
      }
      requestSection(link.hash);
      if (link.hash) focusSection(link.hash);
    });
  }

  window.addEventListener(
    'popstate',
    ({ state }: { state: SavedPlace | null }) => {
      isClosing = false;
      if (!state) jumpToStoryCard();
      const card = state?.cardHash ? findCard(state.cardHash) : undefined;
      const story = showAddress(card);
      const hasPassage = startPassage('', state?.scroll ?? window.scrollY);
      startMove(!!state);
      if (!state) saveScroll();
      else if (!hasPassage) restoreScroll(state);
      if (story) return;

      if (!card) {
        focusSection(window.location.hash);
        return;
      }
      if (isOffScreen(card)) jumpInsideWork(card, 'center');
      returnFocus(card);
    }
  );
  window.addEventListener(
    'scroll',
    () => {
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        moveEnds = 0;
        saveScroll();
      }, SCROLL_STOP);
    },
    { passive: true }
  );
  window.history.scrollRestoration = 'manual';
  const saved: SavedPlace | null = window.history.state;
  if (saved) restoreScroll(saved);
  else {
    jumpToStoryCard();
    saveScroll();
  }

  return { closeStory, showAddress, showFullStories };
}
