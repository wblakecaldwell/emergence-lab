import { initShell, fitCanvas, createStepBudget } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');

const GW = 256;
const GH = 160;
const N = GW * GH;

const h = new Float32Array(N);
const hNext = new Float32Array(N);
const shadow = new Float32Array(N);

const PRESETS = {
  barchan: { label: 'Barchan Crescents', wind: 1.35, sand: 0.65, angle: 0.07 },
  ripples: { label: 'Sahara Sand Sea', wind: 1.2, sand: 1.7, angle: 0.14 },
  star: { label: 'Star Dunes', wind: 1.3, sand: 2.0, angle: 0.0 },
};

let W = 0, H = 0, dpr = 1;
let presetKey = 'ripples';
let windStrength = PRESETS.ripples.wind;
let sandSupply = PRESETS.ripples.sand;
let windAngle = PRESETS.ripples.angle;
let simTime = 0;

function wrapX(x) {
  let r = x % GW;
  return r < 0 ? r + GW : r;
}

function wrapY(y) {
  let r = y % GH;
  return r < 0 ? r + GH : r;
}

function depositBilinear(arr, fx, fy, amount) {
  const ix = Math.floor(fx);
  const iy = Math.floor(fy);
  const x0 = ((ix % GW) + GW) % GW;
  const y0 = ((iy % GH) + GH) % GH;
  const x1 = x0 + 1 === GW ? 0 : x0 + 1;
  const y1 = y0 + 1 === GH ? 0 : y0 + 1;
  const tx = fx - ix;
  const ty = fy - iy;
  const otx = 1 - tx;
  const oty = 1 - ty;

  const row0 = y0 * GW;
  const row1 = y1 * GW;
  arr[row0 + x0] += amount * otx * oty;
  arr[row0 + x1] += amount * tx * oty;
  arr[row1 + x0] += amount * otx * ty;
  arr[row1 + x1] += amount * tx * ty;
}

function updateMeta() {
  const label = PRESETS[presetKey] ? PRESETS[presetKey].label : 'Custom';
  shell.setMeta(`${label} · wind ${windStrength.toFixed(1)}`);
}

function smoothNoise(x, y, freqX, freqY, phase) {
  return (
    Math.sin(x * freqX + Math.sin(y * freqY + phase) * 1.7 + phase) * 0.55 +
    Math.cos(x * freqX * 0.58 - y * freqY * 0.72 + phase * 1.4) * 0.30 +
    Math.sin(x * freqX * 1.2 + y * freqY * 1.1 - phase * 0.7) * 0.15
  );
}

function resetWorld() {
  const p = PRESETS[presetKey] || PRESETS.barchan;
  windAngle = p.angle;
  h.fill(0);

  if (presetKey === 'barchan') {
    const spots = [
      [0.19, 0.27, 20, 4.3],
      [0.53, 0.22, 23, 5.1],
      [0.83, 0.31, 17, 3.7],
      [0.15, 0.73, 21, 4.6],
      [0.45, 0.62, 25, 5.4],
      [0.78, 0.75, 20, 4.4],
      [0.31, 0.45, 14, 3.2],
      [0.68, 0.48, 17, 3.9],
    ];
    const scale = sandSupply / 0.65;
    for (const [fx, fy, mr, peakBase] of spots) {
      const mx = (fx + (Math.random() - 0.5) * 0.08) * GW;
      const my = (fy + (Math.random() - 0.5) * 0.08) * GH;
      const peak = peakBase * Math.max(0.45, Math.min(2.0, scale));
      for (let y = 0; y < GH; y++) {
        let dy = y - my;
        if (dy > GH * 0.5) dy -= GH;
        else if (dy < -GH * 0.5) dy += GH;
        if (Math.abs(dy) > mr) continue;
        for (let x = 0; x < GW; x++) {
          let dx = x - mx;
          if (dx > GW * 0.5) dx -= GW;
          else if (dx < -GW * 0.5) dx += GW;
          const d2 = dx * dx + dy * dy;
          if (d2 < mr * mr) {
            const w = Math.cos((Math.sqrt(d2) / mr) * Math.PI * 0.5);
            h[y * GW + x] += peak * w * w;
          }
        }
      }
    }
  } else if (presetKey === 'star') {
    const ph = Math.random() * 6.28;
    for (let y = 0; y < GH; y++) {
      const rowOff = y * GW;
      for (let x = 0; x < GW; x++) {
        const w1 = smoothNoise(x, y, 0.068, 0.068, ph);
        const w2 = smoothNoise(x, y, 0.046, 0.082, ph + 2.1);
        h[rowOff + x] = Math.max(0.25, sandSupply * (1.25 + 0.78 * (w1 + w2) * 0.5));
      }
    }
  } else {
    const ph = Math.random() * 6.28;
    for (let y = 0; y < GH; y++) {
      const rowOff = y * GW;
      for (let x = 0; x < GW; x++) {
        const warp = Math.sin(y * 0.042 + ph) * 1.8 + Math.cos(y * 0.024 - ph * 0.6) * 1.1;
        const ridge = Math.sin(x * 0.122 + warp) * 0.78;
        const swell = smoothNoise(x, y, 0.055, 0.044, ph + 1.2) * 0.28;
        h[rowOff + x] = Math.max(0.18, sandSupply * (1.32 + ridge + swell));
      }
    }
  }

  const warmup = presetKey === 'barchan' ? 62 : 42;
  for (let i = 0; i < warmup; i++) {
    stepDunes();
  }
  updateMeta();
}

