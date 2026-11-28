import { initShell } from '../shared/demo-shell.js';

const canvas = document.getElementById('sim');
const ctx = canvas.getContext('2d');

const AGENT_COUNT = 3200;
let W = 0, H = 0;
let GW = 0, GH = 0;
const SCALE = 2;

let scentField;     // Hidden local chemical concentration (0..1)
let scentColor;     // RGB hue index per pixel (0..1)
let pigment;        // What the agents have actually woven (0..1)
let offCanvas, offCtx, imgData;

const ax = new Float32Array(AGENT_COUNT);
const ay = new Float32Array(AGENT_COUNT);
const aa = new Float32Array(AGENT_COUNT);

let shape = 'butterfly';
let showVision = true;

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
  W = canvas.width;
  H = canvas.height;
  GW = Math.max(240, Math.floor(W / SCALE));
  GH = Math.max(160, Math.floor(H / SCALE));

  scentField = new Float32Array(GW * GH);
  scentColor = new Float32Array(GW * GH);
  pigment = new Float32Array(GW * GH);

  offCanvas = document.createElement('canvas');
  offCanvas.width = GW;
  offCanvas.height = GH;
  offCtx = offCanvas.getContext('2d');
  imgData = offCtx.createImageData(GW, GH);

  buildScentField(shape);
  resetAgents();
}

