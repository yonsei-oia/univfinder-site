const { test } = require('node:test');
const assert = require('node:assert');
const RequirementsLib = require('../lib/requirements.js');

const uoft = { toeflNew: { overall: 4.5, reading: null, listening: null, speaking: 4, writing: 4.5 } };

test('section only: compares given sections', () => {
    assert.strictEqual(RequirementsLib.revisedToeflResult(uoft, { speaking: '3.5' }), 'fail');
    assert.strictEqual(RequirementsLib.revisedToeflResult(uoft, { reading: '2.0' }), 'pass');
    assert.strictEqual(RequirementsLib.revisedToeflResult(uoft, { speaking: '4', writing: '5' }), 'pass');
});

test('unknown school stays unknown', () => {
    assert.strictEqual(RequirementsLib.revisedToeflResult({ toeflNew: { overall: null } }, { overall: '6' }), 'unknown');
    assert.strictEqual(RequirementsLib.revisedToeflResult({}, { overall: '6' }), 'unknown');
});

test('overall below floor fails; blank or junk input is ignored', () => {
    assert.strictEqual(RequirementsLib.revisedToeflResult(uoft, { overall: '4.0' }), 'fail');
    assert.strictEqual(RequirementsLib.revisedToeflResult(uoft, { overall: '', speaking: 'abc' }), 'pass');
});

test('hasRevisedInput: any filled section', () => {
    assert.strictEqual(RequirementsLib.hasRevisedInput({ overall: '', reading: '' }), false);
    assert.strictEqual(RequirementsLib.hasRevisedInput({ writing: '4.5' }), true);
});

test('revisedBandWarning: 1.0-6.0 in 0.5 steps', () => {
    assert.strictEqual(RequirementsLib.revisedBandWarning(''), '');
    assert.strictEqual(RequirementsLib.revisedBandWarning('4.5'), '');
    assert.notStrictEqual(RequirementsLib.revisedBandWarning('4.3'), '');
    assert.notStrictEqual(RequirementsLib.revisedBandWarning('7'), '');
    assert.notStrictEqual(RequirementsLib.revisedBandWarning('95'), '');
});

test('blank major restriction matches Being confirmed only', () => {
    assert.strictEqual(RequirementsLib.majorMatches({ majorRestriction: '' }, ['']), true);
    assert.strictEqual(RequirementsLib.majorMatches({ majorRestriction: '' }, ['Open']), false);
    assert.strictEqual(RequirementsLib.majorMatches({ majorRestriction: 'Restricted' }, ['Open', 'Restricted']), true);
    assert.strictEqual(RequirementsLib.majorMatches({}, ['']), true);
});

test('major labels for students', () => {
    assert.deepStrictEqual(RequirementsLib.MAJOR_OPTIONS.map(o => o.label),
        ['Open to all majors', 'Some fields restricted', 'Specific majors only', 'Being confirmed']);
    assert.strictEqual(RequirementsLib.majorLabel('Restricted'), 'Some fields restricted');
    assert.strictEqual(RequirementsLib.majorLabel(''), 'Being confirmed');
});

test('keyword ignores case and accents across three fields', () => {
    assert.strictEqual(RequirementsLib.areaKeywordMatches({ availableAreas: '', restrictedAreas: 'Mathématiques', admissionNotes: '' }, 'mathematiques'), true);
    assert.strictEqual(RequirementsLib.areaKeywordMatches({ availableAreas: 'Law', restrictedAreas: '', admissionNotes: 'MBA only' }, 'mba'), true);
    assert.strictEqual(RequirementsLib.areaKeywordMatches({ availableAreas: 'Law', restrictedAreas: '', admissionNotes: '' }, 'math'), false);
    assert.strictEqual(RequirementsLib.areaKeywordMatches({ availableAreas: '' }, '  '), true);
});

test('searchNorm strips accents and lowercases', () => {
    assert.strictEqual(RequirementsLib.searchNorm('Tübingen Université'), 'tubingen universite');
});

test('revised band 1.0 reads as No minimum, other bands keep one decimal', () => {
    assert.strictEqual(RequirementsLib.revisedBandText(1), 'No minimum');
    assert.strictEqual(RequirementsLib.revisedBandText(1.0), 'No minimum');
    assert.strictEqual(RequirementsLib.revisedBandText(4), '4.0');
    assert.strictEqual(RequirementsLib.revisedBandText(4.5), '4.5');
});

test('source link is kept only when it is an http(s) address', () => {
    assert.strictEqual(RequirementsLib.httpUrlOrEmpty(' https://example.edu/exchange '), 'https://example.edu/exchange');
    assert.strictEqual(RequirementsLib.httpUrlOrEmpty('http://example.edu'), 'http://example.edu');
    assert.strictEqual(RequirementsLib.httpUrlOrEmpty('www.example.edu'), '');
    assert.strictEqual(RequirementsLib.httpUrlOrEmpty('javascript:alert(1)'), '');
    assert.strictEqual(RequirementsLib.httpUrlOrEmpty(undefined), '');
});

// ---- Field keyword: where the word appears decides the group (spec §5.3, 20261206 대표 A안)
const school = (o) => ({ availableAreas: '', restrictedAreas: '', admissionNotes: '', majorRestrictionNote: '', majorRestriction: '', ...o });

