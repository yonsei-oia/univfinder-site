// 지난 계절 드롭다운: /seasonal/ = 지금 계절, /seasonal/<코드>/ = 보관된 계절.
// 목록은 백오피스 빌드가 seasonal-data.json 의 archived_seasons 에 적는다
// (backoffice docs/specs/2026-12-30-seasonal-archived-dropdown-design.md).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const S = require('../lib/seasonal.js');
const I18nLib = require('../lib/i18n.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.src.html'), 'utf8');
const LIVE = {
    config: { season_code: '27Su', season_label: 'Summer 2027', is_live: true },
    archived_seasons: [{ code: '26W', label: 'Winter 2027' }, { code: '26Su', label: 'Summer 2026' }],
    programs: [],
};

test('seasonCodeFromPath: only /seasonal/<season code>/ gives a code', () => {
    assert.strictEqual(S.seasonCodeFromPath('/seasonal/26W/'), '26W');
    assert.strictEqual(S.seasonCodeFromPath('/seasonal/26W'), '26W');
    assert.strictEqual(S.seasonCodeFromPath('/seasonal/27Su/'), '27Su');
    for (const p of ['/seasonal/', '/seasonal', '/seasonal/index.html', '/seasonal/27F/', '/seasonal/26w/',
                     '/seasonal/26Winter/', '/seasonal/x/26W/', '/26W/', '/', '', null, undefined]) {
        assert.strictEqual(S.seasonCodeFromPath(p), null, String(p));
    }
});

test('seasonSwitcherOptions: current first, then archived seasons newest first', () => {
    assert.deepStrictEqual(S.seasonSwitcherOptions(LIVE), [
        { code: '27Su', label: 'Summer 2027', kind: 'current' },
        { code: '26W', label: 'Winter 2027', kind: 'archived' },
        { code: '26Su', label: 'Summer 2026', kind: 'archived' },
    ]);
    // The number in a seasonal code is the academic year: 26Su < 26W (Jan 2027) < 27Su.
    const shuffled = { config: { season_code: '27W', season_label: 'Winter 2028' },
        archived_seasons: [{ code: '26Su', label: 'a' }, { code: '27Su', label: 'b' }, { code: '25W', label: 'c' }, { code: '26W', label: 'd' }] };
    assert.deepStrictEqual(S.seasonSwitcherOptions(shuffled).map((o) => o.code), ['27W', '27Su', '26W', '26Su', '25W']);
});

test('seasonSwitcherOptions: bad entries are dropped, a blank label falls back to the code', () => {
    const messy = { config: { season_code: '27Su', season_label: '' },
        archived_seasons: [{ code: '26W', label: '  ' }, { code: '27Su', label: 'same as current' }, { code: '26W', label: 'duplicate' },
                           { code: '27F', label: 'regular term' }, { code: '../x', label: 'path' }, null, 'x', { label: 'no code' }] };
    assert.deepStrictEqual(S.seasonSwitcherOptions(messy), [
        { code: '27Su', label: '27Su', kind: 'current' },
        { code: '26W', label: '26W', kind: 'archived' },
    ]);
});

test('seasonSwitcherOptions: data without the list (older build) gives the current season only; no usable code gives nothing', () => {
    assert.deepStrictEqual(S.seasonSwitcherOptions({ config: { season_code: '26W', season_label: 'Winter 2027' } }),
        [{ code: '26W', label: 'Winter 2027', kind: 'current' }]);
    assert.deepStrictEqual(S.seasonSwitcherOptions({ config: { season_code: '26W' }, archived_seasons: 'oops' }).length, 1);
    for (const bad of [null, undefined, {}, { config: {} }, { config: { season_code: '' } }, { config: { season_code: '27F' } }]) {
        assert.deepStrictEqual(S.seasonSwitcherOptions(bad), []);
    }
});

test('seasonPageMode: plain path is current, a listed code is archived, anything else goes back to the current season', () => {
    assert.deepStrictEqual(S.seasonPageMode(null, LIVE), { mode: 'current' });
    assert.deepStrictEqual(S.seasonPageMode('26W', LIVE), { mode: 'archived', code: '26W', label: 'Winter 2027' });
    assert.deepStrictEqual(S.seasonPageMode('27Su', LIVE), { mode: 'redirect' });     // the current season lives at /seasonal/
    assert.deepStrictEqual(S.seasonPageMode('25W', LIVE), { mode: 'redirect' });      // never archived
    assert.deepStrictEqual(S.seasonPageMode('26W', { config: { season_code: '26W' } }), { mode: 'redirect' });
    assert.deepStrictEqual(S.seasonPageMode('26W', null), { mode: 'redirect' });
    assert.deepStrictEqual(S.seasonPageMode(null, null), { mode: 'current' });
});

test('seasonDataPath / seasonHref', () => {
    assert.strictEqual(S.seasonDataPath(null), 'seasonal-data.json');
    assert.strictEqual(S.seasonDataPath('26W'), 'archive/26W/seasonal-data.json');
    assert.strictEqual(S.seasonHref({ code: '27Su', kind: 'current' }), '/seasonal/');
    assert.strictEqual(S.seasonHref({ code: '26W', kind: 'archived' }), '/seasonal/26W/');
});

