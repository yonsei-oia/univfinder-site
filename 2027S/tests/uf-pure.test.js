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
    'toefl_new_speaking', 'toefl_new_writing', 'major_restriction', 'major_restriction_note', 'round_status',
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

test('revised TOEFL 1.0 reads as No minimum in Update History', () => {
    assert.strictEqual(UF.formatChange({ field: 'toefl_new_overall', from: null, to: 1 }),
        'Revised TOEFL overall → No minimum');
    assert.strictEqual(UF.formatChange({ field: 'toefl_new_overall', from: 1, to: 4.5 }),
        'Revised TOEFL overall No minimum → 4.5');
});

test('describeEntry passes its words through a translator; data text is left alone', () => {
    const ko = { 'Quota': '정원', 'Recruiting status': '모집 상태', 'Recruiting': '모집 중', 'No minimum': '최저 점수 없음',
                 'Revised TOEFL overall': '개정 TOEFL 총점', 'Added to the program': '프로그램에 추가됨' };
    const tr = (s) => (s in ko ? ko[s] : s);
    assert.strictEqual(UF.describeEntry({ changes: [{ field: 'quota', from: 2, to: 3 }] }, tr), '정원 2 → 3');
    assert.strictEqual(UF.describeEntry({ changes: [{ field: 'round_status', from: '', to: 'open' }] }, tr), '모집 상태 → 모집 중');
    assert.strictEqual(UF.describeEntry({ changes: [{ field: 'toefl_new_overall', from: null, to: 1 }] }, tr), '개정 TOEFL 총점 → 최저 점수 없음');
    assert.strictEqual(UF.describeEntry({ kind: 'added' }, tr), '프로그램에 추가됨');
    // An operator's note is school data (English); it is never translated.
    assert.strictEqual(UF.describeEntry({ note: 'Quota', changes: [] }, tr), 'Quota');
    // Without a translator the English is unchanged.
    assert.strictEqual(UF.describeEntry({ changes: [{ field: 'quota', from: 2, to: 3 }] }), 'Quota 2 → 3');
});

test('every word describeEntry can produce is listed for the Korean table', () => {
    const I18nLib = require('../lib/i18n.js');
    const words = new Set(Object.values(UF.FIELD_LABELS));
    Object.values(UF.VALUE_LABELS).forEach((m) => Object.values(m).forEach((w) => words.add(w)));
    ['No minimum', 'Available', 'Not available', 'Yes', 'No', 'Added to the program'].forEach((w) => words.add(w));
    assert.deepStrictEqual([...words].filter((w) => !(w in I18nLib.KO)), []);
});

// 27F 공개 기능(20261213): 정규 학기는 학기 공개일(since) 이후 기록만 New/Updated, 기간 제한 없음(A안).
const NOW = Date.parse('2027-05-01T03:00:00Z');
test('deriveLabels: since가 있으면 공개일 이후 기록만, 60일 창 없이 학기 내내', () => {
    const L = (entries) => Array.from(UF.deriveLabels('', entries, NOW, '2026-12-15'));
    assert.deepStrictEqual(L([{ kind: 'changed', date: '2026-12-10' }]), []);
    assert.deepStrictEqual(L([{ kind: 'changed', date: '2026-12-20' }]), ['Updated']);
    assert.deepStrictEqual(L([{ kind: 'added', date: '2026-12-16' }]), ['New']);
    assert.deepStrictEqual(L([{ kind: 'changed', date: '' }]), []);
    assert.deepStrictEqual(L([{ kind: 'changed', date: 'soon' }]), []);
    assert.deepStrictEqual(L([{ kind: 'changed', date: '2027-06-01' }]), [], '미래 날짜는 세지 않는다');
    assert.deepStrictEqual(Array.from(UF.deriveLabels('Y', [], NOW, '2026-12-15')), ['Scholarship']);
});
test('deriveLabels: since 없이 부르면 예전 60일 규칙(계절학기)', () => {
    assert.deepStrictEqual(Array.from(UF.deriveLabels('', [{ kind: 'changed', date: '2027-04-20' }], NOW)), ['Updated']);
    assert.deepStrictEqual(Array.from(UF.deriveLabels('', [{ kind: 'changed', date: '2026-12-20' }], NOW)), []);
});
test('sinceEntries: 공개일 이상·오늘 이하·날짜 형식만, 최신순', () => {
    const out = UF.sinceEntries([
        { kind: 'changed', date: '2026-12-20', n: 1 }, { kind: 'changed', date: '2027-02-01', n: 2 },
        { kind: 'changed', date: '2026-12-01', n: 3 }, { kind: 'changed', date: '', n: 4 }, { kind: 'changed', date: '2027-09-01', n: 5 },
    ], '2026-12-15', NOW);
    assert.deepStrictEqual(Array.from(out, (e) => e.n), [2, 1]);
    assert.deepStrictEqual(Array.from(UF.sinceEntries(null, '2026-12-15', NOW)), []);
    assert.deepStrictEqual(Array.from(UF.sinceEntries([{ kind: 'changed', date: '2026-12-20' }], null, NOW)), []);
});

test('shortDate·sinceText: 카드 날짜 MM/DD, 상자 제목 날짜 EN/KO', () => {
    assert.strictEqual(UF.shortDate('2026-12-20'), '12/20');
    assert.strictEqual(UF.shortDate(''), '');
    assert.strictEqual(UF.sinceText('2026-12-15', 'en'), 'Dec 15');
    assert.strictEqual(UF.sinceText('2026-06-15', 'ko'), '6월 15일');
    assert.strictEqual(UF.sinceText('', 'en'), '');
});

// 리뷰 I-2: 공개 직전(60일 안)에 새로 들어온 협정교는 새 학기에 처음 보이는 학교라 New를 단다.
test('deriveLabels: added는 공개일 60일 전부터 세어 New (changed는 공개일부터)', () => {
    const L = (entries) => Array.from(UF.deriveLabels('', entries, NOW, '2026-12-15'));
    assert.deepStrictEqual(L([{ kind: 'added', date: '2026-12-11' }]), ['New']);
    assert.deepStrictEqual(L([{ kind: 'added', date: '2026-10-16' }]), ['New']);
    assert.deepStrictEqual(L([{ kind: 'added', date: '2026-10-15' }]), []);
    assert.deepStrictEqual(L([{ kind: 'added', date: '2026-06-15' }]), []);
    assert.deepStrictEqual(L([{ kind: 'changed', date: '2026-12-11' }]), []);
});