const MAX_WIND_CHECK = 32;
const wOffX = new Int32Array(MAX_WIND_CHECK + 1);
const wOffY = new Int32Array(MAX_WIND_CHECK + 1);

function stepDunes() {
  if (presetKey === 'star') {
    windAngle += 0.015;
  }

  const wx = Math.cos(windAngle);
  const wy = Math.sin(windAngle);

  for (let d = 1; d <= MAX_WIND_CHECK; d++) {
    wOffX[d] = Math.round(wx * d);
    wOffY[d] = Math.round(wy * d);
  }

  // 1. Smooth wind-shadow mask behind crests
  const tanShadow = 0.16;
  for (let y = 0; y < GH; y++) {
    const rowOff = y * GW;
    for (let x = 0; x < GW; x++) {
      const idx = rowOff + x;
      const h0 = h[idx];
      let occ = 0;
      for (let d = 1; d <= MAX_WIND_CHECK; d++) {
        let ux = x - wOffX[d];
        if (ux < 0) ux += GW; else if (ux >= GW) ux -= GW;
        let uy = y - wOffY[d];
        if (uy < 0) uy += GH; else if (uy >= GH) uy -= GH;
        const diff = h[uy * GW + ux] - d * tanShadow - h0;
        if (diff > 0) {
          const s = diff * 3.0;
          if (s > occ) occ = s;
          if (occ >= 1) { occ = 1; break; }
        }
      }
      shadow[idx] = occ;
    }
  }

  // 2. Conservative wind-flux transport
  hNext.set(h);
  const baseFlux = 0.14 * windStrength;
  const stepDist = 1.45 + 0.5 * windStrength;

  for (let y = 0; y < GH; y++) {
    const ym = y === 0 ? GH - 1 : y - 1;
    const yp = y === GH - 1 ? 0 : y + 1;
    const rowOff = y * GW;
    const rowM = ym * GW;
    const rowP = yp * GW;

    for (let x = 0; x < GW; x++) {
      const idx = rowOff + x;
      const hVal = h[idx];
      if (hVal <= 0.008) continue;

      const exposed = 1 - shadow[idx];
      if (exposed <= 0.01) continue;

      const xm = x === 0 ? GW - 1 : x - 1;
      const xp = x === GW - 1 ? 0 : x + 1;

      const dhdx = (h[rowOff + xp] - h[rowOff + xm]) * 0.5;
      const dhdy = (h[rowP + x] - h[rowM + x]) * 0.5;
      const slopeWind = dhdx * wx + dhdy * wy;

      // Shorter mounds & flanks advance faster -> sculpts crescent barchan horns
      const speedFactor = (1.18 + Math.max(0, slopeWind) * 2.1) / (1 + 0.18 * hVal);
      const q = Math.min(hVal * 0.42, baseFlux * exposed * speedFactor);

      hNext[idx] -= q;
      // Thin sand sheets disperse slightly laterally so barchan horns taper organically instead of ruler bars
      if (hVal < 0.45) {
        const px = -wy * 0.85;
        const py = wx * 0.85;
        depositBilinear(hNext, x + wx * stepDist, y + wy * stepDist, q * 0.64);
        depositBilinear(hNext, x + wx * stepDist + px, y + wy * stepDist + py, q * 0.18);
        depositBilinear(hNext, x + wx * stepDist - px, y + wy * stepDist - py, q * 0.18);
      } else {
        depositBilinear(hNext, x + wx * stepDist, y + wy * stepDist, q);
      }
    }
  }

  // 3. Isotropic 8-neighbor angle-of-repose avalanching
  const repose = 0.25;
  const reposeDiag = repose * 1.41421356;
  for (let pass = 0; pass < 3; pass++) {
    h.set(hNext);
    for (let y = 0; y < GH; y++) {
      const ym = y === 0 ? GH - 1 : y - 1;
      const yp = y === GH - 1 ? 0 : y + 1;
      const rowOff = y * GW;
      const rowM = ym * GW;
      const rowP = yp * GW;

      for (let x = 0; x < GW; x++) {
        const xm = x === 0 ? GW - 1 : x - 1;
        const xp = x === GW - 1 ? 0 : x + 1;
        const idx = rowOff + x;
        const hc = h[idx];
        if (hc <= 0.02) continue;

        const n0 = rowOff + xm;
        const n1 = rowOff + xp;
        const n2 = rowM + x;
        const n3 = rowP + x;
        const n4 = rowM + xm;
        const n5 = rowM + xp;
        const n6 = rowP + xm;
        const n7 = rowP + xp;

        const d0 = hc - h[n0] - repose;
        const d1 = hc - h[n1] - repose;
        const d2 = hc - h[n2] - repose;
        const d3 = hc - h[n3] - repose;
        const d4 = (hc - h[n4] - reposeDiag) * 0.7071;
        const d5 = (hc - h[n5] - reposeDiag) * 0.7071;
        const d6 = (hc - h[n6] - reposeDiag) * 0.7071;
        const d7 = (hc - h[n7] - reposeDiag) * 0.7071;

        let sumExcess = 0;
        if (d0 > 0) sumExcess += d0;
        if (d1 > 0) sumExcess += d1;
        if (d2 > 0) sumExcess += d2;
        if (d3 > 0) sumExcess += d3;
        if (d4 > 0) sumExcess += d4;
        if (d5 > 0) sumExcess += d5;
        if (d6 > 0) sumExcess += d6;
        if (d7 > 0) sumExcess += d7;

        if (sumExcess > 0) {
          const transfer = Math.min(hc * 0.45, sumExcess * 0.22);
          const scale = transfer / sumExcess;
          hNext[idx] -= transfer;
          if (d0 > 0) hNext[n0] += d0 * scale;
          if (d1 > 0) hNext[n1] += d1 * scale;
          if (d2 > 0) hNext[n2] += d2 * scale;
          if (d3 > 0) hNext[n3] += d3 * scale;
          if (d4 > 0) hNext[n4] += d4 * scale;
          if (d5 > 0) hNext[n5] += d5 * scale;
          if (d6 > 0) hNext[n6] += d6 * scale;
          if (d7 > 0) hNext[n7] += d7 * scale;
        }
      }
    }
  }

  // 4. Gentle creep keeping slopes silky while preserving razor crest ridges
  h.set(hNext);
  const creep = 0.09;
  for (let y = 0; y < GH; y++) {
    const ym = y === 0 ? GH - 1 : y - 1;
    const yp = y === GH - 1 ? 0 : y + 1;
    const rowOff = y * GW;
    const rowM = ym * GW;
    const rowP = yp * GW;
    for (let x = 0; x < GW; x++) {
      const xm = x === 0 ? GW - 1 : x - 1;
      const xp = x === GW - 1 ? 0 : x + 1;
      const idx = rowOff + x;
      const hc = h[idx];
      if (hc <= 0.004) {
        hNext[idx] = 0;
        continue;
      }
      const avg = (h[rowOff + xm] + h[rowOff + xp] + h[rowM + x] + h[rowP + x]) * 0.25;
      const localCreep = hc > avg + 0.04 ? creep * 0.25 : creep;
      const v = hc + (avg - hc) * localCreep;
      hNext[idx] = v > 0 ? v : 0;
    }
  }
  h.set(hNext);
}

