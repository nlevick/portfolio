const MOVE_TIME = 1500;
const SCROLL_STOP = 150;

function focusSection(hash: string) {
  const section = document.getElementById(hash.slice(1));
  if (section) section.focus({ preventScroll: true });
  else if (document.activeElement instanceof HTMLElement)
    document.activeElement.blur();
}

type SavedPlace = { scroll: number };

const saveScroll = () =>
  window.history.replaceState({ scroll: window.scrollY }, '');

const restoreScroll = ({ scroll }: SavedPlace) =>
  window.scrollTo({ top: scroll, behavior: 'instant' });

export function initNavigation(
  requestSection: (hash: string) => void,
  startPassage: (hash: string, scroll?: number) => boolean
) {
  let moveEnds = 0;
  let isReturning = false;
  let timer = 0;

  const startMove = (isReturn: boolean) => {
    clearTimeout(timer);
    moveEnds = performance.now() + MOVE_TIME;
    isReturning = isReturn;
  };

  for (const link of document.querySelectorAll<HTMLAnchorElement>(
    '.masthead a'
  )) {
    link.addEventListener('click', (event) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey
      )
        return;

      const isMoving = performance.now() < moveEnds;
      const shouldReplace = isMoving && !isReturning;
      if (!isMoving) saveScroll();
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
      const hasPassage = startPassage('', state?.scroll ?? window.scrollY);
      startMove(!!state);
      if (!state) saveScroll();
      else if (!hasPassage) restoreScroll(state);
      focusSection(window.location.hash);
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
  else saveScroll();
}
