import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const include =
  /^([ \t]*)<!-- include: (src\/components\/[\w-]+\/[\w-]+\.html) -->$/gm;

export function assembleHtml(
  entry = 'index.html',
  shell = readFileSync(entry, 'utf8')
) {
  return shell.replace(include, (_, indent: string, path: string) => {
    const partial = readFileSync(
      resolve(dirname(entry), path),
      'utf8'
    ).trimEnd();
    return partial.replace(/^.+/gm, (line) => indent + line);
  });
}
