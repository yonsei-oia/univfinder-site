const { test } = require('node:test');
const assert = require('node:assert');
const TermLib = require('../lib/term.js');

test('parseSemester reads year and season from a code', () => {
    assert.deepStrictEqual(TermLib.parseSemester('27S'), { year: 2027, season: 'spring' });
    assert.deepStrictEqual(TermLib.parseSemester('27F'), { year: 2027, season: 'fall' });
    assert.deepStrictEqual(TermLib.parseSemester('28s'), { year: 2028, season: 'spring' });
});

test('deadlineYear: Spring intake recruits the previous year, Fall the same year', () => {
    assert.strictEqual(TermLib.deadlineYear('27S'), 2026);
    assert.strictEqual(TermLib.deadlineYear('27F'), 2027);
});

test('orientationLabel: Spring -> previous-year November, Fall -> that-year May', () => {
    assert.strictEqual(TermLib.orientationLabel('27S'), 'November 2026');
    assert.strictEqual(TermLib.orientationLabel('27F'), 'May 2027');
});

test('activeDeadlineFields: maps season to the right university property names', () => {
    assert.deepStrictEqual(TermLib.activeDeadlineFields('27S'),
        { nom: 'springNominationDeadline', app: 'springApplicationDeadline' });
    assert.deepStrictEqual(TermLib.activeDeadlineFields('27F'),
        { nom: 'fallNominationDeadline', app: 'fallApplicationDeadline' });
});

test('formatDeadline: MM/DD + year -> human date; junk -> empty string', () => {
    assert.strictEqual(TermLib.formatDeadline('10/31', 2026), 'Oct 31, 2026');
    assert.strictEqual(TermLib.formatDeadline('4/15', 2026), 'Apr 15, 2026');
    assert.strictEqual(TermLib.formatDeadline('', 2026), '');
    assert.strictEqual(TermLib.formatDeadline('Not Available', 2026), '');
    assert.strictEqual(TermLib.formatDeadline('13/40', 2026), '');
    assert.strictEqual(TermLib.formatDeadline(null, 2026), '');
});

test('offersTerm reads the active-season intake flags', () => {
    assert.strictEqual(TermLib.offersTerm({ springOneSemester: true }, '27S'), true);
    assert.strictEqual(TermLib.offersTerm({ springCalendarYear: true }, '27S'), true);
    assert.strictEqual(TermLib.offersTerm({ fallOneSemester: true }, '27S'), false);
    assert.strictEqual(TermLib.offersTerm({ fallOneSemester: true }, '27F'), true);
    assert.strictEqual(TermLib.offersTerm({}, '27S'), false);
});

test('isRecruiting: offers the active term AND has slots', () => {
    assert.strictEqual(TermLib.isRecruiting({ quota: 3, springOneSemester: true }, '27S'), true);
    assert.strictEqual(TermLib.isRecruiting({ quota: 0, springOneSemester: true }, '27S'), false); // no slots
    assert.strictEqual(TermLib.isRecruiting({ quota: 3 }, '27S'), false);                          // no spring intake
    assert.strictEqual(TermLib.isRecruiting({ quota: 3, fallOneSemester: true }, '27S'), false);   // fall-only, spring dashboard
    assert.strictEqual(TermLib.isRecruiting({ quota: 3, fallOneSemester: true }, '27F'), true);    // fall dashboard
    assert.strictEqual(TermLib.isRecruiting({ quota: '2', springCalendarYear: true }, '27S'), true);
});

test('semesterOptions: only the active season, with filter keys and flags', () => {
    const s = TermLib.semesterOptions('27S');
    assert.strictEqual(s.length, 2);
    assert.deepStrictEqual(s.map(o => o.key), ['wantSpringOneSem', 'wantSpringCalYear']);
    assert.deepStrictEqual(s.map(o => o.flag), ['springOneSemester', 'springCalendarYear']);
    assert.ok(s.every(o => o.label.includes('Spring') && o.chip.includes('Spring')));

    const f = TermLib.semesterOptions('27F');
    assert.strictEqual(f.length, 2);
    assert.deepStrictEqual(f.map(o => o.key), ['wantFallOneSem', 'wantFallCalYear']);
    assert.deepStrictEqual(f.map(o => o.flag), ['fallOneSemester', 'fallCalendarYear']);
    assert.ok(f.every(o => o.label.includes('Fall') && o.chip.includes('Fall')));
});

