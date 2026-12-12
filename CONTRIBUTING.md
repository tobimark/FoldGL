# Contributing to FoldGL

For a new sculpture, [share a recipe](https://github.com/tobimark/FoldGL/issues/new?template=remix.yml) and a screenshot. For a renderer bug, include the smallest failing scene, browser, OS and what you expected to see. Please leave credentials and private URLs out of reports.

## Run locally

Use Node.js 22+ and a browser with WebGL 2. Run `npm start` to serve the checked-in [Studio](http://127.0.0.1:4173/) and [One Byte](http://127.0.0.1:4173/launch/) pages. The server reads files from disk. Rebuild and reload after source changes.

```sh
npm ci
npm run build
npm test
```

- [src/](src/) contains the engine. The procedural forms live in [score.js](src/score.js). Keep the corresponding TypeScript declarations in sync.
- [studio/](studio/) contains the gallery and editor. Run `npm run thumbs` before building if you change the default appearance of a form.
- [launch/](launch/) contains the single-byte experiment. The tests compare the entire enumeration to [results.json](launch/results.json). Check any changes in accepted inputs or geometry before updating the recorded results.
- `npm run build` writes `dist/`, `index.html` and `launch/index.html`. Include changed outputs in the same pull request. For size changes, include the before and after counts and refresh both READMEs.

## Visual checks

Install the development dependencies above, then install Playwright's browser once. On Linux CI use `npx playwright install --with-deps chromium`.

```sh
npx playwright install chromium
npm run test:browser
npm run preview -- examples/knot.json poses.png
```

The offline browser suite visits all six forms, checks the editor and exports, explores 30 one-byte variants and reopens a recipe in Studio. The preview command writes three frames at 0, 1.5 and 3 seconds. Use a fresh output filename. The JSON report includes pixel coverage and whether the artwork touches an edge.

For changes to the engine, check the [spinning cube benchmark](bench/README.md) with `npm ci --prefix bench` and `node bench/measure.mjs --smoke`. Those extra dependencies stay in `bench/`.

## Pull requests

Explain the change, how to try it, and which checks you ran. Include a short recipe or a before-and-after image for rendering changes. Keep the engine independent of the Studio UI and its development tools.
