import http from 'node:http';
import assert from 'node:assert/strict';
process.env.ALLOW_PRIVATE = '1'; process.env.PAID_GATE = 'on'; process.env.PAID_CODES = 'secret1';
const { server } = await import('./server.mjs');
// mock target site
const media = { 7: { id: 7, alt_text: '', title: { rendered: 'hero-banner-2' }, source_url: 'http://x/hero-banner-2.jpg' }, 8: { id: 8, alt_text: 'has alt', title: { rendered: 'logo' }, source_url: 'http://x/logo.png' }, 9: { id: 9, alt_text: '', title: { rendered: 'IMG_1234' }, source_url: 'http://x/IMG_1234.jpg' } };
let tagline = 'Just another WordPress site';
const mock = http.createServer((req, res) => {
  let b = ''; req.on('data', c => b += c); req.on('end', () => {
    const j = (o, c = 200) => { res.writeHead(c, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(o)); };
    if (req.url === '/') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<html><head><title>Shop</title><script src="/wp-content/a.js"></script></head><body><h1>A</h1><h1>B</h1><img src="/a.jpg"><a href="/about">about</a></body></html>'); }
    if (req.url === '/about') { res.writeHead(200, { 'Content-Type': 'text/html' }); return res.end('<html><head><title>About us page for the shop</title></head><body><h1>About</h1></body></html>'); }
    if (!req.url.startsWith('/wp-json')) { res.writeHead(404); return res.end('no'); }
    if (req.headers.authorization !== 'Basic ' + Buffer.from('admin:pw pw').toString('base64')) return j({ message: 'bad creds' }, 401);
    if (req.url.startsWith('/wp-json/wp/v2/users/me')) return j({ name: 'Admin', capabilities: { upload_files: true, manage_options: true } });
    if (req.url.startsWith('/wp-json/wp/v2/settings')) { if (req.method === 'POST') tagline = JSON.parse(b).description; return j({ title: 'Shop', description: tagline }); }
    if (req.url.startsWith('/wp-json/wp/v2/media?')) return j(Object.values(media));
    const m = req.url.match(/\/wp-json\/wp\/v2\/media\/(\d+)/);
    if (m) { if (req.method === 'POST') media[m[1]].alt_text = JSON.parse(b).alt_text; return j(media[m[1]]); }
    j({}, 404);
  });
});
await new Promise(r => mock.listen(0, '127.0.0.1', r)); await new Promise(r => server.listen(0, '127.0.0.1', r));
const S = `http://127.0.0.1:${server.address().port}`, W = `http://127.0.0.1:${mock.address().port}`;
const post = (p, d, h = {}) => fetch(S + p, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: JSON.stringify(d) }).then(async r => [r.status, await r.json()]);
let [st, rep] = await post('/api/audit', { url: W });
assert.equal(st, 200); assert.ok(rep.pages.length >= 2, 'crawled linked page'); assert.ok(rep.score < 100);
assert.ok(rep.pages[0].issues.some(i => /2 H1/.test(i.title)), 'finds duplicate H1');
[st] = await post('/api/audit', { url: 'http://169.254.169.254/' }); console.log('metadata ip status', st);
process.env.ALLOW_PRIVATE = '';
[st] = await post('/api/audit', { url: 'http://127.0.0.1/' }); assert.equal(st, 400, 'SSRF blocked');
process.env.ALLOW_PRIVATE = '1';
const cred = { site: W, user: 'admin', appPassword: 'pw pw' };
[st] = await post('/api/wp/plan', cred); assert.equal(st, 402, 'locked without code');
const H = { 'x-plan-code': 'secret1' };
// site must be https unless private allowed; test with ALLOW_PRIVATE
[st] = await post('/api/wp/plan', { ...cred, appPassword: 'wrong' }, H); assert.equal(st, 401);
let [s2, plan] = await post('/api/wp/plan', { ...cred, tagline: 'Fresh coffee in Cairo' }, H); assert.equal(s2, 200);
assert.deepEqual(plan.items.map(i => i.id).sort(), ['alt:7', 'tagline'], 'IMG_1234 skipped, existing alt skipped');
const [s3, ap] = await post('/api/wp/apply', { ...cred, items: plan.items }, H); assert.equal(s3, 200); assert.equal(ap.done.length, 2);
assert.equal(media[7].alt_text, 'Hero banner 2'); assert.equal(tagline, 'Fresh coffee in Cairo'); assert.equal(media[8].alt_text, 'has alt');
const [s4, un] = await post('/api/wp/undo', { ...cred, backup: ap.backup }, H); assert.equal(un.restored.length, 2);
assert.equal(media[7].alt_text, ''); assert.equal(tagline, 'Just another WordPress site');
console.log('ALL TESTS PASS'); process.exit(0);
