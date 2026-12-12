# One Byte

One exact 37-byte UTF-8 input. Replace one byte at a time with the other 255 values. No insertions, no deletions. The example uses explicit count and twist, unlike the Studio starter which supplies a view.

```json
{"form":"fold","count":156,"twist":3}
```

Byte 26 (one-based) is the ASCII digit 6. Replacing it with ASCII space keeps the input length constant. The space in the next line is significant to the experiment.

```json
{"form":"fold","count":15 ,"twist":3}
```

JSON reads the resulting number as 15. With 672 triangles submitted per instance this changes 104,832 to 10,080. The shape changes. Both versions use one draw call. These are submitted triangle counts before culling, not performance or compression measurements.

## Try it

Download the [full repository](https://github.com/tobimark/FoldGL/archive/refs/heads/main.zip), extract it and open `launch/index.html` in a WebGL 2 browser. Press Space or use the button. Explore all 30 distinct results with the arrows. The ␣ mark represents an actual space. Copy preserves the raw input. **Remix in Studio** opens the root `index.html` with the selected recipe and normalizes whitespace.

## Reproduce

From the repository root with Node 22, run `node launch/one-byte.mjs`. The [script](one-byte.mjs) imports FoldGL's [scene generator](../src/score.js) from the checkout. It needs no package install. Compare its JSON output to [results.json](results.json) with `node --test test/launch.test.js`.

Each replacement must pass strict UTF-8 decoding, JSON.parse and FoldGL 0.1.0 recipe validation. The 36 passing byte sequences collapse to 30 unique JSON.stringify outputs. Space, tab, LF and CR each work at positions 24 and 26. The unmodified seed is excluded. Some derivatives differ only in count. They do not represent 30 distinct algorithms.

For a new build, run `npm ci` and `npm run build` from the repository root. Run `npm start` and open [the local experiment](http://127.0.0.1:4173/launch/). For static hosting, keep the root `index.html` and the `launch/` directory together. The GitHub button appears on GitHub Pages project sites and links to the repository inferred from the URL.

## Challenge

Which variant would you keep? Reply with the **one-based position and the new byte**, such as `36 → 8` or `26 → SPACE`. For a free-form remix, edit a scene in Studio and keep the compact JSON under 129 UTF-8 bytes. Paste your JSON with your image. Credit the source if you adapt another person's recipe.
