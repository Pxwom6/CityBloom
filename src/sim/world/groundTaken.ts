import { ROAD_RULES } from '../../data/roads';
import { CELL, ROWS } from '../../data/zones';
import { DMath } from '../dmath';
import { pointRectDistance, rectsOverlap } from '../geom';
import { outcome, type Edit } from '../history';
import type { Sim } from '../sim';
import { parkCovers, parkTaken } from '../park/parkUndo';
import { civicDef, civicRect, lowerName, type Civic } from './civic';
import { keyBlock, keyIdx, Network, type RoadSegment } from './network';
import type { Box } from './spatial';

const BUILT = 'something else has been built there since';
/** How far along two roads that meet they run clear of each other, for each metre of their widths. */
const APART = 1 / DMath.sin((ROAD_RULES.minAngleDeg * Math.PI) / 180);

/**
 * Why an undo or a redo can't bring back a road, a wider road or a building: something else stands on the ground by
 * now. One player's edits are undone newest first, and this never comes up; in a shared city a friend may have laid a
 * street across the one cleared, with a junction nowhere and both streets' lots one on top of the other, put a school
 * beside an avenue since narrowed, or built the city's one stadium elsewhere. (Homes on lots that were there are
 * `applyEdit`'s own to find.)
 */
export function groundTaken(sim: Sim, edit: Edit, dir: 'undo' | 'redo'): string | null {
  const s = sim.state;
  const segments = outcome(s.net.segments, edit, dir, 'segments');
  const civics = outcome(s.civics, edit, dir, 'civics');
  const nodes = outcome(s.net.nodes, edit, dir, 'nodes');
  const corner = (id: number) => (nodes.has(id) ? nodes.get(id) : s.net.nodes.get(id));
  // (One whose corner a friend has cleared is `applyEdit`'s to refuse.)
  const roads = [...segments.values()].filter(
    (g): g is RoadSegment =>
      !!g && s.net.segments.get(g.id)?.type !== g.type && !!corner(g.a) && !!corner(g.b),
  );
  const comers = [...civics.values()].filter((c): c is Civic => {
    const now = c && s.civics.get(c.id);
    return !!c && !(now && now.x === c.x && now.z === c.z && now.angle === c.angle);
  });
  const others = [...s.civics.values()].filter((c) => !civics.has(c.id));
  // Only what is new is asked about: a road may run across a building's grounds that were there before it.
  const first = edit.since ?? Infinity;
  const returned = new Set(edit.back);
  const fresh = (id: number) => id >= first || returned.has(id);
  // The gate that goes, or stands elsewhere, would leave behind the zoo that is there by now (as `moveCivic` says).
  for (const [id, c] of civics) {
    const now = s.civics.get(id);
    if (!now || civicDef(now).zoo?.part !== 'gate' || (c && c.x === now.x && c.z === now.z)) continue;
    if (others.some((o) => civicDef(o).zoo && fresh(o.id))) return 'there is more of the zoo behind it now';
  }
  const park = parkTaken(sim, edit, dir);
  if (park) return park;
  if (!roads.length && !comers.length) return null;

  for (const c of comers)
    if (civicDef(c).unique && others.some((o) => o.def === c.def || (c.dig && o.dig)))
      return `the city has another ${lowerName(civicDef(c).name)} now`;

  const built = others.filter((c) => fresh(c.id));

  // What comes back, and the roads built since around it, as a network of their own.
  const blocks = outcome(s.net.blocks, edit, dir, 'blocks');
  const near = new Network({ nodes: new Map(), segments: new Map(), blocks: new Map() }, null, null);
  const add = (g: RoadSegment) => {
    for (const id of [g.a, g.b]) near.st.nodes.set(id, corner(id)!);
    near.st.segments.set(g.id, g);
    near.indexSegment(g);
    for (const id of [g.left, g.right]) {
      const b = blocks.get(id) ?? s.net.blocks.get(id);
      if (!b) continue;
      near.st.blocks.set(id, b);
      near.indexBlock(b);
    }
  };
  for (const g of roads) add(g);
  const reach = 2 * (ROWS + 1) * CELL;
  const boxes: Box[] = roads.map((g) => near.curve(g.id).bbox(near.halfWidth(g.id) + reach));
  for (const c of comers) {
    const r = DMath.hypot(civicDef(c).w, civicDef(c).d) / 2 + reach;
    boxes.push({ minX: c.x - r, minZ: c.z - r, maxX: c.x + r, maxZ: c.z + r });
  }
  const since = new Set<number>();
  for (const box of boxes)
    for (const id of sim.net.segHash.query(box)) if (fresh(id) && !segments.has(id)) since.add(id);
  for (const id of since) {
    const g = s.net.segments.get(id)!;
    // It stands on a corner that goes: a street carried on from the junction this road made.
    if (!corner(g.a) || !corner(g.b)) return BUILT;
    add(g);
  }

  const fence = parkCovers(
    sim,
    roads.map((g) => ({ curve: near.curve(g.id), half: near.halfWidth(g.id) })),
    comers,
  );
  if (fence) return fence;

  /** Does a road's surface run over a building's site? */
  const covers = (seg: number, c: { x: number; z: number; angle: number; def: string }) => {
    const { xs, zs } = near.curve(seg);
    const rect = civicRect(c, 1);
    for (let i = 0; i < xs.length; i++)
      if (pointRectDistance({ x: xs[i]!, z: zs[i]! }, rect) < near.halfWidth(seg)) return true;
    return false;
  };
  /** Do two roads run over each other, away from a corner they share? */
  const clash = (g: number, o: number) => {
    const wide = near.halfWidth(g) + near.halfWidth(o);
    const [p, q, curve, other] = [near.segment(g), near.segment(o), near.curve(g), near.curve(o)];
    if (p.deck || q.deck) return false;
    const from = p.a === q.a || p.a === q.b ? wide * APART : 0;
    const to = curve.length - (p.b === q.a || p.b === q.b ? wide * APART : 0);
    for (let i = 0; i < curve.xs.length; i++)
      if (curve.cum[i]! >= from && curve.cum[i]! <= to)
        if (other.project({ x: curve.xs[i]!, z: curve.zs[i]! }).d < wide - 0.5) return true;
    return false;
  };
  for (const g of roads) {
    for (const o of since) if (clash(g.id, o)) return BUILT;
    for (const c of built) if (covers(g.id, c)) return BUILT;
  }
  for (const c of comers) {
    for (const o of since) if (covers(o, c)) return BUILT;
    for (const o of built) if (rectsOverlap(civicRect(c, 1), civicRect(o))) return BUILT;
  }

  // Lots: those that come back under a road, a building or other lots built since, and those under what comes back.
  for (const b of near.st.blocks.values()) {
    const back = !since.has(b.seg);
    for (let i = 0; i < b.cols * ROWS; i++) {
      if (!b.valid[i]) continue;
      const rect = near.cellRect(b.id, i);
      for (const g of near.segHash.queryPoint(rect.x, rect.z, CELL))
        if (since.has(g) === back && near.cellOnRoad(b.id, i, g)) return BUILT;
      for (const c of back ? built : comers) if (rectsOverlap(rect, civicRect(c, 1))) return BUILT;
      if (back) continue;
      for (const k of near.cellHash.queryPoint(rect.x, rect.z, CELL * 1.5)) {
        const o = near.st.blocks.get(keyBlock(k))!;
        if (since.has(o.seg) || !o.valid[keyIdx(k)]) continue;
        if (rectsOverlap(rect, near.cellRect(o.id, keyIdx(k)))) return BUILT;
      }
    }
  }
  return null;
}