// ---------- Native-Retina WebGL2 Bicubic Shader Renderer ----------
const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true });
let glProg = null;
let hTex = null;
let uLoc = {};

function compileShader(type, src) {
  const sh = gl.createShader(type);
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(sh));
  }
  return sh;
}

if (gl) {
  const vsSrc = `#version 300 es
  const vec2 POS[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
  out vec2 vUv;
  void main() {
    vec2 p = POS[gl_VertexID];
    vUv = vec2(p.x * 0.5 + 0.5, 0.5 - p.y * 0.5);
    gl_Position = vec4(p, 0.0, 1.0);
  }`;

  const fsSrc = `#version 300 es
  precision highp float;
  precision highp int;

  uniform sampler2D uHeight;
  uniform vec2 uGrid;
  uniform vec2 uWind;
  uniform float uTime;
  uniform float uWindStrength;
  in vec2 vUv;
  out vec4 fragColor;

  float fetchH(ivec2 p) {
    ivec2 sz = ivec2(uGrid);
    p = (p % sz + sz) % sz;
    return texelFetch(uHeight, p, 0).r;
  }

  // Exact Catmull-Rom cubic weights -> zero pixelation at any Retina resolution!
  vec4 cubicWeights(float t) {
    float t2 = t * t;
    float t3 = t2 * t;
    return vec4(
      -0.5 * t + t2 - 0.5 * t3,
       1.0 - 2.5 * t2 + 1.5 * t3,
       0.5 * t + 2.0 * t2 - 1.5 * t3,
      -0.5 * t2 + 0.5 * t3
    );
  }

  float sampleBicubic(vec2 uv) {
    vec2 g = uv * uGrid - 0.5;
    ivec2 i0 = ivec2(floor(g));
    vec2 f = fract(g);
    vec4 wx = cubicWeights(f.x);
    vec4 wy = cubicWeights(f.y);

    float sum = 0.0;
    for (int j = -1; j <= 2; j++) {
      float row =
        fetchH(i0 + ivec2(-1, j)) * wx.x +
        fetchH(i0 + ivec2( 0, j)) * wx.y +
        fetchH(i0 + ivec2( 1, j)) * wx.z +
        fetchH(i0 + ivec2( 2, j)) * wx.w;
      float wj = (j == -1) ? wy.x : (j == 0) ? wy.y : (j == 1) ? wy.z : wy.w;
      sum += row * wj;
    }
    return max(0.0, sum);
  }

  // Fast bilinear sample for smooth shadow marching
  float sampleBilinear(vec2 uv) {
    vec2 g = uv * uGrid - 0.5;
    ivec2 i0 = ivec2(floor(g));
    vec2 f = fract(g);
    float a = mix(fetchH(i0), fetchH(i0 + ivec2(1, 0)), f.x);
    float b = mix(fetchH(i0 + ivec2(0, 1)), fetchH(i0 + ivec2(1, 1)), f.x);
    return mix(a, b, f.y);
  }

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  void main() {
    vec2 invGrid = 1.0 / uGrid;
    float hc = sampleBicubic(vUv);

    // Smooth sub-pixel analytical surface normal
    float eps = 0.45;
    float hL = sampleBicubic(vUv - vec2(eps * invGrid.x, 0.0));
    float hR = sampleBicubic(vUv + vec2(eps * invGrid.x, 0.0));
    float hU = sampleBicubic(vUv - vec2(0.0, eps * invGrid.y));
    float hD = sampleBicubic(vUv + vec2(0.0, eps * invGrid.y));

    float dhdx = (hR - hL) / (2.0 * eps);
    float dhdy = (hD - hU) / (2.0 * eps);

    // Subtle procedural wind-sculpted micro-ripples along sunlit stoss slopes (like real aerial desert photos!)
    float rippleCoord = dot(vUv * uGrid, uWind) * 2.1 + sin(dot(vUv * uGrid, vec2(-uWind.y, uWind.x)) * 0.45) * 1.4;
    float microRipple = sin(rippleCoord) * 0.022 * smoothstep(0.25, 1.2, hc);

    float relief = 4.2;
    vec3 N = normalize(vec3(-(dhdx + microRipple * uWind.x) * relief, -(dhdy + microRipple * uWind.y) * relief, 1.0));

    // Low golden-hour sun from upper-left
    vec3 sunDir3 = normalize(vec3(-0.82, -0.34, 0.46));
    float ndotl = clamp(dot(N, sunDir3), 0.0, 1.0);

    // Smooth sub-pixel soft shadow raymarch (zero stair-stepping!)
    vec2 rayStep = normalize(vec2(-0.86, -0.35)) * invGrid * 1.15;
    float sunSlope = 0.135;
    float sunOcc = 0.0;
    vec2 rayPos = vUv;
    for (int d = 1; d <= 36; d++) {
      rayPos += rayStep;
      float hs = sampleBilinear(rayPos);
      float diff = hs - float(d) * 1.15 * sunSlope - hc;
      if (diff > 0.0) {
        sunOcc = max(sunOcc, clamp(diff * 2.6, 0.0, 1.0));
        if (sunOcc >= 0.99) break;
      }
    }

    float shade = ndotl * (1.0 - sunOcc * 0.82);
    float elev = clamp(hc / 4.4, 0.0, 1.0);

    // Crisp illuminated razor crestline where stoss meets slip face
    float lap = hc - 0.25 * (hL + hR + hU + hD);
    float crestRim = clamp(lap * 16.0, 0.0, 1.0) * (0.28 + 0.72 * shade);

    // Rich dark slate desert floor vs silky Sahara sunset sand
    vec3 floorDark = vec3(0.055, 0.068, 0.105);
    vec3 floorLit  = vec3(0.105, 0.118, 0.165);
    vec3 floorCol  = mix(floorDark, floorLit, 1.0 - sunOcc * 0.65);

    vec3 shadowCol = vec3(0.105, 0.070, 0.145);
    vec3 midCol    = vec3(0.68, 0.36, 0.16);
    vec3 sunCol    = vec3(0.97, 0.73, 0.36);
    vec3 rimCol    = vec3(1.00, 0.94, 0.78);

    float lit = pow(shade, 0.85);
    vec3 sandCol = mix(shadowCol, midCol, smoothstep(0.0, 0.48, lit));
    sandCol = mix(sandCol, sunCol, smoothstep(0.32, 0.95, lit));
    sandCol += vec3(0.07, 0.05, -0.01) * elev;
    sandCol = mix(sandCol, rimCol, crestRim * 0.42);

    // Smooth sand-to-bedrock transition (feathered edges without thin beaded trails)
    float sandMask = smoothstep(0.18, 0.72, hc);
    vec3 col = mix(floorCol, sandCol, sandMask);

    // Subtle animated wind-blown sand haze streaks drifting over crests
    vec2 wCoord = vec2(
      dot(vUv * vec2(12.0, 7.5), uWind) - uTime * (0.55 + 0.35 * uWindStrength),
      dot(vUv * vec2(12.0, 7.5), vec2(-uWind.y, uWind.x))
    );
    float wisp = sin(wCoord.y * 5.2 + sin(wCoord.x * 0.9) * 1.6) * 0.5 + 0.5;
    wisp = pow(wisp, 6.0) * smoothstep(0.2, 1.8, hc) * (0.3 + 0.7 * shade);
    col += vec3(0.98, 0.90, 0.70) * wisp * 0.065;

    // Very subtle filmic vignette
    vec2 vc = vUv - 0.5;
    col *= 1.0 - dot(vc, vc) * 0.22;

    fragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
  }`;

  glProg = gl.createProgram();
  gl.attachShader(glProg, compileShader(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(glProg, compileShader(gl.FRAGMENT_SHADER, fsSrc));
  gl.linkProgram(glProg);
  if (!gl.getProgramParameter(glProg, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(glProg));
  }

  hTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, hTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.REPEAT);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, GW, GH, 0, gl.RED, gl.FLOAT, h);

  uLoc = {
    uHeight: gl.getUniformLocation(glProg, 'uHeight'),
    uGrid: gl.getUniformLocation(glProg, 'uGrid'),
    uWind: gl.getUniformLocation(glProg, 'uWind'),
    uTime: gl.getUniformLocation(glProg, 'uTime'),
    uWindStrength: gl.getUniformLocation(glProg, 'uWindStrength'),
  };
}

