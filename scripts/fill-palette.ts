import { globSync, readFileSync } from 'node:fs';

export function fillPalette(source: string) {
  const palette = readFileSync('src/styles/palette.css', 'utf8');
  const values = new Map(
    Array.from(palette.matchAll(/(--[\w-]+): (#\w+);/g), ([, name, value]) => [
      name,
      value,
    ])
  );
  return source.replace(
    /var\((--[\w-]+)\)/g,
    (use, name: string) => values.get(name) ?? use
  );
}

export function readPublicSvgs() {
  return globSync('**/*.svg', { cwd: 'public' }).map((path) => [
    path,
    fillPalette(readFileSync(`public/${path}`, 'utf8')),
  ]);
}
