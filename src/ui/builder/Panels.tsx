import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import {
  alike,
  colourIn,
  colourName,
  colourOn,
  hexOf,
  PAINT_SETS,
  PAINTS,
  partsOf,
  POTS,
  rolesIn,
  skinKeys,
} from '../../builder/paint';
import { baseOf } from '../../builder/site';
import { pieceOf, settingsOf } from '../../builder/shapes';
import { CIVIC, CIVIC_DEFS } from '../../data/civic';
import { canHaveLook, targetId, type CustomTarget } from '../../models/customCheck';
import type { Colour } from '../../models/kit/colours';
import type { Param } from '../../models/kit/piece';
import type { Setting } from '../../models/kit/recipe';
import type { Role } from '../../models/roles';
import { IconBack } from '../icons';
import { markMore } from '../layout';
import { IconDown, IconLeft, IconMiddle, IconMinus, IconPlus, IconRight, IconUp } from './icons';
import type { Studio } from './studio';

/** What stands in the tray's place while a piece's size, its colour or the whole building's paint is chosen. */
export function Panel({ studio }: { studio: Studio }) {
  switch (studio.panel) {
    case 'size':
      return <SizePanel studio={studio} />;
    case 'colour':
      return <ColourPanel studio={studio} />;
    case 'repeat':
      return <RepeatPanel studio={studio} />;
    case 'move':
      return <MovePanel studio={studio} />;
    case 'paint':
      return <PaintPanel studio={studio} />;
    case 'plot':
      return <PlotPanel studio={studio} />;
    default:
      return null;
  }
}

function Frame(p: {
  studio: Studio;
  title: string;
  children: ComponentChildren;
  /** Its parts to choose from: a line of their own, or upright beside the way back. */
  tabs?: ComponentChildren;
  aside?: ComponentChildren;
}) {
  return (
    <section class="bld-panel" data-testid={`builder-panel-${p.studio.panel}`} aria-label={p.title}>
      <header data-tabs={!!p.tabs}>
        <button
          class="bld-panel-back"
          aria-label={`Back from ${p.title}`}
          data-testid="builder-panel-back"
          onClick={() => p.studio.open(null)}
        >
          <IconBack />
          <span>{p.title}</span>
        </button>
        {p.tabs}
        {p.aside}
      </header>
      <div class="bld-panel-body">{p.children}</div>
    </section>
  );
}

/** A button that goes on as long as it is held. */
function Hold(p: {
  label: string;
  testid?: string;
  disabled?: boolean;
  go: () => void;
  children: ComponentChildren;
}) {
  const timer = useRef(0);
  const go = useRef(p.go);
  go.current = p.go;
  /** It has gone on by itself since it was pressed: the click as it is let go would be one more than was seen. */
  const ran = useRef(false);
  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);
  // (As far as it goes: a button that can't be pressed may never hear that it was let go.)
  useEffect(() => {
    if (p.disabled) stop();
  }, [p.disabled]);
  const start = () => {
    stop();
    ran.current = false;
    let wait = 360;
    const again = () => {
      ran.current = true;
      go.current();
      wait = Math.max(70, wait * 0.6);
      timer.current = window.setTimeout(again, wait);
    };
    timer.current = window.setTimeout(again, wait);
  };
  return (
    <button
      class="bld-step"
      aria-label={p.label}
      data-testid={p.testid}
      disabled={p.disabled}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
      onClick={(e) => {
        // (`detail` 0: pressed with a key.)
        if (!ran.current || !e.detail) p.go();
        ran.current = false;
      }}
    >
      {p.children}
    </button>
  );
}

function Stepper(p: {
  name: string;
  value: string;
  testid: string;
  less: () => void;
  more: () => void;
  least?: boolean;
  most?: boolean;
}) {
  return (
    <div class="bld-stepper" role="group" aria-label={p.name}>
      <span class="bld-stepper-name">{p.name}</span>
      <Hold label={`${p.name}: less`} testid={`${p.testid}-less`} disabled={p.least} go={p.less}>
        <IconMinus />
      </Hold>
      <output>{p.value}</output>
      <Hold label={`${p.name}: more`} testid={`${p.testid}-more`} disabled={p.most} go={p.more}>
        <IconPlus />
      </Hold>
    </div>
  );
}

