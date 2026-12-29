import { defineConfig } from 'vite';
import { assembleHtml } from './scripts/assemble-html.ts';
import { fillPalette, readPublicSvgs } from './scripts/fill-palette.ts';

export default defineConfig({
  base: '/portfolio/',
  plugins: [
    {
      name: 'portfolio-html-partials',
      transformIndexHtml: {
        order: 'pre',
        handler(html, { filename }) {
          return fillPalette(assembleHtml(filename, html));
        },
      },
      generateBundle() {
        for (const [fileName, source] of readPublicSvgs()) {
          this.emitFile({ type: 'asset', fileName, source });
        }
      },
      configureServer(server) {
        server.middlewares.use((request, response, next) => {
          const path = request.url
            ?.split('?')[0]
            .replace(server.config.base, '');
          const svg = readPublicSvgs().find(([fileName]) => fileName === path);
          if (!svg) return next();
          response.setHeader('Content-Type', 'image/svg+xml');
          response.end(svg[1]);
        });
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