test('codeFromYmd: Jun 15 / Dec 15 flips + windows', () => {
    assert.strictEqual(TermLib.codeFromYmd(2026, 6, 14), '26F'); // before Jun 15 -> Fall of Y
    assert.strictEqual(TermLib.codeFromYmd(2026, 6, 15), '27S'); // Jun 15 -> Spring of Y+1
    assert.strictEqual(TermLib.codeFromYmd(2026, 12, 14), '27S'); // still Spring of Y+1
    assert.strictEqual(TermLib.codeFromYmd(2026, 12, 15), '27F'); // Dec 15 -> Fall of Y+1
    assert.strictEqual(TermLib.codeFromYmd(2027, 1, 5), '27F');  // Jan is the Dec15->Jun15 window
    assert.strictEqual(TermLib.codeFromYmd(2027, 6, 15), '28S'); // year rollover
    assert.strictEqual(TermLib.codeFromYmd(2027, 12, 15), '28F');
});

test('codeForDate: reads the date in KST, not UTC', () => {
    // 2026-06-14T20:00:00Z == 2026-06-15 05:00 KST -> already flipped to 27S.
    assert.strictEqual(TermLib.codeForDate(new Date('2026-06-14T20:00:00Z')), '27S');
    // 2026-06-14T10:00:00Z == 2026-06-14 19:00 KST -> not yet flipped -> 26F.
    assert.strictEqual(TermLib.codeForDate(new Date('2026-06-14T10:00:00Z')), '26F');
});

// ---- term from URL path, page mode from meta.json (spec §5.3) -------------
const META = { current_term: '27F', upcoming_terms: ['28S'], archived_terms: ['27S'] };

test('codeFromPath reads the first path segment as a term code', () => {
    assert.strictEqual(TermLib.codeFromPath('/27F/'), '27F');
    assert.strictEqual(TermLib.codeFromPath('/27Su'), '27Su');
    assert.strictEqual(TermLib.codeFromPath('/27S/index.html'), '27S');
    assert.strictEqual(TermLib.codeFromPath('/seasonal/'), null);
    assert.strictEqual(TermLib.codeFromPath('/2027F/'), null);
    assert.strictEqual(TermLib.codeFromPath('/'), null);
});

test('pageMode follows the meta.json table', () => {
    assert.deepStrictEqual(TermLib.pageMode('27F', META, 'oiaunivfinder.netlify.app'), { mode: 'current' });
    assert.deepStrictEqual(TermLib.pageMode('27S', META, 'oiaunivfinder.netlify.app'), { mode: 'archived' });
    assert.deepStrictEqual(TermLib.pageMode('28S', META, 'oiaunivfinder.netlify.app'), { mode: 'redirect', target: '27F' });
    assert.deepStrictEqual(TermLib.pageMode('28S', META, 'deploy-preview-3--oiaunivfinder.netlify.app'), { mode: 'preview' });
    assert.deepStrictEqual(TermLib.pageMode('28S', META, 'localhost'), { mode: 'preview' });
    assert.deepStrictEqual(TermLib.pageMode(null, META, 'oiaunivfinder.netlify.app'), { mode: 'redirect', target: '27F' });
    assert.deepStrictEqual(TermLib.pageMode('26F', META, 'localhost'), { mode: 'redirect', target: '27F' });
});

test('pageMode without meta.json falls back to current (date rule picks the term)', () => {
    assert.deepStrictEqual(TermLib.pageMode('27S', null, 'oiaunivfinder.netlify.app'), { mode: 'current' });
    assert.deepStrictEqual(TermLib.pageMode(null, null, 'oiaunivfinder.netlify.app'), { mode: 'current' });
});

