/**
 * What a phone's player couldn't press or read (the polish update): run in the page
 * (`page.evaluate(covered)`), so it holds everything it needs. Used by phonepanels.mjs and
 * e2e/polish-phone.spec.ts. It looks at every control of the interface that is on show and says:
 * - `x off the screen`: its middle, or an edge of a bar's button, is past the glass with nothing to scroll;
 * - `x under y`: something else takes a tap on its middle or near a corner of it;
 * - `a over b`: two of the things that stand over the map lie on each other, buttons or not.
 * What the player has just opened is meant to be in front: the bar's sheets, the top bar's menu and cards,
 * a tool's question, a full screen. They may cover what stands on the map, but never the two bars' buttons.
 */
export function covered() {
  const ui = document.querySelector('#ui');
  if (!ui) return ['no interface'];
  const vw = innerWidth;
  const vh = innerHeight;
  const out = [];
  /** Opened on purpose, in front of the map's cards. */
  const FRONT =
    '.toolbar-wrap.sheet-open .phone-sheet, .toolbar-wrap.sheet-open .maps-menu, .topbar-panels.open, .rci-pop, .weather-pop, .tool-question, .match-peek, .match-emotes';
  /** Over everything, the bars too. */
  const FULL = '.shell, .modal-backdrop, .shortcut-sheet';
  /** What stands over the map, each in a place of its own. */
  const PLACED =
    '.topbar, .phone-bar, .subbar, .match-bar, .battle-bar, .atom-countdown, .cleanup-bar, .banner, .backup-card, .guide, .toast, .legend, aside.panel, .phone-sheet, .maps-menu, .visit-banner, .viewer-bar, .run-viewer, .milestone-banner, .atom-after, .fallen, .match-lobby, .rci-pop, .weather-pop, .topbar-panels.open, .tool-question, .sticker-note, .walk-down';
  const name = (el) =>
    el
      ? (el.dataset?.testid ??
        el.getAttribute('aria-label') ??
        (String(el.className?.baseVal ?? el.className).split(' ')[0] || el.tagName.toLowerCase()))
      : 'nothing';
  const shown = (el) => {
    const s = getComputedStyle(el);
    if (s.display === 'none' || s.visibility === 'hidden' || s.opacity === '0') return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  /** The part of an element its scrolling parents let through, and whether one of them can bring the rest. */
  const seen = (el) => {
    const r = el.getBoundingClientRect();
    const box = { left: r.left, top: r.top, right: r.right, bottom: r.bottom, scrolls: false };
    for (let p = el.parentElement; p && p !== ui; p = p.parentElement) {
      const s = getComputedStyle(p);
      if (!/(auto|scroll|hidden|clip)/.test(s.overflowX + s.overflowY)) continue;
      const q = p.getBoundingClientRect();
      if (
        (/(auto|scroll)/.test(s.overflowX) && p.scrollWidth > p.clientWidth + 1) ||
        (/(auto|scroll)/.test(s.overflowY) && p.scrollHeight > p.clientHeight + 1)
      )
        box.scrolls = true;
      box.left = Math.max(box.left, q.left);
      box.top = Math.max(box.top, q.top);
      box.right = Math.min(box.right, q.right);
      box.bottom = Math.min(box.bottom, q.bottom);
    }
    return box;
  };
  const full = [...ui.querySelectorAll(FULL)].filter(shown).pop();

  for (const el of ui.querySelectorAll(
    'button, select, input:not([type=hidden]), a[href], summary, [role=tab]',
  )) {
    if (!shown(el) || el.disabled || (full && !full.contains(el))) continue;
    const r = el.getBoundingClientRect();
    const box = seen(el);
    const bar = el.closest('.topbar, .phone-bar');
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    if (!box.scrolls) {
      const past = r.left < -1 || r.right > vw + 1 || r.top < -1 || r.bottom > vh + 1;
      if (bar ? past : x < 0 || x > vw || y < 0 || y > vh) {
        out.push(`${name(el)} off the screen`);
        continue;
      }
    }
    // Scrolled out of its list: the player brings it back.
    if (x < box.left || x > box.right || y < box.top || y > box.bottom || x < 0 || x > vw || y < 0 || y > vh)
      continue;
    const label = el.closest('label');
    const over = [
      [0.5, 0.5],
      [0.2, 0.2],
      [0.8, 0.2],
      [0.2, 0.8],
      [0.8, 0.8],
    ]
      .map(([u, v]) => [r.left + r.width * u, r.top + r.height * v])
      .filter(([px, py]) => px > box.left && px < box.right && py > box.top && py < box.bottom)
      .map(([px, py]) => document.elementFromPoint(px, py))
      .find((top) => top && top !== el && !el.contains(top) && !top.contains(el) && !label?.contains(top));
    if (!over) continue;
    // (Scrolled up behind the name its own card keeps at the top: the player brings it back.)
    const card = el.closest('header') ? null : el.closest('aside.inspector');
    if (card && over.closest('header')?.parentElement === card) continue;
    const front = over.closest(FRONT);
    // (A menu over its own bar's button, or over a card on the map, is the player's doing.)
    if (front && (!bar || bar.contains(front))) continue;
    out.push(`${name(el)} under ${name(over.closest('[data-testid]') ?? over)}`);
  }

  if (!full) {
    const placed = [...ui.querySelectorAll(PLACED)].filter(shown);
    for (let i = 0; i < placed.length; i++)
      for (let k = i + 1; k < placed.length; k++) {
        const [a, b] = [placed[i], placed[k]];
        if (a.contains(b) || b.contains(a)) continue;
        const bars = (el) => el.matches('.topbar, .phone-bar');
        // What was opened is in front of the map's cards. (A notice that takes no taps may cross a sheet.)
        if ((a.matches(FRONT) && !bars(b)) || (b.matches(FRONT) && !bars(a))) continue;
        const quiet = (el) => el.matches('.toast') && getComputedStyle(el).pointerEvents === 'none';
        if (
          (quiet(a) && b.matches('aside.panel, .guide, .legend')) ||
          (quiet(b) && a.matches('aside.panel, .guide, .legend'))
        )
          continue;
        // (What is on show of them: the notices are cut off where their room ends.)
        const p = seen(a);
        const q = seen(b);
        const w = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const h = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        if (w > 3 && h > 3) out.push(`${name(a)} over ${name(b)} (${Math.round(w)}×${Math.round(h)})`);
      }
  }
  return [...new Set(out)];
}
