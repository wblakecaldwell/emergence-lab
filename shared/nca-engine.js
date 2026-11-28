/**
 * Real-time WebGL2 Growing Neural Cellular Automata (NCA) engine.
 *
 * Exact GPU counterpart to nca-tools/train_nca.py:
 *   - 16 float16 channels per cell stored across 4 RGBA16F textures (MRT)
 *   - Steerable 3x3 Identity + Sobel-X + Sobel-Y perception (48 inputs)
 *   - Per-cell MLP: 48 -> 128 (ReLU) -> 16 (no bias)
 *   - 50% stochastic update mask + 3x3 alive masking (alpha > 0.1)
 *   - Supports barriers/walls, multi-seed planting, slicing, 16-ch tissue grafting,
 *     live DNA metamorphosis, steerable rotation, X-ray morphogen views, and cell inspection.
 */

const QUAD_VS = `#version 300 es
precision highp float;
const vec2 POS[4] = vec2[4](
  vec2(-1.0, -1.0),
  vec2( 1.0, -1.0),
  vec2(-1.0,  1.0),
  vec2( 1.0,  1.0)
);
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  gl_Position = vec4(p, 0.0, 1.0);
  // Simulation coords: y=0 at top, y=1 at bottom (matches PyTorch & screen pointer)
  vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
}
`;

