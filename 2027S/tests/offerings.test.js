const { test } = require('node:test');
const assert = require('node:assert');
const OfferingsLib = require('../lib/offerings.js');
const TermLib = require('../lib/term.js');

const payload27F = {
    schema_version: 1, term: '27F',
    offerings: {
        toronto: { round_status: 'open', quota: 22, term_note: 'St. George campus' },
        padua:   { round_status: 'open', quota: null, term_note: '' },
        nanzan:  { round_status: 'not_offered', quota: null, term_note: '' },
    },
    missing: [],
};

test('27F without payload → every school tbd, master quota not shown', () => {
    const out = OfferingsLib.mergeOfferings([{ slug: 'a', quota: 5 }], null, '27F');
    assert.deepStrictEqual([out[0].roundStatus, out[0].quota], ['tbd', null]);
});

test('27S keeps master quota and legacy recruiting', () => {
    const out = OfferingsLib.mergeOfferings([{ slug: 'a', quota: 5, springOneSemester: true }], null, '27S');
    assert.strictEqual(out[0].quota, 5);
    assert.strictEqual(out[0].roundStatus, undefined);
    assert.strictEqual(TermLib.isRecruiting(out[0], '27S'), true);
});

test('payload rows replace quota; schools without a row are tbd', () => {
    const out = OfferingsLib.mergeOfferings(
        [{ slug: 'toronto', quota: 9 }, { slug: 'padua', quota: 4 }, { slug: 'new-school', quota: 3 }], payload27F, '27F');
    assert.deepStrictEqual(out.map(u => [u.roundStatus, u.quota, u.termNote]), [
        ['open', 22, 'St. George campus'], ['open', null, ''], ['tbd', null, ''],
    ]);
});

test('a payload for another term is ignored (all tbd)', () => {
    const out = OfferingsLib.mergeOfferings([{ slug: 'toronto', quota: 9 }], payload27F, '28S');
    assert.deepStrictEqual([out[0].roundStatus, out[0].quota], ['tbd', null]);
});

test('archived urls point at archive folder; legacy has no terms file', () => {
    assert.deepStrictEqual(OfferingsLib.dataUrls('archived', '27S', 'B'),
        { master: 'B/archive/27S/universities-data.json', updates: 'B/archive/27S/universities-updates.json', terms: null });
    assert.strictEqual(OfferingsLib.dataUrls('archived', '27F', 'B').terms, 'B/archive/27F/terms.json');
    assert.deepStrictEqual(OfferingsLib.dataUrls('current', '27F', 'B'),
        { master: 'B/universities-data.json', updates: 'B/universities-updates.json', terms: 'B/terms/27F.json' });
    assert.strictEqual(OfferingsLib.dataUrls('preview', '27S', 'B').terms, null);
});

test('open without quota is recruiting; other_round is not', () => {
    assert.strictEqual(TermLib.isRecruiting({ roundStatus: 'open', quota: null, fallOneSemester: true }, '27F'), true);
    assert.strictEqual(TermLib.isRecruiting({ roundStatus: 'other_round', quota: 22, springOneSemester: true }, '28S'), false);
    assert.strictEqual(TermLib.isRecruiting({ roundStatus: 'tbd', quota: null, fallOneSemester: true }, '27F'), false);
});

test('statusLabel badges', () => {
    const L = (u, code) => OfferingsLib.statusLabel({ termNote: '', ...u }, code).badge;
    assert.strictEqual(L({ roundStatus: 'other_round' }, '28S'), 'Fall round only');
    assert.strictEqual(L({ roundStatus: 'other_round' }, '27F'), 'Spring round only');
    assert.strictEqual(L({ roundStatus: 'open', quota: 3 }, '27F'), '');
    assert.strictEqual(L({ roundStatus: 'open', quota: null }, '27F'), 'Quota being confirmed');
    assert.strictEqual(L({ roundStatus: 'tbd', quota: null }, '27F'), 'Being confirmed');
    assert.strictEqual(L({ roundStatus: 'not_offered' }, '27F'), 'Not offered for Fall 2027');
    assert.strictEqual(L({}, '27S'), '');
    assert.strictEqual(OfferingsLib.statusLabel({ roundStatus: 'open', quota: 22, termNote: 'St. George' }, '27F').text, 'St. George');
});

test('isClosed: only a definite no dims or hides a school (tbd stays)', () => {
    assert.strictEqual(TermLib.isClosed({ roundStatus: 'tbd', fallOneSemester: true }, '27F'), false);
    assert.strictEqual(TermLib.isClosed({ roundStatus: 'open', quota: null, fallOneSemester: true }, '27F'), false);
    assert.strictEqual(TermLib.isClosed({ roundStatus: 'not_offered', fallOneSemester: true }, '27F'), true);
    assert.strictEqual(TermLib.isClosed({ roundStatus: 'open', quota: 3, springOneSemester: true }, '27F'), true);
    assert.strictEqual(TermLib.isClosed({ quota: 0, springOneSemester: true }, '27S'), true);
    assert.strictEqual(TermLib.isClosed({ quota: 2, springOneSemester: true }, '27S'), false);
});
