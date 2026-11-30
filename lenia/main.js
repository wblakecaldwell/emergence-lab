import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });

// High-definition Bert Chan Lenia Orbium (scaled 1.54x in space: 400x250, R=20)
// Same comfortable creature size on screen, ~2.4x more simulation cells per jellyfish -> silky smooth!
const GW = 400;
const GH = 250;
const R = 20;
const SCALE_R = R / 13.0;

let mu = 0.15;
let sigma = 0.015;
const dt = 0.085;

// Exact 20x20 Orbium glider cell matrix (Bert Chan, Lenia 2019)
const ORBIUM_20 = [
  [0,0,0,0,0,0,0.1,0.14,0.1,0,0,0.03,0.03,0,0,0.3,0,0,0,0],
  [0,0,0,0,0,0.08,0.24,0.3,0.3,0.18,0.14,0.15,0.16,0.15,0.09,0.2,0,0,0,0],
  [0,0,0,0,0,0.15,0.34,0.44,0.46,0.38,0.18,0.14,0.11,0.13,0.19,0.18,0.45,0,0,0],
  [0,0,0,0,0.06,0.13,0.39,0.5,0.5,0.37,0.06,0,0,0,0.02,0.16,0.68,0,0,0],
  [0,0,0,0.11,0.17,0.17,0.33,0.4,0.38,0.28,0.14,0,0,0,0,0,0.18,0.42,0,0],
  [0,0,0.09,0.18,0.13,0.06,0.08,0.26,0.32,0.32,0.27,0,0,0,0,0,0,0.82,0,0],
  [0.27,0,0.16,0.12,0,0,0,0.25,0.38,0.44,0.45,0.34,0,0,0,0,0,0.22,0.17,0],
  [0,0.07,0.2,0.02,0,0,0,0.31,0.48,0.57,0.6,0.57,0,0,0,0,0,0,0.49,0],
  [0,0.59,0.19,0,0,0,0,0.2,0.57,0.69,0.76,0.76,0.49,0,0,0,0,0,0.36,0],
  [0,0.58,0.19,0,0,0,0,0,0.67,0.83,0.9,0.92,0.87,0.12,0,0,0,0,0.22,0.07],
  [0,0,0.46,0,0,0,0,0,0.7,0.93,1,1,1,0.61,0,0,0,0,0.18,0.11],
  [0,0,0.82,0,0,0,0,0,0.47,1,1,0.98,1,0.88,0,0,0,0,0.11,0.1],
  [0,0,0.46,0,0,0,0,0,0.25,1,1,0.84,0.92,0.97,0.54,0.14,0.04,0.1,0.21,0.05],
  [0,0,0,0.4,0,0,0,0,0.09,0.8,1,0.82,0.8,0.85,0.63,0.52,0.22,0.13,0.2,0.04],
  [0,0,0,0.36,0.1,0,0,0,0.05,0.54,0.86,0.79,0.65,0.55,0.6,0.67,0.39,0.3,0.15,0],
  [0,0,0,0.01,0.3,0.07,0,0,0.08,0.36,0.64,0.7,0.64,0.6,0.62,0.61,0.48,0.3,0.04,0],
  [0,0,0,0,0.1,0.24,0.14,0.1,0.15,0.29,0.45,0.53,0.52,0.46,0.4,0.31,0.21,0.08,0,0],
  [0,0,0,0,0,0.08,0.21,0.21,0.22,0.29,0.36,0.39,0.37,0.33,0.26,0.18,0.09,0,0,0],
  [0,0,0,0,0,0,0.03,0.13,0.19,0.22,0.24,0.24,0.23,0.18,0.13,0.05,0,0,0,0],
  [0,0,0,0,0,0,0,0,0.02,0.06,0.08,0.09,0.07,0.05,0.01,0,0,0,0,0],
];

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh));
  }
  return sh;
}

