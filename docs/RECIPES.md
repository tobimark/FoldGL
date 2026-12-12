# FoldGL recipes

A recipe describes a moving sculpture in JSON. Start with one form, edit a field and replay the same instant to see what changed.

```json
{"form":"fold","count":96,"twist":3,"view":[0.26,0.42,1]}
```

Changing `twist` to `-3` reverses the winding. Changing `speed` to `-1` runs the motion backwards.

## Check, share and export

Run these commands from the repository root with Node.js 22 or later. The first two work directly from source.

```sh
node scripts/fold.mjs check examples/capsule.json
node scripts/fold.mjs pack examples/capsule.json
node scripts/fold.mjs html examples/composition.json > sculpture.html
```

- **check** validates the recipe and constructs the scene on the CPU. It reports compact UTF-8 JSON bytes, instances, triangles and expected draw calls. Each ordinary mesh counts as one instance. An `orbit` adds a central sphere alongside its rings. Check framing and animation in a browser.
- **pack** prints a URL fragment including the leading `#`. Replace the fragment of a FoldGL Studio URL with this output. The link carries the recipe. The receiving page supplies the geometry generators, shaders and renderer. Share a public page URL if the recipient is on another machine.
- **html** writes a complete offline page with an embedded player. If `dist/player.js` is missing, install the development dependencies and run `npm run build` first. Open the saved file in a WebGL2 browser.

All three accept a file path or read standard input if the path is omitted or `-`. The installed command is `foldgl`. On failure the CLI writes a JSON object with `ok: false` and an `error` message to standard error and exits with status 1.

## Shape of a recipe

Use one JSON object. A single form has its fields directly at the root. To compose multiple forms, use a `layers` array of **1 to 6** form objects. With `layers`, the only other root keys are `view` and `speed`. Neither key is allowed inside a layer. Nested layers and unknown fields are rejected.

```json
{
  "layers": [
    {"form":"torus","color":"#efe8bc","spin":[0.4,0.15,0]},
    {"form":"sphere","color":"#ee4512","scale":[0.45,0.45,0.45]}
  ],
  "view": [0.2,0.4,1.3],
  "speed": 0.8
}
```

Numbers must be finite. All ranges include both endpoints. Vectors are arrays of exactly three numbers.

| Root field | Values | Default |
| --- | --- | --- |
| `view` | `[yaw, pitch, zoom]` with angles in radians from −12 to 12 and zoom from 0.25 to 3 | `[0,0,1]` |
| `speed` | −4 to 4, with 0 freezing the initial pose | `1` |

The camera looks from `[0,0,8]` toward the origin with a 31° vertical field of view. The scene rotates and scales as a whole. A larger zoom makes the sculpture larger. Bounds on individual fields still allow objects to move out of frame.

| Form field | Values | Default |
| --- | --- | --- |
| `form` | One lowercase name from the table below | Required |
| `count` | Integer from 1 to the form's limit | By form |
| `twist` | Integer from −12 to 12 | By form |
| `depth` | 0 to 1 | By form |
| `color`, `accent` | Six hex digits prefixed with `#`, case insensitive | By form |
| `metal` | 0 to 1, increasing the strength of reflections | By form |
| `position` | XYZ coordinates, each −12 to 12 | `[0,0,0]` |
| `rotation` | XYZ Euler angles in radians, each −12 to 12 | `[0,0,0]` |
| `spin` | XYZ angular velocity in radians per second of recipe time, each −12 to 12 | `[0,0,0]` |
| `scale` | XYZ factors, each 0.01 to 8 | `[1,1,1]` |

The coordinate system is right-handed with Y up. A layer applies scale, then X, Y and Z rotation, then translation. Its angles at time `t` in seconds equal `rotation + spin × t × speed`. Procedural forms also have internal animation.

## Form defaults

| Form | Count | Limit | Twist | Depth | Color | Accent | Metal |
| --- | ---: | ---: | ---: | ---: | --- | --- | ---: |
| `fold` | 156 | 320 | 3 | 0.76 | `#ff3905` | `#fff6e8` | 0.38 |
| `bloom` | 460 | 850 | 2 | 0.72 | `#224ac5` | `#aeffff` | 0.65 |
| `knot` | 210 | 360 | 3 | 0.60 | `#612afb` | `#ff9cf9` | 0.38 |
| `tide` | 2304 | 4096 | 4 | 0.60 | `#00645c` | `#aaffca` | 0.38 |
| `orbit` | 14 | 48 | 2 | 0.62 | `#fe680d` | `#ffed9a` | 0.82 |
| `dust` | 8200 | 12000 | 3 | 0.72 | `#c41642` | `#ffddd2` | 0.15 |
| `box`, `sphere`, `cylinder`, `torus` | 1 | 1 | — | — | `#ff571b` | — | 0.35 |

For procedural forms, setting only `color` leaves the default `accent` in place. Set both to the same value for a single hue. The exported `gallery` includes explicit camera angles for its six examples. To match one exactly, pass the whole entry to `buildScene`. A bare `form` uses the root defaults above.

- **fold** twists blades around a ring. Depth bends the ring out of its plane.
- **bloom** arranges petals on a sphere. Twist controls the pulse pattern and depth controls its reach.
- **knot** threads disks along a looping curve. Try an odd twist such as 3 or 5. Even values can retrace the same path.
- **tide** grows columns in a grid. Use a square count for complete rows and tilt the view to reveal the surface.
- **orbit** tilts nested rings around a sphere. Depth controls the tilt amplitude.
- **dust** spins a cloud of small spheres. Twist and depth shape its radial ripples.

The four primitives ignore `twist`, `depth` and `accent` after validation. Add `spin` to animate them. The box is a unit cube, the sphere has radius 1, the Y-axis cylinder has radius 0.5 and height 1, and the XY torus has radius 1 and tube radius 0.28.

## Render from JavaScript

In a bundled app with the package installed, import the renderer from `foldgl` and recipe helpers from `foldgl/score`. For a browser module at the repository root, use `./src/index.js` and `./src/score.js` respectively.

```js
import { Renderer } from 'foldgl'
import { buildScene, decode, encode, validate } from 'foldgl/score'

const recipe = location.hash.length > 1
  ? decode(location.hash.slice(1))
  : validate({ form: 'knot', twist: 5 })
const fragment = '#' + encode(recipe)
const { scene, camera, update } = buildScene(recipe)
const canvas = document.querySelector('canvas')
const renderer = new Renderer(canvas).resize(600, 600)
scene.background = '#0d0d0f'
const start = performance.now()
function frame(now) {
  update((now - start) / 1000)
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
```

`validate` returns the input unchanged or throws. `encode` serializes the validated object as compact JSON in unpadded base64url. `decode` accepts up to 8,192 characters excluding the leading `#` and validates the decoded object. `buildScene` starts at time zero. Pass absolute elapsed seconds to `update` to seek directly to any pose. Rebuild the scene after editing its recipe.

Try [the seed capsule](../examples/capsule.json) for a single layer or [the cobalt knot](../examples/composition.json) for a three-layer composition.
