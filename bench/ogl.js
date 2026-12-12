import { Renderer, Camera, Transform, Mesh, Box, NormalProgram } from 'ogl'

const canvas = document.querySelector('canvas')
const renderer = new Renderer({ canvas, width: 640, height: 480, antialias: true })
const gl = renderer.gl
const scene = new Transform()
const camera = new Camera(gl, { fov: 45, aspect: 640 / 480 })
camera.position.z = 4
const cube = new Mesh(gl, { geometry: new Box(gl), program: new NormalProgram(gl) })
cube.setParent(scene)

function frame(t) {
  cube.rotation.y = t * 0.001
  renderer.render({ scene, camera })
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