// Simulation step pass (writes 4 MRT RGBA16F attachments)
const STEP_FS = `#version 300 es
precision highp float;

uniform sampler2D uS0;
uniform sampler2D uS1;
uniform sampler2D uS2;
uniform sampler2D uS3;
uniform sampler2D uW1;     // 12 x 128 RGBA32F
uniform sampler2D uB1;     // 128 x 1  R32F
uniform sampler2D uW2;     // 4  x 128 RGBA32F
uniform sampler2D uWall;   // W  x H   R8 (1.0 = wall)

uniform ivec2 uGridSize;
uniform float uAngle;
uniform float uFireRate;
uniform float uSeed;

layout(location = 0) out vec4 out0;
layout(location = 1) out vec4 out1;
layout(location = 2) out vec4 out2;
layout(location = 3) out vec4 out3;

vec4 fetchS(sampler2D s, ivec2 p) {
  if (p.x < 0 || p.x >= uGridSize.x || p.y < 0 || p.y >= uGridSize.y) {
    return vec4(0.0);
  }
  return texelFetch(s, p, 0);
}

float hash13(vec3 p3) {
  p3 = fract(p3 * 0.1031);
  p3 += dot(p3, p3.zyx + 31.32);
  return fract((p3.x + p3.y) * p3.z);
}

void sobel(sampler2D s, ivec2 c, out vec4 id, out vec4 gx, out vec4 gy) {
  vec4 tl = fetchS(s, c + ivec2(-1, -1));
  vec4 tc = fetchS(s, c + ivec2( 0, -1));
  vec4 tr = fetchS(s, c + ivec2( 1, -1));
  vec4 ml = fetchS(s, c + ivec2(-1,  0));
  vec4 mc = fetchS(s, c);
  vec4 mr = fetchS(s, c + ivec2( 1,  0));
  vec4 bl = fetchS(s, c + ivec2(-1,  1));
  vec4 bc = fetchS(s, c + ivec2( 0,  1));
  vec4 br = fetchS(s, c + ivec2( 1,  1));

  id = mc;
  gx = ((tr - tl) + 2.0 * (mr - ml) + (br - bl)) * 0.125;
  gy = ((bl - tl) + 2.0 * (bc - tc) + (br - tr)) * 0.125;
}

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  // Note: gl_FragCoord.y=0 is bottom of framebuffer; our sim stores row 0 at y=0 in texture!
  // Since FBO has no flip, c.y directly indexes texture row c.y.

  if (texelFetch(uWall, c, 0).r > 0.5) {
    out0 = vec4(0.0);
    out1 = vec4(0.0);
    out2 = vec4(0.0);
    out3 = vec4(0.0);
    return;
  }

  // Pre-life mask: max alpha in 3x3 neighborhood > 0.1
  float maxA = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      maxA = max(maxA, fetchS(uS0, c + ivec2(dx, dy)).a);
    }
  }
  if (maxA <= 0.1) {
    out0 = vec4(0.0);
    out1 = vec4(0.0);
    out2 = vec4(0.0);
    out3 = vec4(0.0);
    return;
  }

  vec4 p[12];
  vec4 gx0, gy0, gx1, gy1, gx2, gy2, gx3, gy3;
  sobel(uS0, c, p[0], gx0, gy0);
  sobel(uS1, c, p[1], gx1, gy1);
  sobel(uS2, c, p[2], gx2, gy2);
  sobel(uS3, c, p[3], gx3, gy3);

  float ca = cos(uAngle);
  float sa = sin(uAngle);

  p[4]  = ca * gx0 - sa * gy0;
  p[5]  = ca * gx1 - sa * gy1;
  p[6]  = ca * gx2 - sa * gy2;
  p[7]  = ca * gx3 - sa * gy3;

  p[8]  = sa * gx0 + ca * gy0;
  p[9]  = sa * gx1 + ca * gy1;
  p[10] = sa * gx2 + ca * gy2;
  p[11] = sa * gx3 + ca * gy3;

  // Stochastic update mask (matches PyTorch fire_rate = 0.5)
  float rnd = hash13(vec3(vec2(c), uSeed));
  if (rnd > uFireRate) {
    out0 = p[0];
    out1 = p[1];
    out2 = p[2];
    out3 = p[3];
    return;
  }

  vec4 d0 = vec4(0.0);
  vec4 d1 = vec4(0.0);
  vec4 d2 = vec4(0.0);
  vec4 d3 = vec4(0.0);

  for (int h = 0; h < 128; h++) {
    float acc = texelFetch(uB1, ivec2(h, 0), 0).r;
    acc += dot(p[0],  texelFetch(uW1, ivec2(0,  h), 0));
    acc += dot(p[1],  texelFetch(uW1, ivec2(1,  h), 0));
    acc += dot(p[2],  texelFetch(uW1, ivec2(2,  h), 0));
    acc += dot(p[3],  texelFetch(uW1, ivec2(3,  h), 0));
    acc += dot(p[4],  texelFetch(uW1, ivec2(4,  h), 0));
    acc += dot(p[5],  texelFetch(uW1, ivec2(5,  h), 0));
    acc += dot(p[6],  texelFetch(uW1, ivec2(6,  h), 0));
    acc += dot(p[7],  texelFetch(uW1, ivec2(7,  h), 0));
    acc += dot(p[8],  texelFetch(uW1, ivec2(8,  h), 0));
    acc += dot(p[9],  texelFetch(uW1, ivec2(9,  h), 0));
    acc += dot(p[10], texelFetch(uW1, ivec2(10, h), 0));
    acc += dot(p[11], texelFetch(uW1, ivec2(11, h), 0));

    if (acc > 0.0) {
      d0 += acc * texelFetch(uW2, ivec2(0, h), 0);
      d1 += acc * texelFetch(uW2, ivec2(1, h), 0);
      d2 += acc * texelFetch(uW2, ivec2(2, h), 0);
      d3 += acc * texelFetch(uW2, ivec2(3, h), 0);
    }
  }

  out0 = clamp(p[0] + d0, -4.0, 4.0);
  out1 = clamp(p[1] + d1, -4.0, 4.0);
  out2 = clamp(p[2] + d2, -4.0, 4.0);
  out3 = clamp(p[3] + d3, -4.0, 4.0);
}
`;