function buildScentField(kind) {
  const tmp = document.createElement('canvas');
  tmp.width = GW;
  tmp.height = GH;
  const t = tmp.getContext('2d');
  t.fillStyle = '#000';
  t.fillRect(0, 0, GW, GH);

  const cx = GW * 0.5;
  const cy = GH * 0.5;
  const s = Math.min(GW, GH) * 0.37;

  t.save();
  t.translate(cx, cy);
  t.lineCap = 'round';
  t.lineJoin = 'round';

  if (kind === 'butterfly') {
    for (const dir of [-1, 1]) {
      t.save();
      t.scale(dir, 1);
      // Upper wing
      t.beginPath();
      t.moveTo(0, -s * 0.12);
      t.bezierCurveTo(s * 0.55, -s * 1.05, s * 1.35, -s * 0.72, s * 0.92, -s * 0.05);
      t.bezierCurveTo(s * 0.72, s * 0.18, s * 0.25, s * 0.15, 0, s * 0.06);
      t.closePath();
      t.fillStyle = 'rgb(255, 110, 180)';
      t.fill();
      t.lineWidth = s * 0.06;
      t.strokeStyle = 'rgb(255, 220, 120)';
      t.stroke();

      // Wing eye-spot cutout
      t.beginPath();
      t.arc(s * 0.62, -s * 0.36, s * 0.14, 0, Math.PI * 2);
      t.fillStyle = '#000';
      t.fill();

      // Lower wing
      t.beginPath();
      t.moveTo(0, s * 0.06);
      t.bezierCurveTo(s * 0.62, s * 0.1, s * 0.85, s * 0.68, s * 0.34, s * 0.85);
      t.bezierCurveTo(s * 0.12, s * 0.9, s * 0.05, s * 0.45, 0, s * 0.28);
      t.closePath();
      t.fillStyle = 'rgb(120, 210, 255)';
      t.fill();

      // Antenna
      t.beginPath();
      t.moveTo(s * 0.04, -s * 0.26);
      t.quadraticCurveTo(s * 0.2, -s * 0.65, s * 0.36, -s * 0.76);
      t.lineWidth = s * 0.035;
      t.strokeStyle = 'rgb(255, 240, 180)';
      t.stroke();
      t.restore();
    }
    // Body
    t.beginPath();
    t.ellipse(0, s * 0.04, s * 0.075, s * 0.42, 0, 0, Math.PI * 2);
    t.fillStyle = 'rgb(255, 235, 160)';
    t.fill();
  } else if (kind === 'saturn') {
    // Back ring
    t.save();
    t.rotate(-0.34);
    t.beginPath();
    t.ellipse(0, 0, s * 1.28, s * 0.34, 0, Math.PI, Math.PI * 2);
    t.lineWidth = s * 0.16;
    t.strokeStyle = 'rgb(110, 225, 255)';
    t.stroke();
    t.restore();

    // Planet body
    t.beginPath();
    t.arc(0, 0, s * 0.58, 0, Math.PI * 2);
    t.fillStyle = 'rgb(255, 155, 100)';
    t.fill();

    // Equatorial band
    t.beginPath();
    t.ellipse(0, 0, s * 0.56, s * 0.12, -0.34, 0, Math.PI * 2);
    t.fillStyle = 'rgb(255, 230, 130)';
    t.fill();

    // Front ring
    t.save();
    t.rotate(-0.34);
    t.beginPath();
    t.ellipse(0, 0, s * 1.28, s * 0.34, 0, 0, Math.PI);
    t.lineWidth = s * 0.16;
    t.strokeStyle = 'rgb(255, 120, 195)';
    t.stroke();
    t.restore();
  } else if (kind === 'lotus') {
    const petals = 8;
    for (let i = 0; i < petals; i++) {
      t.save();
      t.rotate((i / petals) * Math.PI * 2);
      t.beginPath();
      t.moveTo(0, -s * 0.12);
      t.quadraticCurveTo(s * 0.34, -s * 0.55, 0, -s * 1.02);
      t.quadraticCurveTo(-s * 0.34, -s * 0.55, 0, -s * 0.12);
      t.fillStyle = i % 2 === 0 ? 'rgb(255, 115, 185)' : 'rgb(135, 230, 220)';
      t.fill();
      t.restore();
    }
    t.beginPath();
    t.arc(0, 0, s * 0.22, 0, Math.PI * 2);
    t.fillStyle = 'rgb(255, 230, 120)';
    t.fill();
  } else {
    // Owl
    t.beginPath();
    t.ellipse(0, s * 0.12, s * 0.56, s * 0.72, 0, 0, Math.PI * 2);
    t.fillStyle = 'rgb(145, 200, 255)';
    t.fill();
    // Ear tufts
    for (const d of [-1, 1]) {
      t.beginPath();
      t.moveTo(d * s * 0.26, -s * 0.44);
      t.lineTo(d * s * 0.56, -s * 0.84);
      t.lineTo(d * s * 0.52, -s * 0.28);
      t.closePath();
      t.fillStyle = 'rgb(255, 140, 180)';
      t.fill();
    }
    // Eyes cutouts + pupils
    for (const d of [-1, 1]) {
      t.beginPath();
      t.arc(d * s * 0.24, -s * 0.2, s * 0.21, 0, Math.PI * 2);
      t.fillStyle = '#000';
      t.fill();
      t.beginPath();
      t.arc(d * s * 0.24, -s * 0.2, s * 0.09, 0, Math.PI * 2);
      t.fillStyle = 'rgb(255, 235, 110)';
      t.fill();
    }
    // Beak
    t.beginPath();
    t.moveTo(0, -s * 0.08);
    t.lineTo(s * 0.1, s * 0.06);
    t.lineTo(-s * 0.1, s * 0.06);
    t.closePath();
    t.fillStyle = 'rgb(255, 175, 80)';
    t.fill();
  }
  t.restore();

  // Extract raw scent + blur slightly so local gradients extend gently outward
  const src = t.getImageData(0, 0, GW, GH).data;
  const raw = new Float32Array(GW * GH);
  for (let i = 0; i < GW * GH; i++) {
    const r = src[i * 4];
    const g = src[i * 4 + 1];
    const b = src[i * 4 + 2];
    const lum = (r + g + b) / (3 * 255);
    raw[i] = lum > 0.05 ? 1.0 : 0.0;
    scentColor[i] = r > b ? (g > 180 ? 0.14 : 0.92) : 0.54;
  }

  // Diffuse a faint halo 5 passes so wandering blind agents can catch the edge gradient
  let cur = raw;
  let nxt = new Float32Array(GW * GH);
  for (let pass = 0; pass < 6; pass++) {
    for (let y = 1; y < GH - 1; y++) {
      const row = y * GW;
      for (let x = 1; x < GW - 1; x++) {
        const i = row + x;
        const avg = (cur[i] * 2 + cur[i - 1] + cur[i + 1] + cur[i - GW] + cur[i + GW]) / 6;
        nxt[i] = Math.max(raw[i], avg * 0.94);
      }
    }
    const swap = cur; cur = nxt; nxt = swap;
  }
  scentField.set(cur);
  pigment.fill(0);
}

function resetAgents() {
  pigment.fill(0);
  for (let i = 0; i < AGENT_COUNT; i++) {
    ax[i] = Math.random() * GW;
    ay[i] = Math.random() * GH;
    aa[i] = Math.random() * Math.PI * 2;
  }
}

function senseLocal(x, y) {
  const ix = Math.max(0, Math.min(GW - 1, x | 0));
  const iy = Math.max(0, Math.min(GH - 1, y | 0));
  const idx = iy * GW + ix;
  // Blind agent senses: high local scent, minus already-saturated pigment (drives self-healing!)
  return scentField[idx] * 1.45 - pigment[idx] * 0.55;
}

