import { gzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { assembleHtml } from './scripts/assemble-html';

const page = new DOMParser().parseFromString(assembleHtml(), 'text/html');

test('the main landmark orders Home, Work, Process, and About and the header links to each', () => {
  expect(page.querySelectorAll('main')).toHaveLength(1);
  const sections = Array.from(
    page.querySelectorAll('main > section'),
    (section) => section.id
  );
  expect(sections).toEqual(['top', 'work', 'process', 'about']);

  const ids = Array.from(page.querySelectorAll('[id]'), (el) => el.id);
  expect(new Set(ids).size).toBe(ids.length);
  const sectionLinks = Array.from(
    page.querySelectorAll('.masthead a'),
    (link) => link.getAttribute('href')
  );
  expect(sectionLinks).toEqual(['./', '#work', '#process', '#about']);
});

test('project and social links go to their published destinations', () => {
  const destinations = (selector: string) =>
    Array.from(page.querySelectorAll(selector), (link) =>
      link.getAttribute('href')
    );

  expect(destinations('#pathology-viewer a')).toEqual([
    'https://github.com/nlevick/pathology-viewer-demo',
    'https://indicalab.com/clinical-products/halo-ap-dx/',
  ]);
  expect(destinations('#deckgl a')).toEqual([
    'https://nlevick.github.io/osd-deckgl-prototype/',
    'https://github.com/nlevick/osd-deckgl-prototype',
  ]);
  const storybook = 'https://nlevick.github.io/stock-dashboard/storybook/';
  expect(destinations('#shared-ui .actions a')).toEqual([
    storybook,
    'https://github.com/nlevick/stock-dashboard#design-system',
    `${storybook}?path=/story/components-button--states`,
    `${storybook}?path=/story/patterns-datastatus--pending`,
  ]);
  expect(destinations('#stock-dashboard .actions a')).toEqual([
    'https://nlevick.github.io/stock-dashboard/',
    'https://github.com/nlevick/stock-dashboard',
    'https://nlevick.github.io/stock-dashboard/?mode=live',
    'https://github.com/nlevick/stock-dashboard#simulated-live',
    'https://nlevick.github.io/stock-dashboard/',
    'https://github.com/nlevick/stock-dashboard/blob/main/src/docs/ARCHITECTURE.md#chart-and-interaction',
  ]);
  expect(destinations('footer a')).toEqual([
    'https://github.com/nlevick',
    'https://linkedin.com/in/nathan-levick',
    'nathan-levick-resume.pdf',
  ]);
});

test('Work presents three projects and their stories, starting with one inline workflow and comparison', () => {
  expect(
    Array.from(page.querySelectorAll('#work h2'), (title) => title.textContent)
  ).toEqual(['Digital Pathology Viewer', 'Shared UI', 'Stock Dashboard']);
  expect(
    Array.from(page.querySelectorAll('#work .study'), (story) => story.id)
  ).toEqual(['panning', 'deckgl', 'button', 'retry', 'replay', 'table']);
  const workflow = page.querySelector<HTMLVideoElement>(
    '#pathology-viewer video'
  )!;
  expect(workflow.controls && workflow.playsInline).toBe(true);
  expect(workflow.autoplay).toBe(false);
  expect(page.querySelectorAll('#panning .comparison video')).toHaveLength(2);
});

test('without scripts, every card links to a story that has a title and text', () => {
  const stories = Array.from(
    page.querySelectorAll<HTMLAnchorElement>('.card a'),
    (link) => page.getElementById(link.hash.slice(1))
  );
  expect(stories).not.toHaveLength(0);
  for (const story of stories) {
    expect(story?.matches('.study')).toBe(true);
    expect(story?.querySelector('h3')?.textContent?.trim()).toBeTruthy();
    expect(story?.querySelector('.words')?.textContent?.trim()).toBeTruthy();
  }
});

test('Process exposes one central problem and eight activities in reading order', () => {
  const process = page.getElementById('process')!;
  expect(process.textContent?.match(/THE\s*PROBLEM/g)).toHaveLength(1);
  expect(
    Array.from(process.querySelectorAll('li b'), (name) => name.textContent)
  ).toEqual([
    'Understand',
    'Investigate',
    'Explore',
    'Design',
    'Build',
    'Evaluate',
    'Refine',
    'Enable',
  ]);
});

test('About ends with the only copyright and the fixed links retain their names', () => {
  expect(page.querySelector('#about-title span')?.textContent).toBe('About');
  expect(page.body.textContent?.match(/©/g)).toHaveLength(1);
  expect(page.querySelector('#about > :last-child')?.textContent?.trim()).toBe(
    '© 2026'
  );
  expect(
    Array.from(page.querySelectorAll('footer a'), (link) =>
      link.getAttribute('aria-label')
    )
  ).toEqual(['GitHub', 'LinkedIn', 'Resume']);
});

test('the assembled page stays under 30 KB compressed', () => {
  expect(gzipSync(assembleHtml()).length).toBeLessThan(30_000);
});
