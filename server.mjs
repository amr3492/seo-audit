import http from 'node:http';
import { readFile } from 'node:fs/promises';
import dns from 'node:dns/promises';
import net from 'node:net';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { DOMParser } from 'linkedom';
import { runAudit, setFetcher, normalize } from './audit.mjs';
import * as wp from './wp.mjs';

globalThis.DOMParser = DOMParser;
const dir = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
// Paid gate flag. PAID_GATE=off unlocks everything (testing). Otherwise a valid code from PAID_CODES is required.
const GATE = (process.env.PAID_GATE || 'on').toLowerCase();
const CODES = (process.env.PAID_CODES || '').split(',').map(s => s.trim()).filter(Boolean);
export const isPaid = (req) => GATE === 'off' || CODES.includes(String(req.headers['x-plan-code'] || ''));

function privateIp(ip) {
    if (net.isIPv4(ip)) { const [a, b] = ip.split('.').map(Number); return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127); }
    const l = ip.toLowerCase(); return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') || l.startsWith('fe80') || l.startsWith('::ffff:');
}
export async function safeHost(url) {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol)) throw new Error('Only http and https addresses are allowed');
    if (process.env.ALLOW_PRIVATE === '1') return;
    const addrs = net.isIP(u.hostname) ? [{ address: u.hostname }] : await dns.lookup(u.hostname, { all: true });
    if (!addrs.length || addrs.some(a => privateIp(a.address))) throw new Error('That address is not allowed');
}
async function safeGet(url) {
    try {
        let cur = url;
        for (let hop = 0; hop < 5; hop++) {
            await safeHost(cur);
            const r = await fetch(cur, { redirect: 'manual', signal: AbortSignal.timeout(15000), headers: { 'User-Agent': 'Mozilla/5.0 (compatible; SiteAuditBot/1.0)', Accept: 'text/html,application/xhtml+xml,text/plain,*/*' } });
            if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { cur = new URL(r.headers.get('location'), cur).toString(); continue; }
            if (!r.ok) return null;
            const buf = await r.arrayBuffer();
            if (buf.byteLength > 3_000_000) return null;
            return new TextDecoder().decode(buf);
        }
    } catch { /* fall through */ }
    return null;
}
setFetcher(safeGet);

const hits = new Map();
function limited(ip, max = 12) { const now = Date.now(); const a = (hits.get(ip) || []).filter(t => now - t < 3_600_000); a.push(now); hits.set(ip, a); return a.length > max; }

const body = (req) => new Promise((res, rej) => { let d = ''; req.on('data', c => { d += c; if (d.length > 2_000_000) { rej(new Error('too large')); req.destroy(); } }); req.on('end', () => { try { res(JSON.parse(d || '{}')); } catch { rej(new Error('bad json')); } }); });
const send = (res, code, obj) => { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); };
const STATIC = { '/': ['index.html', 'text/html; charset=utf-8'], '/app.js': ['app.js', 'text/javascript; charset=utf-8'], '/style.css': ['style.css', 'text/css; charset=utf-8'], '/audit.mjs': ['../audit.mjs', 'text/javascript; charset=utf-8'] };

export const server = http.createServer(async (req, res) => {
    const ip = req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress || '';
    try {
        const u = new URL(req.url, 'http://x');
        if (req.method === 'GET' && STATIC[u.pathname]) { const [f, t] = STATIC[u.pathname]; res.writeHead(200, { 'Content-Type': t }); return res.end(await readFile(path.join(dir, 'public', f))); }
        if (req.method === 'GET' && u.pathname === '/api/plan') return send(res, 200, { paid: isPaid(req), gate: GATE, matrix: wp.FIX_MATRIX });
        if (req.method === 'GET' && u.pathname === '/healthz') return send(res, 200, { ok: true });
        if (req.method !== 'POST') return send(res, 404, { error: 'not found' });
        const b = await body(req);
        if (u.pathname === '/api/audit') {
            if (limited(ip)) return send(res, 429, { error: 'Too many audits from this address. Try again in an hour.' });
            const url = normalize(b.url || ''); if (!url) return send(res, 400, { error: 'Enter a valid website address' });
            try { await safeHost(url); } catch (e) { return send(res, 400, { error: e.message }); }
            try { return send(res, 200, await runAudit(url, () => {})); } catch (e) { return send(res, 502, { error: e.message }); }
        }
        if (u.pathname.startsWith('/api/wp/')) {
            if (!isPaid(req)) return send(res, 402, { error: 'paid_required', message: 'Connecting a site and applying fixes is part of the paid plan.' });
            if (limited(ip + 'wp', 60)) return send(res, 429, { error: 'Too many requests' });
            const site = normalize(b.site || ''); if (!site || !b.user || !b.appPassword) return send(res, 400, { error: 'Site address, username and application password are required' });
            if (!site.startsWith('https://') && process.env.ALLOW_PRIVATE !== '1') return send(res, 400, { error: 'The site must use https so the password is not sent in clear text' });
            await safeHost(site);
            const c = wp.makeClient(new URL(site).origin, b.user, b.appPassword);
            if (u.pathname === '/api/wp/connect') return send(res, 200, await wp.connect(c));
            if (u.pathname === '/api/wp/plan') { await wp.connect(c); } if (u.pathname === '/api/wp/plan') return send(res, 200, { items: await wp.plan(c, { tagline: b.tagline }) });
            if (u.pathname === '/api/wp/apply') { if (!Array.isArray(b.items) || !b.items.length) return send(res, 400, { error: 'Nothing approved' }); return send(res, 200, await wp.apply(c, b.items.slice(0, 200))); }
            if (u.pathname === '/api/wp/undo') return send(res, 200, await wp.undo(c, Array.isArray(b.backup) ? b.backup : []));
        }
        send(res, 404, { error: 'not found' });
    } catch (e) { send(res, e.status === 401 || e.status === 403 ? 401 : 500, { error: e.message || 'error' }); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(PORT, () => console.log('SEO audit listening on', PORT));
