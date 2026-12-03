// Pure, dependency-free hash-route helpers for the per-school deep link.
// Shared by the browser (global HashRoute) and Node tests (module.exports).
(function (global) {
    'use strict';

    function slugFromHash(hash) {
        var s = String(hash || '').replace(/^#\/?/, ''); // strip leading '#' and optional '/'
        return s.split(/[/?#]/)[0].trim();                // first path segment only
    }

    function hashForSlug(slug) {
        return slug ? '#/' + slug : '';
    }

    // What the state -> URL effect should do with the hash.
    //   selectedSlug - slug of the open school, or null
    //   loaded       - universities have arrived (before that, an incoming
    //                  #/slug is still waiting to be applied: leave it alone)
    // -> 'set' | 'clear' | 'none'
    function hashSyncAction(selectedSlug, hash, loaded) {
        if (selectedSlug) return hash === hashForSlug(selectedSlug) ? 'none' : 'set';
        if (!loaded || !hash || hash === '#/') return 'none';
        return 'clear';
    }

    var HashRoute = { slugFromHash: slugFromHash, hashForSlug: hashForSlug, hashSyncAction: hashSyncAction };
    if (typeof module !== 'undefined' && module.exports) module.exports = HashRoute;
    global.HashRoute = HashRoute;
})(typeof window !== 'undefined' ? window : globalThis);
