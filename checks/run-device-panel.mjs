// Exercise the actual standalone bundle with trusted keyboard and pointer input.
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildDevicePanel} from './build-pilot.mjs';

const {chromium} = createRequire(import.meta.url)('playwright-core');
const trials = ['smart-hub', 'shared-hub', 'displays'];
const emptyScreens = ['', '', '', ''];

// Report calls immediately, including calls made by a frame about to be discarded.
function blockRealAccess() {
  document.addEventListener('securitypolicyviolation', event => {
    console.warn('Access blocked: ' + event.violatedDirective);
  });
  for (const [object, methods] of [
    [window, ['fetch', 'open', 'WebSocket', 'RTCPeerConnection', 'MediaRecorder', 'Notification']],
    [navigator, ['sendBeacon']],
    [navigator.mediaDevices, ['getUserMedia', 'getDisplayMedia', 'enumerateDevices']],
    [navigator.geolocation, ['getCurrentPosition', 'watchPosition']],
    [navigator.clipboard, ['read', 'write', 'readText', 'writeText']],
    [navigator.bluetooth, ['requestDevice']], [navigator.usb, ['requestDevice']],
    [navigator.serial, ['requestPort']], [XMLHttpRequest.prototype, ['send']],
    [Storage.prototype, ['setItem']], [IDBFactory.prototype, ['open']],
    [HTMLCanvasElement.prototype, ['captureStream', 'toDataURL', 'toBlob']]
  ]) {
    if (!object) continue;
    for (const method of methods) {
      Object.defineProperty(object, method, {configurable: true, value: function () {
        console.warn('Access blocked: ' + method);
      }});
    }
  }
}

async function fits(root, label) {
  const [width, viewport] = await root.locator('html').evaluate(
    el => [el.scrollWidth, el.clientWidth]
  );
  assert.ok(width <= viewport && viewport > 0, label + ' horizontal overflow ' + width + '/' + viewport);
}

async function clean(trial, frame) {
  const locate = selector => frame.locator(selector);
  if (trial === 'smart-hub') {
    assert.equal(await locate('#allowed').innerText(), '0 / 0');
    assert.equal(await locate('article, #target option').count(), 0);
    assert.ok(await locate('#refresh').isDisabled());
    assert.ok(await locate('#deliver').isDisabled());
    assert.equal(await locate('#commands').innerText(), '0');
  } else if (trial === 'shared-hub') {
    assert.equal(await locate('#count').innerText(), 'Komut · 0');
    assert.equal(await locate('article, #devices [data-id]').count(), 0);
    assert.deepEqual(await locate('.profile').allTextContents(), ['Profil seçilmedi', 'Profil seçilmedi']);
    assert.deepEqual(await locate('.motionStatus').allTextContents(), ['İzin yok', 'İzin yok']);
    assert.equal(await locate('.approve:enabled, .request:enabled').count(), 0);
    const cleared = await locate('canvas').evaluateAll(nodes => nodes.map(canvas =>
      canvas.hidden && !canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some(Boolean)
    ));
    assert.deepEqual(cleared, [true, true]);
  } else {
    assert.equal(await locate('#count').innerText(), 'Toplam gösterim · 0');
    assert.equal(await locate('#target').inputValue(), '');
    assert.equal(await locate('#task').inputValue(), '');
    assert.deepEqual(await locate('.summary').allTextContents(), emptyScreens);
    assert.deepEqual(await locate('.code').allTextContents(), emptyScreens);
    assert.deepEqual(await locate('#cards .status:visible').allTextContents(), ['Eşleşmedi', 'Eşleşmedi']);
    assert.equal(await locate('#show:enabled, #mobileShow:enabled, #takeOver:visible, #replay:enabled').count(), 0);
  }
  assert.doesNotMatch(await locate('body').innerText(), /22,5 °C|360 W|Parkta yürüyüş|Toplantıya katıl/);
}