function draw() {
  if (!gl) return;
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(glProg);

  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, hTex);
  gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RED, gl.FLOAT, h);

  gl.uniform1i(uLoc.uHeight, 0);
  gl.uniform2f(uLoc.uGrid, GW, GH);
  gl.uniform2f(uLoc.uWind, Math.cos(windAngle), Math.sin(windAngle));
  gl.uniform1f(uLoc.uTime, simTime);
  gl.uniform1f(uLoc.uWindStrength, windStrength);

  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// Pointer sculpting: drag piles up sand, Shift-drag or right-drag carves a trough
const pointer = { down: false, carve: false };

function sculptAt(clientX, clientY, carve) {
  const gx = (clientX / W) * GW;
  const gy = (clientY / H) * GH;
  const radius = 14;
  const r2 = radius * radius;
  const delta = carve ? -0.55 : 0.55;

  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d2 = dx * dx + dy * dy;
      if (d2 > r2) continue;
      const w = Math.cos((Math.sqrt(d2) / radius) * Math.PI * 0.5);
      const x = wrapX(Math.round(gx + dx));
      const y = wrapY(Math.round(gy + dy));
      const idx = y * GW + x;
      h[idx] = Math.max(0, Math.min(12, h[idx] + delta * w * w));
    }
  }
}

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

