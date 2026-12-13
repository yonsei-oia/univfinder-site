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
    // To add a field: one line, Korean on the left, the start of the English word(s) on the right.
    // Department endings (학부, 학과, 공학, 과학, 학 ...) are removed before looking up,
    // so '기계공학과' finds '기계'. 20261213: checked against 26F·27S nominated fields.
    const KO_FIELD_TERMS = {
        '법': ['law'], '법학': ['law'], '로스쿨': ['law'],
        '의학': ['medicine', 'medical'], '의예': ['medicine', 'medical'], '치의예': ['dentistry', 'dental'], '의대': ['medicine', 'medical'], '의': ['medicine', 'medical'],
        '치의학': ['dentistry', 'dental'], '치대': ['dentistry', 'dental'],
        '간호': ['nursing'], '간호학': ['nursing'], '약학': ['pharmacy', 'pharmac'], '약대': ['pharmacy', 'pharmac'],
        '수의학': ['veterinary'], '수의': ['veterinary'], '보건': ['health'], '공중보건': ['public health', 'health'],
        '경영': ['business', 'management'], '경영학': ['business', 'management'], '경영대': ['business', 'management'],
        '상경': ['business', 'econ', 'commerce'], '상학': ['commerce', 'business'],
        '경제': ['econ'], '경제학': ['econ'], '정치경제': ['politic', 'econ'],
        '회계': ['account'], '금융': ['financ'], '재무': ['financ'],
        '마케팅': ['marketing'], '무역': ['trade', 'international business'], '통상': ['trade', 'commerce'],
        '창업': ['entrepreneur'], '경영정보': ['information system'], '정보시스템': ['information system'],
        '건축': ['architectur'], '실내건축': ['interior', 'architectur'], '도시': ['urban', 'city', 'planning'],
        '건설': ['construction', 'civil'], '건설환경': ['civil', 'environment'], '사회환경': ['civil', 'environment'], '사회환경시스템': ['civil', 'environment'],
        '음악': ['music'], '성악': ['vocal', 'voice', 'music'], '작곡': ['composition', 'music'],
        '피아노': ['piano', 'music'], '관현악': ['orchestra', 'instrument', 'music'],
        '미술': ['art', 'fine art'], '미술사': ['art history', 'history of art'],
        '디자인': ['design'], '산업디자인': ['industrial design', 'product design', 'design'],
        '의류': ['fashion', 'textile', 'clothing', 'apparel'], '의류환경': ['fashion', 'textile', 'clothing', 'apparel'], '패션': ['fashion'],
        '영화': ['film', 'cinema'], '영상': ['film', 'video', 'media'], '연극': ['theatre', 'theater', 'drama'],
        '사진': ['photograph'], '애니메이션': ['animation'], '게임': ['game'],
        '교육': ['education', 'teacher'], '교육학': ['education', 'teacher'],
        '체육': ['sport', 'physical education', 'kinesiology'], '체육교육': ['physical education', 'sport'],
        '스포츠': ['sport'], '스포츠응용산업': ['sport'], '운동': ['kinesiolog', 'exercise', 'sport'], '물리치료': ['physiotherap', 'physical therapy'],
        '공학': ['engineering'], '공대': ['engineering'], '공과': ['engineering'],
        '컴퓨터': ['computer', 'computing', 'informatics'], '컴공': ['computer', 'computing', 'informatics'],
        '전산': ['computer', 'computing'], '소프트웨어': ['software', 'computer', 'computing'],
        '인공지능': ['artificial intelligence'], '데이터': ['data'], '데이터사이언스': ['data science', 'data'], '정보': ['informati'],
        '문헌정보': ['library', 'information science', 'information studies'],
        '전자': ['electr'], '전기': ['electr'], '전기전자': ['electr'], '전자전기': ['electr'],
        '기계': ['mechanical'], '화공': ['chemical engineering'], '화공생명': ['chemical', 'biomolecular'],
        '토목': ['civil engineering'], '신소재': ['material'], '재료': ['material'],
        '산업': ['industrial'], '에너지': ['energy'], '의공': ['biomedical engineering', 'bioengineering'],
        '심리': ['psycholog'], '심리학': ['psycholog'], '임상심리': ['clinical psycholog', 'psycholog'],
        '신경': ['neuro'], '뇌': ['neuro', 'brain'], '인지': ['cognitiv'],
        '수학': ['math'], '통계': ['statistic'], '응용통계': ['statistic'],
        '물리': ['physics'], '천문': ['astronom', 'astrophysic'], '천문우주': ['astronom', 'astrophysic', 'space'],
        '화학': ['chemistry', 'chemical'], '생화학': ['biochem'],
        '생명': ['biolog', 'life science'], '생물': ['biolog'], '시스템생물': ['biolog'], '바이오': ['bio'], '바이오융합': ['bio'],
        '생명공학': ['biotech', 'bioengineering', 'biological engineering'], '의생명': ['biomedic'],
        '지구': ['earth', 'geo'], '지구시스템': ['earth', 'geo'], '지질': ['geolog'],
        '대기': ['atmospher'], '해양': ['ocean', 'marine'],
        '식품': ['food'], '영양': ['nutrition'], '식품영양': ['food', 'nutrition'],
        '정치': ['politic'], '정치학': ['politic'], '정외': ['politic', 'international relations'],
        '정치외교': ['politic', 'international relations', 'diplomac'], '외교': ['diplomac', 'international relations'],
        '국제관계': ['international relations', 'international studies'],
        '국제': ['international studies', 'international relations', 'international affairs', 'global studies'],
        '글로벌': ['global'], '글로벌인재': ['global', 'international studies'], '개발': ['development'], '지역': ['area studies', 'regional studies'],
        '행정': ['public administration', 'public policy'], '공공': ['public policy', 'public administration'],
        '정책': ['policy'],
        '사회학': ['sociolog'], '사회과학': ['social science'], '사회복지': ['social work', 'social welfare'],
        '인류학': ['anthropolog'], '문화인류': ['anthropolog'], '고고': ['archaeolog', 'archeolog'],
        '여성': ['gender', 'women'], '젠더': ['gender'], '노동': ['labor', 'labour'], '범죄': ['crimin'],
        '아동': ['child'], '가족': ['family'], '아동가족': ['child', 'family', 'human development'],
        '언론': ['journalism', 'media', 'communication'], '신문방송': ['journalism', 'broadcast', 'media'],
        '방송': ['broadcast', 'television', 'radio'], '저널리즘': ['journalism'],
        '언론홍보영상': ['journalism', 'media', 'communication', 'film'],
        '광고': ['advertis'], '홍보': ['public relations'],
        '미디어': ['media'], '커뮤니케이션': ['communication'],
        '철학': ['philosoph'], '역사': ['history'], '사학': ['history'], '신학': ['theolog'], '종교': ['religio', 'theolog'],
        '인문': ['humanit', 'letters'], '문과': ['humanit', 'letters', 'arts'],
        '자유전공': ['liberal arts'], '교양': ['liberal arts'],
        '문학': ['literature'], '비교문학': ['comparative literature', 'literature'],
        '문예창작': ['creative writing'], '창작': ['creative writing', 'writing'],
        '언어학': ['linguistic'], '통번역': ['translation', 'interpret'], '번역': ['translation'],
        '영문': ['english'], '영어': ['english'], '영어영문': ['english'],
        '국문': ['korean'], '국어국문': ['korean'], '한국학': ['korean studies', 'korea'],
        '불문': ['french'], '불어불문': ['french'], '프랑스': ['french', 'france'],
        '독문': ['german'], '독어독문': ['german'], '독일': ['german'],
        '노문': ['russian', 'slavic'], '노어노문': ['russian', 'slavic'], '러시아': ['russian', 'slavic'],
        '중문': ['chinese'], '중어중문': ['chinese'], '중국': ['chinese', 'china'],
        '일문': ['japan'], '일어일문': ['japan'], '일본': ['japan'],
        '스페인': ['spanish', 'hispanic'], '아시아': ['asia'], '동아시아': ['east asia'],
        '농업': ['agricultur'], '환경': ['environment'], '지리': ['geograph'],
    };
    const HANGUL = /[ㄱ-ㆎ가-힣]/;
    // Endings removed before looking up: '전기전자공학부' -> '전기전자', '사학과' -> '사학'.
    const KO_SUFFIXES = ['대학원', '학부', '학과', '대학', '전공', '계열', '공학', '과학', '과', '부', '학'];

    function koLookup(word) {
        // Every shorter form, longest first, so the most specific known name wins.
        const tries = [word];
        for (let i = 0; i < tries.length; i++) {
            for (const suf of KO_SUFFIXES) {
                const s = tries[i];
                if (s.length > suf.length && s.endsWith(suf) && !tries.includes(s.slice(0, -suf.length))) tries.push(s.slice(0, -suf.length));
            }
        }
        tries.sort((a, b) => b.length - a.length);
        for (const k of tries) if (KO_FIELD_TERMS[k]) return KO_FIELD_TERMS[k];
        // Compound names: a known ending of two letters or more ('국제경영' -> '경영'),
        // but not a bare ending like '공학' ('사회환경시스템공학' is not all of engineering).
        for (const k of tries) {
            for (let i = 1; i <= k.length - 2; i++) {
                const tail = k.slice(i);
                if (KO_FIELD_TERMS[tail] && !KO_SUFFIXES.includes(tail)) return KO_FIELD_TERMS[tail];
            }
        }
        return [];
    }

    // English field names as students and partners write them -> the start of the
    // words in the data. Long names are cut into words; a phrase listed here is
    // read as one ('political science'). Words in EN_GENERIC count only when the
    // name has nothing more specific ('Materials Science and Engineering' -> materials).
    const EN_FIELD_TERMS = {
        'political science': ['politic'], 'political economy': ['politic', 'econ'],
        'international relations': ['international relations', 'international studies', 'international affairs'],
        'international studies': ['international relations', 'international studies', 'international affairs'],
        'international affairs': ['international relations', 'international studies', 'international affairs'],
        'international business': ['international business', 'business'], 'global studies': ['global studies', 'international studies'],
        'global affairs': ['global affairs', 'international affairs', 'international relations'],
        'area studies': ['area studies', 'regional studies', 'asian'], 'asian studies': ['asia'], 'east asian': ['east asia', 'asia'],
        'asia pacific': ['asia'], 'korean studies': ['korea'], 'japan studies': ['japan'],
        'social work': ['social work', 'social welfare'], 'social welfare': ['social work', 'social welfare'],
        'social science': ['social science'], 'social sciences': ['social science'],
        'public health': ['public health', 'health'], 'public policy': ['public policy', 'policy'],
        'public affairs': ['public affairs', 'public policy', 'public administration'],
        'public administration': ['public administration', 'public policy'], 'public governance': ['governance', 'public administration'],
        'public relations': ['public relations', 'communication'],
        'computer science': ['computer', 'computing', 'informatics'], 'computer engineering': ['computer engineering', 'computer', 'electr'],
        'information systems': ['information system'], 'information science': ['information science', 'information studies', 'library'],
        'information studies': ['information science', 'information studies', 'library'], 'data science': ['data science', 'data'],
        'artificial intelligence': ['artificial intelligence'], 'creative writing': ['creative writing', 'writing'],
        'art history': ['art history', 'history of art'], 'fine arts': ['fine art', 'visual art'], 'visual art': ['visual art', 'fine art'],
        'art studio': ['fine art', 'studio art', 'visual art'], 'graphic design': ['graphic', 'design'],
        'interaction design': ['interaction', 'design'], 'urban planning': ['urban', 'planning'], 'regional planning': ['urban', 'planning'],
        'urban studies': ['urban'], 'civil engineering': ['civil'], 'chemical engineering': ['chemical engineering', 'chemical'],
        'mechanical engineering': ['mechanical'], 'electrical engineering': ['electr'], 'industrial engineering': ['industrial'],
        'materials science': ['material'], 'operations research': ['operations research', 'industrial'],
        'criminal justice': ['crimin'], 'gender studies': ['gender'], 'liberal arts': ['liberal arts'],
        'physical education': ['physical education', 'sport', 'kinesiolog'], 'mental health': ['psycholog', 'mental health'],
        'business administration': ['business', 'management'], 'human geography': ['geograph'],
        'human development': ['human development', 'family'], 'performing arts': ['performing art', 'theat', 'drama'],
        'cultural heritage': ['heritage'],
        econ: ['econ'], economics: ['econ'], economic: ['econ'], economy: ['econ'], wirtschaftswissenschaft: ['econ'],
        business: ['business', 'management', 'commerce'], commerce: ['commerce', 'business'], management: ['management', 'business'],
        finance: ['financ'], financial: ['financ'], accounting: ['account'], marketing: ['marketing'],
        entrepreneurship: ['entrepreneur'], analytics: ['analytic', 'statistic'], consulting: ['management', 'business'],
        politics: ['politic'], political: ['politic'], government: ['government', 'governance', 'politic'],
        governance: ['government', 'governance', 'politic'], diplomacy: ['diplomac', 'international relations'],
        sociology: ['sociolog'], soziologie: ['sociolog'], anthropology: ['anthropolog'],
        psychology: ['psycholog'], psychological: ['psycholog'], neuroscience: ['neuro'], brain: ['neuro', 'brain'],
        cognitive: ['cognitiv'], history: ['histor'], philosophy: ['philosoph'], theology: ['theolog', 'divinity', 'religio'],
        religion: ['religio', 'theolog'], literature: ['literatur', 'literary'], literatures: ['literatur', 'literary'],
        literary: ['literatur', 'literary'], litterature: ['literatur', 'litterature'], lettres: ['letters', 'literatur'],
        letters: ['letters', 'literatur'], linguistics: ['linguistic'], philology: ['philolog', 'linguistic', 'literatur'],
        writing: ['writing'], english: ['english'], french: ['french'], german: ['german'], chinese: ['chinese'],
        japanese: ['japan'], japan: ['japan'], korean: ['korea'], russian: ['russian', 'slavic'], slavic: ['slavic', 'russian'],
        spanish: ['spanish', 'hispanic'], egyptology: ['egyptolog', 'archaeolog'], archaeology: ['archaeolog', 'archeolog'],
        heritage: ['heritage'], communication: ['communication'], communications: ['communication'],
        media: ['media'], medien: ['media'], medienwissenschaft: ['media'], journalism: ['journalism'],
        advertising: ['advertis'], film: ['film', 'cinema'], cinema: ['cinema', 'film'],
        television: ['television', 'film', 'broadcast'], radio: ['radio', 'broadcast'],
        theatre: ['theat', 'drama'], theater: ['theat', 'drama'], theatral: ['theat', 'drama'], drama: ['drama', 'theat'],
        performance: ['performance', 'performing', 'theat'], music: ['music'], vocal: ['vocal', 'music'],
        design: ['design'], architecture: ['architectur'], architectural: ['architectur'],
        planning: ['planning', 'urban'], urban: ['urban', 'planning'], construction: ['construction', 'civil'],
        building: ['building', 'architectur', 'construction'],
        electrical: ['electr'], electronic: ['electr'], electronics: ['electr'], ece: ['electr', 'computer engineering'],
        mechanical: ['mechanical'], civil: ['civil'], chemical: ['chemical'], materials: ['material'], material: ['material'],
        industrial: ['industrial'], biomolecular: ['chemical', 'biomolecular'], energy: ['energy'],
        computer: ['computer', 'computing'], computing: ['computer', 'computing'], computational: ['computational', 'computer', 'computing'],
        informatics: ['informati', 'computer'], information: ['informati'], ai: ['artificial intelligence'],
        ict: ['information', 'computer'], data: ['data'],
        mathematics: ['math'], mathematical: ['math'], mathematik: ['math'], math: ['math'], maths: ['math'],
        statistics: ['statistic'], statistical: ['statistic'], physics: ['physics'],
        astrophysics: ['astrophysic', 'astronom', 'physics'], astronomy: ['astronom', 'astrophysic'],
        chemistry: ['chemistry', 'chemical'], biochemistry: ['biochem'],
        biology: ['biolog'], biological: ['biolog'], bioscience: ['bioscience', 'biolog'], biosciences: ['bioscience', 'biolog'],
        molecular: ['molecular', 'biolog'], cell: ['cell', 'biolog'], biotechnology: ['biotech'], biomedical: ['biomedic'],
        geology: ['geolog', 'earth'], geologic: ['geolog', 'earth'], geoscience: ['geoscience', 'geolog', 'earth'],
        geosciences: ['geoscience', 'geolog', 'earth'], earth: ['earth', 'geo'], geography: ['geograph'],
        environmental: ['environment'], environment: ['environment'], atmospheric: ['atmospher'],
        oceanic: ['ocean', 'marine'], oceanography: ['ocean', 'marine'], ocean: ['ocean', 'marine'], marine: ['marine', 'ocean'],
        food: ['food'], nutrition: ['nutrition', 'food'], agricultural: ['agricultur'], agriculture: ['agricultur'],
        kinesiology: ['kinesiolog', 'sport'], sport: ['sport'], sports: ['sport'], health: ['health'],
        education: ['education', 'teacher'], educational: ['education', 'teacher'], law: ['law'], legal: ['law', 'legal'],
        criminology: ['crimin'], gender: ['gender'], labor: ['labor', 'labour'], labour: ['labor', 'labour'],
        family: ['family'], welfare: ['welfare', 'social work'], development: ['development'], humanities: ['humanit'],
    };
    // Dropped words: they say nothing about the field.
    const EN_STOP = new Set(('and of the in for to a an as with on at und et de des du la le department dept faculty ' +
        'school college institute program programme track concentration module major minor bachelor bachelors ' +
        'ba bs bsc msc ma licence undeclared general modern ancient world second foreign').split(' '));
    // Used only when the name has no other word ('Engineering', 'Arts and Culture').
    const EN_GENERIC = new Set(('science sciences studies study engineering technology arts art international global ' +
        'public applied human social culture cultural cultures language languages society societies systems system ' +
        'natural integrated interdisciplinary').split(' '));

    function enNeedles(raw) {
        const words = searchNorm(raw).split(/[^a-z0-9]+/).filter((w) => w && !EN_STOP.has(w));
        const keys = [];
        for (let i = 0; i < words.length; i++) {
            const two = words[i] + ' ' + words[i + 1];
            if (i + 1 < words.length && EN_FIELD_TERMS[two]) { keys.push({ k: two, generic: false }); i++; continue; }
            keys.push({ k: words[i], generic: EN_GENERIC.has(words[i]) });
        }
        const specific = keys.filter((x) => !x.generic);
        const use = specific.length ? specific : keys;
        const out = [];
        for (const { k } of use) for (const n of (EN_FIELD_TERMS[k] || [k])) out.push(n);
        return out;
    }

    const uniq = (a) => a.filter((x, i) => x && a.indexOf(x) === i);

    // -> { needles: string[], translated: boolean }. needles are normalized.
    // translated: the search uses words other than what was typed (shown under the box).
    function keywordNeedles(q) {
        const raw = String(q || '').trim();
        if (!raw) return { needles: [], translated: false };
        if (HANGUL.test(raw)) {
            const parts = raw.split(/[\s,/·]+/).filter(Boolean);
            const needles = uniq([].concat(...parts.map((p) => (HANGUL.test(p) ? koLookup(p) : enNeedles(p)))));
            return { needles, translated: needles.length > 0 };
        }
        const typed = searchNorm(raw);
        if (!/[^a-z0-9]/.test(typed)) {
            // One word: the old behaviour, plus its known spellings in the data.
            const needles = uniq([typed].concat(EN_FIELD_TERMS[typed] || []));
            return { needles, translated: needles.length > 1 || needles[0] !== typed };
        }
        const needles = uniq([typed].concat(enNeedles(raw)));
        return { needles, translated: needles.length > 1 };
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
