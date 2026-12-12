# FoldGL engine

The core exports ES modules and TypeScript declarations. Import from `./src/index.js` during development or copy the single minified `dist/foldgl.js` into any static site. The core has no UI, no asset loading and no dependency on the recipe format.

## Make a scene

Put this in an HTML page in the repository root and serve it over HTTP. The independent camera looks along negative Z by default.

```html
<canvas width="640" height="480"></canvas>
<script type="module">
  import { Renderer, Camera, Scene, Mesh, RoundedBox, Material } from './dist/foldgl.js'

  const renderer = new Renderer(document.querySelector('canvas'))
  const camera = new Camera({ position: [1, 1, 5], fov: 40 })
  const scene = new Scene()
  scene.background = '#101115'

  const shape = new RoundedBox(1.7, 1.7, 1.7, 0.18)
  const finish = new Material({ color: '#ff5e20', metalness: 0.52 })
  const cube = new Mesh(shape, finish)
  scene.add(cube)

  function frame(ms) {
    cube.rotation = [ms * 0.0004, ms * 0.001, 0]
    renderer.render(scene, camera)
    requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
</script>
```

## Instance a mesh

In the module above, replace the lines from `const shape` through `scene.add(cube)` with this block. In `frame`, change `cube.rotation` to `bars.rotation`. One draw call renders all 96 bars, each with its own transform and RGB tint.

```js
import { InstancedMesh, compose } from './dist/foldgl.js'

const bars = new InstancedMesh(new RoundedBox(.055, .6, .18, .018, 2), new Material(), 96)
for (let i = 0; i < bars.count; i++) {
  const a = i * 2 * Math.PI / bars.count
  const p = [Math.cos(a), Math.sin(a), .28 * Math.sin(3 * a)]
  bars.setAt(i, compose(p, [a * 2, 0, a - Math.PI / 2]), i % 8 ? '#ff5122' : '#f8ead7')
}
scene.add(bars)
```

## Object model

| API | Behavior |
| --- | --- |
| `new Renderer(canvas, options?)` | Requests WebGL 2 with antialiasing. Accepts WebGL context options. Throws if unavailable. |
| `resize(w,h,dpr=1)` | Sets drawing buffer pixels. CSS size belongs to the caller. |
| `render(scene,camera)` | Returns `{calls,triangles}` before face culling. `renderer.info` keeps the latest result. |
| `release(mesh)` and `dispose()` | Drop one GPU entry or all buffers and the program. Unseen meshes are released after a frame. |
| `Scene` | A group with a transparent background by default. Set `background`, camera-relative `light` direction and `intensity`. |
| `Group` | Use `add(...children)`, `remove(child)`, `walk((node,world)=>{})` and `visible`. A child has one parent. |
| `Camera` | Set `position`, `target`, `up`, `near`, `far` and vertical `fov` in degrees. A positive `height` switches to orthographic world units. |
| `Mesh(geometry,material?)` | Group with a triangle surface. Mesh buffers are cached per mesh. |
| `InstancedMesh(geometry,material,count)` | Fixed capacity. Use `setAt(index,matrix,color?)` to update instances. Prefer this over hundreds of separate objects. |
| `Material` | Supports `mode` of `studio`, `flat` or `normal`. Studio mode approximates a reflective light tent with `color`, `metalness`, `roughness` and additive `glow`. Colors use six-digit hex or normalized RGB triples. |

### Geometry and transforms

Built-ins include `Box`, `RoundedBox`, `Plane`, `Sphere`, `Torus` and `Cylinder`. For exact argument order, see [type declarations](../src/index.d.ts). Use positive dimensions and integer subdivision counts. Set either cylinder radius to zero for a cone.

Construct custom geometry with `new Geometry(xyz, normals, indices)` and optional `geometry.colors` as a Float32Array of RGB triples. Supply counterclockwise triangles and unit normals. Vertex data is uploaded once. After modifying arrays call `renderer.release(mesh)` to force a fresh upload.

Transforms use right-handed coordinates, Y up. `position`, `rotation` and `scale` are XYZ arrays. Apply positive scale, then X, Y, Z Euler rotations in radians, then translation. A column-major `matrix` overrides those properties. The public math helpers include `compose`, `basis`, `multiply`, `lookAt`, `dot`, `cross` and `unit`.

The direct API trusts its caller. Use the [validated recipe format](RECIPES.md) for shared inputs. The renderer assumes opaque, front-facing surfaces. There is no shadow map, physically based material model, skeletal animation, WebGPU backend, texture pipeline, glTF loader or Three.js API compatibility layer.
