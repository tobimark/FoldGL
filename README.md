<p align="center">
  <a href="#try-it"><img src="docs/hero.webp" width="100%" alt="FoldGL · 3D you can copy and paste. Four animated sculptures rendered from one-line JSON recipes."></a>
</p>

<p align="center">
  <strong>FoldGL turns tiny JSON recipes into moving 3D sculptures.</strong><br>
  WebGL 2 · 4.55 kB engine (gzip) · Zero runtime dependencies · <a href="LICENSE">MIT</a>
</p>

<p align="center">
  <a href="https://github.com/tobimark/FoldGL/raw/refs/heads/main/index.html"><strong>Download Studio</strong></a> &nbsp;·&nbsp;
  <a href="#one-space-94752-fewer-triangles">One Byte</a> &nbsp;·&nbsp;
  <a href="docs/RECIPES.md">Recipes</a> &nbsp;·&nbsp;
  <a href="docs/API.md">Engine API</a> &nbsp;·&nbsp;
  <a href="README.zh-CN.md">简体中文</a>
</p>

## Try it

Save [index.html](https://github.com/tobimark/FoldGL/raw/refs/heads/main/index.html) or [unzip the repo](https://github.com/tobimark/FoldGL/archive/refs/heads/main.zip). Open the file in a WebGL 2 browser. It works offline. Click **Code**, paste this and hit **Apply changes**.

```json
{"form":"dust"}
```

That's **15 bytes of JSON**. You just put **8,200 particles** on screen in **one draw call**. Change `dust` to `fold`, `bloom` or `knot`. Drag to find an angle you like. **Share → Save animated HTML** gives you a file someone else can open offline.

The trick is what you *don't* send. The [player](dist/player.js) knows how to build and move each shape. Your recipe only needs to describe what changes. On a hosted Studio, even the camera angle travels in the URL.

## One space. 94,752 fewer triangles.

[![The same 37-byte input with a 6 and with a space. 156 blades on the left, 15 on the right.](docs/one-byte.webp)](launch/README.md)

```diff
-{"form":"fold","count":156,"twist":3}
+{"form":"fold","count":15 ,"twist":3}
```

Look just before the second comma. Replace the `6` with a space and JSON reads `15`. Both raw inputs take **37 bytes**. Each blade has 672 triangles, so removing 141 blades takes the frame from 104,832 triangles to 10,080. You can see exactly what disappeared.

We tried **every possible single-byte substitution**. Of 9,435 edits, 36 passed validation and 30 produced distinct recipes. [See the results](launch/results.json) or [read the experiment](launch/one-byte.mjs).

[Download the repo](https://github.com/tobimark/FoldGL/archive/refs/heads/main.zip), unzip it and open `launch/index.html`. Press **Space** to flip between the two shapes. Pick **Explore all 30** to find your favorite, then **Remix in Studio** to make it yours.

## Put it on a page

Copy [player.js](dist/player.js) next to an HTML file. The player includes the engine, generators and animation loop in **7.28 kB gzipped**.

```html
<canvas id="art" style="width:100%;height:65vh;background:#0d0d0f"></canvas>
<script src="./player.js"></script>
<script>
  const stopArt = FoldGL.play(document.getElementById('art'), { form: 'fold' })
</script>
```

Call `stopArt()` when you remove the canvas. [Open the example source](examples/embed.html) or [build a scene directly with meshes and cameras](docs/API.md).

## Can you beat 128 bytes?

![The same violet knot at twist 3, 5 and 7 around an orange sphere](docs/knots.webp)

A rotating violet knot. A tangerine core. **119 bytes.** The middle one is below. Change `twist` to `3` or `7` to get its neighbors.

```json
{"layers":[{"form":"knot","twist":5,"spin":[0,0,0.16]},{"form":"sphere","scale":[0.3,0.3,0.3]}],"view":[-0.2,0.3,1.12]}
```

Mix [six sculptures and four primitives](docs/RECIPES.md) in up to six layers. Your budget is 128 UTF-8 bytes after parsing and compacting the JSON. [**Post your remix**](https://github.com/tobimark/FoldGL/issues/new?template=remix.yml) with the recipe and a screenshot so anyone can replay it.

## Give your coding agent a canvas

In Studio, **Code → Copy AI instructions** puts the [format guide](llms.txt) and current parameters on your clipboard. Paste them into your coding assistant with a request like this one.

> Keep the knot and camera. Make the core ice blue. Reverse the spin. Return only the updated JSON.

From a checkout, an agent can check the byte budget, generate a URL fragment or export a standalone page with Node.js 22+. These commands need no package install.

```sh
node scripts/fold.mjs check examples/knot.json
node scripts/fold.mjs pack examples/knot.json
node scripts/fold.mjs html examples/knot.json > sculpture.html
```

```json
{"ok":true,"recipeBytes":119,"instances":211,"triangles":95296,"calls":2}
```

The first command counts geometry. To check the actual framing, [render three poses](CONTRIBUTING.md#visual-checks) with Playwright. Studio makes no requests to a model.

## Where the bytes go

| What you ship | Bytes | gzip -9 |
| --- | ---: | ---: |
| [Engine](dist/foldgl.js) · scene graph, geometry, cameras, instancing, shaders | 9,844 | **4,552** |
| [Player](dist/player.js) · engine plus recipe support and playback | 15,566 | **7,280** |
| [Studio](index.html) · complete offline app, editor, font, thumbnails and export tools | 206,987 | **125,918** |

Each row stands alone. The Studio figure uses the full HTML file. Run `npm run size` to reproduce the measurements.

**One small trick.** An affine transform has three zeroes in the last row of its 4×4 matrix. FoldGL [stores RGB there](src/scene.js) and the [vertex shader](src/renderer.js) puts the zeroes back. Transform and color fit in **64 bytes per instance**. For `dust`, FoldGL uploads the sphere transforms once, then rotates their parent each frame.

<details>
<summary><strong>How does it compare with Three.js and OGL?</strong></summary>

We asked all three libraries to draw the [same spinning cube](bench/README.md) with a perspective camera and normal colors. Each number includes the browser entry point and the code retained by esbuild after tree shaking, minification and gzip.

| FoldGL 0.1.0 | OGL 1.0.11 | Three.js 0.187.0 |
| ---: | ---: | ---: |
| **3,839 B** | 14,473 B | 132,930 B |

This measures download size for one scene. Frame rate and feature coverage are separate questions. FoldGL is built for procedural art and small embeds. For glTF, textures, skinned characters, shadows or WebGPU, look at [Three.js](https://github.com/mrdoob/three.js). The APIs differ.

[Inspect the bundles and reproduce the comparison](bench/README.md) · [Recorded results](bench/RESULTS.md)

</details>

## Build it

```sh
git clone https://github.com/tobimark/FoldGL.git
cd FoldGL
npm start
```

Open [Studio](http://127.0.0.1:4173/) or [One Byte](http://127.0.0.1:4173/launch/). The built files are checked in. See [Contributing](CONTRIBUTING.md) to rebuild, run tests or make a new generator.

[MIT license](LICENSE) · [Manrope font license](studio/OFL.txt) · [Six-scene gallery](docs/motion.webp)
