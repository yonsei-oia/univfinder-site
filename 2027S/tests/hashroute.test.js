const { test } = require('node:test');
const assert = require('node:assert');
const HashRoute = require('../lib/hashroute.js');


test('slugFromHash extracts the slug', () => {
    assert.strictEqual(HashRoute.slugFromHash('#/vrije-universiteit-amsterdam'), 'vrije-universiteit-amsterdam');
    assert.strictEqual(HashRoute.slugFromHash('#vrije'), 'vrije');
    assert.strictEqual(HashRoute.slugFromHash('#/sciences-po?x=1'), 'sciences-po');
});


test('slugFromHash returns empty for no/empty hash', () => {
    assert.strictEqual(HashRoute.slugFromHash(''), '');
    assert.strictEqual(HashRoute.slugFromHash('#'), '');
    assert.strictEqual(HashRoute.slugFromHash('#/'), '');
    assert.strictEqual(HashRoute.slugFromHash(null), '');
});


test('hashForSlug builds the hash; empty slug -> empty', () => {
    assert.strictEqual(HashRoute.hashForSlug('vrije-universiteit-amsterdam'), '#/vrije-universiteit-amsterdam');
    assert.strictEqual(HashRoute.hashForSlug(''), '');
});

// state -> URL sync must not wipe an incoming #/slug before the data arrives,
// or every shared deep link (and the term redirect's kept hash) is lost.
test('hashSyncAction keeps an incoming deep link until data has loaded', () => {
    assert.strictEqual(HashRoute.hashSyncAction(null, '#/nanzan-university', false), 'none');
    assert.strictEqual(HashRoute.hashSyncAction(null, '#/nanzan-university', true), 'clear');
    assert.strictEqual(HashRoute.hashSyncAction('nanzan-university', '#/nanzan-university', true), 'none');
    assert.strictEqual(HashRoute.hashSyncAction('nanzan-university', '', true), 'set');
    assert.strictEqual(HashRoute.hashSyncAction(null, '', true), 'none');
    assert.strictEqual(HashRoute.hashSyncAction(null, '#/', true), 'none');
});
