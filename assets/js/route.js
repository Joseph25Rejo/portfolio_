/* What the address bar names, and what Back or Forward should do about it.
   A target is 'quick', a floor 0..6, or null for the house itself. */
(function () {
  const SLUGS = ['entrance', 'workshop', 'experience', 'study', 'library', 'gallery', 'landing'];
  function parse(hash) {
    const h = String(hash || '').replace(/^#/, '');
    if (h === 'quick') return 'quick';
    const k = SLUGS.indexOf(h);
    return k < 0 ? null : k;
  }
  function onPop(current, target) {
    if (current === target) return { do: 'none' };
    if (target === null) return { do: 'close' };
    return { do: current === null ? 'open' : 'switch', target };
  }
  globalThis.JRM_ROUTE = { parse, onPop };
})();
