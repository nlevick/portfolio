import { defineConfig } from 'vite';
import { assembleHtml } from './scripts/assemble-html.ts';

export default defineConfig({
  base: '/portfolio/',
  plugins: [
    {
      name: 'portfolio-html-partials',
      transformIndexHtml: {
        order: 'pre',
        handler(html, { filename }) {
          return assembleHtml(filename, html);
        },
      },
      hotUpdate({ file, server }) {
        if (
          this.environment.name === 'client' &&
          file.startsWith(`${server.config.root}/src/components/`) &&
          file.endsWith('.html')
        ) {
          this.environment.hot.send({ type: 'full-reload', path: '*' });
        }
      },
    },
  ],
});
