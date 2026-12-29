import { afterEach, expect, test, vi } from 'vitest';
import { initNavigation } from '../../navigation';
import { initHeader } from './header';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
  window.history.replaceState(null, '', window.location.pathname);
});

test('the header tracks scrolling and immediately selects a requested section', async () => {
  document.body.innerHTML = `
    <header class="masthead">
      <a class="compact-name" href="./" inert>Home</a>
      <nav class="site-nav"><a href="#work">Work</a><a href="#process">Process</a><a href="#about">About</a></nav>
    </header>
    <section id="top"></section>
    <section id="work"></section>
    <section id="process"></section>
    <section id="about"></section>
  `;

  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
    }
  );
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
  }));

  const home = document.querySelector<HTMLAnchorElement>('.compact-name')!;
  const work = document.getElementById('work')!;
  const process = document.getElementById('process')!;
  const about = document.getElementById('about')!;
  const workLink =
    document.querySelector<HTMLAnchorElement>('a[href="#work"]')!;
  const processLink =
    document.querySelector<HTMLAnchorElement>('a[href="#process"]')!;
  const aboutLink =
    document.querySelector<HTMLAnchorElement>('a[href="#about"]')!;

  vi.spyOn(
    document.getElementById('top')!,
    'offsetHeight',
    'get'
  ).mockReturnValue(800);
  vi.spyOn(
    document.querySelector<HTMLElement>('.masthead')!,
    'offsetHeight',
    'get'
  ).mockReturnValue(68);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(
    2722
  );
  const viewportHeight = vi
    .spyOn(document.documentElement, 'clientHeight', 'get')
    .mockReturnValue(760);
  vi.spyOn(work, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 800 - window.scrollY)
  );
  vi.spyOn(process, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 1450 - window.scrollY)
  );
  vi.spyOn(about, 'getBoundingClientRect').mockImplementation(
    () => new DOMRect(0, 2030 - window.scrollY)
  );
  const currentLinks = () => [
    ...document.querySelectorAll('.site-nav a[aria-current="location"]'),
  ];

  const scrollTo = async (position: number) => {
    vi.stubGlobal('scrollY', position);
    window.dispatchEvent(new Event('scroll'));
    await new Promise(requestAnimationFrame);
  };

  vi.stubGlobal('scrollY', 732);
  initNavigation(
    initHeader()!.requestSection,
    () => false,
    () => {}
  );
  expect(workLink.getAttribute('aria-current')).toBe('location');
  expect(home.hasAttribute('inert')).toBe(false);

  processLink.click();
  expect(currentLinks()).toEqual([processLink]);

  await scrollTo(1000);
  expect(currentLinks()).toEqual([processLink]);

  document.dispatchEvent(new Event('scrollend'));
  await new Promise(requestAnimationFrame);
  expect(currentLinks()).toEqual([workLink]);

  await scrollTo(1380);
  expect(currentLinks()).toEqual([processLink]);

  await scrollTo(1379);
  expect(currentLinks()).toEqual([workLink]);

  aboutLink.click();
  expect(currentLinks()).toEqual([aboutLink]);
  await scrollTo(1960);
  expect(currentLinks()).toEqual([aboutLink]);

  await scrollTo(1900);
  expect(currentLinks()).toEqual([processLink]);

  viewportHeight.mockReturnValue(812);
  await scrollTo(1910);
  expect(currentLinks()).toEqual([aboutLink]);

  window.history.replaceState(null, '', '#work');
  vi.stubGlobal('scrollY', 732);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await new Promise(requestAnimationFrame);
  expect(currentLinks()).toEqual([workLink]);

  const scrollToTop = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  window.history.replaceState(null, '', '?source=test#about');
  home.focus();
  home.click();
  expect(currentLinks()).toEqual([]);
  expect(window.location.hash).toBe('');
  expect(window.location.search).toBe('?source=test');
  expect(scrollToTop).toHaveBeenCalledWith({ top: 0 });

  await scrollTo(0);
  expect(currentLinks()).toEqual([]);
  expect(home.hasAttribute('inert')).toBe(true);
  expect(document.activeElement).toBe(workLink);
});