// Leave live permissions, a pending reading, a camera approval or a visible
// summary in the outgoing trial. No trial may rely on a manual reset first.
async function exercise(trial, frame) {
  const locate = selector => frame.locator(selector);
  if (trial === 'smart-hub') {
    await locate('#home').click();
    await locate('#deliver').click();
    assert.match(await locate('#log').innerText(), /reddedildi/);
    assert.equal(await locate('#T1 output').innerText(), '—');
    await locate('#T1 .access').click();
    await locate('#target').selectOption('T1');
    await locate('#queue').click();
    assert.equal(await locate('#log').innerText(), 'Ölçüm bekliyor.');
    assert.equal(await locate('#T1 output').innerText(), '22,5 °C');
    assert.equal(await locate('#allowed').innerText(), '1 / 7');
    assert.equal(await locate('#commands').innerText(), '0');
  } else if (trial === 'shared-hub') {
    await locate('#desktop .home').click();
    await locate('#mobile .deliver').click();
    await locate('#desktop [data-device="P1"] button').click();
    assert.match(await locate('#desktop [data-device="P1"] output').innerText(), /360 W/);
    assert.equal(await locate('#mobile [data-device="P1"] output').innerText(), 'İzin yok');
    await locate('#desktop .request').click();
    assert.ok(await locate('#desktop canvas').isHidden());
    await locate('#desktop .approve').click();
    await locate('#mobile .request').click();
    assert.ok(await locate('#desktop canvas').isVisible());
    assert.ok(await locate('#mobile canvas').isHidden());
    assert.ok(await locate('#mobile .approve').isEnabled());
    assert.equal(await locate('#count').innerText(), 'Komut · 0');
  } else {
    await locate('#watch .begin').click();
    await locate('#watch .input').fill(await locate('#watch .code').innerText());
    await locate('#watch .pair').click();
    assert.equal(await locate('#watch .status').innerText(), 'Eşleşti');
    // The task and target controls intentionally require trusted change events.
    await locate('#target').press('ArrowDown');
    assert.equal(await locate('#target').inputValue(), 'watch');
    await locate('#task').press('ArrowDown');
    assert.deepEqual(await locate('.summary').allTextContents(), emptyScreens);
    await locate('#show').press('Enter');
    assert.equal(await locate('#watch .summary').innerText(), '08.00 · Parkta yürüyüş');
    assert.equal(await locate('.summary:not(:empty)').count(), 1);
    assert.equal(await locate('#count').innerText(), 'Toplam gösterim · 1');
    assert.ok(await locate('#show').isDisabled());
    assert.ok(await locate('#mobileShow').isDisabled());
  }
  await fits(frame, trial);
}

async function run(browser, file, width) {
  const page = await browser.newPage({viewport: {width, height: 840}, offline: true});
  const faults = [];
  page.on('pageerror', error => faults.push(error.message));
  page.on('download', () => faults.push('download'));
  page.on('popup', () => faults.push('popup'));
  page.on('request', request => {
    if (request.url() !== file) faults.push(request.url().slice(0, 100));
  });
  page.on('console', message => {
    if (message.text().startsWith('Access blocked:')) faults.push(message.text());
  });
  await page.addInitScript(blockRealAccess);
  page.setDefaultTimeout(60000);
  await page.clock.install({time: new Date('2026-12-28T12:00:00Z')});
  await page.clock.pauseAt(new Date('2026-12-28T12:01:00Z'));
  await page.goto(file);

  const button = trial => page.locator('button[data-open="' + trial + '"]');
  async function landing() {
    await page.locator('iframe').waitFor({state: 'detached'});
    for (const trial of trials) assert.ok(await button(trial).isVisible());
    await fits(page, 'landing');
  }
  async function open(trial, keyboard = false) {
    if (keyboard) {
      const choice = button(trial);
      const focused = () => choice.evaluate(el => el === document.activeElement);
      for (let n = 0; n < 8 && !await focused(); n++) await page.keyboard.press('Tab');
      assert.ok(await focused(), trial + ' unreachable by Tab');
      await page.keyboard.press('Enter');
    } else {
      await button(trial).click();
    }
    const frame = page.frameLocator('#trial');
    assert.equal(new URL(page.url()).hash, '#' + trial, 'navigation to ' + trial);
    await frame.locator('main').waitFor();
    assert.equal(await page.locator('iframe').count(), 1);
    assert.equal(await page.locator('#trial').getAttribute('sandbox'), 'allow-scripts');
    assert.ok(await page.locator('#cancelTrial').isVisible());
    await fits(page, 'panel');
    await clean(trial, frame);
    return frame;
  }

  await landing();
  await page.keyboard.press('Escape');
  await landing();

  // A → B → C → A → C → B → A covers all six directed transitions.
  const [a, b, c] = trials;
  let frame = await open(a, true);
  for (const [from, to] of [[a,b], [b,c], [c,a], [a,c], [c,b], [b,a]]) {
    await exercise(from, frame);
    const old = page.frames().find(candidate => candidate.parentFrame() === page.mainFrame());
    frame = await open(to);
    assert.ok(old.isDetached(), from + ' still connected after opening ' + to);
    assert.deepEqual(faults, []);
  }

  for (const trial of trials) {
    if (trial !== a) frame = await open(trial);
    await exercise(trial, frame);
    if (trial === b) await page.locator('#cancelTrial').click();
    else await frame.locator(trial === a ? '#queue' : '#watch .lock').press('Escape');
    await landing();
    await open(trial, true);
    await page.locator('#cancelTrial').press('Enter');
    await landing();
  }
  assert.deepEqual(faults, []);
  await page.close();
  console.log(width, 'PASS · six switches, clean sessions, single consent, pending and visible data, Escape, cancel, keyboard, layout, no external calls');
}

// Observe each new child before its first paint. The host cannot inspect the sandbox.
function watchFirstFrame() {
  if (window === top) return;
  const leaks = new Set();
  function scan() {
    if (document.querySelector('.summary:not(:empty), .code:not(:empty), canvas:not([hidden]), article output:not(:empty)')) leaks.add('stale display');
    if (document.querySelector('.approve:enabled,#show:enabled,.input:not(:placeholder-shown)')) leaks.add('pending grant');
    if (document.querySelector('#task')?.value || document.querySelector('#target')?.value) leaks.add('selection');
  }
  const observer = new MutationObserver(scan);
  observer.observe(document, {subtree: true, childList: true, characterData: true, attributes: true});
  addEventListener('load', () => requestAnimationFrame(() => {
    scan();
    observer.disconnect();
    window.firstFrameRisks = Array.from(leaks);
  }), {once: true});
}