// Post-life mask pass (ensures cells whose 3x3 alpha dropped <= 0.1 die cleanly)
const ALIVE_FS = `#version 300 es
precision highp float;

uniform sampler2D uS0;
uniform sampler2D uS1;
uniform sampler2D uS2;
uniform sampler2D uS3;
uniform sampler2D uWall;
uniform ivec2 uGridSize;

layout(location = 0) out vec4 out0;
layout(location = 1) out vec4 out1;
layout(location = 2) out vec4 out2;
layout(location = 3) out vec4 out3;

float fetchA(ivec2 p) {
  if (p.x < 0 || p.x >= uGridSize.x || p.y < 0 || p.y >= uGridSize.y) return 0.0;
  return texelFetch(uS0, p, 0).a;
}

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  if (texelFetch(uWall, c, 0).r > 0.5) {
    out0 = vec4(0.0); out1 = vec4(0.0); out2 = vec4(0.0); out3 = vec4(0.0);
    return;
  }
  float maxA = 0.0;
  for (int dy = -1; dy <= 1; dy++) {
    for (int dx = -1; dx <= 1; dx++) {
      maxA = max(maxA, fetchA(c + ivec2(dx, dy)));
    }
  }
  if (maxA <= 0.1) {
    out0 = vec4(0.0); out1 = vec4(0.0); out2 = vec4(0.0); out3 = vec4(0.0);
    return;
  }
  out0 = texelFetch(uS0, c, 0);
  out1 = texelFetch(uS1, c, 0);
  out2 = texelFetch(uS2, c, 0);
  out3 = texelFetch(uS3, c, 0);
}
`;

// Brush shader: erase circle (mode=0) or plant seed (mode=1)
const BRUSH_FS = `#version 300 es
precision highp float;

uniform sampler2D uS0;
uniform sampler2D uS1;
uniform sampler2D uS2;
uniform sampler2D uS3;
uniform vec2 uPos;      // in grid cell coords
uniform float uRadius;
uniform int uMode;      // 0 = erase, 1 = seed

layout(location = 0) out vec4 out0;
layout(location = 1) out vec4 out1;
layout(location = 2) out vec4 out2;
layout(location = 3) out vec4 out3;

void main() {
  ivec2 c = ivec2(gl_FragCoord.xy);
  vec2 d = vec2(c) + 0.5 - uPos;
  float dist = length(d);

  if (uMode == 0 && dist <= uRadius) {
    out0 = vec4(0.0);
    out1 = vec4(0.0);
    out2 = vec4(0.0);
    out3 = vec4(0.0);
    return;
  }
  if (uMode == 1 && dist <= max(0.75, uRadius)) {
    out0 = vec4(0.0, 0.0, 0.0, 1.0);
    out1 = vec4(1.0);
    out2 = vec4(1.0);
    out3 = vec4(1.0);
    return;
  }

  out0 = texelFetch(uS0, c, 0);
  out1 = texelFetch(uS1, c, 0);
  out2 = texelFetch(uS2, c, 0);
  out3 = texelFetch(uS3, c, 0);
}
`;

