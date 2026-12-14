import { afterEach, expect, test, vi } from 'vitest';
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
      <div class="hero-identity"><h1 class="hero-name">Nathan Levick</h1><p class="tagline">Frontend engineer</p></div>
      <a class="compact-name" href="./" inert>Home</a>
      <nav class="site-nav"><a href="#process">Process</a><a href="#work">Work</a><a href="#about">About</a></nav>
    </header>
    <section id="top"><span id="waterline-marker"></span></section>
    <section id="process"></section>
    <section id="work"></section>
    <section id="about"></section>
  `;

  vi.stubGlobal('ResizeObserver', class { observe() {} });
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {} }));

  const home = document.querySelector<HTMLAnchorElement>('.compact-name')!;
  const process = document.getElementById('process')!;
  const work = document.getElementById('work')!;
  const about = document.getElementById('about')!;
  const processLink = document.querySelector<HTMLAnchorElement>('a[href="#process"]')!;
  const workLink = document.querySelector<HTMLAnchorElement>('a[href="#work"]')!;
  const aboutLink = document.querySelector<HTMLAnchorElement>('a[href="#about"]')!;

  vi.spyOn(document.getElementById('top')!, 'offsetHeight', 'get').mockReturnValue(800);
  vi.spyOn(document.querySelector<HTMLElement>('.masthead')!, 'offsetHeight', 'get').mockReturnValue(68);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2722);
  const viewportHeight = vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(760);
  vi.spyOn(process, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 800 - window.scrollY));
  vi.spyOn(work, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 1450 - window.scrollY));
  vi.spyOn(about, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 2030 - window.scrollY));
  const currentLinks = () => [...document.querySelectorAll('.site-nav a[aria-current="location"]')];

  const scrollTo = async (position: number) => {
    vi.stubGlobal('scrollY', position);
    window.dispatchEvent(new Event('scroll'));
    await new Promise(requestAnimationFrame);
  };

  vi.stubGlobal('scrollY', 732);
  initHeader();
  expect(processLink.getAttribute('aria-current')).toBe('location');
  expect(home.hasAttribute('inert')).toBe(false);

  workLink.click();
  expect(currentLinks()).toEqual([workLink]);

  await scrollTo(1000);
  expect(currentLinks()).toEqual([workLink]);

  document.dispatchEvent(new Event('scrollend'));
  await new Promise(requestAnimationFrame);
  expect(currentLinks()).toEqual([processLink]);

  await scrollTo(1380);
  expect(currentLinks()).toEqual([workLink]);

  await scrollTo(1379);
  expect(currentLinks()).toEqual([processLink]);

  aboutLink.click();
  expect(currentLinks()).toEqual([aboutLink]);
  await scrollTo(1960);
  expect(currentLinks()).toEqual([aboutLink]);

  await scrollTo(1900);
  expect(currentLinks()).toEqual([workLink]);

  viewportHeight.mockReturnValue(812);
  await scrollTo(1910);
  expect(currentLinks()).toEqual([aboutLink]);

  window.history.replaceState(null, '', '#process');
  vi.stubGlobal('scrollY', 732);
  window.dispatchEvent(new HashChangeEvent('hashchange'));
  await new Promise(requestAnimationFrame);
  expect(currentLinks()).toEqual([processLink]);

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
  expect(document.activeElement).toBe(processLink);
});
