import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html');

test('the main landmark orders Home, Work, and About and resolves section links', () => {
  expect(page.querySelectorAll('main')).toHaveLength(1);
  const sections = Array.from(page.querySelectorAll('main > section'), (section) => section.id);
  expect(sections).toEqual(['top', 'work', 'about']);

  const sectionLinks = Array.from(page.querySelectorAll('header a'), (link) => link.getAttribute('href'));
  expect(sectionLinks).toEqual(sections.map((id) => `#${id}`));
});

test('project and social links go to their published destinations', () => {
  const destinations = (selector: string) =>
    Array.from(page.querySelectorAll<HTMLAnchorElement>(selector), (link) => link.href);

  expect(destinations('#pathology-viewer a')).toEqual([
    'https://github.com/nlevick/pathology-viewer-demo',
  ]);
  expect(destinations('#deckgl a')).toEqual([
    'https://nlevick.github.io/osd-deckgl-prototype/',
    'https://github.com/nlevick/osd-deckgl-prototype',
  ]);
  expect(destinations('#stock-dashboard a')).toEqual([
    'https://nlevick.github.io/stock-dashboard/',
    'https://github.com/nlevick/stock-dashboard',
  ]);
  expect(destinations('footer a')).toEqual([
    'https://github.com/nlevick',
    'https://linkedin.com/in/nathan-levick',
    'https://codepen.io/nlevick',
  ]);
});