// Render shader: displays Organism RGBA, Morphogen X-Ray, Split View, or Wound Signal
const RENDER_FS = `#version 300 es
precision highp float;

uniform sampler2D uS0;
uniform sampler2D uS1;
uniform sampler2D uS2;
uniform sampler2D uS3;
uniform sampler2D uWall;
uniform ivec2 uGridSize;
uniform vec2 uCanvasSize;
uniform vec4 uViewport;   // (x, y, w, h) in canvas pixels where the grid sits
uniform int uViewMode;    // 0=RGBA, 1=Morphogen X-Ray, 2=Split, 3=Signal Waves
uniform float uSplitX;    // 0..1 normalized split line
uniform int uShowGrid;    // 0 or 1

out vec4 fragColor;

vec3 morphogenColor(vec4 s0, vec4 s1, vec4 s2, vec4 s3) {
  // Map signed hidden morphogen channels (4..15) into vivid false-color chemical bands
  float cA = dot(s1, vec4(0.65, -0.55, 0.45, -0.35));
  float cB = dot(s2, vec4(-0.50, 0.65, -0.45, 0.55));
  float cC = dot(s3, vec4(0.45, 0.55, -0.60, -0.40));
  float energy = (length(s1) + length(s2) + length(s3)) * 0.22;

  vec3 col = vec3(
    0.5 + 0.5 * tanh(cA * 1.15),
    0.5 + 0.5 * tanh(cB * 1.15),
    0.5 + 0.5 * tanh(cC * 1.15)
  );
  // Shift into rich bioluminescent palette (cyan / magenta / gold)
  vec3 palette = vec3(
    col.r * 0.95 + col.b * 0.25,
    col.g * 0.85 + col.r * 0.20,
    col.b * 0.95 + col.g * 0.35
  );
  float glow = 1.0 - exp(-energy * 1.1);
  float alive = smoothstep(0.02, 0.22, s0.a + energy * 0.25);
  return mix(vec3(0.035, 0.045, 0.08), clamp(palette * (0.45 + 0.70 * glow), 0.0, 1.0), alive);
}

void main() {
  // Convert gl_FragCoord (y=0 bottom) to screen coords (y=0 top)
  vec2 scr = vec2(gl_FragCoord.x, uCanvasSize.y - gl_FragCoord.y);
  vec2 uv = (scr - uViewport.xy) / uViewport.zw;

  vec3 bg = vec3(0.039, 0.047, 0.078);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    // Subtle petri-dish border glow
    vec2 distOut = max(vec2(0.0), max(-uv, uv - 1.0));
    float d = length(distOut * uViewport.zw);
    float rim = exp(-d * 0.15) * 0.08;
    fragColor = vec4(bg + vec3(0.35, 0.55, 0.75) * rim, 1.0);
    return;
  }

  vec2 fCoord = uv * vec2(uGridSize);
  ivec2 c = clamp(ivec2(floor(fCoord)), ivec2(0), uGridSize - 1);

  float wall = texelFetch(uWall, c, 0).r;
  if (wall > 0.5) {
    float hatch = step(0.5, fract((scr.x + scr.y) * 0.12));
    vec3 wc = mix(vec3(0.14, 0.17, 0.24), vec3(0.20, 0.24, 0.34), hatch * 0.35);
    fragColor = vec4(wc, 1.0);
    return;
  }

  vec4 s0 = texelFetch(uS0, c, 0);
  vec4 s1 = texelFetch(uS1, c, 0);
  vec4 s2 = texelFetch(uS2, c, 0);
  vec4 s3 = texelFetch(uS3, c, 0);

  vec3 rgb = clamp(s0.rgb, 0.0, 1.0);
  float a = clamp(s0.a, 0.0, 1.0);
  // Subtle dark dish background with radial vignette
  float vig = 1.0 - length(uv - 0.5) * 0.22;
  vec3 dishBg = bg * vig;
  vec3 rgbaComp = clamp(rgb + dishBg * (1.0 - a), 0.0, 1.0);

  vec3 outCol = rgbaComp;
  if (uViewMode == 1) {
    outCol = morphogenColor(s0, s1, s2, s3);
  } else if (uViewMode == 2) {
    if (uv.x > uSplitX) {
      outCol = morphogenColor(s0, s1, s2, s3);
    }
    float lineDist = abs(uv.x - uSplitX) * uViewport.z;
    if (lineDist < 1.2) {
      outCol = mix(outCol, vec3(0.45, 0.95, 0.85), 0.85);
    }
  } else if (uViewMode == 3) {
    // Chemical gradient tension (highlights active wound healing fronts!)
    ivec2 cx1 = clamp(c + ivec2(1, 0), ivec2(0), uGridSize - 1);
    ivec2 cx0 = clamp(c - ivec2(1, 0), ivec2(0), uGridSize - 1);
    ivec2 cy1 = clamp(c + ivec2(0, 1), ivec2(0), uGridSize - 1);
    ivec2 cy0 = clamp(c - ivec2(0, 1), ivec2(0), uGridSize - 1);
    float grad =
      length(texelFetch(uS1, cx1, 0) - texelFetch(uS1, cx0, 0)) +
      length(texelFetch(uS1, cy1, 0) - texelFetch(uS1, cy0, 0)) +
      length(texelFetch(uS2, cx1, 0) - texelFetch(uS2, cx0, 0)) +
      length(texelFetch(uS2, cy1, 0) - texelFetch(uS2, cy0, 0));
    float heat = 1.0 - exp(-grad * 0.55);
    vec3 heatCol = mix(vec3(0.05, 0.12, 0.28), vec3(1.0, 0.35, 0.65), smoothstep(0.0, 0.65, heat));
    heatCol = mix(heatCol, vec3(1.0, 0.95, 0.55), smoothstep(0.6, 1.0, heat));
    outCol = mix(rgbaComp * 0.45, heatCol, clamp(heat * 1.15, 0.0, 1.0));
  }

  // Subtle cell gridlines when enabled
  if (uShowGrid == 1) {
    vec2 cellF = fract(fCoord);
    float gLine = step(0.92, max(cellF.x, cellF.y));
    outCol = mix(outCol, outCol + vec3(0.05), gLine * 0.35);
  }

  fragColor = vec4(outCol, 1.0);
}
`;

