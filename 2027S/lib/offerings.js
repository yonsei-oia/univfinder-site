// Pure, dependency-free term offerings logic shared by the browser (global
// OfferingsLib) and Node tests (module.exports). Spec §5.3.
//
// Per-term recruiting data (round status, quota, note) comes from the backoffice
// build of the Notion `학기공개` DB: terms/<term>.json while a term is current or
// upcoming, archive/<term>/terms.json once it is archived. It is merged onto the
// master school list by slug.
(function (global) {
    'use strict';

    // 27S predates the per-term table: the master `quota` IS its quota. This list
    // never grows; every later term reads its quota from its own terms file.
    const LEGACY_QUOTA_TERMS = ['27S'];
    const ROUND_STATUSES = ['open', 'not_offered', 'other_round', 'tbd'];

    const isLegacy = (code) => LEGACY_QUOTA_TERMS.includes(code);
    const isSpring = (code) => String(code).endsWith('S');   // same rule as semesterCodeToFullName
    const fullName = (code) =>
        `${isSpring(code) ? 'Spring' : 'Fall'} ${2000 + parseInt(String(code).substring(0, 2), 10)}`;

    // mode: 'current' | 'preview' | 'archived'; base: '/data' locally, the data repo's raw URL in production.
    function dataUrls(mode, code, base) {
        const dir = mode === 'archived' ? `${base}/archive/${code}` : base;
        const terms = isLegacy(code) ? null
            : mode === 'archived' ? `${dir}/terms.json` : `${base}/terms/${code}.json`;
        return { master: `${dir}/universities-data.json`, updates: `${dir}/universities-updates.json`, terms };
    }

    // Legacy term: input unchanged (no roundStatus, master quota). Otherwise every
    // school gets roundStatus / quota / termNote from the payload; no row, no
    // payload, or a payload for another term -> 'tbd' with no quota, so the
    // master's old quota is never shown as this term's.
    function mergeOfferings(universities, payload, code) {
        if (isLegacy(code)) return universities;
        const offerings = (payload && payload.term === code && payload.offerings) || {};
        return universities.map((u) => {
            const o = offerings[u.slug];
            const status = o && ROUND_STATUSES.includes(o.round_status) ? o.round_status : 'tbd';
            return {
                ...u,
                roundStatus: status,
                quota: o && typeof o.quota === 'number' ? o.quota : null,
                termNote: (o && o.term_note) || '',
            };
        });
    }

    // -> { badge, text }. badge '' = nothing to flag (show the quota as usual);
    // text = the term note for this school, shown beside the slots.
    function statusLabel(u, code) {
        const text = (u && u.termNote) || '';
        switch (u && u.roundStatus) {
            case 'open':        return { badge: u.quota == null ? 'Quota being confirmed' : '', text };
            case 'tbd':         return { badge: 'Being confirmed', text };
            case 'not_offered': return { badge: `Not offered for ${fullName(code)}`, text };
            case 'other_round': return { badge: isSpring(code) ? 'Fall round only' : 'Spring round only', text };
            default:            return { badge: '', text: '' };
        }
    }

    const OfferingsLib = { LEGACY_QUOTA_TERMS, ROUND_STATUSES, dataUrls, mergeOfferings, statusLabel };

    if (typeof module !== 'undefined' && module.exports) module.exports = OfferingsLib;
    global.OfferingsLib = OfferingsLib;
})(typeof window !== 'undefined' ? window : globalThis);
