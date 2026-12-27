function focusSection(hash: string) {
  const section = document.getElementById(hash.slice(1));
  if (section) section.focus({ preventScroll: true });
  else if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
}

export function initNavigation(
  requestSection: (hash: string) => void,
  startPassage: (hash: string) => boolean,
) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.masthead a')) {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey
          || event.ctrlKey || event.metaKey || event.shiftKey) return;

      const hasPassage = startPassage(link.hash);
      if (hasPassage || !link.hash) {
        event.preventDefault();
        const { hash, pathname, search } = window.location;
        if (hash !== link.hash) window.history.pushState(null, '', pathname + search + link.hash);
        if (!hasPassage) window.scrollTo({ top: 0 });
      }
      requestSection(link.hash);
      if (link.hash) focusSection(link.hash);
    });
  }
  window.addEventListener('popstate', () => focusSection(window.location.hash));
}
