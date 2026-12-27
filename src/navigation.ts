function focusSection(hash: string) {
  const section = document.getElementById(hash.slice(1));
  if (section) section.focus({ preventScroll: true });
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

type SavedPlace = { scroll: number };

const saveScroll = () => window.history.replaceState({ scroll: window.scrollY }, '');

const restoreScroll = ({ scroll }: SavedPlace) => window.scrollTo({ top: scroll, behavior: 'instant' });

export function initNavigation(
  requestSection: (hash: string) => void,
  startPassage: (hash: string, scroll?: number) => boolean,
) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.masthead a')) {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey
          || event.ctrlKey || event.metaKey || event.shiftKey) return;

      saveScroll();
      const hasPassage = startPassage(link.hash);
      if (hasPassage || !link.hash) {
        event.preventDefault();
        const { hash, pathname, search } = window.location;
        if (hash !== link.hash) {
          window.history.pushState({ scroll: window.scrollY }, '', pathname + search + link.hash);
        }
        if (!hasPassage) window.scrollTo({ top: 0 });
      }
      requestSection(link.hash);
      if (link.hash) focusSection(link.hash);
    });
  }

  window.addEventListener('popstate', ({ state }: { state: SavedPlace | null }) => {
    const hasPassage = startPassage('', state?.scroll ?? window.scrollY);
    if (!state) saveScroll();
    else if (!hasPassage) restoreScroll(state);
    focusSection(window.location.hash);
  });
  document.addEventListener('scrollend', saveScroll);
  window.history.scrollRestoration = 'manual';
  const saved: SavedPlace | null = window.history.state;
  if (saved) restoreScroll(saved);
  else saveScroll();
}
