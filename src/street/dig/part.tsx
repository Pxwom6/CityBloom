import { useLayoutEffect, useRef } from 'preact/hooks';
import { typingIn } from '../../client/keys';
import type { DigEffects } from '../../render/dig/show';
import { GNOMES, tall } from '../../render/dig/gnomes';
import { toCity, toLot } from '../../render/dig/hole';
import { DEEPEST, floorAt } from '../../render/dig/pit';
import { nextPiece } from '../../render/dig/where';
import { useGameUpdates } from '../../ui/hooks';
import type { Offer, StreetHost, StreetPart } from '../parts';
import type { Post } from '../solid';
import { Brushing } from './brushing';
import { Watching } from './watching';

/**
 * Something under the hill, from down there (docs/plans/the-dig.md): a brush to pick up by any piece with earth on it,
 * what stands in the pit to walk round, and its gnomes, who only move when nobody looks.
 */

/** So near a piece there is a brush for it (m). */
const REACH = 3.4;

export function dig(street: StreetHost): StreetPart {
  const { game } = street;
  const watching = new Watching((words) => street.say(words));
  const posts: Post[] = [];
  let had: readonly unknown[] = [];

  const here = (): DigEffects | null => {
    const e = game.renderer.dig.effects;
    return e?.army && e.at && e.pit ? e : null;
  };
  const brush = (e: DigEffects) => {
    street.lens = new Brushing(street, e, BrushView);
    game.drawNow();
  };

  return {
    frame(dt) {
      const e = here();
      const lens = street.lens instanceof Brushing ? street.lens : null;
      lens?.frame(dt);
      const { place } = street;
      if (!e) {
        if (posts.length) posts.length = 0;
        return;
      }
      if (!place.besides.includes(posts)) place.besides.push(posts);
      const army = e.army!;
      const at = e.at!;
      const me = toLot(at, street.self.x, street.self.z);
      const near = Math.max(Math.abs(me.x), Math.abs(me.z)) < 40;
      army.lookFrom(near ? me : null);
      // (Where they stand, for whoever walks into one. A hat that is all there is of him is as good as a gnome.)
      const now = army.shown.map((k) => army.stood[k]!);
      if (had.length !== now.length || army.shifted) {
        army.shifted = false;
        had = now;
        posts.length = 0;
        army.shown.forEach((k) => {
          const g = GNOMES[k]!;
          const p = toCity(at, army.stood[k]!.x, army.stood[k]!.z);
          posts.push({ x: p.x, z: p.z, r: 0.5 * g.size, y0: at.y + DEEPEST, y1: at.y + DEEPEST + tall(g) });
        });
      }
      if (!near) return;
      const friends = [...(game.mates.here?.friends.values() ?? [])].flatMap((f) => (f.at ? [f.at] : []));
      watching.frame(dt, { army, at, camera: game.renderer.camera, me: street.self, friends, busy: !!lens });
    },
    noCar() {
      const e = here();
      if (!e) return false;
      const me = toLot(e.at!, street.self.x, street.self.z);
      return floorAt(e.army!.state, me.x, me.z) !== null;
    },
    offer(): Offer | null {
      const e = here();
      const d = e?.pit?.dig;
      if (!e || !d || street.lens || street.car || e.pit!.flooded || e.pit!.damage > 0) return null;
      const me = toLot(e.at!, street.self.x, street.self.z);
      if (floorAt(d.state, me.x, me.z) === null) return null;
      // Any lump of any piece will do to begin with; the brush then goes from one to the next.
      const lumps = e.army!.earth.filter((o) => !(d.free & (1 << o.piece)));
      const away = Math.min(
        ...lumps.map((o) => Math.hypot(GNOMES[o.gnome]!.x - me.x, GNOMES[o.gnome]!.z - me.z)),
      );
      if (!nextPiece(d) || away > REACH) return null;
      return { label: 'Brush', note: 'It’s under there', away, go: () => brush(e) };
    },
    dispose() {
      if (street.lens instanceof Brushing) street.lens.dispose();
      street.lens = null;
      here()?.army!.lookFrom(null);
    },
  };
}

/** Over the picture while they brush: the whole of it takes a finger, and there are two buttons. */
function BrushView({ street }: { street: StreetHost }) {
  const game = useGameUpdates(100);
  const pad = useRef<HTMLDivElement>(null);
  const brush = street.lens instanceof Brushing ? street.lens : null;
  useLayoutEffect(() => {
    const el = pad.current;
    if (!el || !brush) return;
    const fingers = new Map<number, { x: number; y: number }>();
    const rub = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      brush.rub(((x - r.left) / r.width) * 2 - 1, 1 - ((y - r.top) / r.height) * 2);
    };
    const down = (e: PointerEvent) => {
      if (e.button > 0) return;
      e.preventDefault();
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        // (A press made by a page has no pointer to hold.)
      }
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      rub(e.clientX, e.clientY);
    };
    const move = (e: PointerEvent) => {
      const f = fingers.get(e.pointerId);
      if (!f) return;
      // (A quick finger is told of now and then: all of the way it went is rubbed.)
      const n = Math.max(1, Math.ceil(Math.hypot(e.clientX - f.x, e.clientY - f.y) / 14));
      for (let k = 1; k <= Math.min(n, 40); k++)
        rub(f.x + ((e.clientX - f.x) * k) / n, f.y + ((e.clientY - f.y) * k) / n);
      f.x = e.clientX;
      f.y = e.clientY;
    };
    const up = (e: PointerEvent) => void fingers.delete(e.pointerId);
    const key = (on: boolean) => (e: KeyboardEvent) => {
      if (e.code !== 'Space' || typingIn(e)) return;
      e.preventDefault();
      brush.held = on;
    };
    const [press, lift] = [key(true), key(false)];
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', press);
    window.addEventListener('keyup', lift);
    return () => {
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', press);
      window.removeEventListener('keyup', lift);
      brush.held = false;
    };
  }, [brush]);
  if (!brush) return null;
  const { out, all } = brush.count;
  const first = out === 0 && !brush.said;
  return (
    <div class="brush-view" data-testid="brush">
      <div class="brush-pad" ref={pad} data-testid="brush-pad" />
      <div class="brush-top">
        <div
          class="brush-pips"
          role="img"
          aria-label={`${out} of ${all} out`}
          data-testid="brush-count"
          data-out={out}
        >
          {Array.from({ length: all }, (_, k) => (
            <i key={k} data-on={k < out ? '' : undefined} />
          ))}
        </div>
        {(brush.said || first) && (
          <div class="brush-said" data-testid="brush-said" role="status" key={brush.said ?? 'first'}>
            {brush.said ?? 'Rub the earth off'}
          </div>
        )}
      </div>
      <div class="brush-foot">
        <button class="street-big act" data-testid="brush-leave" onClick={() => brush.leave()}>
          Get up
        </button>
        {brush.said && !brush.over && (
          <button
            class="street-big act offer"
            data-testid="brush-next"
            onClick={() => {
              brush.next();
              game.drawNow();
            }}
          >
            Next
          </button>
        )}
      </div>
    </div>
  );
}
