import { vi } from 'vitest';

/** Enough of a page for the interface to be drawn into without a browser: elements, text, their order, and clicks. */
export class MiniNode {
  parentNode: MiniNode | null = null;
  childNodes: MiniNode[] = [];
  attributes: { name: string; value: string }[] = [];
  style = { cssText: '', setProperty: () => undefined };
  dataset = {};
  data = '';
  /** (Preact asks whether an element knows an event, `onclick`, before it writes the event's name small.) */
  onclick = null;
  oninput = null;
  onchange = null;
  value = '';
  private heard = new Map<string, (this: MiniNode, e: object) => void>();
  constructor(
    readonly nodeType: number,
    readonly localName: string,
  ) {}
  get firstChild() {
    return this.childNodes[0] ?? null;
  }
  get children() {
    return this.childNodes.filter((n) => n.nodeType === 1);
  }
  get nextSibling(): MiniNode | null {
    const all = this.parentNode?.childNodes ?? [];
    return all[all.indexOf(this) + 1] ?? null;
  }
  insertBefore(n: MiniNode, before: MiniNode | null) {
    n.parentNode?.removeChild(n);
    const at = before ? this.childNodes.indexOf(before) : this.childNodes.length;
    this.childNodes.splice(at, 0, n);
    n.parentNode = this;
    return n;
  }
  removeChild(n: MiniNode) {
    this.childNodes = this.childNodes.filter((c) => c !== n);
    n.parentNode = null;
  }
  setAttribute(name: string, value: unknown) {
    this.removeAttribute(name);
    this.attributes.push({ name, value: String(value) });
  }
  removeAttribute(name: string) {
    this.attributes = this.attributes.filter((a) => a.name !== name);
  }
  addEventListener(type: string, f: (e: object) => void) {
    this.heard.set(type, f);
  }
  removeEventListener(type: string) {
    this.heard.delete(type);
  }
  get text(): string {
    return this.nodeType === 3 ? this.data : this.childNodes.map((c) => c.text).join('');
  }
  /** The first element inside with this test id. */
  find(testid: string): MiniNode | null {
    if (this.attributes.some((a) => a.name === 'data-testid' && a.value === testid)) return this;
    for (const c of this.childNodes) {
      const f = c.find(testid);
      if (f) return f;
    }
    return null;
  }
  click() {
    this.fire('click');
  }
  /**
   * `more`: what else the event says of itself (when it was made, say). A listener whose event the element
   * doesn't say it knows goes by Preact's name for it: `MouseMove`.
   */
  fire(type: 'click' | 'input' | 'change' | 'MouseMove' | 'PointerEnter', more: object = {}) {
    this.heard.get(type)?.call(this, { type, target: this, ...more });
  }
  focus() {}
  closest() {
    return null;
  }
  /** (Nothing here has a size or a place, so nothing is found to be measured.) */
  querySelector() {
    return null;
  }
  /** Typed into, in place of what it held. */
  enter(value: string) {
    this.value = value;
    this.heard.get('input')?.call(this, { type: 'input', target: this });
  }
}

/** A page to draw into, in place of `document` until the globals are put back. */
export function miniPage(): MiniNode {
  vi.stubGlobal('document', {
    createElement: (name: string) => new MiniNode(1, name),
    createElementNS: (_: string, name: string) => new MiniNode(1, name),
    createTextNode: (data: string) => Object.assign(new MiniNode(3, ''), { data }),
    querySelector: () => null,
  });
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      disconnect() {}
    },
  );
  return new MiniNode(1, 'div');
}
