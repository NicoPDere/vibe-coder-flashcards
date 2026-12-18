// Smoke test for the web app. Runs on GitHub for every push (see
// .github/workflows/check.yml) and locally with:  node tools/smoke-test.js
// Needs Playwright with Chromium. Exits 1 on any failure.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const failures = [];
const fail = (msg) => { failures.push(msg); console.log('  FAIL ' + msg); };

// ---- 1. Files the app and the offline cache expect all exist ----
function checkFiles() {
  console.log('Files');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const shell = sw.match(/var SHELL = \[([\s\S]*?)\];/);
  if (!shell) return fail('could not find the SHELL list in sw.js');
  for (const m of shell[1].matchAll(/'\.\/([^']*)'/g)) {
    if (m[1] && !fs.existsSync(path.join(ROOT, m[1]))) fail('sw.js caches a missing file: ' + m[1]);
  }
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  for (const m of html.matchAll(/(?:src|href)="([^"#:]+)"/g)) {
    if (!fs.existsSync(path.join(ROOT, m[1]))) fail('index.html loads a missing file: ' + m[1]);
  }
  // Every script index.html loads should be cached for offline use.
  for (const m of html.matchAll(/<script[^>]*src="([^"]+\.js)"/g)) {
    if (!shell[1].includes("'./" + m[1] + "'")) fail('sw.js does not cache ' + m[1] + ' (app breaks offline)');
  }
}

// ---- 2. Tiny static server ----
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
function serve() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      let p = decodeURIComponent(req.url.split('?')[0]);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(ROOT, p);
      if (!file.startsWith(ROOT) || !fs.existsSync(file)) { res.writeHead(404); return res.end(); }
      res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      fs.createReadStream(file).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

// ---- 3. Open every screen in a real browser ----
async function checkBrowser() {
  const server = await serve();
  const base = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const context = await browser.newContext({ serviceWorkers: 'block' });
  // Fonts come from Google; skip them so the test never depends on the network.
  await context.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  const page = await context.newPage();
  let where = 'load';
  page.on('pageerror', (e) => {
    // A view transition cut short by the next navigation is harmless.
    if (/Transition was skipped/.test(e.message)) return;
    fail(where + ': page error: ' + e.message);
  });
  page.on('console', (m) => {
    if (m.type() === 'error' && !/net::ERR_FAILED|ERR_BLOCKED|Failed to load resource/.test(m.text()))
      fail(where + ': console error: ' + m.text());
  });

  await page.goto(base);
  await page.waitForFunction(() => window.VCF && VCF.router && VCF.decks);

  console.log('Decks');
  const decks = await page.evaluate(() => Object.values(VCF.decks).map((d) => ({
    id: d.id, name: d.name, cats: (d.cats || []).map((c) => c.id),
    cards: (d.cards || []).map((c) => ({ n: c.n, d: c.d, c: c.c })),
  })));
  if (decks.length < 1) fail('no decks loaded');
  let total = 0;
  for (const d of decks) {
    total += d.cards.length;
    if (!d.cards.length) fail(d.id + ': deck has no cards');
    const seen = new Set();
    d.cards.forEach((c, i) => {
      const label = d.id + ' card ' + (i + 1) + (c.n ? ' "' + c.n + '"' : '');
      if (!c.n || !String(c.n).trim()) fail(label + ': missing name');
      if (!c.d || !String(c.d).trim()) fail(label + ': missing description');
      if (d.cats.length && c.c && !d.cats.includes(c.c)) fail(label + ': unknown category "' + c.c + '"');
      if (c.n && seen.has(c.n)) fail(label + ': duplicate card name in deck');
      seen.add(c.n);
    });
  }
  console.log('  ' + decks.length + ' decks, ' + total + ' cards');

  console.log('Screens');
  const routes = ['/home', '/welcome', '/stats', '/settings', '/daily', '/review', '/mistakes'];
  for (const d of decks) for (const s of ['', '/path', '/quiz', '/prompt', '/swipe', '/match', '/speed'])
    routes.push('/deck/' + d.id + s);
  for (const r of routes) {
    where = '#' + r;
    await page.evaluate((h) => { location.hash = h; }, r);
    await page.waitForTimeout(450);
    const filled = await page.evaluate(() => (document.querySelector('#app') || {}).childElementCount > 0);
    if (!filled) fail(where + ': screen is empty');
  }
  console.log('  ' + routes.length + ' screens opened');

  console.log('Built-in selftest');
  where = '#/selftest';
  await page.evaluate(() => { location.hash = '/selftest'; });
  const verdict = await page.waitForSelector('.selftest-verdict', { timeout: 10000 }).then((e) => e.textContent()).catch(() => null);
  if (!verdict) fail('selftest did not render');
  else {
    console.log('  ' + verdict.trim());
    if (!/ALL PASS/.test(verdict)) {
      const bad = await page.$$eval('.selftest-row.fail', (rows) => rows.map((r) => r.textContent.trim()));
      bad.forEach((b) => fail('selftest: ' + b));
    }
  }

  await browser.close();
  server.close();
}

(async () => {
  checkFiles();
  try { await checkBrowser(); } catch (e) { fail('test crashed: ' + e.message); }
  if (failures.length) { console.log('\n' + failures.length + ' problem(s) found.'); process.exit(1); }
  console.log('\nAll checks passed.');
})();
