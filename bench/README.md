# How many bytes to spin a cube?

[Results in bytes](./RESULTS.md) · [FoldGL](./foldgl.js) · [OGL](./ogl.js) · [Three.js](./three.js)

Each entry draws a unit cube in a 640 × 480 canvas using a perspective camera at
(0, 0, 4), a 45° vertical field of view, and the library's built-in surface-normal
visualization. Each rotates around Y at one radian per second. Normal colors vary
because the libraries map normals to RGB differently.

Run from the repository root with Node 22. The comparison libraries install only
under `bench/` and stay out of FoldGL's dependency graph.

```sh
npm ci
npm ci --prefix bench
node bench/measure.mjs
```

To verify that the exact measured bundles draw and animate in Chromium, run
the commands below. The test samples the center and corner pixels at 0 ms and
550 ms. It checks for a visible object, a changing center pixel, the expected
canvas dimensions and WebGL errors. Use `--write` to refresh the recorded table.

```sh
npx playwright install chromium
node bench/measure.mjs --smoke --write
```

The [script](./measure.mjs) bundles each entry separately from public ESM imports
with esbuild, tree shaking, an ES2020 browser target, minification, no source maps
and no legal comments. It then applies Node's gzip at level 9. Byte counts include
the application code and all retained library code. The shared HTML canvas,
browser, test harness and development tools are excluded. Results may vary
slightly with zlib and tool versions.

This measures download size for one workload. The libraries differ in scope.
These numbers say nothing about frame rate, memory, full package size or how much
code a larger project will use.
