// A stand-in for the browser bits the house builders touch: canvases record the text and images drawn on them.
export function fakeDom() {
  const canvases = [], images = [];
  const context = (log) => new Proxy({}, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
      if (k === 'measureText') return (s) => ({ width: String(s).length * 10 });
      return (...a) => { log.push([k, ...a]); };
    },
    set(t, k, v) { t[k] = v; return true; }
  });
  globalThis.document = {
    createElement: () => { const log = [], c = { width: 0, height: 0, log, getContext: () => context(log) }; canvases.push(c); return c; }
  };
  globalThis.Image = class { constructor() { this.complete = true; this.naturalWidth = 600; this.naturalHeight = 800; images.push(this); } };
  const text = () => canvases.flatMap((c) => c.log.filter((e) => e[0] === 'fillText').map((e) => e[1])).join(' | ');
  return { canvases, images, text };
}