canvas.addEventListener('pointerdown', (e) => {
  pointer.down = true;
  pointer.carve = e.button === 2 || e.shiftKey;
  canvas.setPointerCapture(e.pointerId);
  sculptAt(e.clientX, e.clientY, pointer.carve);
});

canvas.addEventListener('pointermove', (e) => {
  if (!pointer.down) return;
  sculptAt(e.clientX, e.clientY, pointer.carve || e.shiftKey);
});

canvas.addEventListener('pointerup', () => {
  pointer.down = false;
});

canvas.addEventListener('pointercancel', () => {
  pointer.down = false;
});

// Controls
const slWind = document.getElementById('sl-wind');
const valWind = document.getElementById('val-wind');
const slSand = document.getElementById('sl-sand');
const valSand = document.getElementById('val-sand');

function syncSliders() {
  slWind.value = windStrength.toFixed(1);
  valWind.textContent = windStrength.toFixed(1);
  slSand.value = sandSupply.toFixed(1);
  valSand.textContent = sandSupply.toFixed(1);
}

slWind.addEventListener('input', (e) => {
  windStrength = Number(e.target.value);
  valWind.textContent = windStrength.toFixed(1);
  updateMeta();
});

slSand.addEventListener('input', (e) => {
  sandSupply = Number(e.target.value);
  valSand.textContent = sandSupply.toFixed(1);
  resetWorld();
});

const presetChips = document.getElementById('preset-chips');
presetChips.addEventListener('click', (e) => {
  const btn = e.target.closest('.chip');
  if (!btn) return;
  presetKey = btn.dataset.preset;
  const p = PRESETS[presetKey];
  if (!p) return;
  windStrength = p.wind;
  sandSupply = p.sand;
  syncSliders();
  presetChips.querySelectorAll('.chip').forEach((c) => {
    c.classList.toggle('active', c === btn);
  });
  resetWorld();
});

presetChips.querySelectorAll('.chip').forEach((c) => {
  c.classList.toggle('active', c.dataset.preset === presetKey);
});
syncSliders();

function handleResize() {
  const fit = fitCanvas(canvas, 2);
  W = fit.width;
  H = fit.height;
  dpr = fit.dpr;
}

const shell = initShell({ onReset: resetWorld, slug: 'sand-dunes' });
window.addEventListener('resize', handleResize);
handleResize();
resetWorld();

const consumeSteps = createStepBudget();
function loop(now) {
  const steps = consumeSteps(now, 1);
  if (!shell.isPaused() && steps > 0) {
    for (let s = 0; s < steps; s++) {
      stepDunes();
      simTime += 0.016;
    }
  }
  draw();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
