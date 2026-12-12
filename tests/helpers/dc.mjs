// Loads a DC component's logic class from its .dc.html source, with a stand-in
// for the DCLogic base that support.js provides in the browser.
import { readFileSync } from 'node:fs';

class DCLogic {
  constructor(props = {}) { this.props = props; this.state = {}; }
  setState(patch) { this.state = { ...this.state, ...(typeof patch === 'function' ? patch(this.state) : patch) }; }
  forceUpdate() {}
}

export function loadComponent(file) {
  const html = readFileSync(new URL('../../' + file, import.meta.url), 'utf8');
  const src = html.match(/<script type="text\/x-dc"[^>]*>([\s\S]*?)<\/script>/)[1];
  return new Function('DCLogic', src + '\nreturn Component;')(DCLogic);
}

export const tick = () => new Promise((r) => setTimeout(r, 0));