function Chips(p: {
  name: string;
  of: readonly { id: string; name: string }[];
  on: string;
  testid: string;
  pick: (id: string) => void;
}) {
  return (
    <div class="bld-chips" role="radiogroup" aria-label={p.name}>
      <span class="bld-stepper-name">{p.name}</span>
      <div>
        {p.of.map((o) => (
          <button
            key={o.id}
            role="radio"
            aria-checked={o.id === p.on}
            data-testid={`${p.testid}-${o.id}`}
            onClick={() => p.pick(o.id)}
          >
            {o.name}
          </button>
        ))}
      </div>
    </div>
  );
}

// ---- size

/** A setting's choice in words: the kit's own ids are plain words with dashes. */
const WORDS: Record<string, string> = {
  wall: 'Same as the wall',
  wall_alt: 'Other wall',
  shop_glass: 'Glass',
  none: 'None',
};
const words = (id: string) => {
  const w = WORDS[id] ?? id.replace(/[_-]/g, ' ');
  return w[0]!.toUpperCase() + w.slice(1);
};
const metres = (v: number) => `${Math.round(v * 100) / 100} m`;

/** Settings nobody would miss, last. */
const LATER = new Set([
  'courses',
  'bars',
  'frame',
  'verge',
  'eave',
  'boards',
  'ridge',
  'sides',
  'flared',
  'which',
]);

function SizePanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const u = s.recipe.pieces[s.i];
  if (!u) return null;
  const now = settingsOf(u);
  const colours = skinKeys(u);
  const params = Object.entries(pieceOf(u).params)
    .filter(([key]) => !colours.has(key))
    // (Which corners are round is no question while none is.)
    .filter(([key]) => !((key === 'which' || key === 'r') && now.corner === 'square'))
    .sort(([a], [b]) => Number(LATER.has(a)) - Number(LATER.has(b)));
  const set = (key: string, v: Setting) => s.set(key, v);
  const row = ([key, p]: [string, Param]) => {
    const v = now[key]!;
    if (p.kind === 'yes')
      return (
        <Chips
          key={key}
          name={p.name}
          on={String(v)}
          testid={`builder-set-${key}`}
          of={[
            { id: 'true', name: 'Yes' },
            { id: 'false', name: 'No' },
          ]}
          pick={(id) => set(key, id === 'true')}
        />
      );
    if (p.kind === 'pick')
      return (
        <Chips
          key={key}
          name={p.name}
          on={String(v)}
          testid={`builder-set-${key}`}
          of={p.of.map((id) => ({ id, name: words(id) }))}
          pick={(id) => set(key, id)}
        />
      );
    const n = v as number;
    /** (Held down, the button goes on from what it is by then.) */
    const live = () => settingsOf(s.recipe.pieces[s.i]!)[key] as number;
    const step = p.kind === 'count' ? 1 : p.step < 0.25 ? p.step : n >= 12 ? 1 : n >= 4 ? 0.5 : 0.25;
    return (
      <Stepper
        key={key}
        name={p.name}
        value={p.kind === 'count' ? String(n) : metres(n)}
        testid={`builder-set-${key}`}
        least={n <= p.min}
        most={n >= p.max}
        less={() => set(key, Math.max(p.min, (Math.ceil(live() / step - 1e-6) - 1) * step))}
        more={() => set(key, Math.min(p.max, (Math.floor(live() / step + 1e-6) + 1) * step))}
      />
    );
  };
  return (
    <Frame studio={studio} title={`${s.nameOf()}: size and shape`}>
      <Stepper
        name="All of it"
        value=""
        testid="builder-scale"
        less={() => s.scale(1 / 1.12)}
        more={() => s.scale(1.12)}
      />
      {params.map((x) => row(x as [string, Param]))}
      <button class="bld-wide" data-testid="builder-flip" onClick={() => s.flip()}>
        Flip left to right
      </button>
    </Frame>
  );
}

// ---- colour

function Swatches(p: { on: Colour | null; pick: (c: Colour) => void }) {
  return (
    <div class="bld-swatches" role="radiogroup" aria-label="Colours">
      {PAINTS.map((c) => (
        <button
          key={c}
          role="radio"
          aria-checked={c === p.on}
          aria-label={colourName(c)}
          title={colourName(c)}
          data-testid={`builder-colour-${c}`}
          style={{ '--c': hexOf(c) }}
          onClick={() => p.pick(c)}
        />
      ))}
    </div>
  );
}

