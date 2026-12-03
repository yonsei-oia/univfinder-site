// The Update History formatter lives inline in index.src.html (UF-PURE block).
// Pull that block out and run it so its labels are covered by tests.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.src.html'), 'utf8');
const block = html.split('/* === UF-PURE-START === */')[1].split('/* === UF-PURE-END === */')[0];
const ctx = {};
vm.runInNewContext(block, ctx);
const UF = ctx.UF;

// scripts/lib/update_history.py WHITELIST + offering fields (backoffice).
const TRACKED = [
    'quota', 'quota_unit', 'accepts_undergrad', 'accepts_grad', 'gpa_required',
    'toefl_total', 'toefl_subscores', 'lang2_level', 'language_other_notes',
    'fall_one_semester', 'fall_calendar_year', 'spring_one_semester', 'spring_calendar_year',
    'available_areas', 'restricted_areas',
    'fall_nomination_deadline', 'fall_application_deadline',
    'spring_nomination_deadline', 'spring_application_deadline', 'scholarship',
    'toefl_new_overall', 'toefl_new_reading', 'toefl_new_listening',
    'toefl_new_speaking', 'toefl_new_writing', 'major_restriction', 'round_status',
];

test('every tracked field has a student-facing label', () => {
    assert.deepStrictEqual(TRACKED.filter((f) => !UF.FIELD_LABELS[f]), []);
});

test('revised TOEFL change reads as a label, not the field name', () => {
    assert.strictEqual(UF.formatChange({ field: 'toefl_new_speaking', from: 3.5, to: 4 }),
        'Revised TOEFL speaking 3.5 → 4');
});

test('major_restriction values use the filter wording', () => {
    assert.strictEqual(UF.formatChange({ field: 'major_restriction', from: 'Open', to: 'Restricted' }),
        'Majors Open to all majors → Some fields restricted');
    assert.strictEqual(UF.formatChange({ field: 'major_restriction', from: '', to: 'Specific majors only' }),
        'Majors → Specific majors only');
});

test('round_status values use student wording', () => {
    assert.strictEqual(UF.formatChange({ field: 'round_status', from: 'tbd', to: 'open' }),
        'Recruiting status Being confirmed → Recruiting');
    assert.strictEqual(UF.formatChange({ field: 'round_status', from: 'open', to: 'not_offered' }),
        'Recruiting status Recruiting → Not offered this term');
    assert.strictEqual(UF.valueFmt('round_status', 'other_round'), 'Other round only');
});
