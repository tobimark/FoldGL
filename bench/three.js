import { WebGLRenderer, PerspectiveCamera, Scene, Mesh, BoxGeometry, MeshNormalMaterial } from 'three'

const canvas = document.querySelector('canvas')
const renderer = new WebGLRenderer({ canvas, antialias: true })
renderer.setSize(640, 480)
const scene = new Scene()
const camera = new PerspectiveCamera(45, 640 / 480)
camera.position.z = 4
const cube = new Mesh(new BoxGeometry(1, 1, 1), new MeshNormalMaterial())
scene.add(cube)

function frame(t) {
  cube.rotation.y = t * 0.001
  renderer.render(scene, camera)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