test('keyword match groups: restrictions beat availability, Open schools without the word are their own group', () => {
    const m = RequirementsLib.areaKeywordMatch;
    assert.strictEqual(m(school({ availableAreas: 'Law, Business' }), 'law'), 'available');
    assert.strictEqual(m(school({ restrictedAreas: 'Law' }), 'law'), 'restricted');
    assert.strictEqual(m(school({ majorRestrictionNote: 'Law is not open to exchange students.' }), 'law'), 'restricted');
    assert.strictEqual(m(school({ availableAreas: 'Law', restrictedAreas: 'Law (year-long only)' }), 'law'), 'restricted');
    assert.strictEqual(m(school({ admissionNotes: 'Law courses taught in English' }), 'law'), 'mentioned');
    assert.strictEqual(m(school({ majorRestriction: 'Open' }), 'law'), 'open-unlisted');
    assert.strictEqual(m(school({ majorRestriction: 'Restricted' }), 'law'), '');
    assert.strictEqual(m(school({ availableAreas: 'Law' }), '  '), 'all');
});

test('keyword matches at the start of a word only, ignoring case and accents', () => {
    const m = RequirementsLib.areaKeywordMatch;
    assert.strictEqual(m(school({ availableAreas: 'Department of History' }), 'art'), '');
    assert.strictEqual(m(school({ availableAreas: 'Fine Arts' }), 'art'), 'available');
    assert.strictEqual(m(school({ availableAreas: 'Économie' }), 'econ'), 'available');
    assert.strictEqual(m(school({ restrictedAreas: 'Mathématiques' }), 'mathematiques'), 'restricted');
});

test('Korean field names search their English terms', () => {
    assert.deepStrictEqual(RequirementsLib.keywordNeedles('법학'), { needles: ['law'], translated: true });
    assert.deepStrictEqual(RequirementsLib.keywordNeedles(' 경영 '), { needles: ['business', 'management'], translated: true });
    assert.deepStrictEqual(RequirementsLib.keywordNeedles('Law'), { needles: ['law'], translated: false });
    assert.deepStrictEqual(RequirementsLib.keywordNeedles('양자역학'), { needles: [], translated: false });
    assert.strictEqual(RequirementsLib.areaKeywordMatch(school({ restrictedAreas: 'Medicine' }), '의학'), 'restricted');
});

test('boolean keyword helper keeps its old meaning: the word appears somewhere', () => {
    assert.strictEqual(RequirementsLib.areaKeywordMatches(school({ majorRestriction: 'Open' }), 'law'), false);
    assert.strictEqual(RequirementsLib.areaKeywordMatches(school({ majorRestrictionNote: 'Law is closed.' }), 'law'), true);
});

// 20261213 전공 키워드 보강: 26F·27S 노미네이션 영문 전공명 기준.
const N = (q) => RequirementsLib.keywordNeedles(q).needles;
test('Korean department names: suffixes (학부/학과/공학/과학) are stripped', () => {
    assert.deepStrictEqual(N('전기전자공학부'), ['electr']);
    assert.deepStrictEqual(N('기계공학과'), ['mechanical']);
    assert.deepStrictEqual(N('신소재공학'), ['material']);
    assert.deepStrictEqual(N('컴퓨터과학과'), N('컴퓨터'));
    assert.deepStrictEqual(N('경제학과'), ['econ']);
    assert.deepStrictEqual(N('고고학'), ['archaeolog', 'archeolog']);
});
test('Korean compound names fall back to a known ending (국제경영 -> 경영)', () => {
    assert.deepStrictEqual(N('국제경영'), N('경영'));
    assert.deepStrictEqual(N('시각디자인'), N('디자인'));
});
test('Korean: several words are searched together', () => {
    const n = N('경영 경제');
    assert.ok(n.includes('business') && n.includes('econ'));
});
test('English long field names search their main words', () => {
    const n = N('Political Science and Economics');
    assert.ok(n.includes('politic') && n.includes('econ'));
    assert.ok(!n.includes('science'));
    assert.deepStrictEqual(N('Materials Science and Engineering').slice(1), ['material']);
    assert.ok(N('Department of Electrical and Computer Engineering').includes('electr'));
    assert.strictEqual(RequirementsLib.keywordNeedles('Political Science').translated, true);
});
test('English single words keep the old behaviour', () => {
    assert.deepStrictEqual(RequirementsLib.keywordNeedles('Engineering'), { needles: ['engineering'], translated: false });
    assert.deepStrictEqual(RequirementsLib.keywordNeedles('mba'), { needles: ['mba'], translated: false });
});
test('English field name finds a school that words it differently', () => {
    assert.strictEqual(RequirementsLib.areaKeywordMatch(school({ availableAreas: 'Politics and International Relations' }), 'Political Science'), 'available');
    assert.strictEqual(RequirementsLib.areaKeywordMatch(school({ restrictedAreas: 'Materials' }), 'Materials Science and Engineering'), 'restricted');
});
test('Korean: Yonsei department names that once went to the wrong field', () => {
    assert.deepStrictEqual(N('사회환경시스템공학부'), ['civil', 'environment']);
    assert.ok(N('의류환경학과').includes('fashion'));
    assert.deepStrictEqual(N('스포츠응용산업학과'), ['sport']);
    assert.deepStrictEqual(N('사학과'), ['history']);
    assert.deepStrictEqual(N('의예과'), N('의학'));
    assert.deepStrictEqual(N('양자공학'), []); // '공학' alone is not a field
});
