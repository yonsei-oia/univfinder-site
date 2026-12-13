// Pure, dependency-free term logic shared by the browser (global TermLib) and
// Node tests (module.exports). All term-dependent display derives from the
// site's single SEMESTER_CODE constant.
(function (global) {
    'use strict';

    // '27S' -> { year: 2027, season: 'spring' }; '27F' -> { year: 2027, season: 'fall' }
    function parseSemester(code) {
        const s = String(code).trim();
        const year = 2000 + parseInt(s.substring(0, 2), 10);
        const season = s.toUpperCase().endsWith('S') ? 'spring' : 'fall';
        return { year, season };
    }

    // The calendar year an active term's deadlines fall in.
    // Spring [Y] intake recruits during [Y-1]; Fall [Y] intake recruits during [Y].
    function deadlineYear(code) {
        const { year, season } = parseSemester(code);
        return season === 'spring' ? year - 1 : year;
    }

    // Step 6 pre-departure orientation date. Spring -> the November before
    // departure; Fall -> the May of the departure year. Online, rule-derived.
    function orientationLabel(code) {
        const { year, season } = parseSemester(code);
        return season === 'spring' ? `November ${year - 1}` : `May ${year}`;
    }

    // Which university object fields hold the ACTIVE term's deadlines.
    function activeDeadlineFields(code) {
        const { season } = parseSemester(code);
        return season === 'spring'
            ? { nom: 'springNominationDeadline', app: 'springApplicationDeadline' }
            : { nom: 'fallNominationDeadline', app: 'fallApplicationDeadline' };
    }

    const _MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
                     'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    // '10/31' + 2026 -> 'Oct 31, 2026'. Returns '' for empty / non-MM/DD / out-of-range.
    function formatDeadline(mmdd, year) {
        if (!mmdd) return '';
        const m = String(mmdd).trim().match(/^(\d{1,2})\/(\d{1,2})$/);
        if (!m) return '';
        const mo = parseInt(m[1], 10), da = parseInt(m[2], 10);
        if (mo < 1 || mo > 12 || da < 1 || da > 31) return '';
        return `${_MONTHS[mo - 1]} ${da}, ${year}`;
    }

    // Does the school offer an intake in the active term? Reads that season's
    // two option flags (booleans on u). Both false (incl. 'N' or blank) -> no.
    function offersTerm(u, code) {
        return parseSemester(code).season === 'spring'
            ? !!(u.springOneSemester || u.springCalendarYear)
            : !!(u.fallOneSemester || u.fallCalendarYear);
    }

    // Recruiting this term = offers the term AND (per-term table) round_status is
    // 'open' -- quota may still be blank -- or (27S legacy, no roundStatus) has
    // slots. quota is normally a parsed number (0 = no slots); tolerate strings.
    function isRecruiting(u, code) {
        if (u.roundStatus) return u.roundStatus === 'open' && offersTerm(u, code);
        const q = typeof u.quota === 'number' ? u.quota : parseFloat(u.quota);
        return offersTerm(u, code) && !isNaN(q) && q > 0;
    }

    // A definite "no" for this term. 'tbd' is not closed: unknown is not
    // unavailable, so a school being confirmed is neither dimmed nor hidden.
    function isClosed(u, code) {
        if (u.roundStatus === 'tbd') return false;
        return !isRecruiting(u, code);
    }

    // The semester/length filter options to show for the active term. Only the
    // active season is offered (a Spring dashboard never shows Fall options), so
    // switching SEMESTER_CODE flips the whole filter automatically.
    //   key  - filters[] state key (4-flag model keeps all four; UI shows two)
    //   flag - the university field this option matches
    //   label/chip - English UI copy (checkbox label / active-filter chip)
    function semesterOptions(code) {
        return parseSemester(code).season === 'spring'
            ? [
                { key: 'wantSpringOneSem',  flag: 'springOneSemester',  label: 'Spring — one semester',                   chip: 'Spring · 1 sem' },
                { key: 'wantSpringCalYear', flag: 'springCalendarYear', label: 'Spring — full year (Spring → next Fall)', chip: 'Spring · 1 yr' },
              ]
            : [
                { key: 'wantFallOneSem',  flag: 'fallOneSemester',  label: 'Fall — one semester',              chip: 'Fall · 1 sem' },
                { key: 'wantFallCalYear', flag: 'fallCalendarYear', label: 'Fall — full year (Fall → Spring)', chip: 'Fall · 1 yr' },
              ];
    }

    // Date (KST) -> SEMESTER_CODE. Recruiting cycle flips on Jun 15 and Dec 15:
    //   Jun 15 (Y) .. Dec 14 (Y)      -> Spring of Y+1  (e.g. 2026-06-15 -> 27S)
    //   Dec 15 (Y) .. Jun 14 (Y+1)    -> Fall   of Y+1  (e.g. 2026-12-15 -> 27F)
    function codeFromYmd(y, m, d) {
        const md = m * 100 + d;
        let year, season;
        if (md >= 1215) { year = y + 1; season = 'F'; }
        else if (md >= 615) { year = y + 1; season = 'S'; }
        else { year = y; season = 'F'; }
        return String(year % 100).padStart(2, '0') + season;
    }

    // The day a regular term goes public on the site (same Jun 15 / Dec 15 flip):
    //   YYF -> 20(YY-1)-12-15, YYS -> 20(YY-1)-06-15. Seasonal codes -> null.
    // 'Updated' on a regular term counts only changes from this day on.
    function publishDate(code) {
        const m = String(code || '').match(/^(\d{2})(F|S)$/);
        if (!m) return null;
        const y = 2000 + Number(m[1]) - 1;
        return y + (m[2] === 'F' ? '-12-15' : '-06-15');
    }

    // Term drop-down (spec 2026-12-13 §2): the current term plus the archived ones,
    // newest first. Upcoming terms are left out (not public on the live site).
    // Fewer than two options -> the page hides the drop-down.
    const TERM_CODE = /^(\d{2})(F|S|Su|W)$/;
    const SEASON_ORDER = { S: 1, Su: 2, F: 3, W: 4 };
    function termOrderKey(code) {
        const m = String(code || '').match(TERM_CODE);
        return m ? Number(m[1]) * 10 + SEASON_ORDER[m[2]] : -1;
    }
    function termSwitcherOptions(meta) {
        if (!meta || !TERM_CODE.test(String(meta.current_term || ''))) return [];
        const cur = meta.current_term;
        const arch = (Array.isArray(meta.archived_terms) ? meta.archived_terms : []).filter((c) => TERM_CODE.test(String(c)) && c !== cur);
        arch.sort((a, b) => termOrderKey(b) - termOrderKey(a));
        return [{ code: cur, kind: 'current' }].concat(arch.map((c) => ({ code: c, kind: 'archived' })));
    }

    // Same rule, anchored to Korea time regardless of the visitor's timezone.
    function codeForDate(date) {
        const s = new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Seoul', year: 'numeric', month: '2-digit', day: '2-digit'
        }).format(date);                       // 'YYYY-MM-DD'
        const parts = s.split('-').map(Number);
        return codeFromYmd(parts[0], parts[1], parts[2]);
    }

    // ---- Term from the URL path, page mode from meta.json (spec §5.3) --------
    // The site serves every term from one bundle: /27F/, /27S/ ... The backoffice
    // build writes meta.json ({ current_term, upcoming_terms, archived_terms })
    // from the Notion `학기` DB, so switching terms needs no code change.

    // Hosts where an upcoming term must not be shown to students yet. Deploy
    // previews and localhost open it with a Preview banner instead.
    const PRODUCTION_HOSTS = ['oiaunivfinder.netlify.app'];

    // '/27F/' -> '27F'; '/seasonal/', '/2027F/', '/' -> null
    function codeFromPath(pathname) {
        const m = String(pathname || '').match(/^\/(\d{2}(?:F|S|Su|W))(\/|$)/);
        return m ? m[1] : null;
    }

    // -> { mode: 'current' | 'closed' | 'preview' | 'archived' | 'redirect', target? }
    // meta null (meta.json unreachable): 'current', and the caller picks the
    // term by the date rule, as before this feature.
    // closed (마감): still the front term, but served from its frozen copy in
    // archive/<term>/ (backoffice docs/specs/2026-12-10-term-closed-status-design.md).
    function pageMode(code, meta, hostname) {
        if (!meta || !meta.current_term) return { mode: 'current' };
        const current = meta.current_term;
        const toCurrent = { mode: 'redirect', target: current };
        if (!code) return toCurrent;
        if (code === current) {
            return (meta.closed_terms || []).includes(code) ? { mode: 'closed' } : { mode: 'current' };
        }
        if ((meta.upcoming_terms || []).includes(code)) {
            return PRODUCTION_HOSTS.includes(hostname) ? toCurrent : { mode: 'preview' };
        }
        if ((meta.archived_terms || []).includes(code)) return { mode: 'archived' };
        return toCurrent;
    }

    // Where a redirect lands; the #/slug deep link and any query survive.
    function redirectUrl(target, hash, search) {
        return '/' + target + '/' + (search || '') + (hash || '');
    }

    const TermLib = { parseSemester, deadlineYear, orientationLabel,
                      activeDeadlineFields, formatDeadline, offersTerm, isRecruiting, isClosed,
                      semesterOptions, codeFromYmd, codeForDate, publishDate, termSwitcherOptions,
                      PRODUCTION_HOSTS, codeFromPath, pageMode, redirectUrl };

    if (typeof module !== 'undefined' && module.exports) module.exports = TermLib;
    global.TermLib = TermLib;
})(typeof window !== 'undefined' ? window : globalThis);
