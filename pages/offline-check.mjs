// Starts the app in headless Chrome and checks it boots, caches itself, and then boots again with no network.
// usage: node offline-check.mjs <url> <online|offline> <profile folder> <screenshot.png>
import { spawn } from 'node:child_process';
import fs from 'node:fs';

const [url, mode, profile, screenshot] = process.argv.slice(2);
const chrome = process.env.CHROME || 'google-chrome';
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
// A dead proxy with no loopback exception also cuts off localhost.
const offlineFlags = mode === 'offline' ? ['--proxy-server=127.0.0.1:1', '--proxy-bypass-list=<-loopback>'] : [];
const browser = spawn(chrome, ['--headless=new', '--no-sandbox', '--remote-debugging-port=9333', `--user-data-dir=${profile}`,
  '--window-size=390,844', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', ...offlineFlags, 'about:blank'], { stdio: 'ignore' });
const fail = (message) => { console.error(`FAIL (${mode}): ${message}`); console.error('failed requests:', failedRequests.slice(0, 15)); browser.kill(); process.exit(1); };

let target;
for (let i = 0; i < 50 && !target; i++) {
  await sleep(300);
  try { target = (await (await fetch('http://127.0.0.1:9333/json')).json()).find((t) => t.type === 'page'); } catch {}
}
if (!target) fail('Chrome did not start');
const socket = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((resolve) => { socket.onopen = resolve; });
let nextId = 0;
const waiting = {};
const failedRequests = [];
socket.onmessage = (message) => {
  const data = JSON.parse(message.data);
  waiting[data.id]?.(data.result);
  if (data.method === 'Network.requestWillBeSent') requests.set(data.params.requestId, data.params.request.url);
  if (data.method === 'Network.loadingFailed') failedRequests.push(requests.get(data.params.requestId) || data.params.requestId);
};
const requests = new Map();
const send = (method, params = {}) => new Promise((resolve) => { waiting[++nextId] = resolve; socket.send(JSON.stringify({ id: nextId, method, params })); });

await send('Network.enable');
await send('Page.navigate', { url });
const probe = `(async () => JSON.stringify({
  loader: !!document.getElementById('gm-loader'),
  controlled: !!navigator.serviceWorker?.controller,
  cached: (await Promise.all((await caches.keys()).map(async (key) => (await (await caches.open(key)).keys()).length))).reduce((a, b) => a + b, 0),
}))()`;
let state;
// The first visit downloads the cache after the first frame, so give it time.
for (let i = 0; i < 90; i++) {
  await sleep(2000);
  const reply = await send('Runtime.evaluate', { expression: probe, awaitPromise: true, returnByValue: true });
  // An offline start with nothing cached gives an error page, which cannot run the probe.
  state = typeof reply?.result?.value === 'string' ? JSON.parse(reply.result.value) : { loader: true };
  if (!state.loader && state.controlled && state.cached > 1000) break;
}
fs.writeFileSync(screenshot, Buffer.from((await send('Page.captureScreenshot')).data, 'base64'));
console.log(mode, JSON.stringify(state));
if (state.loader) fail('the app is stuck on the loading screen');
if (!state.controlled || !(state.cached > 1000)) fail('the offline cache is not complete');
await send('Browser.close');
process.exit(0);
