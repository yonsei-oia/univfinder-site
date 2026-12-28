// 계절학기 화면(index.src.html)의 모집 구분(Round 1 / Round 2) 표시.
// 화면은 JSX 한 파일이라 컴포넌트를 따로 실행할 수 없으므로, 규칙이 소스에 그대로 있는지를 본다.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const I18nLib = require('../lib/i18n.js');

const SRC = fs.readFileSync(path.join(__dirname, '..', 'index.src.html'), 'utf8');
const between = (a, b) => { const i = SRC.indexOf(a); assert.ok(i >= 0, `not found: ${a}`); const j = SRC.indexOf(b, i + a.length); assert.ok(j > i, `not found after: ${b}`); return SRC.slice(i, j); };
const MAIN = between('function SeasonalMain(', 'function SeasonalCard(');
const CARD = between('function SeasonalCard(', '\n        function ');
const MODAL = between('function SeasonalDetailModal(', '<dl className="yz-meta">');

test('list: the Round filter is single-select, clears on a second click, and filters by seasonalRoundOf', () => {
    assert.ok(MAIN.includes("const [roundFilter, setRoundFilter] = useState('');"));
    assert.ok(MAIN.includes('const matchesRound = !roundFilter || SeasonalLib.seasonalRoundOf(p) === roundFilter;'));
    assert.ok(MAIN.includes('return matchesSearch && matchesType && matchesRound;'));
    assert.ok(MAIN.includes('[programs, search, typeFilter, roundFilter]'), 'the list must recompute when the round changes');
    assert.ok(MAIN.includes("onClick={() => setRoundFilter(prev => prev === r ? '' : r)}"));
});

test('list: the Round group is drawn only when the season recruits in rounds', () => {
    const i = MAIN.indexOf('{SeasonalLib.seasonalHasRounds(programs) && (');
    const j = MAIN.indexOf("{t('Recruitment Round')}");
    assert.ok(i >= 0 && j > i, 'the group must sit inside the seasonalHasRounds check');
    assert.ok(MAIN.indexOf("{t('Program Type')}") < i, 'the Round group comes after Program Type');
    assert.ok(MAIN.includes('aria-labelledby="fl-seasonal-round"') && MAIN.includes('id="fl-seasonal-round"'));
});

test('card: a neutral Round badge next to ESP/VSP, only when the program has a round', () => {
    assert.ok(CARD.includes('const roundLabel = SeasonalLib.seasonalRoundLabel(p);'));
    assert.ok(CARD.includes('{roundLabel && <span className="seasonal-badge seasonal-badge--round">{t.v(roundLabel)}</span>}'));
    assert.ok(CARD.indexOf('{typeLabel.short}') < CARD.indexOf('seasonal-badge--round'));
    const css = /\.seasonal-badge--round\s*\{([^}]*)\}/.exec(SRC);
    assert.ok(css, 'style for the round badge');
    assert.ok(!/var\(--brand\)|var\(--brand-soft\)/.test(css[1]), 'must not reuse the ESP/VSP colours');
});

test('detail: the eyebrow line ends with the round, only when there is one', () => {
    assert.ok(MODAL.includes('const roundLabel = SeasonalLib.seasonalRoundLabel(p);'));
    assert.ok(MODAL.includes("{typeLabel.short}{roundLabel ? ` · ${t.v(roundLabel)}` : ''}</p>"));
});

test('Korean: 모집 구분 / 1차 / 2차', () => {
    assert.strictEqual(I18nLib.t('ko', 'Recruitment Round'), '모집 구분');
    assert.strictEqual(I18nLib.t('ko', 'Round 1'), '1차');
    assert.strictEqual(I18nLib.t('ko', 'Round 2'), '2차');
    assert.strictEqual(I18nLib.t('en', 'Round 1'), 'Round 1');
    assert.ok(I18nLib.DATA_VALUE_KEYS.includes('Round 1') && I18nLib.DATA_VALUE_KEYS.includes('Round 2'));
});
