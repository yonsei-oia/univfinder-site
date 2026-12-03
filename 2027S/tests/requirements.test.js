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
