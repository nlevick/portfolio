import { globSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';

const paletteFile = 'src/styles/palette.css';
const themeFile = 'src/styles/theme.css';
const paths = [
  'index.html',
  ...globSync(['src/**/*.{css,html,ts}', 'public/**/*.svg']),
];
const files = new Map(paths.map((path) => [path, readFileSync(path, 'utf8')]));

const rawColor =
  /(?<!href="|url\(|&)#(?:[0-9a-f]{8}|[0-9a-f]{6}|[0-9a-f]{3,4})(?![\w-])|(?<![\w-])(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\((?!\$)/gi;

test('color values appear only in the palette', () => {
  const found = paths
    .filter((path) => path !== paletteFile && !path.endsWith('.test.ts'))
    .flatMap((path) =>
      Array.from(
        files.get(path)!.matchAll(rawColor),
        ([color]) => `${path}: ${color}`
      )
    );
  expect(found).toEqual([]);
});

test('every color name is used', () => {
  const source = Array.from(files.values()).join('\n');
  const steps = files.get(paletteFile)!.matchAll(/(--[\w-]+): #/g);
  const purposes = files
    .get(themeFile)!
    .matchAll(/(--[\w-]+): var\(--(?:gray|teal|coral)-\d+\);/g);
  const unused = Array.from([...steps, ...purposes], ([, name]) => name).filter(
    (name) => !new RegExp(`${name}(?![\\w-]|:)`).test(source)
  );
  expect(unused).toEqual([]);
});
