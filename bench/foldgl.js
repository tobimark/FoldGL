import { Renderer, Camera, Scene, Mesh, Box, Material } from '../src/index.js'

const canvas = document.querySelector('canvas')
const renderer = new Renderer(canvas)
renderer.resize(640, 480, 1)
const scene = new Scene()
scene.background = '#000000'
const camera = new Camera({ fov: 45, position: [0, 0, 4] })
const cube = new Mesh(new Box(1, 1, 1), new Material({ mode: 'normal' }))
scene.add(cube)

function frame(t) {
  cube.rotation[1] = t * 0.001
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
