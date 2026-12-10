/*
 * End-to-end check: loads the real unpacked extension in Chromium and opens a DEMO page
 * served at https://claude.ai/ (the request is intercepted locally – nothing is sent to
 * claude.ai). Also writes the README screenshots to docs/screenshots.
 *   node tests/e2e.js
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.join(__dirname, '..');
const ext = path.join(root, 'extension');
const shots = path.join(root, 'docs', 'screenshots');
const mock = fs.readFileSync(path.join(__dirname, 'mock', 'claude.html'), 'utf8');

let passed = 0;
async function check(name, fn) {
  try { await fn(); passed++; console.log('  ok   ' + name); }
  catch (e) { console.log('  FAIL ' + name + '\n       ' + String(e.message).split('\n')[0]); process.exitCode = 1; }
}

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'hui-'));
  const ctx = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    viewport: { width: 1180, height: 760 },
    deviceScaleFactor: 2,
    args: ['--disable-extensions-except=' + ext, '--load-extension=' + ext]
  });
  await ctx.route('https://claude.ai/**', (r) => r.fulfill({ contentType: 'text/html; charset=utf-8', body: mock }));
  const sw = ctx.serviceWorkers()[0] || await ctx.waitForEvent('serviceworker');
  const id = new URL(sw.url()).host;
  const setSettings = (s) => sw.evaluate((v) => chrome.storage.local.set({ settings: v }), s);
  const getKey = (k) => sw.evaluate((key) => chrome.storage.local.get(key).then((r) => r[key]), k);
  for (const p of ctx.pages()) if (p.url().includes('options.html')) await p.close(); // first-run tab

  const page = await ctx.newPage();
  const text = (sel) => page.locator(sel).first().innerText();

  // --- off: page untouched (and the "before" screenshot) ---
  await setSettings({ sites: { 'claude.ai': false }, rtl: 'full', font: true, logMissing: true });
  await page.goto('https://claude.ai/chat/3');
  await page.waitForTimeout(400);
  await check('site switched off: page stays English and LTR', async () => {
    assert.equal(await text('#newChat'), 'New chat');
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('dir')), null);
  });
  await page.screenshot({ path: path.join(shots, '1-before.png') });

  // --- on, live, without reloading ---
  await setSettings({ sites: { 'claude.ai': true }, rtl: 'full', font: true, logMissing: true });
  await page.waitForFunction(() => document.documentElement.classList.contains('hui-on'));
  await page.waitForTimeout(300);

  await check('switching on translates the page without a reload', async () => {
    assert.equal(await text('#newChat'), "צ'אט חדש");
    assert.equal(await text('h1'), 'בוקר טוב, Dana');
    assert.equal(await text('.sub'), 'איך אפשר לעזור היום?');
  });
  await check('page direction is RTL and marked as Hebrew', async () => {
    assert.equal(await page.evaluate(() => document.documentElement.dir), 'rtl');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'he');
    const side = await page.locator('aside').boundingBox();
    assert.ok(side.x > 500, 'sidebar moved to the right side');
  });
  await check('placeholders, aria-labels and titles are translated', async () => {
    assert.equal(await page.getAttribute('.editor p', 'data-placeholder'), 'כתיבת תשובה ל-Claude...');
    assert.equal(await page.getAttribute('[aria-label]:has-text("↑")', 'aria-label'), 'שליחת הודעה');
    assert.equal(await page.getAttribute('button:has-text("ניסיון חוזר")', 'title'), 'ניסיון חוזר');
  });
  await check('user messages and AI replies are not translated', async () => {
    assert.match(await text('[data-testid="user-message"]'), /Save the file first\?/);
    assert.match(await text('.font-claude-response p:last-of-type'), /stay left to right and untranslated: Copy, Save, Retry\./);
    assert.equal(await text('a[href="/chat/1"]'), 'Trip plan for Lisbon in March');
    assert.equal(await text('[data-testid="chat-title-button"]'), 'Fix flaky login test');
  });
  await check('code stays English and left-to-right', async () => {
    assert.match(await text('pre'), /npm run test:ci -- --retries=2/);
    const dir = (sel) => page.evaluate((s) => getComputedStyle(document.querySelector(s)).direction, sel);
    assert.equal(await dir('pre'), 'ltr');
    assert.equal(await dir('p code'), 'ltr');
  });
  await check('each reply paragraph takes its own direction', async () => {
    const dirs = await page.evaluate(() => Array.from(document.querySelectorAll('.font-claude-response > p'))
      .map((p) => [p.getAttribute('dir'), p.matches(':dir(rtl)')]));
    assert.deepEqual(dirs, [['auto', true], ['auto', false]]);
    assert.equal(await page.evaluate(() => document.querySelector('.font-claude-response ul').matches(':dir(rtl)')), true);
    const title = (n) => page.evaluate((h) => document.querySelector('a[href="' + h + '"]').matches(':dir(rtl)'), '/chat/' + n);
    assert.deepEqual([await title(1), await title(2)], [false, true]); // English title LTR, Hebrew title RTL
  });
  await check('model names stay in English', async () => {
    assert.equal(await text('#model'), 'Sonnet 5.5');
  });
  await check('text updated in place by the app is translated again', async () => {
    assert.equal(await text('#status'), 'חושב...');
    await page.evaluate(() => window.setStatus('Searching the web'));
    await page.waitForTimeout(100);
    assert.equal(await text('#status'), 'מחפש באינטרנט');
  });
  await page.screenshot({ path: path.join(shots, '2-after.png') });

  await check('content added later (a dialog) is translated, with a pattern', async () => {
    await page.click('#openSettings');
    await page.waitForSelector('#settings');
    await page.waitForTimeout(100);
    assert.equal(await text('#settings h2'), 'הגדרות');
    assert.equal(await page.getAttribute('#fn', 'placeholder'), 'איך Claude יקרא לך?');
    assert.equal(await text('#usage'), '42% נוצלו');
    assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('#em')).direction), 'ltr');
  });
  await page.screenshot({ path: path.join(shots, '3-dialog.png') });

  await check('unknown text stays English and is logged; private text is not', async () => {
    assert.equal(await text('#unknown'), 'Quantum workspace mode');
    await page.waitForTimeout(1800);
    const missing = Object.keys(await getKey('missing:claude.ai') || {});
    assert.ok(missing.includes('Quantum workspace mode'), 'logged: ' + JSON.stringify(missing));
    for (const leak of ['Trip plan for Lisbon in March', 'Fix flaky login test', 'Dana', 'Sonnet 5.5'])
      assert.ok(!missing.includes(leak), 'not logged: ' + leak);
    assert.ok(!missing.some((m) => /untranslated|Save the file/.test(m)), 'message text not logged');
  });

  await check('a translation you add yourself is applied live', async () => {
    await sw.evaluate(() => chrome.storage.local.set({ 'user:claude.ai': { 'Quantum workspace mode': 'מצב עבודה קוונטי' } }));
    await page.waitForFunction(() => document.querySelector('#unknown').innerText === 'מצב עבודה קוונטי', null, { timeout: 3000 });
  });

  await check('"text only" mode keeps the layout and right-aligns Hebrew', async () => {
    await setSettings({ sites: { 'claude.ai': true }, rtl: 'text', font: true, logMissing: true });
    await page.waitForFunction(() => document.documentElement.classList.contains('hui-rtl-text'));
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('dir')), null);
    assert.equal((await page.locator('aside').boundingBox()).x, 0);
    assert.equal(await text('#settings h2'), 'הגדרות');
  });

  await check('switching off restores every original string', async () => {
    await setSettings({ sites: { 'claude.ai': false }, rtl: 'full', font: true, logMissing: true });
    await page.waitForFunction(() => !document.documentElement.classList.contains('hui-on'));
    assert.equal(await text('#newChat'), 'New chat');
    assert.equal(await text('h1'), 'Good morning, Dana');
    assert.equal(await text('#status'), 'Searching the web');
    assert.equal(await page.getAttribute('.editor p', 'data-placeholder'), 'Reply to Claude...');
    assert.equal(await page.getAttribute('#fn', 'placeholder'), 'What should Claude call you?');
    assert.equal(await page.evaluate(() => document.querySelectorAll('[data-hui-dir],[dir]').length), 0);
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('lang')), 'en');
  });

  // --- popup and settings page ---
  await setSettings({ sites: { 'claude.ai': true }, rtl: 'full', font: true, logMissing: true });
  await sw.evaluate(() => chrome.storage.local.set({ 'user:claude.ai': {},
    'missing:claude.ai': { 'Quantum workspace mode': 4, 'Pin to sidebar': 2, 'Switch workspace': 1 } }));
  const popup = await ctx.newPage();
  await popup.setViewportSize({ width: 320, height: 480 });
  await popup.goto('chrome-extension://' + id + '/popup/popup.html#claude.ai');
  await popup.waitForSelector('#missing:not([hidden])');
  await check('popup: Hebrew, shows the site state and toggles it', async () => {
    assert.equal(await popup.locator('#hereState').innerText(), 'עברית פועלת');
    await popup.locator('#hereToggle').uncheck({ force: true });
    await popup.waitForFunction(() => document.querySelector('#hereState').innerText === 'עברית כבויה');
    assert.equal((await getKey('settings')).sites['claude.ai'], false);
    await popup.locator('#hereToggle').check({ force: true });
    await popup.waitForFunction(() => document.querySelector('#hereState').innerText === 'עברית פועלת');
  });
  await popup.screenshot({ path: path.join(shots, '4-popup.png') });

  const options = await ctx.newPage();
  await options.setViewportSize({ width: 900, height: 1250 });
  await options.goto('chrome-extension://' + id + '/options/options.html');
  await options.waitForSelector('#rows tr');
  await check('settings page: Hebrew, saves a translation and the RTL mode', async () => {
    assert.equal(await options.evaluate(() => document.documentElement.dir), 'rtl');
    await options.locator('#rows input').first().fill('מצב עבודה קוונטי');
    await options.locator('#rows input').first().dispatchEvent('change');
    await options.waitForTimeout(200);
    assert.equal((await getKey('user:claude.ai'))['Quantum workspace mode'], 'מצב עבודה קוונטי');
    await options.locator('input[name="rtl"][value="text"]').check();
    await options.waitForTimeout(200);
    assert.equal((await getKey('settings')).rtl, 'text');
    await options.locator('input[name="rtl"][value="full"]').check();
  });
  await options.screenshot({ path: path.join(shots, '5-settings.png'), fullPage: true });

  await check('the extension made no network requests of its own', async () => {
    const perms = JSON.parse(fs.readFileSync(path.join(ext, 'manifest.json'), 'utf8')).permissions;
    assert.deepEqual(perms, ['storage']);
    const src = ['background.js', 'content.js', 'core/engine.js', 'core/matcher.js', 'core/store.js', 'popup/popup.js', 'options/options.js']
      .map((f) => fs.readFileSync(path.join(ext, f), 'utf8')).join('\n');
    assert.ok(!/XMLHttpRequest|WebSocket|sendBeacon|https?:\/\/(?!claude\.ai|chatgpt\.com|gemini\.google\.com)/.test(src));
    assert.equal((src.match(/fetch\(/g) || []).length, (src.match(/fetch\(chrome\.runtime\.getURL\(/g) || []).length);
  });

  await ctx.close();
  fs.rmSync(profile, { recursive: true, force: true });
  console.log('\n' + passed + ' checks passed' + (process.exitCode ? ', some FAILED' : ''));
})().catch((e) => { console.error(e); process.exit(1); });
