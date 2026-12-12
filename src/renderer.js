import { rgb } from './scene.js'
import { compose, multiply } from './math.js'

const vert = `#version 300 es
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
layout(location=2) in vec3 tint;
layout(location=3) in mat4 instance;
uniform mat4 viewModel, projection;
out vec3 N, P, C;
void main(){
  C = tint * vec3(instance[0].w,instance[1].w,instance[2].w);
  mat4 m = viewModel*mat4(vec4(instance[0].xyz,0.),vec4(instance[1].xyz,0.),
                          vec4(instance[2].xyz,0.),vec4(instance[3].xyz,1.));
  P = (m*vec4(position,1.)).xyz;
  N = transpose(inverse(mat3(m)))*normal;
  gl_Position = projection*vec4(P,1.);
}`

// A procedural, camera-relative light tent. No environment maps or texture fetches.
const frag = `#version 300 es
precision highp float;
in vec3 N,P,C;
uniform vec3 color, light;
uniform vec4 props;
uniform float gain;
out vec4 outColor;
float band(float x, float width){
  float v=x/width;
  return 1./(1.+v*v*v*v);
}
void main(){
  vec3 n=normalize(N), v=normalize(-P);
  vec3 r=reflect(-v,n);
  float q=props.x, m=props.y;
  vec3 c=C*color;
  float nd=clamp(dot(n,v),0.,1.);
  float rim=pow(1.-nd,3.);
  float key=max(0.,dot(n,normalize(light)));
  float diffuse=.20+.18*n.y+.67*key;
  float top=band(r.y-.68+.23*r.x,.12+q*.5);
  float strip=band(r.x+.47,.042+q*.25)*smoothstep(-.8,.7,r.y);
  float edge=band(r.x-.82,.05+q*.2);
  float floorLight=band(r.y+.82,.035+q*.13);
  vec3 env=vec3(.11+.09*r.y)+vec3(1.,.98,.96)*(top*.87+strip*1.12)
          +vec3(.68,.81,1.)*(edge*.84+floorLight*.48+rim*.62);
  vec3 base=mix(c*diffuse,c*env,m);
  float shine=(.16+.42*m)*(1.-q);
  vec3 spec=mix(vec3(1.),sqrt(c),m)*shine*(top*.35+strip*.65+edge*.32+rim);
  vec3 result=(base+spec)*gain+c*props.z;
  if(props.w==1.) result=n*.5+.5;
  if(props.w==2.) result=c;
  outColor=vec4(result,1.);
}`

export function program(gl, vs, fs) {
  const p = gl.createProgram()
  for (const [type, src] of [
    [gl.VERTEX_SHADER, vs],
    [gl.FRAGMENT_SHADER, fs]
  ]) {
    const s = gl.createShader(type)
    gl.shaderSource(s, src)
    gl.compileShader(s)
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s))
    gl.attachShader(p, s)
    gl.deleteShader(s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p))
  return p
}

export class Renderer {
  cache = new Map()
  constructor(canvas, options = {}) {
    const gl = (this.gl = canvas.getContext('webgl2', { antialias: true, ...options }))
    if (!gl) throw Error('WebGL 2 is unavailable. Try enabling hardware acceleration.')
    this.canvas = canvas
    this.program = program(gl, vert, frag)
    this.uniforms = {}
    for (const name of ['projection', 'viewModel', 'light', 'props', 'color', 'gain'])
      this.uniforms[name] = gl.getUniformLocation(this.program, name)
  }

  resize(w, h, dpr = 1) {
    this.canvas.width = Math.max(1, Math.round(w * dpr))
    this.canvas.height = Math.max(1, Math.round(h * dpr))
    return this
  }

  prepare(node) {
    const gl = this.gl,
      g = node.geometry
    let entry = this.cache.get(node)
    if (entry && entry.geometry !== g) this.release(node)
    if (!this.cache.has(node)) {
      entry = { geometry: g, vao: gl.createVertexArray(), buffers: [] }
      this.cache.set(node, entry)
      gl.bindVertexArray(entry.vao)
      function upload(target, data, usage = gl.STATIC_DRAW) {
        const buf = gl.createBuffer()
        entry.buffers.push(buf)
        gl.bindBuffer(target, buf)
        gl.bufferData(target, data, usage)
        return buf
      }
      ;[g.positions, g.normals, g.colors].forEach((data, i) => {
        if (!data) return
        upload(gl.ARRAY_BUFFER, data)
        gl.enableVertexAttribArray(i)
        gl.vertexAttribPointer(i, 3, gl.FLOAT, false, 0, 0)
      })
      upload(gl.ELEMENT_ARRAY_BUFFER, g.indices)
      const id = compose()
      id[3] = id[7] = id[11] = 1
      entry.instance = upload(gl.ARRAY_BUFFER, node.instances || new Float32Array(id), gl.DYNAMIC_DRAW)
      entry.revision = node.revision
      for (let i = 0; i < 4; i++) {
        gl.enableVertexAttribArray(3 + i)
        gl.vertexAttribPointer(3 + i, 4, gl.FLOAT, false, 64, i * 16)
        gl.vertexAttribDivisor(3 + i, 1)
      }
    } else {
      gl.bindVertexArray(entry.vao)
      if (entry.revision !== node.revision) {
        gl.bindBuffer(gl.ARRAY_BUFFER, entry.instance)
        gl.bufferSubData(gl.ARRAY_BUFFER, 0, node.instances)
        entry.revision = node.revision
      }
    }
    if (!g.colors) gl.vertexAttrib3f(2, 1, 1, 1)
    entry.frame = this.info
  }

  render(scene, camera) {
    const gl = this.gl,
      u = this.uniforms,
      { width, height } = this.canvas
    const view = camera.view(),
      bg = scene.background
    const info = (this.info = { calls: 0, triangles: 0 })
    gl.viewport(0, 0, width, height)
    gl.enable(gl.DEPTH_TEST)
    gl.enable(gl.CULL_FACE)
    gl.useProgram(this.program)
    gl.clearColor(...(bg ? rgb(bg) : [0, 0, 0]), bg ? 1 : 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.uniformMatrix4fv(u.projection, false, camera.projection(width / height))
    gl.uniform3fv(u.light, scene.light)
    gl.uniform1f(u.gain, scene.intensity)
    scene.walk((node, world) => {
      if (!node.geometry) return
      this.prepare(node)
      const { color, roughness, metalness, glow, mode } = node.material
      gl.uniform3fv(u.color, rgb(color))
      gl.uniform4f(u.props, roughness, metalness, glow, mode === 'normal' ? 1 : mode === 'flat' ? 2 : 0)
      gl.uniformMatrix4fv(u.viewModel, false, multiply(view, world))
      const n = node.geometry.indices.length,
        count = node.count ?? 1
      gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_INT, 0, count)
      info.calls++
      info.triangles += (n / 3) * count
    })
    gl.bindVertexArray(null)
    for (const [mesh, e] of this.cache) if (e.frame !== info) this.release(mesh)
    return info
  }
  release(mesh) {
    const entry = this.cache.get(mesh)
    if (entry) {
      for (const b of entry.buffers) this.gl.deleteBuffer(b)
      this.gl.deleteVertexArray(entry.vao)
      this.cache.delete(mesh)
    }
  }
  dispose() {
    for (const mesh of this.cache.keys()) this.release(mesh)
    this.gl.deleteProgram(this.program)
  }
}
