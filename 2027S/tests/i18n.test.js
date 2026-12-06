const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18nLib = require('../lib/i18n.js');

test('English is returned as written; Korean when the page is in Korean', () => {
    const t = I18nLib.makeT({ 'Clear all': '모두 지우기' });
    assert.strictEqual(t('en', 'Clear all'), 'Clear all');
    assert.strictEqual(t('ko', 'Clear all'), '모두 지우기');
});

test('a sentence with no Korean falls back to English instead of breaking', () => {
    const t = I18nLib.makeT({});
    assert.strictEqual(t('ko', 'Brand new label'), 'Brand new label');
});

test('{name} placeholders are filled in both languages', () => {
    const t = I18nLib.makeT({ 'Also show {n} schools': '{n}개 학교 더 보기' });
    assert.strictEqual(t('en', 'Also show {n} schools', { n: 69 }), 'Also show 69 schools');
    assert.strictEqual(t('ko', 'Also show {n} schools', { n: 69 }), '69개 학교 더 보기');
    // A placeholder with no value is left visible, so a missing value is noticed.
    assert.strictEqual(t('en', 'Also show {n} schools'), 'Also show {n} schools');
});

test('normalizeLang: only ko switches; anything else is English', () => {
    assert.strictEqual(I18nLib.normalizeLang('ko'), 'ko');
    assert.strictEqual(I18nLib.normalizeLang('en'), 'en');
    assert.strictEqual(I18nLib.normalizeLang('fr'), 'en');
    assert.strictEqual(I18nLib.normalizeLang(null), 'en');
});

test('initialLang reads the saved choice; English by default; a broken storage is ignored', () => {
    const store = (v) => ({ getItem: (k) => (k === I18nLib.STORAGE_KEY ? v : null) });
    assert.strictEqual(I18nLib.initialLang(store('ko')), 'ko');
    assert.strictEqual(I18nLib.initialLang(store(null)), 'en');
    assert.strictEqual(I18nLib.initialLang({ getItem: () => { throw new Error('blocked'); } }), 'en');
});

test('placeholders(): names inside braces, sorted', () => {
    assert.deepStrictEqual(I18nLib.placeholders('{b} and {a} and {a}'), ['a', 'b']);
    assert.deepStrictEqual(I18nLib.placeholders('none'), []);
});

// ---- The Korean table itself --------------------------------------------

const KO = I18nLib.KO;

test('every Korean entry is filled and keeps the same placeholders as the English', () => {
    for (const [en, ko] of Object.entries(KO)) {
        assert.ok(typeof ko === 'string' && ko.trim(), `empty Korean for: ${en}`);
        assert.deepStrictEqual(I18nLib.placeholders(ko), I18nLib.placeholders(en), `placeholders differ for: ${en}`);
    }
});

// Every t('...') in the page and the libs it calls must have Korean, and the
// table must not keep entries nobody uses. A t() whose text is not a plain
// literal cannot be checked, so it is not allowed.
const ROOT = path.join(__dirname, '..');
const SOURCES = ['index.src.html', 'lib/requirements.js'];

function usedKeys() {
    const keys = new Set();
    const bad = [];
    for (const f of SOURCES) {
        const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
        // A bare t( call; I18nLib.t( and other method calls are not page text.
        const re = /(?<![.\w])t\(\s*(['"`])((?:\\.|(?!\1)[^\\])*)\1\s*[,)]/g;
        let m;
        while ((m = re.exec(src))) {
            if (m[1] === '`' && m[2].includes('${')) bad.push(m[2]);
            keys.add(m[2].replace(/\\(['"`\\])/g, '$1'));
        }
        const loose = src.match(/(?<![.\w])t\(\s*[^'"`\s)]/g) || [];
        for (const l of loose) bad.push(`${f}: ${l}`);
    }
    return { keys, bad };
}

test('every t() call uses a plain text literal', () => {
    assert.deepStrictEqual(usedKeys().bad, []);
});

test('every text the page passes to t() has Korean', () => {
    const missing = [...usedKeys().keys].filter((k) => !(k in KO));
    assert.deepStrictEqual(missing, []);
});

test('the Korean table has no unused entries', () => {
    const { keys } = usedKeys();
    const extra = Object.keys(KO).filter((k) => !keys.has(k) && !I18nLib.DATA_VALUE_KEYS.includes(k));
    assert.deepStrictEqual(extra, []);
});

test('a pattern covers words built from a term name (lib badges)', () => {
    assert.strictEqual(I18nLib.t('ko', 'Not offered for Fall 2027'), 'Fall 2027 모집 없음');
    assert.strictEqual(I18nLib.t('en', 'Not offered for Fall 2027'), 'Not offered for Fall 2027');
});