function step() {
  const sensorDist = 7;
  const sensorAngle = 0.55;
  const turn = 0.42;

  for (let i = 0; i < AGENT_COUNT; i++) {
    const x = ax[i];
    const y = ay[i];
    let a = aa[i];

    const f = senseLocal(x + Math.cos(a) * sensorDist, y + Math.sin(a) * sensorDist);
    const l = senseLocal(x + Math.cos(a - sensorAngle) * sensorDist, y + Math.sin(a - sensorAngle) * sensorDist);
    const r = senseLocal(x + Math.cos(a + sensorAngle) * sensorDist, y + Math.sin(a + sensorAngle) * sensorDist);

    if (l > f && l > r) a -= turn;
    else if (r > f && r > l) a += turn;
    else a += (Math.random() - 0.5) * 0.35;

    const curIdx = (Math.max(0, Math.min(GH - 1, y | 0))) * GW + (Math.max(0, Math.min(GW - 1, x | 0)));
    const onTarget = scentField[curIdx] > 0.65;
    const speed = onTarget ? 1.05 : 2.1;

    let nx = x + Math.cos(a) * speed;
    let ny = y + Math.sin(a) * speed;
    if (nx < 1 || nx >= GW - 1) { a = Math.PI - a; nx = Math.max(1, Math.min(GW - 2, nx)); }
    if (ny < 1 || ny >= GH - 1) { a = -a; ny = Math.max(1, Math.min(GH - 2, ny)); }

    ax[i] = nx;
    ay[i] = ny;
    aa[i] = a;

    const nIdx = (ny | 0) * GW + (nx | 0);
    if (scentField[nIdx] > 0.65) {
      pigment[nIdx] = Math.min(1, pigment[nIdx] + 0.16);
    }
  }

  // Very gentle fade so erased holes stay crisp and active agents keep the image shimmering alive
  for (let i = 0; i < pigment.length; i++) {
    pigment[i] *= 0.9975;
  }
}

function draw() {
  const data = imgData.data;
  const len = GW * GH;
  for (let i = 0; i < len; i++) {
    const p = pigment[i];
    const o = i * 4;
    if (p < 0.01) {
      data[o] = 10; data[o + 1] = 12; data[o + 2] = 20; data[o + 3] = 255;
      continue;
    }
    const c = scentColor[i];
    let r, g, b;
    if (c > 0.8) { // magenta-pink
      r = 255; g = 105 + p * 60; b = 175 + p * 40;
    } else if (c > 0.4) { // cyan-blue
      r = 95 + p * 65; g = 210 + p * 35; b = 255;
    } else { // warm gold
      r = 255; g = 215 + p * 35; b = 105 + p * 60;
    }
    data[o] = 10 + (r - 10) * p;
    data[o + 1] = 12 + (g - 12) * p;
    data[o + 2] = 20 + (b - 20) * p;
    data[o + 3] = 255;
  }

  offCtx.putImageData(imgData, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(offCanvas, 0, 0, W, H);

  // Render a subset of moving agents as tiny sparkling specks so you feel the swarm
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  for (let i = 0; i < AGENT_COUNT; i += 3) {
    ctx.fillRect(ax[i] * SCALE, ay[i] * SCALE, 1.6, 1.6);
  }

  // Highlight agent #0's tiny local vision cone!
  if (showVision) {
    const x0 = ax[0] * SCALE;
    const y0 = ay[0] * SCALE;
    const a0 = aa[0];
    const rad = 16;

    ctx.save();
    ctx.beginPath();
    ctx.arc(x0, y0, rad, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 3]);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.arc(x0, y0, rad, a0 - 0.55, a0 + 0.55);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255, 112, 166, 0.32)';
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0, y0, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = '11px -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.88)';
    ctx.fillText('1 agent sight', x0 + rad + 6, y0 + 4);
    ctx.restore();
  }
}

// Drag to erase/slice pigment and scatter nearby agents -> watch self-healing!
let erasing = false;
function sliceAt(e) {
  const gx = Math.floor(e.clientX / SCALE);
  const gy = Math.floor(e.clientY / SCALE);
  const r = 18;
  for (let dy = -r; dy <= r; dy++) {
    const y = gy + dy;
    if (y < 0 || y >= GH) continue;
    for (let dx = -r; dx <= r; dx++) {
      const x = gx + dx;
      if (x < 0 || x >= GW) continue;
      if (dx * dx + dy * dy <= r * r) {
        pigment[y * GW + x] = 0;
      }
    }
  }
}

canvas.addEventListener('pointerdown', (e) => { erasing = true; sliceAt(e); });
window.addEventListener('pointermove', (e) => { if (erasing) sliceAt(e); });
window.addEventListener('pointerup', () => { erasing = false; });

document.querySelectorAll('#shape-chips .chip').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('#shape-chips .chip').forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    shape = btn.dataset.shape;
    buildScentField(shape);
  });
});

const btnVision = document.getElementById('btn-vision');
btnVision.addEventListener('click', () => {
  showVision = !showVision;
  btnVision.classList.toggle('active', showVision);
});

const shell = initShell({ onReset: resetAgents });
window.addEventListener('resize', resize);
resize();

function loop() {
  if (!shell.isPaused()) {
    step();
    step();
  }
  draw();
  requestAnimationFrame(loop);
}
loop();