// ---- page (index.src.html): one JSX file, so the rules are checked in the source ----
const between = (a, b) => { const i = SRC.indexOf(a); assert.ok(i >= 0, `not found: ${a}`); const j = SRC.indexOf(b, i + a.length); assert.ok(j > i, `not found after: ${b}`); return SRC.slice(i, j); };

test('page: the season comes from the path; data URLs share one base', () => {
    assert.ok(SRC.includes('const SEASON_PATH_CODE = IS_SEASONAL ? SeasonalLib.seasonCodeFromPath(window.location.pathname) : null;'));
    assert.ok(SRC.includes("const SEASONAL_BASE = IS_LOCAL_DEV ? '/data' : DATA_RAW;"));
    assert.ok(SRC.includes('const SEASONAL_URL = `${SEASONAL_BASE}/${SeasonalLib.seasonDataPath(null)}`;'));
});

test('page: loading reads the live file first, then the archived copy; unknown seasons go back to /seasonal/', () => {
    const LOAD = between('if (IS_SEASONAL) {', 'const { masterRows, updates, contentMap, offerings, mock } = await loadAllData(boot);');
    const iLive = LOAD.indexOf('const live = await fetchJson(SEASONAL_URL);');
    const iMode = LOAD.indexOf('const seasonMode = SeasonalLib.seasonPageMode(SEASON_PATH_CODE, live);');
    const iArch = LOAD.indexOf('sj = await fetchJson(`${SEASONAL_BASE}/${SeasonalLib.seasonDataPath(seasonMode.code)}`);');
    assert.ok(iLive >= 0 && iMode > iLive && iArch > iMode);
    assert.ok(LOAD.includes("if (seasonMode.mode === 'redirect') { toCurrentSeason(); return; }"));
    assert.ok(LOAD.includes('catch (_) { toCurrentSeason(); return; }'), 'a listed season whose file cannot be read also goes back');
    assert.ok(SRC.includes("window.location.replace('/seasonal/' + window.location.search + window.location.hash);"), 'the #/slug deep link survives');
    assert.ok(LOAD.includes('setSeasonOptions(SeasonalLib.seasonSwitcherOptions(live));'));
    assert.ok(LOAD.includes("setSeasonArchive(seasonMode.mode === 'archived' ? seasonMode : null);"));
});

test('page: an archived season does not load the update feed (it belongs to the current season)', () => {
    const LOAD = between('if (IS_SEASONAL) {', 'const { masterRows, updates, contentMap, offerings, mock } = await loadAllData(boot);');
    const FEED = 'await fetchJson(SEASONAL_UPDATES_URL)';
    assert.strictEqual(LOAD.split(FEED).length - 1, 1, 'the feed is fetched in exactly one place');
    const iIf = LOAD.indexOf("if (seasonMode.mode === 'archived') {");
    const iElse = LOAD.indexOf('} else {', iIf);
    const iAfter = LOAD.indexOf('const upBySlug', iElse);
    assert.ok(iIf >= 0 && iElse > iIf && iAfter > iElse);
    assert.ok(!LOAD.slice(iIf, iElse).includes(FEED), 'not in the archived branch');
    assert.ok(LOAD.slice(iElse, iAfter).includes(FEED), 'inside the else branch, before the feed is used');
});

test('page: the season drop-down sits in the header, same style as the term one, hidden with fewer than two seasons', () => {
    const HEADER = between('<header className="site-header">', '</header>');
    assert.ok(HEADER.includes('{IS_SEASONAL && seasonOptions.length > 1 && ('));
    const SEL = HEADER.slice(HEADER.indexOf('{IS_SEASONAL && seasonOptions.length > 1 && ('));
    assert.ok(SEL.includes(`<select className="term-switch" aria-label={t('Season')}`));
    assert.ok(SEL.includes('value={seasonArchive ? seasonArchive.code : seasonOptions[0].code}'));
    assert.ok(SEL.includes('window.location.href = SeasonalLib.seasonHref(o);'));
    assert.ok(SEL.includes("{o.kind === 'current' ? t('{term} (current)', { term: o.label }) : t('{term} (archived)', { term: o.label })}"));
    assert.ok(HEADER.indexOf('seasonOptions.length > 1') < HEADER.indexOf('className="lang-switch"'), 'left of the language switch');
});

test('page: an archived season shows a banner that links to the current season', () => {
    const i = SRC.indexOf('{IS_SEASONAL && seasonArchive && seasonOptions.length > 0 && (');
    assert.ok(i >= 0);
    const B = SRC.slice(i, i + 700);
    assert.ok(B.includes('<div className="term-banner" role="status">'));
    assert.ok(B.includes("{t('Archived: {term} programs (applications closed). For the current season, go to', { term: seasonArchive.label })}"));
    assert.ok(B.includes('<a href="/seasonal/">{seasonOptions[0].label}</a>'));
});

test('Korean: 계절학기 / 보관 안내', () => {
    assert.strictEqual(I18nLib.t('ko', 'Season'), '계절학기');
    assert.strictEqual(I18nLib.t('ko', 'Archived: {term} programs (applications closed). For the current season, go to', { term: 'Winter 2027' }),
        '보관본: Winter 2027 프로그램(모집 종료). 현재 계절학기는 여기로 가세요:');
    assert.strictEqual(I18nLib.t('ko', '{term} (archived)', { term: 'Winter 2027' }), 'Winter 2027 (보관)');
    assert.strictEqual(I18nLib.t('en', 'Season'), 'Season');
});
