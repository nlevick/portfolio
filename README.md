[![publish](https://github.com/nlevick/portfolio/actions/workflows/publish.yml/badge.svg)](https://github.com/nlevick/portfolio/actions/workflows/publish.yml)

[https://nlevick.github.io/portfolio/](https://nlevick.github.io/portfolio/)

## Run Locally

Use Node.js 24 and npm. Install the locked dependencies and start Vite.

```bash
npm ci
npm run dev
```

Open [the development site](http://localhost:5173/portfolio/).

## Checking and Previewing the Build

Run the format check, type check, and tests, then build and serve the production files in `dist/`. If the format check fails, `npm run format` fixes the files.

```bash
npm run format:check
npm run typecheck
npm test
npm run build
npm run preview
```

Open [the production preview](http://localhost:4173/portfolio/). The preview uses the same `/portfolio/` base path as GitHub Pages.
