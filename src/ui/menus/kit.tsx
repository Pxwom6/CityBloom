import type { ComponentChildren, JSX } from 'preact';
import { useState } from 'preact/hooks';
import { IconBack, IconTick } from '../icons';
import { useNoticesClear } from './notices';

/**
 * What every menu screen is built from (the menu refresh, docs/plans/menu-refresh.md): a frame like the lid
 * of a toy box (a coloured band with a town along its foot, the screen's badge and name on it), a body
 * that scrolls, and a foot that doesn't, with choices to pick by picture, switches in place of tick boxes
 * and chunky buttons. The styles are `styles/menus.css`, all under `.mscreen`.
 */

/** A screen's colour: Play blue, Multiplayer violet, Create orange, Learn green, the rest slate. */
export type Tint = 'blue' | 'violet' | 'orange' | 'green' | 'red' | 'slate';
type Icon = (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;

export function MenuScreen(p: {
  icon: Icon;
  tint: Tint;
  title: string;
  /** A line under the title. */
  note?: ComponentChildren;
  testid: string;
  size?: 's' | 'm' | 'l';
  /** The way out, always at the top left. */
  back: () => void;
  backLabel?: string;
  backTestid?: string;
  /** Beside the title, at the right of the band. */
  aside?: ComponentChildren;
  /** The buttons at the foot, always in sight. */
  foot?: ComponentChildren;
  class?: string;
  children: ComponentChildren;
}) {
  const Badge = p.icon;
  useNoticesClear();
  return (
    <div
      class={`mscreen mscreen-${p.size ?? 'm'} ${p.class ?? ''}`}
      data-testid={p.testid}
      data-tint={p.tint}
    >
      <header class="mscreen-head">
        <button class="mscreen-back" data-testid={p.backTestid ?? 'shell-back'} onClick={p.back}>
          <IconBack />
          <span>{p.backLabel ?? 'Back'}</span>
        </button>
        <span class="mscreen-badge" aria-hidden="true">
          <Badge />
        </span>
        <div class="mscreen-title">
          <h2>{p.title}</h2>
          {p.note && <p>{p.note}</p>}
        </div>
        {p.aside && <div class="mscreen-aside">{p.aside}</div>}
      </header>
      <div class="mscreen-body">{p.children}</div>
      {p.foot && <footer class="mscreen-foot">{p.foot}</footer>}
    </div>
  );
}

/** A part of a screen under its own small heading. */
export function Section(p: { title?: string; class?: string; testid?: string; children: ComponentChildren }) {
  return (
    <section class={`msection ${p.class ?? ''}`} data-testid={p.testid}>
      {p.title && <h3>{p.title}</h3>}
      {p.children}
    </section>
  );
}

/** A switch with its picture, name and what it does. (A real tick box underneath: keys, readers and tests.) */
export function Toggle(p: {
  on: boolean;
  set: (v: boolean) => void;
  label: string;
  hint?: ComponentChildren;
  icon?: Icon;
  testid: string;
  disabled?: boolean;
  title?: string;
}) {
  const Pic = p.icon;
  return (
    <label class={`mtoggle ${p.disabled ? 'off' : ''}`} title={p.title}>
      {Pic && (
        <span class="mtoggle-icon" aria-hidden="true">
          <Pic />
        </span>
      )}
      <span class="mtoggle-text">
        <strong>{p.label}</strong>
        {p.hint && <small>{p.hint}</small>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={p.on}
        disabled={p.disabled}
        data-testid={p.testid}
        onChange={(e) => p.set((e.target as HTMLInputElement).checked)}
      />
    </label>
  );
}

/** Something to pick by its picture: a map, a scenario, a lesson. `picture` is an image's address. */
export function PickCard(p: {
  on?: boolean;
  onPick: () => void;
  title: string;
  note?: ComponentChildren;
  picture?: string | null;
  /** In place of a picture. */
  icon?: Icon;
  testid: string;
  class?: string;
  children?: ComponentChildren;
}) {
  const Pic = p.icon;
  return (
    <button
      class={`mpick ${p.on ? 'active' : ''} ${p.class ?? ''}`}
      aria-pressed={p.on === undefined ? undefined : p.on}
      data-testid={p.testid}
      onClick={p.onPick}
    >
      <span class="mpick-pic" aria-hidden="true">
        {p.picture ? <img src={p.picture} alt="" draggable={false} /> : Pic ? <Pic /> : null}
        {p.on && (
          <span class="mpick-tick">
            <IconTick />
          </span>
        )}
      </span>
      <span class="mpick-text">
        <strong>{p.title}</strong>
        {p.note && <small>{p.note}</small>}
      </span>
      {p.children}
    </button>
  );
}

/** One of a few, side by side, each with a picture and a line (a difficulty, a mode). */
export function Choices<T extends string | number>(p: {
  value: T;
  options: readonly { id: T; label: string; note?: ComponentChildren; icon?: Icon }[];
  testid: string;
  label: string;
  onChange: (v: T) => void;
  disabled?: boolean;
}) {
  return (
    <div class="mchoices" role="radiogroup" aria-label={p.label}>
      {p.options.map((o) => (
        <button
          key={String(o.id)}
          role="radio"
          aria-checked={p.value === o.id}
          class={p.value === o.id ? 'active' : ''}
          disabled={p.disabled}
          data-testid={`${p.testid}-${o.id}`}
          onClick={() => p.onChange(o.id)}
        >
          {o.icon && <o.icon />}
          <strong>{o.label}</strong>
          {o.note && <small>{o.note}</small>}
        </button>
      ))}
    </div>
  );
}

/** Tabs along the top of a screen's body. */
export function Tabs<T extends string>(p: {
  value: T;
  tabs: readonly { id: T; label: string; testid?: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div class="mtabs" role="tablist" aria-label={p.label}>
      {p.tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={p.value === t.id}
          class={p.value === t.id ? 'active' : ''}
          data-testid={t.testid}
          onClick={() => p.onChange(t.id)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** A field with its name over it and, if it has one, a button inside its right end. */
export function Field(p: { label: string; hint?: ComponentChildren; children: ComponentChildren }) {
  return (
    <label class="mfield">
      <span>{p.label}</span>
      <span class="mfield-box">{p.children}</span>
      {p.hint && <small>{p.hint}</small>}
    </label>
  );
}

/** Nothing here yet: a picture, what will be here, and what to do about it. */
export function Empty(p: { icon: Icon; title: string; children?: ComponentChildren }) {
  const Pic = p.icon;
  return (
    <div class="mempty">
      <span aria-hidden="true">
        <Pic />
      </span>
      <strong>{p.title}</strong>
      {p.children && <p>{p.children}</p>}
    </div>
  );
}

/** Less-used settings under a heading that opens. */
export function More(p: { label: string; testid?: string; open?: boolean; children: ComponentChildren }) {
  const [open, setOpen] = useState(!!p.open);
  return (
    <div class={`mmore ${open ? 'open' : ''}`}>
      <button aria-expanded={open} data-testid={p.testid} onClick={() => setOpen(!open)}>
        {p.label}
      </button>
      {open && <div>{p.children}</div>}
    </div>
  );
}
