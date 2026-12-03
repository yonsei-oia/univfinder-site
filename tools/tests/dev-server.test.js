const { test } = require('node:test');
const assert = require('node:assert');
const { resolveDevRequest } = require('../dev-server.cjs');

// Files that exist under 2027S/ in this fake tree.
const FILES = new Set(['index.html', 'terms.html', 'robots.txt', 'lib/term.js', 'assets/favicon.png']);
const exists = (rel) => FILES.has(rel);

test('real files are served as-is', () => {
    assert.deepStrictEqual(resolveDevRequest('/lib/term.js', exists), { kind: 'static', file: 'lib/term.js' });
    assert.deepStrictEqual(resolveDevRequest('/robots.txt', exists), { kind: 'static', file: 'robots.txt' });
});

test('/data/* comes from the data folders', () => {
    assert.deepStrictEqual(resolveDevRequest('/data/meta.json', exists), { kind: 'data', file: 'meta.json' });
    assert.deepStrictEqual(resolveDevRequest('/data/archive/27S/universities-data.json', exists),
        { kind: 'data', file: 'archive/27S/universities-data.json' });
});

test('/terms is the static terms page (mirrors _redirects)', () => {
    assert.deepStrictEqual(resolveDevRequest('/terms', exists), { kind: 'page', file: 'terms.html' });
});

test('term paths, seasonal, root and unknown paths all get the app', () => {
    for (const p of ['/27F/', '/27F', '/27S/index.html', '/seasonal/', '/seasonal/x', '/', '/foo/bar']) {
        assert.deepStrictEqual(resolveDevRequest(p, exists), { kind: 'app', file: 'index.html' }, p);
    }
});

test('query strings are ignored and traversal is refused', () => {
    assert.deepStrictEqual(resolveDevRequest('/lib/term.js?v=2', exists), { kind: 'static', file: 'lib/term.js' });
    assert.deepStrictEqual(resolveDevRequest('/data/../../secret', exists), { kind: 'app', file: 'index.html' });
});