function makeProgram(vsSrc, fsSrc) {
  const prog = gl.createProgram();
  gl.attachShader(prog, compileShader(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compileShader(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(prog));
  }
  return prog;
}

const VS_FULLSCREEN = `#version 300 es
const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
out vec2 vUv;
void main() {
  vec2 p = POS[gl_VertexID];
  vUv = p * 0.5 + 0.5;
  gl_Position = vec4(p, 0.0, 1.0);
}`;

const PACK_GLSL = `
vec4 pack16(float v) {
  v = clamp(v, 0.0, 1.0);
  float s = v * 65535.0;
  float hi = floor(s / 256.0);
  float lo = floor(s - hi * 256.0);
  return vec4(hi / 255.0, lo / 255.0, 0.0, 1.0);
}
float unpack16(vec4 c) {
  return (c.r * 255.0 * 256.0 + c.g * 255.0) / 65535.0;
}
`;

// Exact Lenia exponential-bump ring kernel: K(r) = exp(4 - 1 / (r * (1 - r)))
const FS_STEP = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uState;
uniform vec2 uGrid;
uniform float uMu;
uniform float uSigma;
uniform float uDt;
out vec4 fragColor;

${PACK_GLSL}

void main() {
  ivec2 sz = ivec2(uGrid);
  ivec2 p = ivec2(gl_FragCoord.xy);

  float sum = 0.0;
  float kSum = 0.0;
  const int RAD = ${R};
  const float invR = 1.0 / float(${R});

  for (int dy = -RAD; dy <= RAD; dy++) {
    for (int dx = -RAD; dx <= RAD; dx++) {
      float r2 = float(dx * dx + dy * dy);
      if (r2 >= float(RAD * RAD) || r2 < float(RAD * RAD) * 0.02) continue;
      float r = sqrt(r2) * invR;
      float w = exp(4.0 - 1.0 / (r * (1.0 - r)));
      if (w < 0.01) continue;
      ivec2 q = (p + ivec2(dx, dy) + sz) % sz;
      sum += unpack16(texelFetch(uState, q, 0)) * w;
      kSum += w;
    }
  }

  float u = sum / max(kSum, 1e-6);
  float diff = u - uMu;
  float g = 2.0 * exp(-(diff * diff) / (2.0 * uSigma * uSigma)) - 1.0;

  float cur = unpack16(texelFetch(uState, p, 0));
  float next = clamp(cur + uDt * g, 0.0, 1.0);
  fragColor = pack16(next);
}`;

// GPU stamp shader: stamps a rotated/mirrored Orbium glider texture cleanly into the live state
const FS_STAMP = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uState;
uniform sampler2D uStamp;
uniform vec2 uGrid;
uniform vec2 uCenter;
uniform float uAngle;
uniform float uFlip;
out vec4 fragColor;

${PACK_GLSL}

void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  float cur = unpack16(texelFetch(uState, p, 0));

  vec2 d = (vec2(p) + 0.5) - uCenter;
  d -= uGrid * round(d / uGrid);

  float ca = cos(uAngle);
  float sa = sin(uAngle);
  vec2 r = vec2(d.x * ca - d.y * sa, (d.x * sa + d.y * ca) * uFlip);

  vec2 uv = (r / ${SCALE_R.toFixed(4)} + 10.0) / 20.0;
  float val = 0.0;
  if (uv.x >= 0.0 && uv.x <= 1.0 && uv.y >= 0.0 && uv.y <= 1.0) {
    val = texture(uStamp, uv).r;
  }
  fragColor = pack16(max(cur, val));
}`;

// Native-Retina Catmull-Rom bicubic dark-field fluorescence microscope renderer
const FS_RENDER = `#version 300 es
precision highp float;
precision highp int;

uniform sampler2D uState;
uniform vec2 uGrid;
in vec2 vUv;
out vec4 fragColor;

${PACK_GLSL}

float fetchV(ivec2 p) {
  ivec2 sz = ivec2(uGrid);
  p = (p % sz + sz) % sz;
  return unpack16(texelFetch(uState, p, 0));
}

// C2-continuous Cubic B-Spline weights: strictly positive (zero Gibbs ringing!)
// Melts 1-cell grid stair-steps into silky, vector-smooth organic curves at any Retina zoom!
vec4 bsplineWeights(float t) {
  float t2 = t * t;
  float t3 = t2 * t;
  float omt = 1.0 - t;
  return vec4(
    (omt * omt * omt) / 6.0,
    (3.0 * t3 - 6.0 * t2 + 4.0) / 6.0,
    (-3.0 * t3 + 3.0 * t2 + 3.0 * t + 1.0) / 6.0,
    t3 / 6.0
  );
}

float sampleSmooth(vec2 uv) {
  vec2 g = uv * uGrid - 0.5;
  ivec2 i0 = ivec2(floor(g));
  vec2 f = fract(g);
  vec4 wx = bsplineWeights(f.x);
  vec4 wy = bsplineWeights(f.y);

  float sum = 0.0;
  for (int j = -1; j <= 2; j++) {
    float row =
      fetchV(i0 + ivec2(-1, j)) * wx.x +
      fetchV(i0 + ivec2( 0, j)) * wx.y +
      fetchV(i0 + ivec2( 1, j)) * wx.z +
      fetchV(i0 + ivec2( 2, j)) * wx.w;
    float wj = (j == -1) ? wy.x : (j == 0) ? wy.y : (j == 1) ? wy.z : wy.w;
    sum += row * wj;
  }
  return clamp(sum, 0.0, 1.0);
}

void main() {
  vec2 uv = vec2(vUv.x, 1.0 - vUv.y);
  vec2 invGrid = 1.0 / uGrid;

  // Dual-scale B-spline optical blur: crisp inner silhouette + soft translucent microscope halo
  float v0 = sampleSmooth(uv);
  float vSoft = 0.25 * (
    sampleSmooth(uv + vec2(0.85 * invGrid.x, 0.85 * invGrid.y)) +
    sampleSmooth(uv + vec2(-0.85 * invGrid.x, 0.85 * invGrid.y)) +
    sampleSmooth(uv + vec2(0.85 * invGrid.x, -0.85 * invGrid.y)) +
    sampleSmooth(uv + vec2(-0.85 * invGrid.x, -0.85 * invGrid.y))
  );
  float v = mix(v0, vSoft, 0.42);

  // Smooth sub-pixel translucent membrane rim
  float eps = 0.75;
  float vx = sampleSmooth(uv + vec2(eps * invGrid.x, 0.0)) - sampleSmooth(uv - vec2(eps * invGrid.x, 0.0));
  float vy = sampleSmooth(uv + vec2(0.0, eps * invGrid.y)) - sampleSmooth(uv - vec2(0.0, eps * invGrid.y));
  float rim = clamp(length(vec2(vx, vy)) * 2.2, 0.0, 1.0) * smoothstep(0.04, 0.35, v);

  float halo = 0.25 * (
    sampleSmooth(uv + vec2(3.6 * invGrid.x, 0.0)) +
    sampleSmooth(uv - vec2(3.6 * invGrid.x, 0.0)) +
    sampleSmooth(uv + vec2(0.0, 3.6 * invGrid.y)) +
    sampleSmooth(uv - vec2(0.0, 3.6 * invGrid.y))
  );

  // Serene deep-ocean microscope slide background
  vec2 vc = uv - 0.5;
  float vignette = 1.0 - dot(vc, vc) * 0.55;
  vec3 bg = vec3(0.024, 0.032, 0.064) * (0.72 + 0.35 * vignette);

  // Faint optical petri reticle rings
  float ringDist = length(vc * vec2(1.0, uGrid.y / uGrid.x));
  float reticle = smoothstep(0.0022, 0.0, abs(fract(ringDist * 4.0) - 0.5)) * 0.03;
  bg += vec3(0.35, 0.52, 0.88) * reticle;

  // Bioluminescent fluorescence palette: rich indigo-violet membrane -> orchid -> electric cyan -> soft aqua core
  vec3 c1 = vec3(0.26, 0.11, 0.62);
  vec3 c2 = vec3(0.72, 0.22, 0.86);
  vec3 c3 = vec3(0.18, 0.74, 0.96);
  vec3 c4 = vec3(0.78, 0.95, 1.00);

  vec3 col = bg + vec3(0.30, 0.12, 0.56) * halo * 0.70;
  col = mix(col, c1, smoothstep(0.02, 0.24, v));
  col = mix(col, c2, smoothstep(0.20, 0.56, v));
  col = mix(col, c3, smoothstep(0.52, 0.86, v));
  col = mix(col, c4, smoothstep(0.84, 0.99, v));

  col += vec3(0.48, 0.84, 1.0) * rim * 0.24;

  fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const progStep = makeProgram(VS_FULLSCREEN, FS_STEP);
const progStamp = makeProgram(VS_FULLSCREEN, FS_STAMP);
const progRender = makeProgram(VS_FULLSCREEN, FS_RENDER);

// Upload Orbium 20x20 pattern as a linearly-filtered R8 texture
const stampData = new Uint8Array(20 * 20);
for (let y = 0; y < 20; y++) {
  for (let x = 0; x < 20; x++) {
    stampData[y * 20 + x] = Math.round(ORBIUM_20[y][x] * 255);
  }
}
const stampTex = gl.createTexture();
gl.bindTexture(gl.TEXTURE_2D, stampTex);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 20, 20, 0, gl.RED, gl.UNSIGNED_BYTE, stampData);

function createTarget() {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, GW, GH, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { tex, fbo };
}

let ping = createTarget();
let pong = createTarget();

function swap() {
  const tmp = ping;
  ping = pong;
  pong = tmp;
}

function clearState() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, ping.fbo);
  gl.viewport(0, 0, GW, GH);
  gl.clearColor(0, 0, 0, 1);
  gl.clear(gl.COLOR_BUFFER_BIT);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function spawnOrbium(cx, cy, angle = Math.random() * Math.PI * 2, flip = Math.random() < 0.5 ? 1 : -1) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, pong.fbo);
  gl.viewport(0, 0, GW, GH);
  gl.useProgram(progStamp);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, ping.tex);
  gl.uniform1i(gl.getUniformLocation(progStamp, 'uState'), 0);

  gl.activeTexture(gl.TEXTURE1);
  gl.bindTexture(gl.TEXTURE_2D, stampTex);
  gl.uniform1i(gl.getUniformLocation(progStamp, 'uStamp'), 1);

  gl.uniform2f(gl.getUniformLocation(progStamp, 'uGrid'), GW, GH);
  gl.uniform2f(gl.getUniformLocation(progStamp, 'uCenter'), cx, cy);
  gl.uniform1f(gl.getUniformLocation(progStamp, 'uAngle'), angle);
  gl.uniform1f(gl.getUniformLocation(progStamp, 'uFlip'), flip);

  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  swap();
}

function step() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, pong.fbo);
  gl.viewport(0, 0, GW, GH);
  gl.useProgram(progStep);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, ping.tex);
  gl.uniform1i(gl.getUniformLocation(progStep, 'uState'), 0);
  gl.uniform2f(gl.getUniformLocation(progStep, 'uGrid'), GW, GH);
  gl.uniform1f(gl.getUniformLocation(progStep, 'uMu'), mu);
  gl.uniform1f(gl.getUniformLocation(progStep, 'uSigma'), sigma);
  gl.uniform1f(gl.getUniformLocation(progStep, 'uDt'), dt);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  swap();
}

function draw() {
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(progRender);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, ping.tex);
  gl.uniform1i(gl.getUniformLocation(progRender, 'uState'), 0);
  gl.uniform2f(gl.getUniformLocation(progRender, 'uGrid'), GW, GH);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

function resetWorld() {
  clearState();
  // Seed 8 well-spaced Orbium gliders swimming in varied directions across open dark water
  const seeds = [
    [GW * 0.22, GH * 0.26, 0.35, 1],
    [GW * 0.56, GH * 0.22, 2.45, -1],
    [GW * 0.80, GH * 0.36, 3.60, 1],
    [GW * 0.28, GH * 0.72, -0.55, -1],
    [GW * 0.64, GH * 0.70, 2.10, 1],
    [GW * 0.44, GH * 0.48, 0.90, -1],
    [GW * 0.84, GH * 0.76, -2.20, 1],
    [GW * 0.14, GH * 0.52, -0.15, 1],
  ];
  for (const [x, y, ang, flip] of seeds) {
    spawnOrbium(x, y, ang, flip);
  }
  for (let i = 0; i < 12; i++) step();
}

let W = 0, H = 0;
function resize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
}

canvas.addEventListener('pointerdown', (e) => {
  const gx = (e.clientX / W) * GW;
  const gy = (e.clientY / H) * GH;
  spawnOrbium(gx, gy);
});

document.getElementById('sl-mu').addEventListener('input', (e) => {
  mu = Number(e.target.value);
  document.getElementById('val-mu').textContent = mu.toFixed(3);
});
document.getElementById('sl-sigma').addEventListener('input', (e) => {
  sigma = Number(e.target.value);
  document.getElementById('val-sigma').textContent = sigma.toFixed(3);
});

const shell = initShell({ onReset: resetWorld, slug: 'lenia' });
window.addEventListener('resize', resize);
resize();
resetWorld();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused()) {
    for (let s = 0; s < steps; s++) step();
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
