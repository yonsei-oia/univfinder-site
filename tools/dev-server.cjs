// Local dev server that mirrors 2027S/_redirects, so term paths (/27F/, /27S/)
// and /seasonal/ work locally the way they do on Netlify. Node built-ins only.
//
//   node tools/dev-server.cjs [--port 8027] [--data <dir>]...
//
// Serves 2027S/ at the site root. /data/<file> is looked up in each --data
// folder in order (default: <repo>/data, then the backoffice ../20-univ-finder/data
// for the seasonal JSON). Put a copy of the univfinder-data mirror (meta.json,
// terms/, archive/ included) in <repo>/data to test term modes.
'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const SITE_DIR = path.resolve(__dirname, '..', '2027S');
const REPO_DIR = path.resolve(__dirname, '..');

// Pure routing decision, kept in step with 2027S/_redirects:
//   /seasonal/*  /index.html  200
//   /terms       /terms.html  200
//   /:term/*     /index.html  200
//   /:term       /index.html  200
// Netlify serves an existing file before any of these rules.
function resolveDevRequest(urlPath, fileExists) {
    const pathname = decodeURIComponent(String(urlPath).split('?')[0].split('#')[0]);
    const APP = { kind: 'app', file: 'index.html' };
    if (pathname.includes('\\') || pathname.split('/').includes('..')) return APP;
    if (pathname.startsWith('/data/')) return { kind: 'data', file: pathname.slice('/data/'.length) };
    const rel = pathname.replace(/^\/+/, '');
    if (rel && !rel.endsWith('/') && fileExists(rel)) return { kind: 'static', file: rel };
    if (pathname === '/terms') return { kind: 'page', file: 'terms.html' };
    return APP;
}

const TYPES = {
    '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
    '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
    '.txt': 'text/plain; charset=utf-8', '.md': 'text/plain; charset=utf-8',
};

function parseArgs(argv) {
    const out = { port: 8027, data: [] };
    for (let i = 0; i < argv.length; i++) {
        if (argv[i] === '--port') out.port = Number(argv[++i]);
        else if (argv[i] === '--data') out.data.push(path.resolve(argv[++i]));
    }
    if (!out.data.length) {
        out.data = [path.join(REPO_DIR, 'data'), path.resolve(REPO_DIR, '..', '20-univ-finder', 'data')];
    }
    return out;
}

function send(res, status, file) {
    res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
                            'Cache-Control': 'no-store' });
    fs.createReadStream(file).pipe(res);
}

function start({ port, data }) {
    const isFile = (rel) => {
        try { return fs.statSync(path.join(SITE_DIR, rel)).isFile(); } catch { return false; }
    };
    http.createServer((req, res) => {
        const r = resolveDevRequest(req.url, isFile);
        if (r.kind === 'data') {
            const hit = data.map((d) => path.join(d, r.file)).find((f) => {
                try { return fs.statSync(f).isFile(); } catch { return false; }
            });
            if (!hit) { res.writeHead(404); res.end('not found'); return; }
            send(res, 200, hit);
            return;
        }
        send(res, 200, path.join(SITE_DIR, r.file));
    }).listen(port, () => {
        console.log(`UnivFinder dev server: http://localhost:${port}/  (data: ${data.join(' | ')})`);
    });
}

if (require.main === module) start(parseArgs(process.argv.slice(2)));

module.exports = { resolveDevRequest };
