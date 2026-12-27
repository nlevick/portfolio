export function initNavigation(requestSection: (hash: string) => void) {
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.masthead a')) {
    link.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.altKey
          || event.ctrlKey || event.metaKey || event.shiftKey) return;

      if (!link.hash) {
        event.preventDefault();
        const { hash, pathname, search } = window.location;
        if (hash) window.history.pushState(null, '', pathname + search);
        window.scrollTo({ top: 0 });
      }
      requestSection(link.hash);
    });
  }
}
