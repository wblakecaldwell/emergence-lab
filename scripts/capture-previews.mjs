#!/usr/bin/env node
/**
 * Zero-dependency preview capture script for all 20 emergence demos.
 * Serves repo/ locally, drives headless Chrome via CDP, and encodes
 * crisp static PNG posters + animated hover GIFs via ffmpeg.
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DEMOS } from '../shared/catalog.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_DIR = path.resolve(__dirname, '..');
const PREVIEWS_DIR = path.join(REPO_DIR, 'previews');
fs.mkdirSync(PREVIEWS_DIR, { recursive: true });

const CHROME_PATH = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

// Tailored warmup (ms) so each simulation is already showing rich emergent structure
const WARMUP_MS = {
  'starlings': 1800,
  'ant-colony': 2800,
  'slime-mold': 2400,
  'nca-baseline': 1800,
  'nca-lab': 1800,
  'particle-life': 2000,
  'termite-mound': 2400,
  'reaction-diffusion': 2600,
  'fireflies': 2600,
  'cyclic-ecosystem': 2200,
  'langtons-ant': 2600,
  'traffic-waves': 2000,
  'sandpile': 1600,
  'crystal-growth': 2400,
  'leaf-venation': 2000,
  'game-of-life': 1600,
  'lenia': 1600,
  'crowd-lanes': 2200,
  'honeycomb': 2000,
  'predator-prey': 2000,
  'ising-magnet': 1800,
  'arrows': 4200,
  'differential-growth': 2200,
  'river-meanders': 2200,
  'snowflake-growth': 2200,
  'sand-dunes': 2200,
  'schelling-segregation': 1800,
  'forest-fire': 1800,
  'echo-chambers': 2200,
  'chladni-patterns': 2000,
  'penguin-huddle': 2000,
  'chemotaxis': 2000,
  'bait-ball': 2000,
  'rolling-swarm': 1800,
  'braitenberg-vehicles': 1800,
  'elementary-ca': 1600,
  'rhythmic-applause': 2200,
  'convection-cells': 2200,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const safePath = path.normalize(urlPath).replace(/^(\.\.[/\\])+/, '');
      let filePath = path.join(REPO_DIR, safePath === '/' ? 'index.html' : safePath);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        filePath = path.join(filePath, 'index.html');
      }
      if (!fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      resolve({ server, port: server.address().port });
    });
  });
}

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'emergence-chrome-'));
  const proc = spawn(CHROME_PATH, [
    '--headless=new',
    '--disable-gpu-sandbox',
    '--no-first-run',
    '--no-default-browser-check',
    '--remote-debugging-port=0',
    `--user-data-dir=${userDataDir}`,
    '--window-size=480,300',
    'about:blank',
  ], { stdio: ['ignore', 'pipe', 'pipe'] });

  const wsUrl = await new Promise((resolve, reject) => {
    let stderr = '';
    const timer = setTimeout(() => reject(new Error('Chrome startup timeout: ' + stderr)), 15000);
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
      const m = stderr.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (m) {
        clearTimeout(timer);
        resolve(m[1]);
      }
    });
    proc.on('exit', (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited early (${code}): ${stderr}`));
    });
  });

  // Get first page target WS URL
  const httpBase = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/browser\/.*$/, '');
  const targets = await (await fetch(`${httpBase}/json/list`)).json();
  const pageTarget = targets.find((t) => t.type === 'page') || targets[0];

  return { proc, pageWsUrl: pageTarget.webSocketDebuggerUrl, userDataDir };
}

class CDPClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.errors = [];
    this.ready = new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.exceptionThrown') {
        const desc = msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text || 'Unknown JS exception';
        this.errors.push(desc);
      }
    });
  }

  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  close() {
    this.ws.close();
  }
}

async function main() {
  const only = process.argv.slice(2);
  const demos = only.length ? DEMOS.filter((d) => only.includes(d.slug)) : DEMOS;

  const { server, port } = await startServer();
  const { proc, pageWsUrl, userDataDir } = await launchChrome();
  const cdp = new CDPClient(pageWsUrl);
  await cdp.ready;

  await cdp.send('Page.enable');
  await cdp.send('Runtime.enable');
  await cdp.send('Emulation.setDeviceMetricsOverride', {
    width: 480,
    height: 300,
    deviceScaleFactor: 1,
    mobile: false,
  });

  const allErrors = [];
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'emergence-frames-'));

  try {
    for (const demo of demos) {
      cdp.errors = [];
      const url = `http://127.0.0.1:${port}/${demo.slug}/index.html?capture=1`;
      process.stdout.write(`Capturing ${demo.slug}... `);

      await cdp.send('Page.navigate', { url });
      await sleep(350);

      // Hide HUD for starlings (which doesn't use shared demo-shell.js)
      if (demo.slug === 'starlings') {
        await cdp.send('Runtime.evaluate', {
          expression: `
            const st = document.createElement('style');
            st.textContent = '.hud-top,.theme-dock,.gesture-hint,.panel,.demo-guide{display:none!important}';
            document.head.appendChild(st);
          `,
        });
      }

      await sleep(WARMUP_MS[demo.slug] || 2000);

      const frameDir = path.join(tmpRoot, demo.slug);
      fs.mkdirSync(frameDir, { recursive: true });

      const FRAME_COUNT = 22;
      for (let f = 0; f < FRAME_COUNT; f++) {
        const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
        const buf = Buffer.from(data, 'base64');
        fs.writeFileSync(path.join(frameDir, `frame_${String(f).padStart(3, '0')}.png`), buf);
        await sleep(85);
      }

      // Copy a lively mid-frame as static PNG thumbnail
      const posterSrc = path.join(frameDir, `frame_${String(Math.floor(FRAME_COUNT * 0.65)).padStart(3, '0')}.png`);
      const posterDst = path.join(PREVIEWS_DIR, `${demo.slug}.png`);
      fs.copyFileSync(posterSrc, posterDst);

      // Encode optimized animated GIF via ffmpeg palettegen + paletteuse
      const gifDst = path.join(PREVIEWS_DIR, `${demo.slug}.gif`);
      const palettePath = path.join(frameDir, 'palette.png');

      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-framerate', '10',
        '-i', path.join(frameDir, 'frame_%03d.png'),
        '-vf', 'scale=420:-1:flags=lanczos,palettegen=max_colors=128:stats_mode=diff',
        palettePath,
      ]);

      execFileSync('ffmpeg', [
        '-y', '-loglevel', 'error',
        '-framerate', '10',
        '-i', path.join(frameDir, 'frame_%03d.png'),
        '-i', palettePath,
        '-lavfi', 'scale=420:-1:flags=lanczos[x];[x][1:v]paletteuse=dither=bayer:bayer_scale=3',
        '-loop', '0',
        gifDst,
      ]);

      const gifKb = Math.round(fs.statSync(gifDst).size / 1024);
      if (cdp.errors.length > 0) {
        console.log(`DONE (${gifKb} KB) [ERRORS: ${cdp.errors.join('; ')}]`);
        allErrors.push({ slug: demo.slug, errors: [...cdp.errors] });
      } else {
        console.log(`OK (${gifKb} KB)`);
      }
    }
  } finally {
    cdp.close();
    proc.kill('SIGKILL');
    server.close();
    fs.rmSync(tmpRoot, { recursive: true, force: true });
    fs.rmSync(userDataDir, { recursive: true, force: true });
  }

  if (allErrors.length > 0) {
    console.error('\nJS errors detected during capture:', JSON.stringify(allErrors, null, 2));
    process.exit(1);
  }
  console.log(`\nSuccessfully captured ${demos.length} PNGs and ${demos.length} animated GIFs in repo/previews/`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
