// Pure, dependency-free requirement filters shared by the browser (global
// RequirementsLib) and Node tests (module.exports). Spec §5.3.
//
// Rule throughout: unknown is not unavailable. A school whose requirement is
// not in the data is never filtered out; the page says "being confirmed".
(function (global) {
    'use strict';

    // Revised TOEFL iBT (2026): bands 1.0-6.0 in 0.5 steps. Never converted to
    // or from the previous 0-120 scale.
    const REVISED_SECTIONS = ['overall', 'reading', 'listening', 'speaking', 'writing'];

    const toBand = (v) => {
        if (v === null || v === undefined || String(v).trim() === '') return null;
        const n = Number(v);
        return Number.isFinite(n) ? n : null;
    };

    // -> 'pass' | 'fail' | 'unknown'. Unknown = the school has no revised overall
    // floor. Only sections the student filled in are compared, each against the
    // school's floor for that section when it has one. The filter drops 'fail' only.
    function revisedToeflResult(u, mine) {
        const floors = (u && u.toeflNew) || {};
        if (toBand(floors.overall) === null) return 'unknown';
        for (const s of REVISED_SECTIONS) {
            const score = toBand(mine && mine[s]);
            const floor = toBand(floors[s]);
            if (score !== null && floor !== null && score < floor) return 'fail';
        }
        return 'pass';
    }

    function hasRevisedInput(mine) {
        return REVISED_SECTIONS.some((s) => toBand(mine && mine[s]) !== null);
    }

    // Inline input warning ('' = fine). Catches 0-120 scores typed in the wrong box.
    function revisedBandWarning(v) {
        if (String(v || '').trim() === '') return '';
        const n = Number(v);
        if (!Number.isFinite(n) || n < 1 || n > 6 || !Number.isInteger(n * 2)) {
            return 'Revised TOEFL scores are 1.0–6.0 in 0.5 steps.';
        }
        return '';
    }

    // major_restriction values from the master, with the student-facing labels.
    const MAJOR_OPTIONS = [
        { value: 'Open', label: 'Open to all majors' },
        { value: 'Restricted', label: 'Some fields restricted' },
        { value: 'Specific majors only', label: 'Specific majors only' },
        { value: '', label: 'Being confirmed' },
    ];
    const MAJOR_VALUES = MAJOR_OPTIONS.map((o) => o.value);
    const majorValue = (u) => (MAJOR_VALUES.includes(u && u.majorRestriction) ? u.majorRestriction : '');

    function majorMatches(u, selected) {
        return (selected || []).includes(majorValue(u));
    }

    function majorLabel(value) {
        const v = MAJOR_VALUES.includes(value) ? value : '';
        return MAJOR_OPTIONS.find((o) => o.value === v).label;
    }

    // Diacritic-insensitive text: "tubingen" finds "Tübingen". NFD splits base
    // char + accent, then the combining marks (U+0300-036F) are stripped.
    function searchNorm(s) {
        return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    }

    // Free-text field-of-study search over the three text fields we hold. It can
    // only find what is written there, so the page shows a caveat with results.
    function areaKeywordMatches(u, q) {
        const needle = searchNorm(q).trim();
        if (!needle) return true;
        return [u.availableAreas, u.restrictedAreas, u.admissionNotes]
            .some((text) => searchNorm(text).includes(needle));
    }

    const RequirementsLib = {
        REVISED_SECTIONS, revisedToeflResult, hasRevisedInput, revisedBandWarning,
        MAJOR_OPTIONS, majorMatches, majorLabel, searchNorm, areaKeywordMatches,
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = RequirementsLib;
    global.RequirementsLib = RequirementsLib;
})(typeof window !== 'undefined' ? window : globalThis);