export function decodeFloat16Base64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const u16 = new Uint16Array(bytes.buffer);
  const out = new Float32Array(u16.length);

  for (let i = 0; i < u16.length; i++) {
    const h = u16[i];
    const s = (h & 0x8000) >> 15;
    const e = (h & 0x7c00) >> 10;
    const f = h & 0x03ff;
    let val;
    if (e === 0) {
      val = (s ? -1 : 1) * Math.pow(2, -14) * (f / 1024);
    } else if (e === 31) {
      val = f ? NaN : (s ? -Infinity : Infinity);
    } else {
      val = (s ? -1 : 1) * Math.pow(2, e - 15) * (1 + f / 1024);
    }
    out[i] = val;
  }
  return out;
}

function compileShader(gl, type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error('Shader compile error: ' + gl.getShaderInfoLog(sh));
  }
  return sh;
}

function createProgram(gl, vsSrc, fsSrc) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl, gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compileShader(gl, gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error('Program link error: ' + gl.getProgramInfoLog(prog));
  }
  return prog;
}

export class NCAEngine {
  constructor(canvas, gridW = 72, gridH = 72) {
    this.canvas = canvas;
    this.gridW = gridW;
    this.gridH = gridH;
    this.stepCount = 0;
    this.angle = 0;
    this.fireRate = 0.5;
    this.viewMode = 0;
    this.splitX = 0.5;
    this.showGrid = false;
    this.viewport = { x: 0, y: 0, w: 1, h: 1 };

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      preserveDrawingBuffer: true,
    });
    if (!gl) throw new Error('WebGL2 is required for Growing NCA.');
    this.gl = gl;

    const extFloat = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    if (!extFloat) {
      throw new Error('WebGL2 float/half-float render targets are not supported on this device.');
    }

    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);

    this.progStep = createProgram(gl, QUAD_VS, STEP_FS);
    this.progAlive = createProgram(gl, QUAD_VS, ALIVE_FS);
    this.progBrush = createProgram(gl, QUAD_VS, BRUSH_FS);
    this.progRender = createProgram(gl, QUAD_VS, RENDER_FS);

    this.stateA = this._createStateBundle();
    this.stateB = this._createStateBundle();
    this.cur = this.stateA;
    this.nxt = this.stateB;

    // Weight textures
    this.w1Tex = this._createDataTex(12, 128, gl.RGBA32F, gl.RGBA, gl.FLOAT);
    this.b1Tex = this._createDataTex(128, 1, gl.R32F, gl.RED, gl.FLOAT);
    this.w2Tex = this._createDataTex(4, 128, gl.RGBA32F, gl.RGBA, gl.FLOAT);

    // Wall mask (CPU mirrored so painting/clearing is instant)
    this.wallData = new Uint8Array(gridW * gridH);
    this.wallTex = this._createDataTex(gridW, gridH, gl.R8, gl.RED, gl.UNSIGNED_BYTE);
    this._uploadWalls();

    // Graft buffer (holds 16 channels of a copied square patch)
    this.graft = null;

    this.modelLoaded = false;
  }

  _createDataTex(w, h, internalFormat, format, type) {
    const gl = this.gl;
    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);
    return tex;
  }

  _createStateBundle() {
    const gl = this.gl;
    const fbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    const textures = [];
    const attachments = [];
    for (let i = 0; i < 4; i++) {
      const tex = this._createDataTex(this.gridW, this.gridH, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, tex, 0);
      textures.push(tex);
      attachments.push(gl.COLOR_ATTACHMENT0 + i);
    }
    gl.drawBuffers(attachments);
    const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER);
    if (status !== gl.FRAMEBUFFER_COMPLETE) {
      throw new Error('NCA framebuffer incomplete: ' + status);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { fbo, textures };
  }

  loadWeights(modelJson) {
    const gl = this.gl;
    const w1 = decodeFloat16Base64(modelJson.w1); // 128 x 48 (row-major: h * 48 + in_ch)
    const b1 = decodeFloat16Base64(modelJson.b1); // 128
    const w2 = decodeFloat16Base64(modelJson.w2); // 16 x 128 (row-major: out_ch * 128 + h)

    // w1 is already laid out as 128 rows of 48 floats = 12 vec4s per row!
    gl.bindTexture(gl.TEXTURE_2D, this.w1Tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 12, 128, gl.RGBA, gl.FLOAT, w1);

    gl.bindTexture(gl.TEXTURE_2D, this.b1Tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 128, 1, gl.RED, gl.FLOAT, b1);

    // Transpose w2 from (16, 128) to (128, 16) so row h holds all 16 outputs (4 vec4s)
    const w2T = new Float32Array(128 * 16);
    for (let outC = 0; outC < 16; outC++) {
      for (let h = 0; h < 128; h++) {
        w2T[h * 16 + outC] = w2[outC * 128 + h];
      }
    }
    gl.bindTexture(gl.TEXTURE_2D, this.w2Tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 4, 128, gl.RGBA, gl.FLOAT, w2T);

    this.modelLoaded = true;
  }

  _swap() {
    const tmp = this.cur;
    this.cur = this.nxt;
    this.nxt = tmp;
  }

  clear() {
    const gl = this.gl;
    for (const bundle of [this.stateA, this.stateB]) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, bundle.fbo);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.stepCount = 0;
  }

  seedCenter() {
    this.clear();
    this.plantSeed(Math.floor(this.gridW / 2) + 0.5, Math.floor(this.gridH / 2) + 0.5);
  }

  plantSeed(gx, gy) {
    this._applyBrush(gx, gy, 0.65, 1);
  }

  eraseCircle(gx, gy, radius = 6) {
    this._applyBrush(gx, gy, radius, 0);
  }

  _applyBrush(gx, gy, radius, mode) {
    const gl = this.gl;
    gl.useProgram(this.progBrush);
    for (let i = 0; i < 4; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.cur.textures[i]);
      gl.uniform1i(gl.getUniformLocation(this.progBrush, `uS${i}`), i);
    }
    gl.uniform2f(gl.getUniformLocation(this.progBrush, 'uPos'), gx, gy);
    gl.uniform1f(gl.getUniformLocation(this.progBrush, 'uRadius'), radius);
    gl.uniform1i(gl.getUniformLocation(this.progBrush, 'uMode'), mode);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.nxt.fbo);
    gl.viewport(0, 0, this.gridW, this.gridH);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this._swap();
  }

  paintWall(gx, gy, radius = 3, value = 1) {
    const r2 = radius * radius;
    const minX = Math.max(0, Math.floor(gx - radius));
    const maxX = Math.min(this.gridW - 1, Math.ceil(gx + radius));
    const minY = Math.max(0, Math.floor(gy - radius));
    const maxY = Math.min(this.gridH - 1, Math.ceil(gy + radius));
    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const dx = x + 0.5 - gx;
        const dy = y + 0.5 - gy;
        if (dx * dx + dy * dy <= r2) {
          this.wallData[y * this.gridW + x] = value ? 255 : 0;
        }
      }
    }
    this._uploadWalls();
  }

  clearWalls() {
    this.wallData.fill(0);
    this._uploadWalls();
  }

  _uploadWalls() {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.wallTex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, this.gridW, this.gridH, gl.RED, gl.UNSIGNED_BYTE, this.wallData);
  }

  /**
   * Copy a circular 16-channel tissue sample centered at (gx, gy).
   */
  copyGraft(gx, gy, radius = 12) {
    const gl = this.gl;
    const size = radius * 2 + 1;
    const x0 = Math.max(0, Math.min(this.gridW - size, Math.round(gx) - radius));
    const y0 = Math.max(0, Math.min(this.gridH - size, Math.round(gy) - radius));
    const slices = [];

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.cur.fbo);
    for (let i = 0; i < 4; i++) {
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
      const buf = new Float32Array(size * size * 4);
      gl.readPixels(x0, y0, size, size, gl.RGBA, gl.FLOAT, buf);
      slices.push(buf);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);

    // Mask to a circle and count living cells
    let aliveCount = 0;
    const mask = new Uint8Array(size * size);
    const r2 = radius * radius;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = x - radius;
        const dy = y - radius;
        const idx = y * size + x;
        if (dx * dx + dy * dy <= r2 && slices[0][idx * 4 + 3] > 0.08) {
          mask[idx] = 1;
          aliveCount++;
        }
      }
    }
    if (aliveCount === 0) return false;
    this.graft = { size, radius, slices, mask, aliveCount };
    return true;
  }

  /**
   * Transplant the copied 16-channel tissue graft to (gx, gy).
   */
  pasteGraft(gx, gy) {
    if (!this.graft) return false;
    const gl = this.gl;
    const { size, radius, slices, mask } = this.graft;
    const x0 = Math.max(0, Math.min(this.gridW - size, Math.round(gx) - radius));
    const y0 = Math.max(0, Math.min(this.gridH - size, Math.round(gy) - radius));

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.cur.fbo);
    for (let i = 0; i < 4; i++) {
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
      const dst = new Float32Array(size * size * 4);
      gl.readPixels(x0, y0, size, size, gl.RGBA, gl.FLOAT, dst);
      const src = slices[i];
      for (let p = 0; p < size * size; p++) {
        if (mask[p]) {
          const o = p * 4;
          dst[o] = src[o];
          dst[o + 1] = src[o + 1];
          dst[o + 2] = src[o + 2];
          dst[o + 3] = src[o + 3];
        }
      }
      // Upload merged Float32 patch via HALF_FLOAT conversion? WebGL2 allows FLOAT upload to RGBA16F!
      gl.bindTexture(gl.TEXTURE_2D, this.cur.textures[i]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x0, y0, size, size, gl.RGBA, gl.FLOAT, dst);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return true;
  }

  /**
   * Read 16-channel state + 3x3 neighbor alphas at cell (gx, gy) for Cell Microscope.
   */
  inspectCell(gx, gy) {
    const gl = this.gl;
    const cx = Math.max(1, Math.min(this.gridW - 2, Math.floor(gx)));
    const cy = Math.max(1, Math.min(this.gridH - 2, Math.floor(gy)));
    const channels = new Float32Array(16);
    const alphas3x3 = new Float32Array(9);

    gl.bindFramebuffer(gl.FRAMEBUFFER, this.cur.fbo);
    const patch = new Float32Array(9 * 4);
    for (let i = 0; i < 4; i++) {
      gl.readBuffer(gl.COLOR_ATTACHMENT0 + i);
      gl.readPixels(cx - 1, cy - 1, 3, 3, gl.RGBA, gl.FLOAT, patch);
      if (i === 0) {
        for (let k = 0; k < 9; k++) alphas3x3[k] = patch[k * 4 + 3];
      }
      // Center of 3x3 is index 4
      channels[i * 4 + 0] = patch[4 * 4 + 0];
      channels[i * 4 + 1] = patch[4 * 4 + 1];
      channels[i * 4 + 2] = patch[4 * 4 + 2];
      channels[i * 4 + 3] = patch[4 * 4 + 3];
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    return { x: cx, y: cy, channels, alphas3x3 };
  }

  step(count = 1) {
    if (!this.modelLoaded) return;
    const gl = this.gl;

    for (let n = 0; n < count; n++) {
      this.stepCount++;

      // Pass 1: Perceive + MLP + Stochastic Update
      gl.useProgram(this.progStep);
      for (let i = 0; i < 4; i++) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, this.cur.textures[i]);
        gl.uniform1i(gl.getUniformLocation(this.progStep, `uS${i}`), i);
      }
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.w1Tex);
      gl.uniform1i(gl.getUniformLocation(this.progStep, 'uW1'), 4);

      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D, this.b1Tex);
      gl.uniform1i(gl.getUniformLocation(this.progStep, 'uB1'), 5);

      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D, this.w2Tex);
      gl.uniform1i(gl.getUniformLocation(this.progStep, 'uW2'), 6);

      gl.activeTexture(gl.TEXTURE7);
      gl.bindTexture(gl.TEXTURE_2D, this.wallTex);
      gl.uniform1i(gl.getUniformLocation(this.progStep, 'uWall'), 7);

      gl.uniform2i(gl.getUniformLocation(this.progStep, 'uGridSize'), this.gridW, this.gridH);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'uAngle'), this.angle);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'uFireRate'), this.fireRate);
      gl.uniform1f(gl.getUniformLocation(this.progStep, 'uSeed'), (this.stepCount * 1.6180339) % 1000.0);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.nxt.fbo);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      this._swap();

      // Pass 2: Post-life mask (3x3 alpha > 0.1)
      gl.useProgram(this.progAlive);
      for (let i = 0; i < 4; i++) {
        gl.activeTexture(gl.TEXTURE0 + i);
        gl.bindTexture(gl.TEXTURE_2D, this.cur.textures[i]);
        gl.uniform1i(gl.getUniformLocation(this.progAlive, `uS${i}`), i);
      }
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D, this.wallTex);
      gl.uniform1i(gl.getUniformLocation(this.progAlive, 'uWall'), 4);
      gl.uniform2i(gl.getUniformLocation(this.progAlive, 'uGridSize'), this.gridW, this.gridH);

      gl.bindFramebuffer(gl.FRAMEBUFFER, this.nxt.fbo);
      gl.viewport(0, 0, this.gridW, this.gridH);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      this._swap();
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  }

  computeViewport(paddingPx = 28) {
    const cw = this.canvas.width;
    const ch = this.canvas.height;
    const availW = Math.max(64, cw - paddingPx * 2);
    const availH = Math.max(64, ch - paddingPx * 2);
    const aspect = this.gridW / this.gridH;
    let vw = availW;
    let vh = vw / aspect;
    if (vh > availH) {
      vh = availH;
      vw = vh * aspect;
    }
    this.viewport = {
      x: (cw - vw) * 0.5,
      y: (ch - vh) * 0.5,
      w: vw,
      h: vh,
    };
  }

  clientToGrid(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const dpr = this.canvas.width / Math.max(1, rect.width);
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    const u = (px - this.viewport.x) / this.viewport.w;
    const v = (py - this.viewport.y) / this.viewport.h;
    return {
      gx: u * this.gridW,
      gy: v * this.gridH,
      inside: u >= 0 && u <= 1 && v >= 0 && v <= 1,
      u,
      v,
    };
  }

  render() {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.progRender);

    for (let i = 0; i < 4; i++) {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, this.cur.textures[i]);
      gl.uniform1i(gl.getUniformLocation(this.progRender, `uS${i}`), i);
    }
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, this.wallTex);
    gl.uniform1i(gl.getUniformLocation(this.progRender, 'uWall'), 4);

    gl.uniform2i(gl.getUniformLocation(this.progRender, 'uGridSize'), this.gridW, this.gridH);
    gl.uniform2f(gl.getUniformLocation(this.progRender, 'uCanvasSize'), this.canvas.width, this.canvas.height);
    gl.uniform4f(
      gl.getUniformLocation(this.progRender, 'uViewport'),
      this.viewport.x,
      this.viewport.y,
      this.viewport.w,
      this.viewport.h
    );
    gl.uniform1i(gl.getUniformLocation(this.progRender, 'uViewMode'), this.viewMode);
    gl.uniform1f(gl.getUniformLocation(this.progRender, 'uSplitX'), this.splitX);
    gl.uniform1i(gl.getUniformLocation(this.progRender, 'uShowGrid'), this.showGrid ? 1 : 0);

    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
