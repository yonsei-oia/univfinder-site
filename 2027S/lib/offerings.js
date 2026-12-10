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

    // mode: 'current' | 'closed' | 'preview' | 'archived'; base: '/data' locally, the data repo's raw URL in production.
    // closed (마감) and archived both read the frozen copy in archive/<term>/.
    function dataUrls(mode, code, base) {
        const frozen = mode === 'archived' || mode === 'closed';
        const dir = frozen ? `${base}/archive/${code}` : base;
        const terms = isLegacy(code) ? null
            : frozen ? `${dir}/terms.json` : `${base}/terms/${code}.json`;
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

    // Update History is per term. Master entries carry no term, and their quota
    // changes describe the master quota (27S); offering entries carry the term
    // they belong to. For a non-legacy term keep only this term's quota /
    // round_status changes; an entry left with nothing to say is dropped, one
    // with an operator note stays.
    const TERM_FIELDS = ['quota', 'round_status'];
    function filterTermUpdates(updates, code) {
        if (isLegacy(code)) return updates;
        const out = [];
        for (const e of updates || []) {
            if (e.term && e.term !== code) continue;
            if (e.term === code || !Array.isArray(e.changes)) { out.push(e); continue; }
            const changes = e.changes.filter((c) => !TERM_FIELDS.includes(c.field));
            const emptied = e.changes.length > 0 && changes.length === 0;
            if (emptied && !(e.note && String(e.note).trim())) continue;
            out.push(changes.length === e.changes.length ? e : { ...e, changes });
        }
        return out;
    }

    // TermLib is loaded before this file in the page; Node tests require it.
    const termLib = () => global.TermLib || require('./term.js');

    // Slots line for card, detail and exports.
    //   kind 'quota'   -> label is the number (+ unit)
    //   kind 'pending' -> being confirmed (tbd, or open with the quota not in yet)
    //   kind 'closed'  -> a definite no this term; closedFallback is the 27S wording
    function slotsDisplay(u, code, closedFallback) {
        const T = termLib();
        const { badge } = statusLabel(u, code);
        if (T.isRecruiting(u, code) && !badge) {
            return { kind: 'quota', label: `${u.quota}${u.quotaUnit ? ' ' + u.quotaUnit : ''}` };
        }
        if (!T.isClosed(u, code)) return { kind: 'pending', label: badge || 'Being confirmed' };
        return { kind: 'closed', label: badge || (u.roundStatus ? `Not offered for ${fullName(code)}` : closedFallback) };
    }

    // Status column for the PDF / Excel downloads (the quota number has its own column).
    function exportStatus(u, code) {
        const s = slotsDisplay(u, code, 'Not recruiting this term');
        return s.kind === 'quota' ? 'Recruiting' : s.label;
    }

    const OfferingsLib = { LEGACY_QUOTA_TERMS, ROUND_STATUSES, dataUrls, mergeOfferings, statusLabel,
                           filterTermUpdates, slotsDisplay, exportStatus };

    if (typeof module !== 'undefined' && module.exports) module.exports = OfferingsLib;
    global.OfferingsLib = OfferingsLib;
})(typeof window !== 'undefined' ? window : globalThis);