test('redirectUrl keeps the deep-link hash and query', () => {
    assert.strictEqual(TermLib.redirectUrl('27F', '#/university-of-toronto', ''), '/27F/#/university-of-toronto');
    assert.strictEqual(TermLib.redirectUrl('27F', '', '?utm=x'), '/27F/?utm=x');
});

// Closed (마감): front term frozen to its archive (docs/specs/2026-12-10-term-closed-status-design.md)
test('pageMode: the current term listed in closed_terms is closed, on every host', () => {
    const closed = { current_term: '27S', closed_terms: ['27S'], upcoming_terms: ['27F'], archived_terms: ['26F'] };
    assert.deepStrictEqual(TermLib.pageMode('27S', closed, 'oiaunivfinder.netlify.app'), { mode: 'closed' });
    assert.deepStrictEqual(TermLib.pageMode('27S', closed, 'localhost'), { mode: 'closed' });
    assert.deepStrictEqual(TermLib.pageMode(null, closed, 'oiaunivfinder.netlify.app'), { mode: 'redirect', target: '27S' });
    assert.deepStrictEqual(TermLib.pageMode('27F', closed, 'localhost'), { mode: 'preview' });
    assert.deepStrictEqual(TermLib.pageMode('26F', closed, 'localhost'), { mode: 'archived' });
});

test('pageMode: an old meta.json without closed_terms keeps the current mode', () => {
    const old = { current_term: '27S', upcoming_terms: ['27F'], archived_terms: [] };
    assert.deepStrictEqual(TermLib.pageMode('27S', old, 'oiaunivfinder.netlify.app'), { mode: 'current' });
});

test('publishDate: 공개일은 6/15·12/15 전환 규칙에서 나온다', () => {
    assert.strictEqual(TermLib.publishDate('27F'), '2026-12-15');
    assert.strictEqual(TermLib.publishDate('27S'), '2026-06-15');
    assert.strictEqual(TermLib.publishDate('28S'), '2027-06-15');
    assert.strictEqual(TermLib.publishDate('26Su'), null);
    assert.strictEqual(TermLib.publishDate(''), null);
    assert.strictEqual(TermLib.codeFromYmd(2026, 12, 15), '27F');
    assert.strictEqual(TermLib.codeFromYmd(2026, 6, 15), '27S');
});

test('termSwitcherOptions: current + archived, newest first, no upcoming', () => {
    const O = (m) => JSON.parse(JSON.stringify(TermLib.termSwitcherOptions(m)));
    assert.deepStrictEqual(O({ current_term: '27F', archived_terms: ['27S'], upcoming_terms: ['28S'] }),
        [{ code: '27F', kind: 'current' }, { code: '27S', kind: 'archived' }]);
    assert.deepStrictEqual(O({ current_term: '28S', archived_terms: ['26F', '27S', '27F'] }).map((o) => o.code), ['28S', '27F', '27S', '26F']);
    assert.deepStrictEqual(O({ current_term: '27S', closed_terms: ['27S'], archived_terms: [] }), [{ code: '27S', kind: 'current' }]);
    assert.deepStrictEqual(O(null), []);
    assert.deepStrictEqual(O({}), []);
    assert.deepStrictEqual(O({ current_term: '27F', archived_terms: ['27F', 'bad'] }), [{ code: '27F', kind: 'current' }]);
});

// 리뷰: meta.json 칸이 배열이 아니어도 화면 전체가 깨지지 않는다.
test('termSwitcherOptions: archived_terms가 배열이 아니면 현재 학기만', () => {
    const O = (m) => JSON.parse(JSON.stringify(TermLib.termSwitcherOptions(m)));
    assert.deepStrictEqual(O({ current_term: '27F', archived_terms: '27S' }), [{ code: '27F', kind: 'current' }]);
    assert.deepStrictEqual(O({ current_term: '27F', archived_terms: null }), [{ code: '27F', kind: 'current' }]);
});
