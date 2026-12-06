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

    // A revised floor of 1.0 is how the master stores "No minimum" (spec §5.1,
    // 20261205): 1.0 is the lowest band, so it can never exclude a student.
    function revisedBandText(v) {
        const n = toBand(v);
        if (n === null) return '';
        return n === 1 ? 'No minimum' : n.toFixed(1);
    }

    // The major_restriction_source link is shown only for http(s) addresses;
    // anything else (bare domains, scripts) is dropped rather than linked.
    function httpUrlOrEmpty(v) {
        const s = String(v || '').trim();
        return /^https?:\/\/\S+$/i.test(s) ? s : '';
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

    // Field keyword search ("can I take X there?"). Spec §5.3, 20261206 대표 A안.
    // The word is looked up in the text we hold, and WHERE it appears decides
    // the group, because the same word in "Restricted areas" means the opposite
    // of the same word in "Available areas":
    //   'restricted'    restricted_areas or major_restriction_note  -> check first
    //   'available'     available_areas
    //   'mentioned'     admission_notes only
    //   'open-unlisted' word not found, but the school is Open to all majors
    //   ''              word not found anywhere (school drops out)
    //   'all'           blank keyword (no keyword filter)
    // Matching is at the start of a word ("art" finds "Arts", not "Department").

    // Korean field names students type -> the English words in the data.
    const KO_FIELD_TERMS = {
        '법': ['law'], '법학': ['law'], '로스쿨': ['law'],
        '의학': ['medicine', 'medical'], '의대': ['medicine', 'medical'], '의': ['medicine', 'medical'],
        '치의학': ['dentistry', 'dental'], '치대': ['dentistry', 'dental'],
        '간호': ['nursing'], '간호학': ['nursing'], '약학': ['pharmacy', 'pharmac'], '약대': ['pharmacy', 'pharmac'],
        '수의학': ['veterinary'], '수의': ['veterinary'], '보건': ['health'],
        '경영': ['business', 'management'], '경영학': ['business', 'management'], '경영대': ['business', 'management'],
        '경제': ['econ'], '경제학': ['econ'], '회계': ['account'], '금융': ['financ'], '재무': ['financ'],
        '건축': ['architecture'], '건축학': ['architecture'], '음악': ['music'], '미술': ['art', 'fine art'],
        '디자인': ['design'], '영화': ['film', 'cinema'], '연극': ['theatre', 'theater', 'drama'],
        '교육': ['education', 'teacher'], '교육학': ['education', 'teacher'], '체육': ['sport', 'physical education', 'kinesiology'],
        '공학': ['engineering'], '공대': ['engineering'], '컴퓨터': ['computer', 'computing', 'informatics'],
        '컴공': ['computer', 'computing', 'informatics'], '전자': ['electr'], '전기': ['electr'],
        '기계': ['mechanical'], '화공': ['chemical engineering'], '토목': ['civil engineering'],
        '심리': ['psycholog'], '심리학': ['psycholog'], '수학': ['math'], '통계': ['statistic'],
        '물리': ['physics'], '화학': ['chemistry', 'chemical'], '생명': ['biolog', 'life science'], '생물': ['biolog'],
        '정치': ['politic'], '정치학': ['politic'], '정외': ['politic', 'international relations'],
        '국제관계': ['international relations', 'international studies'], '행정': ['public administration', 'public policy'],
        '사회학': ['sociolog'], '사회복지': ['social work', 'social welfare'], '인류학': ['anthropolog'],
        '언론': ['journalism', 'media', 'communication'], '미디어': ['media'], '커뮤니케이션': ['communication'],
        '철학': ['philosoph'], '역사': ['history'], '사학': ['history'], '문학': ['literature'],
        '언어학': ['linguistic'], '영문': ['english'], '국문': ['korean'], '신학': ['theolog'],
        '농업': ['agricultur'], '환경': ['environment'], '지리': ['geograph'],
    };
    const HANGUL = /[\u3131-\u318e\uac00-\ud7a3]/;

    // -> { needles: string[], translated: boolean }. needles are normalized.
    function keywordNeedles(q) {
        const raw = String(q || '').trim();
        if (!raw) return { needles: [], translated: false };
        if (!HANGUL.test(raw)) return { needles: [searchNorm(raw)], translated: false };
        const key = raw.replace(/\s+/g, '');
        const tries = [key, key.replace(/(학과|학부|대학|전공|과)$/, '')];
        for (const k of tries) {
            if (KO_FIELD_TERMS[k]) return { needles: KO_FIELD_TERMS[k].slice(), translated: true };
        }
        return { needles: [], translated: false };
    }

    const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    function textHas(text, needles) {
        const t = searchNorm(text);
        return needles.some((n) => new RegExp('(^|[^a-z0-9])' + escapeRe(n)).test(t));
    }

    function areaKeywordMatch(u, q) {
        if (!String(q || '').trim()) return 'all';
        const { needles } = keywordNeedles(q);
        if (!needles.length) return '';
        if (textHas(u.restrictedAreas, needles) || textHas(u.majorRestrictionNote, needles)) return 'restricted';
        if (textHas(u.availableAreas, needles)) return 'available';
        if (textHas(u.admissionNotes, needles)) return 'mentioned';
        return majorValue(u) === 'Open' ? 'open-unlisted' : '';
    }

    // Order of the groups in the result list (lower first).
    const KEYWORD_GROUP_RANK = { available: 0, mentioned: 1, 'open-unlisted': 2, restricted: 3, all: 0 };

    // Old boolean form: the word appears somewhere in the text we hold.
    function areaKeywordMatches(u, q) {
        const m = areaKeywordMatch(u, q);
        return m === 'all' || m === 'available' || m === 'mentioned' || m === 'restricted';
    }

    const RequirementsLib = {
        REVISED_SECTIONS, revisedToeflResult, hasRevisedInput, revisedBandWarning, revisedBandText, httpUrlOrEmpty,
        MAJOR_OPTIONS, majorMatches, majorLabel, searchNorm, areaKeywordMatches,
        areaKeywordMatch, keywordNeedles, KEYWORD_GROUP_RANK,
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = RequirementsLib;
    global.RequirementsLib = RequirementsLib;
})(typeof window !== 'undefined' ? window : globalThis);
