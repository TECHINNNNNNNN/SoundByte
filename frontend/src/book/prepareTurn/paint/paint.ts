const VERTEX = `#version 300 es
in vec4 place; in vec2 spot; in float light;
out vec2 at; out float lit;
void main() { gl_Position = place; at = spot; lit = light; }`

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D picture; uniform float fade;
in vec2 at; in float lit; out vec4 color;
void main() {
  vec4 c = texture(picture, at);
  // a shadow on old paper is warm, because the light in it comes from the paper around it
  color = vec4(c.rgb * pow(vec3(lit), vec3(.6, .85, 1.15)), c.a) * fade;
}`

/** x and y in pixels of the photo, z towards you, near = how much bigger things look there, u and v on the picture. */
export type Corner = [x: number, y: number, z: number, near: number, u: number, v: number, light: number]

export interface Mesh {
  columns: number
  corners: Corner[]
}

// Draws pictures on bent sheets, with the graphics card. Gives nothing back if the browser can't.
export function paint(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, premultipliedAlpha: true })
  if (!gl) return null

  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  gl.useProgram(program)

  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
  for (const [name, size, start] of [['place', 4, 0], ['spot', 2, 4], ['light', 1, 6]] as const) {
    const where = gl.getAttribLocation(program, name)
    gl.enableVertexAttribArray(where)
    gl.vertexAttribPointer(where, size, gl.FLOAT, false, 7 * 4, start * 4)
  }

  gl.viewport(0, 0, canvas.width, canvas.height)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  gl.depthFunc(gl.LEQUAL)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  const sharp = gl.getExtension('EXT_texture_filter_anisotropic')
  const fade = gl.getUniformLocation(program, 'fade')

  return {
    picture(source: HTMLCanvasElement | HTMLImageElement) {
      const texture = gl.createTexture()
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source)
      gl.generateMipmap(gl.TEXTURE_2D)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      // keeps the writing sharp on a page seen from the side
      if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8)
      return texture
    },

    /** Clears it too. */
    resize(width: number, height: number) {
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width
        canvas.height = height
        gl.viewport(0, 0, width, height)
      }
      this.clear()
    },

    clear() {
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    },

    draw(texture: WebGLTexture, { columns, corners }: Mesh, { side = 'both', opacity = 1 } = {}) {
      const { width, height } = canvas
      const numbers = corners.flatMap(([x, y, z, near, u, v, light]) => {
        const w = 1 / near
        return [((x / width) * 2 - 1) * w, (1 - (y / height) * 2) * w, (-z / 4000) * w, w, u, v, light]
      })
      const triangles: number[] = []
      for (let i = 0; i + columns + 2 < corners.length; i++) {
        if (i % (columns + 1) === columns) continue
        const below = i + columns + 1
        triangles.push(i, below, i + 1, i + 1, below, below + 1)
      }

      if (side === 'both') {
        gl.disable(gl.CULL_FACE)
        gl.disable(gl.DEPTH_TEST)
      } else {
        gl.enable(gl.CULL_FACE)
        gl.enable(gl.DEPTH_TEST)
        gl.cullFace(side === 'front' ? gl.BACK : gl.FRONT)
      }
      gl.uniform1f(fade, opacity)
      gl.bindTexture(gl.TEXTURE_2D, texture)
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(numbers), gl.STREAM_DRAW)
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STREAM_DRAW)
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0)
    },

    /** Gives the memory back. */
    close() {
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
