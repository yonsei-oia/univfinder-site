// English / Korean switch for the page's own words (menus, labels, help text).
// Shared by the browser (global I18nLib) and Node tests (module.exports).
//
// The English sentence is its own key: t('ko', 'Clear all') looks it up in KO
// below; t('en', ...) returns it as written. A sentence with no Korean falls
// back to English, so a missing translation never breaks the page (the tests
// catch it instead). School data from Notion is never translated: admins enter
// it in English only.
//
// Wording rules for the Korean (oia CLAUDE.md §3.2): GPA, TOEFL, ECTS, OIA, UIC,
// ESP/VSP stay in English; Nomination is written 노미네이션; the host university
// is 파견교.
(function (global) {
    'use strict';

    const STORAGE_KEY = 'univfinderLang';
    const LANGS = ['en', 'ko'];

    function normalizeLang(v) {
        return v === 'ko' ? 'ko' : 'en';
    }

    function initialLang(storage) {
        try { return normalizeLang(storage && storage.getItem(STORAGE_KEY)); }
        catch (e) { return 'en'; }
    }

    function fill(text, vars) {
        if (!vars) return text;
        return text.replace(/\{(\w+)\}/g, (all, name) =>
            (vars[name] === undefined || vars[name] === null) ? all : String(vars[name]));
    }

    function placeholders(text) {
        const names = new Set();
        String(text).replace(/\{(\w+)\}/g, (all, name) => { names.add(name); return all; });
        return [...names].sort();
    }

    // Words a lib builds around a term name ("Not offered for Fall 2027").
    // Tried only when the exact sentence has no Korean.
    const KO_PATTERNS = [
        [/^Not offered for (.+)$/, '$1 모집 없음'],
        [/^(\d{4}[FS]) Info-Session$/, '$1 설명회'],
    ];

    function makeT(dict, patterns) {
        return function t(lang, text, vars) {
            let s = text;
            if (lang === 'ko') {
                if (Object.prototype.hasOwnProperty.call(dict, text)) s = dict[text];
                else {
                    const hit = (patterns || []).find(([re]) => re.test(text));
                    if (hit) s = text.replace(hit[0], hit[1]);
                }
            }
            return fill(s, vars);
        };
    }

    // Fixed values the page shows in menus and badges that reach t() through a
    // variable (data values, lib labels, Update History words). The "unused
    // entry" test cannot see those calls, so it accepts the keys listed here.
    const DATA_VALUE_KEYS = [
        // continent, language, student type, academic system (school data values)
        'Americas', 'Asia/Oceania', 'Europe', 'Other',
        'English', 'Non-English', 'Chinese', 'Japanese', 'French', 'Spanish', 'Russian', 'German',
        'Undergraduate', 'Graduate', 'Semester', 'Quarter', 'Trimester',
        // lib/term.js semesterOptions labels and chips
        'Spring — one semester', 'Spring — full year (Spring → next Fall)',
        'Fall — one semester', 'Fall — full year (Fall → Spring)',
        'Spring · 1 sem', 'Spring · 1 yr', 'Fall · 1 sem', 'Fall · 1 yr',
        // lib/requirements.js
        'Open to all majors', 'Some fields restricted', 'Specific majors only', 'Being confirmed',
        'Revised TOEFL scores are 1.0–6.0 in 0.5 steps.', 'No minimum',
        'Overall', 'Reading', 'Listening', 'Speaking', 'Writing',
        // card keyword tags
        'Listed as available', 'Mentioned in admission notes',
        'Open to all majors; field not listed', 'Mentioned in restrictions; check details',
        // lib/offerings.js slots badges
        'Quota being confirmed', 'Fall round only', 'Spring round only', 'Not recruiting this term',
        // card labels, header links, seasonal type
        'Scholarship', 'New', 'Updated',
        'OIA Program Info', 'Application Guide', 'Short-term Testimonial',
        'Visiting (VSP) — tuition applies', 'Exchange (ESP) — no tuition',
        // lib/seasonal.js seasonalRoundLabel (recruitment round badge and filter)
        'Round 1', 'Round 2',
        // Update History (UF-PURE FIELD_LABELS / VALUE_LABELS / valueFmt)
        'Quota', 'Quota unit', 'Recruiting status', 'Open to Undergraduate', 'Open to Graduate',
        'GPA Required', 'TOEFL iBT', 'TOEFL subscores', 'Language level', 'Language requirement',
        'Fall (1 semester)', 'Fall (full year)', 'Spring (1 semester)', 'Spring (full year)',
        'Available areas', 'Restricted areas',
        'Fall nomination deadline', 'Fall application deadline',
        'Spring nomination deadline', 'Spring application deadline',
        'Revised TOEFL overall', 'Revised TOEFL reading', 'Revised TOEFL listening',
        'Revised TOEFL speaking', 'Revised TOEFL writing', 'Majors', 'Majors note',
        'Recruiting', 'Not offered this term', 'Other round only',
        'Available', 'Not available', 'Yes', 'No', 'Added to the program',
    ];

    const KO = {
        // ---- data values and lib labels (DATA_VALUE_KEYS) ----
        'Americas': '미주',
        'Asia/Oceania': '아시아·오세아니아',
        'Europe': '유럽',
        'Other': '기타',
        'English': '영어',
        'Non-English': '비영어',
        'Chinese': '중국어',
        'Japanese': '일본어',
        'French': '프랑스어',
        'Spanish': '스페인어',
        'Russian': '러시아어',
        'German': '독일어',
        'Undergraduate': '학부생',
        'Graduate': '대학원생',
        'Semester': '2학기제(Semester)',
        'Quarter': '쿼터제(Quarter)',
        'Trimester': '3학기제(Trimester)',
        'Spring — one semester': '봄학기 — 1학기',
        'Spring — full year (Spring → next Fall)': '봄학기 — 1년 (봄 → 다음 가을)',
        'Fall — one semester': '가을학기 — 1학기',
        'Fall — full year (Fall → Spring)': '가을학기 — 1년 (가을 → 봄)',
        'Spring · 1 sem': '봄 · 1학기',
        'Spring · 1 yr': '봄 · 1년',
        'Fall · 1 sem': '가을 · 1학기',
        'Fall · 1 yr': '가을 · 1년',
        'Open to all majors': '전 전공 지원 가능',
        'Some fields restricted': '일부 분야 제한',
        'Specific majors only': '특정 전공만 가능',
        'Being confirmed': '확인 중',
        'Revised TOEFL scores are 1.0–6.0 in 0.5 steps.': '개정 TOEFL 점수는 1.0–6.0 사이, 0.5 단위로 입력하세요.',
        'No minimum': '최저 점수 없음',
        'Overall': '총점',
        'Reading': 'Reading',
        'Listening': 'Listening',
        'Speaking': 'Speaking',
        'Writing': 'Writing',
        'Listed as available': '가능 분야에 있음',
        'Mentioned in admission notes': '입학 안내에 언급',
        'Open to all majors; field not listed': '전 전공 개방, 분야 목록 없음',
        'Mentioned in restrictions; check details': '제한 내용에 언급, 상세 확인',
        'Quota being confirmed': '모집 인원 확인 중',
        'Fall round only': '가을 모집만',
        'Spring round only': '봄 모집만',
        'Not recruiting this term': '이번 학기 모집 없음',
        'Scholarship': '장학금',
        'New': '신규',
        'Updated': '업데이트',
        'Updated {date}': '업데이트 {date}',
        'Updated since {date}': '{date} 이후 업데이트',
        'Term': '학기',
        '{term} (current)': '{term} (현재)',
        '{term} (archived)': '{term} (보관)',
        'Season': '계절학기',
        'OIA Program Info': '국제처 안내책자',
        'Application Guide': '지원 가이드',
        'Short-term Testimonial': '단기파견 경험보고서',
        'Visiting (VSP) — tuition applies': '방문학생(VSP) — 파견대학 등록금 있음',
        'Exchange (ESP) — no tuition': '교환학생(ESP) — 파견대학 등록금 없음',
        'Round 1': '1차',
        'Round 2': '2차',
        'Quota': '모집 인원',
        'Quota unit': '모집 인원 단위',
        'Recruiting status': '모집 상태',
        'Open to Undergraduate': '학부생 지원가능',
        'Open to Graduate': '대학원생 지원가능',
        'GPA Required': '최저 GPA',
        'TOEFL iBT': 'TOEFL iBT',
        'TOEFL subscores': 'TOEFL 영역별 점수',
        'Language level': '어학 수준',
        'Language requirement': '어학 요건',
        'Fall (1 semester)': '가을 (1학기)',
        'Fall (full year)': '가을 (1년)',
        'Spring (1 semester)': '봄 (1학기)',
        'Spring (full year)': '봄 (1년)',
        'Available areas': '수강 가능 분야',
        'Restricted areas': '제한 분야',
        'Fall nomination deadline': '가을 노미네이션 마감',
        'Fall application deadline': '가을 지원 마감',
        'Spring nomination deadline': '봄 노미네이션 마감',
        'Spring application deadline': '봄 지원 마감',
        'Revised TOEFL overall': '개정 TOEFL 총점',
        'Revised TOEFL reading': '개정 TOEFL Reading',
        'Revised TOEFL listening': '개정 TOEFL Listening',
        'Revised TOEFL speaking': '개정 TOEFL Speaking',
        'Revised TOEFL writing': '개정 TOEFL Writing',
        'Majors': '전공',
        'Majors note': '전공 참고',
        'Recruiting': '모집 중',
        'Not offered this term': '이번 학기 모집 없음',
        'Other round only': '다른 학기 모집만',
        'Available': '가능',
        'Not available': '불가능',
        'Yes': '예',
        'No': '아니요',
        'Added to the program': '추가됨',

        // ---- filters, chips, result bar ----
        'Clear all': '모두 지우기',
        'Student: {value}': '학생: {value}',
        'Language: {value}': '언어: {value}',
        'Term: {value}': '학기: {value}',
        'Continent: {value}': '대륙: {value}',
        'Country: {value}': '국가: {value}',
        'University: {value}': '대학: {value}',
        'Search: "{value}"': '검색: "{value}"',
        'Revised TOEFL {section} ≥ {value}': '개정 TOEFL {section} ≥ {value}',
        'Majors: {value}': '전공: {value}',
        'none selected': '선택 없음',
        'Field keyword: "{value}"': '분야 검색어: "{value}"',
        'Level: {value}': '과정: {value}',
        'UIC Exclusive only': 'UIC 단독교환만',
        'UIC excluded': 'UIC 단독교환 제외',
        'Scholarship available': '장학금 있음',
        'Updated only': '업데이트만 보기',
        'GPA must be between 0.0 and 4.3.': 'GPA는 0.0–4.3 사이로 입력하세요.',
        'TOEFL iBT must be between 0 and 120.': 'TOEFL iBT는 0–120 사이로 입력하세요.',
        'Loading data…': '데이터를 불러오는 중…',
        'Failed to load data.': '데이터를 불러오지 못했습니다.',
        'Try again': '다시 시도',
        'Skip to content': '본문으로 건너뛰기',
        'Home': '처음으로',
        'Seasonal Program Host Universities': '계절학기 해외파견 배정가능 대학',
        'Summer/Winter Finder': '계절학기 파인더',
        'Related links': '관련 링크',
        'OIA Official Website': '국제처 공식 홈페이지',
        'Archived: {term} round (selection closed). For the current round, go to': '보관본: {term} 모집(선발 종료). 현재 모집은 여기로 가세요:',
        'Archived: {term} programs (applications closed). For the current season, go to': '보관본: {term} 프로그램(모집 종료). 현재 계절학기는 여기로 가세요:',
        'Applications for {term} are closed. This page shows the information as it stood at closing.': '{term} 선발은 마감되었습니다. 이 화면은 마감 시점의 정보입니다.',
        'Preview: {term} data is still being confirmed.': '미리보기: {term} 정보는 아직 확인 중입니다.',
        'Seasonal Programs': '계절학기 프로그램',
        'Exchange University Finder': '교환학생 파견대학 찾기',
        'Visitor count': '방문자 수',
        'TODAY': '오늘',
        'TOTAL': '누적',
        'Seasonal Program': '계절학기 프로그램',
        'Host Universities for Outbound Exchange': '해외파견 프로그램 배정 가능 대학',
        'Seasonal Program Finder': '계절학기 프로그램 찾기',
        'List of Host Universities for Yonsei Outbound Exchange Program': '연세대학교 교환학생 파견대학 목록',
        'Short-term Summer and Winter programs at Yonsei OIA partner universities, separate from the regular semester exchange. Search by university or program name, and open a program for fees, scholarship, and eligibility details.':
            '연세대학교 국제처 파트너 대학의 하계·동계 단기 프로그램입니다. 정규학기 교환학생과는 별도로 운영됩니다. 대학명이나 프로그램명으로 검색하고, 비용·장학금·지원 자격을 확인하세요.',
        'Partner universities open to applicants in the exchange programs run by the Office of International Affairs, Yonsei University. Narrow the list by continent, language, GPA and language scores, and star the schools you want to compare.':
            '연세대학교 국제처 해외파견 프로그램에서 지원 가능한 파트너 대학 명단입니다. 대륙·언어·학점·어학 요건으로 좁혀 검색하고, 관심 학교는 즐겨찾기에 담아 비교해 보세요.',
        'Programs': '프로그램',
        'Countries': '국가',
        'Total': '전체',
        'TBA': '미정',
        '{n} person': '{n}명',
        // The organiser filled into {org}; UIC stays as is.
        'OIA': '국제처',
        'Yonsei OIA': '연세대학교 국제처',
        '{n} slot': '{n}자리',
        'New here?': '처음 오셨나요?',
        'Set your Student Type, Language, and GPA below to narrow the list quickly. Star ☆ the schools you want to keep.':
            '아래에서 학생 구분, 언어, GPA를 먼저 고르면 목록이 빠르게 좁혀집니다. 관심 있는 학교는 ☆로 즐겨찾기에 담아 두세요.',
        'Dismiss tip': '안내 닫기',
        'Open filters': '필터 열기',
        'Filters': '필터',
        'Close filters': '필터 닫기',
        'Student Type': '학생 구분',
        'Language Region (Select One)': '수업 언어 (택일)',
        'Exchange Term & Length (select one)': '파견 학기·기간 (택일)',
        'Continent & Country': '대륙·국가',
        'Continent': '대륙',
        'All Continents': '전체 대륙',
        'Country': '국가',
        'All Countries': '전체 국가',
        'Search University': '대학 검색',
        'All Universities': '전체 대학',
        'Type university or country to search…': '대학명 또는 국가명(영문)으로 검색…',
        'Search university by name or country': '대학명 또는 국가명으로 대학 검색',
        'My Qualifications': '내 지원 자격',
        'GPA (4.3 scale)': 'GPA (4.3 만점)',
        'e.g., {x}': '예: {x}',
        'TOEFL score scale': 'TOEFL 점수 체계',
        'Previous TOEFL (0–120)': '기존 TOEFL (0–120)',
        'Revised TOEFL (1.0–6.0)': '개정 TOEFL (1.0–6.0)',
        '{section} (optional)': '{section} (선택)',
        'Language': '언어',
        'Select Language': '언어 선택',
        '{language} Level': '{language} 과정',
        'Select Level': '과정 선택',
        'Field of Study': '전공 분야',
        'Field keyword': '분야 검색어',
        'UIC Exclusive Programs Only': 'UIC 단독교환만',
        'Exclude UIC Exclusive Programs': 'UIC 단독교환 제외',
        'Scholarship Available Only': '장학금 있는 학교만',
        'Updated Universities Only': '업데이트된 학교만',
        'Clear All Filters': '필터 모두 지우기',
        'Showing Favorites': '즐겨찾기만 보는 중',
        'Show Favorites Only': '즐겨찾기만 보기',
        'Showing Recruiting Only': '모집 중인 학교만 보는 중',
        'Hide Not Recruiting': '미선발 학교 숨기기',
        'Clear All Favorites': '즐겨찾기 모두 지우기',
        'Update History': '업데이트 기록',
        'Active filters': '적용된 필터',
        'Remove {label} filter': '{label} 필터 해제',
        'Searching for: {terms}': '영문으로 검색: {terms}',
        'No English field name found for this word. Try an English term (e.g., law, business).':
            '이 단어에 맞는 영문 분야명을 찾지 못했습니다. 영어로 검색해 보세요 (예: law, business).',
        'Schools listing the field come first. "Mentioned in restrictions" means the field may be closed or limited; open the school to check.':
            '해당 분야를 가능 분야로 밝힌 학교가 먼저 나옵니다. "제한 내용에 언급"은 그 분야가 닫혀 있거나 일부 제한될 수 있다는 뜻이니, 학교를 열어 확인하세요.',
        'Hide the {n} schools open to all majors that do not list this field': '분야 목록이 없는 전 전공 개방 학교 {n}곳 숨기기',
        'Also show {n} schools open to all majors that do not list this field': '분야 목록이 없는 전 전공 개방 학교 {n}곳도 보기',
        'Search results are for reference only': '검색 결과는 참고용입니다',
        'Field search is a convenience tool that matches your keyword against the text we have. OIA does not determine individual students\' eligibility or recommend universities.':
            '분야 검색은 안내된 문구에서 검색어를 찾아 주는 편의 기능이며, 국제처는 개별 학생의 지원 가능 여부를 판정하거나 학교를 추천하지 않습니다.',
        'Host university policies may change at any time.': '파견교의 지침은 언제든 바뀔 수 있습니다.',
        "Researching your preferred universities is solely the applicant's responsibility.":
            '희망 파견교에 관한 정보 확인은 전적으로 지원자 본인의 책임입니다.',
        'Sort universities': '대학 정렬',
        'Quota (High to Low)': '모집 인원 많은 순',
        'Quota (Low to High)': '모집 인원 적은 순',
        'University Name (A-Z)': '대학명 (A-Z)',
        'University Name (Z-A)': '대학명 (Z-A)',
        'TOEFL (Low to High)': 'TOEFL 낮은 순',
        'TOEFL (High to Low)': 'TOEFL 높은 순',
        'GPA (Low to High)': 'GPA 낮은 순',
        'GPA (High to Low)': 'GPA 높은 순',
        'Preparing…': '준비 중…',
        'Download PDF': 'PDF 다운로드',
        'Download Excel': '엑셀 다운로드',
        'No universities match your criteria. Try adjusting your filters.': '조건에 맞는 대학이 없습니다. 필터를 조정해 보세요.',
        'Scroll to top': '맨 위로',

        // ---- cards ----
        'Remove {name} from favorites': '{name} 즐겨찾기 해제',
        'Add {name} to favorites': '{name} 즐겨찾기 추가',
        'Favorite': '즐겨찾기',
        'Language Requirement': '어학 요건',
        'Not specified': '명시 안 됨',
        'GPA Required (4.3)': '최저 GPA (4.3 만점)',
        'Semester Options': '파견 가능 학기',
        'Fall 1-sem': '가을 1학기',
        'Fall 1-yr': '가을 1년',
        'Spring 1-sem': '봄 1학기',
        'Spring 1-yr': '봄 1년',
        'N/A': '해당 없음',
        'Academic System': '학사 제도',
        'View Details': '자세히 보기',
        'Website': '웹사이트',
        'The seasonal program list is being prepared. Please check back soon.': '계절학기 프로그램 목록을 준비하고 있습니다. 잠시 후 다시 확인해 주세요.',
        'Search University or Program': '대학 또는 프로그램 검색',
        'Type university or program name…': '대학명 또는 프로그램명(영문)으로 검색…',
        'Search seasonal programs by university or program name': '대학명 또는 프로그램명으로 계절학기 프로그램 검색',
        'Program Type': '프로그램 유형',
        'Recruitment Round': '모집 구분',
        'No programs match your search. Try a different keyword.': '검색 결과가 없습니다. 다른 검색어로 찾아보세요.',
        'Application Deadline': '지원 마감',

        // ---- detail modal ----
        'Fall': '가을',
        'Spring': '봄',
        '1 sem': '1학기',
        '1 yr': '1년',
        'Eligibility': '지원 자격',
        'About': '학교 소개',
        'Media': '미디어',
        'Apply': '지원 절차',
        'Back to Update History': '업데이트 기록으로 돌아가기',
        'Close': '닫기',
        'Slots': '모집 현황',
        'Exchange terms': '파견 학기',
        'Not offered': '모집 없음',
        'System': '학사 제도',
        'Previous university (← key)': '이전 대학 (← 키)',
        'Prev': '이전',
        'Next university (→ key)': '다음 대학 (→ 키)',
        'Next': '다음',
        'Visit Website': '웹사이트 방문',
        'Program': '프로그램',
        'Program Dates': '프로그램 기간',
        'Notice': '공지',
        'From OIA': '국제처 안내',
        'Cost': '비용',
        'Fees & scholarship': '비용·장학금',
        'Program fees': '프로그램 비용',
        'Requirements': '요건',
        'Language of instruction': '수업 언어',
        'Study areas': '수강 분야',
        'Admission notes': '입학 안내',
        'Open areas': '수강 가능 분야',
        'Restricted': '제한',
        'Restrictions': '제한 사항',
        'Notes': '참고',
        'Living': '생활',
        'Housing & calendar': '기숙사·학사일정',
        'Housing guaranteed:': '기숙사 보장:',
        'Location': '위치',
        'Campus map': '캠퍼스 지도',
        'Map of {name}': '{name} 지도',
        'After your program': '프로그램 이후',
        'Transcript': '성적증명서',
        'Reference': '참고 자료',
        'Factsheet': '팩트시트',
        'Detailed program information (PDF)': '프로그램 상세 정보 (PDF)',
        'Open': '열기',
        'Revised TOEFL requirement: being confirmed': '개정 TOEFL 기준: 확인 중',
        'Revised TOEFL (1.0–6.0):': '개정 TOEFL (1.0–6.0):',
        'OIA minimum required even if not listed': '국제처 최소 지원자격 요건',
        'Humanities · Social Sciences': '인문·사회계열',
        'Sciences · Engineering · Arts · Sports · Medical': '자연·공학·예체능·의학계열',
        'Open to': '지원 대상',
        'Academic': '학업 요건',
        'Grade & language requirements': '성적·어학 요건',
        'Source': '출처',
        'Language — choose ONE track (you do not need both)': '어학 — 트랙 하나만 선택',
        'English track': '영어 트랙',
        '{language} track': '{language} 트랙',
        'Apply in one language only — meet the requirement for the track you choose, not both.': '한 언어로만 지원합니다. 고른 언어트랙의 요건만 충족하면 됩니다.',
        'See factsheet': '팩트시트 참고',
        'Academic requirements': '학업 요건',
        'Where you can study': '수강 가능 분야',
        'Faculty-level restrictions': '단과대학 단위 제한',
        'After your exchange': '파견 이후',
        'Detailed university information (PDF)': '대학 상세 정보 (PDF)',
        'More information': '추가 정보',
        'Overview': '개요',
        'About the university': '대학 소개',
        'About {name}': '{name} 소개',
        'Campus & Location': '캠퍼스·위치',
        'Why this university': '이 대학을 추천하는 이유',
        'Living & logistics': '생활·준비',
        'Housing and the academic year': '기숙사와 학사일정',
        'Accommodation': '숙소',
        'Housing information': '기숙사 정보',
        'On-campus housing guaranteed?': '교내 기숙사 보장 여부',
        'Academic calendar': '학사일정',
        'From past exchange students': '선배들의 이야기',
        'Tips & experiences': '팁과 경험',
        'Resources': '자료',
        'Useful Links': '유용한 링크',
        'No videos, photos, or social channels have been added for this university yet.': '이 대학의 영상·사진·SNS는 아직 등록되지 않았습니다.',
        'Videos': '영상',
        'Watch the campus and program': '캠퍼스와 프로그램 영상',
        'Watch': '보기',
        'Photos': '사진',
        'Gallery': '갤러리',
        '{name} photo {n}': '{name} 사진 {n}',
        'Social': 'SNS',
        'Follow the university': '대학 SNS',

        // ---- apply tab ----
        'online': '온라인',
        'Spring intake: the November before departure': '봄학기 파견: 출국 전 11월',
        'Fall intake: the May before departure': '가을학기 파견: 출국 전 5월',
        'Review the OIA and UIC exchange program general information': '국제처·UIC 해외파견 프로그램 공통 안내 확인',
        'You may also be invited to a UIC-exclusive exchange mingling event held at the beginning of the semester.': '학기 초에 열리는 UIC 단독교환 교류 행사에 초대될 수 있습니다.',
        'You': '학생',
        'UIC submits your nomination to the host university': 'UIC가 파견교에 노미네이션 제출',
        'Host': '파견교',
        'Host university confirms the nomination': '파견교가 노미네이션 확인',
        'Host university and UIC send application instructions by email': '파견교와 UIC가 지원 방법을 이메일로 안내',
        'You submit your application and required documents to the host': '파견교에 지원서와 필요 서류 제출',
        'Check the OIA online pre-departure orientation materials which also apply to UIC-exclusive exchange students in most cases.': '국제처 온라인 출국 전 오리엔테이션 자료 확인 (대부분 UIC 단독교환학생에게도 적용)',
        'Receive the Letter of Acceptance from the host': '파견교에서 입학허가서(LoA) 수령',
        'Apply for your visa': '비자 신청',
        'Prepare for departure': '출국 준비',
        'Review the OIA exchange program general information': '국제처 해외파견 프로그램 공통 안내 확인',
        'OIA submits your nomination to the host university': '국제처가 파견교에 노미네이션 제출',
        'Host university and OIA send application instructions by email': '파견교와 국제처가 지원 방법을 이메일로 안내',
        'Attend the OIA online pre-departure orientation': '국제처 온라인 출국 전 오리엔테이션 참석',
        'Key deadlines': '주요 마감일',
        'Nomination comes first, then application': '노미네이션이 먼저, 지원은 그다음',
        'Step 1': '1단계',
        '{org} nominates you': '{org}가 노미네이션 진행',
        'Nomination deadline': '노미네이션 마감',
        '{org} submits your nomination to the host university. You cannot do this step yourself.': '{org}가 파견교에 노미네이션을 제출합니다. 학생이 직접 할 수 없는 단계입니다.',
        'Step 2': '2단계',
        'You apply to the host': '학생이 파견교에 지원',
        'Application deadline': '지원 마감',
        'Only after nomination is confirmed and you receive application instructions.': '노미네이션이 확정되고 지원 안내를 받은 뒤에 지원합니다.',
        'Meeting the application deadline alone does not secure your place. You must first be nominated by {org} during the nomination period — students cannot complete the nomination step themselves.':
            '지원 마감만 지킨다고 자리가 확보되지는 않습니다. 먼저 노미네이션 기간에 {org}의 노미네이션을 받아야 하며, 이 단계는 학생이 직접 할 수 없습니다.',
        'Placement does not guarantee final admission': '배정이 최종 입학을 보장하지는 않습니다',
        "Even if you are nominated by Yonsei, the host university reserves the right to reject students who do not meet its requirements. Cancellation due to unfulfilled requirements is solely the student's responsibility.":
            '연세대학교의 노미네이션을 받았더라도, 파견교는 요건을 충족하지 못한 학생을 불합격시킬 수 있습니다. 요건 미충족으로 인한 파견 취소의 책임은 학생 본인에게 있습니다.',
        'Process & details': '절차와 세부 안내',
        'Understand the full path': '전체 과정 한눈에 보기',
        'Steps to final admission': '최종 입학까지의 단계',
        'Who acts:': '진행 주체:',
        'your action': '직접 할 일',
        'handled for you': '대신 진행',
        'What is nomination?': '노미네이션이란?',
        'Nomination is the process where {org} officially recommends students to the host university during the designated nomination period. Students cannot complete this step themselves.':
            '노미네이션은 정해진 기간에 {org}가 파견교에 학생을 공식 추천하는 절차입니다. 학생이 직접 할 수 없습니다.',
        'Once the host university confirms the nomination, both {org} and the host will send you application instructions individually. Please submit your documents according to those instructions.':
            '파견교가 노미네이션을 확인하면 {org}와 파견교가 각각 지원 방법을 안내합니다. 안내에 따라 서류를 제출하세요.',
        'If you do not receive an email from {org} by the nomination deadline, please check your spam folder and contact us.':
            '노미네이션 마감일까지 {org}의 이메일을 받지 못했다면 스팸함을 확인한 뒤 문의해 주세요.',
        'How admission decisions work': '합격 결정은 어떻게 이루어지나요',
        'Final admission decisions are made by the host university. The timing may vary by university, and even among students at the same university.':
            '최종 합격은 파견교가 결정합니다. 발표 시기는 대학마다, 같은 대학 안에서도 학생마다 다를 수 있습니다.',
        'Even if you submit your application early, you may receive your admission decision later than students at other universities. Please check your email regularly after applying to stay informed before departure.':
            '일찍 지원해도 다른 대학 학생보다 결과를 늦게 받을 수 있습니다. 지원 후에는 출국 전까지 이메일을 꾸준히 확인하세요.',
        'While you wait': '기다리는 동안',
        'Before you receive application instructions': '지원 안내를 받기 전에',
        'Familiarize yourself with your host country and university — available departments, course offerings, and housing procedures.':
            '파견 국가와 대학을 미리 알아 두세요. 수강 가능한 학과, 개설 과목, 숙소 신청 절차 등을 확인하면 좋습니다.',
        'Host university website': '파견교 웹사이트',
        'UIC Website — Experience Reports': 'UIC 웹사이트 — 경험보고서',
        'Yonsei Portal — Experience Reports': '연세포털 — 경험보고서',
        'Academic Information System → International Student Exchange': '학사정보시스템 → 국제학생교류',
        '{school}: {term} exchange slots are being confirmed': '{school}: {term} 모집 인원 확인 중',
        '{school} does not offer a {term} exchange intake': '{school}은(는) {term}에 교환학생을 모집하지 않습니다',
        '{school} is not currently accepting exchange applications for {term}': '{school}은(는) 현재 {term} 교환학생 지원을 받지 않습니다',
        "OIA is confirming this university's {term} intake with the partner. Its program information remains available in the other tabs. Check this page again before the application period.":
            '국제처가 파트너 대학과 {term} 모집을 확인하고 있습니다. 학교 정보는 다른 탭에서 계속 볼 수 있습니다. 지원 기간 전에 이 페이지를 다시 확인하세요.',
        'This university recruits exchange students only in the other semester, not {term}. Its program information remains available in the other tabs.':
            '이 대학은 {term}이 아닌 다른 학기에만 교환학생을 모집합니다. 학교 정보는 다른 탭에서 계속 볼 수 있습니다.',
        "This university has no exchange slots in the current term. Its program information remains available in the other tabs. Recruitment availability can change each term — check this dashboard again, or see the factsheet for the university's typical intake pattern.":
            '이 대학은 이번 학기에 교환학생 자리가 없습니다. 학교 정보는 다른 탭에서 계속 볼 수 있습니다. 모집 여부는 학기마다 달라질 수 있으니 이 페이지를 다시 확인하거나, Factsheet에서 평소 모집 학기를 확인하세요.',
        'Learn more': '더 알아보기',
        'About this university': '이 대학 소개',

        // ---- update history ----
        'No update history available.': '업데이트 기록이 없습니다.',
        'Date': '날짜',
        'University': '대학',
        'Description': '내용',
        'Open {name} details': '{name} 상세 보기',
    };

    const I18nLib = {
        STORAGE_KEY, LANGS, normalizeLang, initialLang, placeholders, makeT,
        DATA_VALUE_KEYS, KO, KO_PATTERNS, t: makeT(KO, KO_PATTERNS),
    };

    if (typeof module !== 'undefined' && module.exports) module.exports = I18nLib;
    global.I18nLib = I18nLib;
})(typeof window !== 'undefined' ? window : globalThis);