function Parts(p: {
  of: { id: string; name: string; colour: Colour | null }[];
  on: string;
  pick: (id: string) => void;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => markMore(row.current!), [p.of.length]);
  useEffect(() => {
    row.current
      ?.querySelector('[aria-selected="true"]')
      ?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }, [p.on]);
  return (
    <div class="bld-parts" role="tablist" aria-label="Part to paint" ref={row}>
      {p.of.map((x) => (
        <button
          key={x.id}
          role="tab"
          aria-selected={x.id === p.on}
          data-testid={`builder-part-${x.id}`}
          onClick={() => p.pick(x.id)}
        >
          {x.colour && <i style={{ '--c': hexOf(x.colour) }} />}
          {x.name}
        </button>
      ))}
    </div>
  );
}

function ColourPanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const u = s.recipe.pieces[s.i];
  const [part, setPart] = useState('');
  if (!u) return null;
  const parts = partsOf(u).map((x) => ({
    ...x,
    colour: x.role && colourOn(s.recipe.paint, u, x.role),
  }));
  const on = parts.find((x) => x.id === part) ?? parts[0];
  const others = on ? alike(s.recipe, s.i, on.id) : 0;
  return (
    <Frame
      studio={studio}
      title={`${s.nameOf()}: colour`}
      tabs={parts.length > 1 && <Parts of={parts} on={on!.id} pick={setPart} />}
      aside={
        others > 0 && (
          <button
            class="bld-all"
            role="switch"
            aria-checked={studio.allLike}
            data-testid="builder-all-like"
            onClick={() => studio.setAllLike(!studio.allLike)}
          >
            <i aria-hidden="true" />
            <b>All like this</b>
          </button>
        )
      }
    >
      {on ? (
        <Swatches on={on.colour} pick={(c) => s.colour(on.id, c, studio.allLike && others > 0)} />
      ) : (
        <p class="bld-words">Trees take their colours from the seasons.</p>
      )}
    </Frame>
  );
}

function PaintPanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const { paint, pieces } = s.recipe;
  const [part, setPart] = useState('sets');
  const used = rolesIn(pieces);
  const pots = POTS.filter((p) => used.has(p.role)).map((p) => ({
    id: p.role as string,
    name: p.name,
    colour: colourIn(paint, p.role),
  }));
  const on = pots.find((p) => p.id === part);
  return (
    <Frame
      studio={studio}
      title="Paint"
      tabs={
        <Parts
          of={[{ id: 'sets', name: 'Paint sets', colour: null }, ...pots]}
          on={on?.id ?? 'sets'}
          pick={setPart}
        />
      }
    >
      {on ? (
        <Swatches on={on.colour} pick={(c) => s.pot(on.id as Role, c)} />
      ) : (
        <div class="bld-sets">
          {PAINT_SETS.map((x) => {
            const p = x.paint;
            const same = Object.entries(p).every(([role, c]) => colourIn(paint, role as Role) === c);
            return (
              <button
                key={x.id}
                aria-pressed={same}
                data-testid={`builder-set-paint-${x.id}`}
                onClick={() => s.paintSet(x)}
              >
                <span class="bld-set-house" aria-hidden="true">
                  <i style={{ '--c': hexOf(p.roof!) }} />
                  <i style={{ '--c': hexOf(p.wall!) }} />
                  <i style={{ '--c': hexOf(p.door!) }} />
                  <i style={{ '--c': hexOf(p.awning!) }} />
                </span>
                {x.name}
              </button>
            );
          })}
        </div>
      )}
    </Frame>
  );
}

// ---- more of it, and moving by steps

function RepeatPanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const u = s.recipe.pieces[s.i];
  if (!u) return null;
  const [across, up] = [u.row?.[0] ?? 1, u.up?.[0] ?? 1];
  return (
    <Frame studio={studio} title={`${s.nameOf()}: more of it`}>
      {s.sits(s.i) === 'wall' && across * up === 1 && (
        <button class="bld-wide" data-testid="builder-fill" onClick={() => s.fill()}>
          Fill the wall with them
        </button>
      )}
      <Stepper
        name="In a row"
        value={String(across)}
        testid="builder-row"
        least={across <= 1}
        less={() => s.repeat('row', -1)}
        more={() => s.repeat('row', 1)}
      />
      {u.p !== 'ground' && (
        <Stepper
          name="One above another"
          value={String(up)}
          testid="builder-up"
          least={up <= 1}
          less={() => s.repeat('up', -1)}
          more={() => s.repeat('up', 1)}
        />
      )}
      {across * up > 1 && (
        <button class="bld-wide" data-testid="builder-apart" onClick={() => s.apart()}>
          Take them apart, to change one alone
        </button>
      )}
    </Frame>
  );
}

function MovePanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const go = (x: number, y: number) => () => s.nudge(x, y, studio.view?.eye() ?? [0, -1]);
  const wall = s.sits(s.i) === 'wall';
  return (
    <Frame studio={studio} title={`${s.nameOf()}: a little at a time`}>
      <div class="bld-pad">
        <Hold label={wall ? 'Up' : 'Away'} testid="builder-nudge-up" go={go(0, 1)}>
          <IconUp />
        </Hold>
        <Hold label="Left" testid="builder-nudge-left" go={go(-1, 0)}>
          <IconLeft />
        </Hold>
        <button
          class="bld-step"
          aria-label="To the middle"
          data-testid="builder-middle"
          onClick={() => s.middle()}
        >
          <IconMiddle />
        </button>
        <Hold label="Right" testid="builder-nudge-right" go={go(1, 0)}>
          <IconRight />
        </Hold>
        <Hold label={wall ? 'Down' : 'Nearer'} testid="builder-nudge-down" go={go(0, -1)}>
          <IconDown />
        </Hold>
      </div>
      <p class="bld-tip">Or drag it on the building.</p>
    </Frame>
  );
}

// ---- the plot

export const PLOTS = [
  { size: 1, name: 'Small', note: '8 m' },
  { size: 2, name: 'Medium', note: '16 m' },
  { size: 3, name: 'Large', note: '24 m' },
  { size: 4, name: 'Huge', note: '32 m' },
] as const;

const COVERS = [
  { id: 'grass', name: 'Grass' },
  { id: 'paving', name: 'Paving' },
  { id: 'asphalt', name: 'Tarmac' },
  { id: 'water', name: 'Water' },
] as const;

/** The buildings of the city a plot can be made for: placed ones that can take a look, war's apart. */
export const LOOKS = CIVIC_DEFS.filter(
  (d) => canHaveLook(d.id) && !d.military && d.w <= 48 && d.d <= 48 && d.w >= 4 && d.d >= 4,
).sort((a, b) => (a.name < b.name ? -1 : 1));

export function PlotChoice(p: { target: CustomTarget; pick: (t: CustomTarget) => void }) {
  const { target } = p;
  return (
    <div class="bld-plots">
      <div class="bld-plot-row" role="radiogroup" aria-label="Plot">
        {PLOTS.map((x) => (
          <button
            key={x.size}
            role="radio"
            aria-checked={target.kind === 'landmark' && target.size === x.size}
            data-testid={`builder-plot-${x.size}`}
            onClick={() => p.pick({ kind: 'landmark', size: x.size })}
          >
            <i style={{ '--n': x.size }} aria-hidden="true" />
            <b>{x.name}</b>
            <small>{x.note}</small>
          </button>
        ))}
      </div>
      <label class="bld-look">
        <span>Or a new look for</span>
        <select
          value={target.kind === 'look' ? target.def : ''}
          data-testid="builder-plot-look"
          onChange={(e) => {
            const def = e.currentTarget.value;
            if (def) p.pick({ kind: 'look', def });
          }}
        >
          <option value="">a building of the city’s…</option>
          {LOOKS.map((d) => (
            <option key={d.id} value={d.id}>
              {`${d.name} (${d.w} × ${d.d} m)`}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function PlotPanel({ studio }: { studio: Studio }) {
  const s = studio.session!;
  const r = s.recipe;
  const base = r.pieces[baseOf(r)];
  return (
    <Frame studio={studio} title="Plot">
      <PlotChoice target={studio.work!.target} pick={(t) => studio.aim(t)} />
      <Chips
        name="Ground"
        testid="builder-cover"
        on={base ? String(settingsOf(base).of) : ''}
        of={COVERS}
        pick={(id) => s.cover(id)}
      />
    </Frame>
  );
}

/** What a target is called on a button. */
export const targetWords = (t: CustomTarget): string =>
  t.kind === 'landmark'
    ? `${PLOTS[t.size - 1]!.name.toLowerCase()} landmark`
    : (CIVIC.get(targetId(t))?.name.toLowerCase() ?? 'building');