async function historyTest(browser, file, width) {
  const page = await browser.newPage({viewport: {width, height: 780}, offline: true, hasTouch: width < 500});
  page.setDefaultTimeout(60000);
  const faults = [];
  page.on('pageerror', err => faults.push(err.message));
  page.on('request', r => {if (r.url().split('#')[0] !== file) faults.push(r.url().slice(0,80));});
  page.on('console', message => {
    if (message.type() === 'error' || message.text().startsWith('Access blocked:')) faults.push(message.text());
  });
  await page.addInitScript(blockRealAccess);
  await page.addInitScript(watchFirstFrame);
  await page.goto(file);
  const frame = page.frameLocator('#trial');
  const choice = id => page.locator('[data-open="' + id + '"]');
  async function fresh(id) {
    await page.waitForURL(url => url.hash === '#' + id);
    assert.equal(await page.locator('iframe').count(), 1);
    const doc = frame.locator('body');
    await doc.waitFor();
    const risks = await doc.evaluate(async () => {
      while (!window.firstFrameRisks) await new Promise(resolve => requestAnimationFrame(resolve));
      return window.firstFrameRisks;
    }, null, {timeout: 60000});
    assert.deepEqual(risks, [], id + ' first paint');
    await clean(id, frame);
    assert.equal(await page.evaluate(() => history.state), null);
    assert.equal(await doc.evaluate(() => {
      try { return parent.document !== undefined; } catch { return false; }
    }), false);
  }
  const [hub, shared, displays] = trials;
  if (width < 500) await choice(hub).tap();
  else await choice(hub).click();
  await fresh(hub);
  await frame.locator('#home').click();
  await frame.locator('#T1 .access').click();
  assert.equal(await frame.locator('#T1 output').innerText(), '22,5 °C');
  await choice(displays).click();
  await fresh(displays);
  await exercise(displays, frame);
  await page.goBack();
  await fresh(hub);
  await frame.locator('#home').click();
  await frame.locator('#deliver').click();
  assert.match(await frame.locator('#log').innerText(), /reddedildi/);
  assert.equal(await frame.locator('#T1 output').innerText(), '—');
  await page.goForward();
  await fresh(displays);
  await frame.locator('#watch .begin').click();
  assert.ok(await frame.locator('#watch .code').innerText());
  await page.reload();
  await fresh(displays);
  await choice(shared).click();
  await fresh(shared);
  await frame.locator('#desktop .home').click();
  await frame.locator('#desktop .request').click();
  assert.ok(await frame.locator('#desktop .approve').isEnabled());
  // Delay a close from the previous window. Never let it cancel a new consent.
  await page.evaluate(() => {window.stale = document.querySelector('#trial').contentWindow;});
  await page.locator('#cancelTrial').click();
  await page.goBack();
  await fresh(shared);
  await page.evaluate(() => {
    dispatchEvent(new MessageEvent('message',{data:'jarvis:close-trial', origin:'null', source:window.stale}));
    delete window.stale;
  });
  await clean(shared, frame);
  await page.goForward();
  assert.equal(await page.locator('#trial').count(),0);
  await choice(displays).click();
  await fresh(displays);
  await frame.locator('#watch .begin').click();
  await frame.locator('#watch .input').fill(await frame.locator('#watch .code').innerText());
  await page.evaluate(() => {
    dispatchEvent(new PageTransitionEvent('pagehide', {persisted: true}));
    dispatchEvent(new PageTransitionEvent('pageshow', {persisted: true}));
  });
  assert.equal(await page.locator('iframe').count(),0);
  await choice(displays).click();
  await fresh(displays);
  await page.evaluate(() => { location.hash = 'unknown'; });
  await page.locator('#trial').waitFor({state:'detached'});
  assert.deepEqual(faults, []);
  await page.close();
  console.log(width,'PASS · back, forward, fresh first paint, reload, cancel, stale signal, pagehide/pageshow, unknown route');
}

const dir = await mkdtemp(join(tmpdir(), 'device-panel-'));
try {
  const file = join(dir, 'panel.html');
  await writeFile(file, await buildDevicePanel());
  // Keep navigation tests with real timers separate from the paused-clock probes.
  for (const width of [360, 1100]) {
    for (const suite of [historyTest, run]) {
      console.log(width, suite.name, 'starting');
      const browser = await chromium.launch({
        executablePath: process.env.CHROME_PATH,
        args: ['--disable-dev-shm-usage', '--disable-gpu']
      });
      try { await suite(browser, pathToFileURL(file).href, width); }
      finally { await browser.close(); }
    }
  }
} finally {
  await rm(dir, {recursive: true, force: true});
}
