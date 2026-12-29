import { LANDS_WEEK } from '../data/challenges';
import { CIVIC, type CivicCategory, type CivicDef } from '../data/civic';
import { civicOn } from '../data/lands';
import { ROAD_TYPES, isRail } from '../data/roads';
import type { Command, CommandResult } from '../sim/commands';
import { pointInRect, rectsOverlap, type ORect, type Vec2 } from '../sim/geom';
import type { OverlayMap } from '../sim/systems/overlays';
import { several } from '../sim/words';
import {
  backsOnWater,
  civicRect,
  deadEnds,
  hasItsWater,
  roadEndPose,
  roadsidePose,
} from '../sim/world/civic';
import { upkeepHere } from '../client/upkeep';
import type { Game } from '../game';
import { nameInSentence } from '../ui/warWords';
import { CLICK_SLOP, footprint, type Tool, type ToolPointer, type ToolQuestion } from './tool';
import { zooOffers, zooSnap } from './zooPlace';
import { openMap } from '../ui/onMap';

/** How near a road's end the pointer is for a pump or a pier to go on past it, into the water there (m along the road). */
const END_REACH = 40;

/**
 * What a groundwater pump would give where it stands, or where a pier's boats would go, for the hint: "" for a
 * building the site doesn't change. `cutOff`: the road it would face can't reach the highway.
 */
export function givesHere(res: Pick<CommandResult, 'info'>, cutOff = false): string {
  const joins = res.info?.joins as number | undefined;
  // A ferry pier (City Life): the boats need somewhere to go, and join roads that no bridge does.
  if (joins !== undefined) {
    const opens = res.info?.opens as 'here' | 'there' | undefined;
    if (opens === 'here') return ' · boats will join this road to the highway: homes can grow here';
    if (opens === 'there') return ' · boats will join the roads across the water to the highway';
    if (res.info?.far) return ' · too far for a ferry from the other piers: build one on the way first';
    if (joins && cutOff) return ' · no pier on this water has a road to the highway yet';
    return joins
      ? ' · on the same water as another pier'
      : ' · the first on this water: build a second to sail to';
  }
  // An oil well on the desert (City Life): the middle of a field pays, its edge doesn't.
  const sells = res.info?.sells as number | undefined;
  if (sells !== undefined) return ` · pays about $${sells.toLocaleString('en-US')} a month here`;
  const g = res.info?.gives as { water: number; of: number } | undefined;
  if (!g) return '';
  const foul = res.info?.foul ? ', but the ground here is polluted' : '';
  return ` · about ${g.water.toLocaleString('en-US')} of ${g.of.toLocaleString('en-US')} water here${foul}`;
}

/** The verb after a building's name: a power plant costs, wind turbines cost. */
const costs = (name: string): string => (several(name) ? 'cost' : 'costs');
/** And the whole of it: "costs $5,000", or, of what is a present (the mayor's house), "is free". */
const priced = (name: string, n: number): string =>
  n ? `${costs(name)} $${n.toLocaleString('en-US')}` : several(name) ? 'are free' : 'is free';

/** What a building here would clear, for the hint and a finger's question: "" if nothing is in its way. */
function replaces(res: Pick<CommandResult, 'info'> | undefined): string {
  const n = (res?.info?.demolish as number | undefined) ?? 0;
  return n ? `replaces ${n} building${n > 1 ? 's' : ''}` : '';
}

/** What a big project's site costs besides its stages: the ground levelled for it, paid with the first. */
function levelling(res: Pick<CommandResult, 'info'> | undefined): number {
  return (res?.info?.earth as { cost: number } | null | undefined)?.cost ?? 0;
}

/**
 * Place civic buildings. The footprint snaps to the side of the nearest road, facing it, and
 * slides along it with the cursor. Validity and cost come from sim previews.
 */
export class PlaceTool implements Tool {
  readonly id = 'place';
  readonly usesLeftDrag = false;
  readonly clickOnly = true;
  category: CivicCategory = 'power';
  def = 'wind';
  /**
   * A building is picked and follows the cursor (P4). False while a category is only open to choose
   * from: the map does nothing until a building button is pressed.
   */
  armed = false;
  /** A player's own model the building wears (M46: a landmark of their own), by its hash. */
  look: string | null = null;
  private pose: { x: number; z: number; angle: number; side: 1 | -1 } | null = null;
  /** The road it faces. */
  private road: number | null = null;
  private seq = 0;
  private last: { seq: number; res: CommandResult } | null = null;
  private pointer = { x: 0, y: 0 };
  /** The ground under the pointer. */
  private ground: Vec2 | null = null;
  /**
   * What the mouse just built, and where on the screen: the spot is taken now, so nothing is shown (it
   * read "Overlaps another building" in red over every new building) until the mouse has moved off it.
   */
  private built: { x: number; y: number; rect: ORect } | null = null;
  /** The data map put on for the building in hand (where ore or ground water is), and the one it replaced. */
  private lent: { map: OverlayMap; was: OverlayMap | null } | null = null;
  /** Coverage preview: last requested pose key and whether a request is in flight. */
  private covKey = '';
  private covBusy = false;
  /** The civic building being moved (M14), or null when placing new ones. */
  moving: number | null = null;

  /** The question a finger's tap put (build it here?), while it is open. */
  private asked: ToolQuestion | null = null;

  constructor(private game: Game) {}

  activate(): void {}

  /** Take back the question a tap put: the tool was left, or the ghost moved on. */
  private dropQuestion(): void {
    if (this.asked && this.game.question === this.asked) {
      this.game.question = null;
      this.game.notify();
    }
    this.asked = null;
  }

  /** Put the footprint and its hint away (after a build by touch, or a no). */
  private clearGhost(): void {
    this.seq++;
    this.pose = null;
    this.last = null;
    this.covKey = '';
    this.game.renderer.ghost.showFootprint(null, 'ok');
    this.game.renderer.ghost.showCoverage(null);
    this.clearLinkGhost();
    this.game.setHint(null);
  }

  deactivate(): void {
    this.dropQuestion();
    this.putMapAway();
    this.built = null;
    // A preview still on its way back must not draw a footprint or a hint on the next tool (P11).
    this.seq++;
    this.armed = false;
    this.moving = null;
    this.pose = null;
    this.covKey = '';
    this.game.renderer.ghost.showFootprint(null, 'ok');
    this.game.renderer.ghost.showCoverage(null);
    this.clearLinkGhost();
    this.game.setHint(null);
  }

  /** The regional rail link (Phase 2 review) goes on the west edge, wherever along it the cursor is. */
  private get railLink(): boolean {
    return !!CIVIC.get(this.def)?.railLink;
  }

  private clearLinkGhost(): void {
    const g = this.game.renderer.ghost;
    g.showRoad(null, 'mainline', 'ok');
    g.showClear(null);
  }

  /** The link's preview: its track in from the regional line, its junction building, what it clears. */
  private showLink(res: CommandResult | undefined): void {
    const g = this.game.renderer.ghost;
    const def = CIVIC.get(this.def)!;
    const info = (res?.info ?? {}) as {
      track?: { a: Vec2; b: Vec2 };
      box?: { x: number; z: number; angle: number };
      clear?: { x: number; z: number; hw: number; hd: number; angle: number }[];
    };
    const state = !res ? 'pending' : res.ok ? 'ok' : 'bad';
    if (info.track) {
      const { a, b } = info.track;
      g.showRoad([{ a, b, c: { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 } }], 'mainline', state);
    }
    if (info.box) g.showFootprint({ ...info.box, hw: def.w / 2, hd: def.d / 2 }, state, 6);
    g.showClear(info.clear ?? null);
  }

  cancel(): boolean {
    if (this.asked && this.game.question === this.asked) {
      this.game.answer(false);
      return true;
    }
    if (this.moving === null) return false;
    // Escape puts a building being moved back where it was (nothing has changed yet).
    this.stopMove();
    return true;
  }

  startMove(civicId: number, def: string): void {
    this.setDef(def);
    this.moving = civicId;
    this.last = null;
    // (A mouse has the outline under it at once, with its words. A finger pressed Move, and only the sheet went.)
    if (this.game.pointerType === 'touch')
      this.game.toast(`Tap where the ${CIVIC.get(def)!.name.toLowerCase()} should go`, 'info', 5000);
    this.game.notify();
  }

  /** City buildings have gone (burnt down, or cleared by a friend): one being moved is let go of, and it is said. */
  gone(): void {
    if (this.moving === null || this.game.world.civics.has(this.moving)) return;
    this.stopMove();
    this.game.toast('The move is off: that building isn’t there any more', 'bad', 5000);
  }

  private stopMove(): void {
    this.moving = null;
    this.pose = null;
    this.game.renderer.ghost.showFootprint(null, 'ok');
    this.game.renderer.ghost.showCoverage(null);
    this.game.setHint(null);
    this.game.tools.use('select');
  }

  /**
   * Open a category's buildings in the toolbar without picking one (P4), so a click on the map right
   * after opening it builds nothing. Whatever tool, or building being moved, was out is dropped.
   */
  browse(category: CivicCategory): void {
    const tools = this.game.tools;
    tools.use('select');
    this.category = category;
    this.armed = false;
    tools.use('place');
  }

  setDef(id: string): void {
    // One being moved, or a question about the last one, is let go of: it went where the new one was put.
    this.moving = null;
    this.dropQuestion();
    this.clearGhost();
    this.def = id;
    this.look = null;
    this.armed = true;
    this.category = CIVIC.get(id)!.category;
    this.last = null;
    this.built = null;
    this.showSites();
    this.game.notify();
  }

  /**
   * Mines and wells go on deposits, and a pump gives more the more water lies under it: show where with
   * the building in hand. The map goes with the tool, or the next building, unless the player has chosen
   * another since.
   */
  private showSites(): void {
    const def = CIVIC.get(this.def)!;
    const map: OverlayMap | null = def.resource ? 'resources' : def.groundwater ? 'groundwater' : null;
    const overlay = this.game.overlay;
    if (map && this.lent?.map === map && overlay.active === map) return;
    this.putMapAway();
    if (!map || overlay.active === map) return;
    this.lent = { map, was: overlay.active };
    overlay.set(map);
  }

  /** Is this the building that is picked (wearing this model of the player's own, or the game's look)? */
  holds(def: string, look: string | null = null): boolean {
    return this.armed && this.def === def && this.look === look;
  }

  /** Is the data map on show the one the building in hand put there? */
  get lending(): boolean {
    return !!this.lent && this.game.overlay.active === this.lent.map;
  }

  private putMapAway(): void {
    const lent = this.lent;
    this.lent = null;
    if (lent && this.game.overlay.active === lent.map) this.game.overlay.set(lent.was);
  }

  /** Is the mouse still on what it just built (or hardly moved since)? */
  private onBuilt(b: { x: number; y: number; rect: ORect }): boolean {
    if (Math.hypot(this.pointer.x - b.x, this.pointer.y - b.y) <= CLICK_SLOP) return true;
    return !!this.ground && pointInRect(this.ground, b.rect);
  }

  /** Place a building wearing a player's own model (M46): a landmark of theirs, by its hash. */
  setOwn(def: string, hash: string): void {
    this.setDef(def);
    this.look = hash;
    // A landmark of the player's own is chosen among the city's landmarks.
    if (CIVIC.get(def)?.category === 'custom') this.category = 'landmark';
    this.game.notify();
  }

  /** The player's own model `hash` was deleted: in hand, it would go up in the game's look, so it is put down. */
  deleted(hash: string): void {
    if (this.look !== hash) return;
    this.look = null;
    this.armed = false;
    if (this.game.tools.activeId === 'place') this.game.tools.use('select');
    this.game.notify();
  }

  /** The building's name in hints: a player's own model goes by its name. */
  private nameOf(): string {
    const own = this.look ? this.game.buildings.get(this.look) : undefined;
    return own?.name ?? CIVIC.get(this.def)!.name;
  }

  private command(): Command | null {
    if (!this.armed || !this.pose) return null;
    if (this.railLink) return { type: 'buildRailLink', z: Math.round(this.pose.z) };
    if (this.moving !== null) return { type: 'moveBuilding', id: this.moving, ...this.pose };
    return { type: 'placeBuilding', def: this.def, ...this.pose, ...(this.look ? { look: this.look } : {}) };
  }

  /** The hint for the current preview: what it costs, or why it can't go here. */
  private hintFor(res: CommandResult | undefined): void {
    const def = civicOn(this.game.world.land, this.def)!;
    const clearing = replaces(res) && ` · ${replaces(res)}`;
    if (this.moving !== null) {
      const text = !res
        ? `Move the ${nameInSentence(def.name)} · Esc to leave it`
        : res.ok
          ? `Move the ${nameInSentence(def.name)} here · $${res.cost.toLocaleString('en-US')}${givesHere(res, this.cutOff())}${clearing}`
          : res.reason;
      this.game.setHint({ ...this.pointer, text, tone: !res ? 'info' : res.ok ? 'ok' : 'bad' });
      return;
    }
    const runs = upkeepHere(this.game.world, def.upkeep);
    const upkeep = runs ? ` · $${runs.toLocaleString('en-US')}/mo upkeep` : '';
    // Big projects (M17): the first stage is paid now, the rest as each stage starts.
    const p = def.project;
    // (Once it is known what it costs here, that: with the ground levelled for it, as the bill will say.)
    const cost = res?.ok ? res.cost : def.cost;
    const price = p
      ? `$${(p.stages[0]!.cost + levelling(res)).toLocaleString('en-US')} now for the ${p.stages[0]!.name.toLowerCase()}, $${p.stages
          .reduce((a, s) => a + s.cost, levelling(res))
          .toLocaleString('en-US')} in all over ${p.stages.reduce((a, s) => a + s.months, 0)} months`
      : cost
        ? `$${cost.toLocaleString('en-US')}`
        : 'free';
    if (!res)
      this.game.setHint({
        ...this.pointer,
        text: `${this.nameOf()} · ${price}`,
        tone: 'info',
      });
    else if (res.ok)
      this.game.setHint({
        ...this.pointer,
        text: `${this.nameOf()} · ${price}${upkeep}${givesHere(res, this.cutOff())}${clearing}`,
        tone: 'ok',
      });
    else {
      // (A finger that has just picked it hasn't seen a price anywhere yet.)
      const bill = (p ? p.stages[0]!.cost : def.cost).toLocaleString('en-US');
      const text =
        res.reason === 'Not enough money'
          ? `${res.reason}: ${this.nameOf()} ${costs(this.nameOf())} $${bill}`
          : res.reason;
      this.game.setHint({ ...this.pointer, text, tone: 'bad' });
    }
  }

  /** Is the road it faces one that can't reach the highway? */
  private cutOff(): boolean {
    return this.road !== null && this.game.world.roadIslands().of.has(this.road);
  }

  private computePose(p: { x: number; z: number }): void {
    const def = CIVIC.get(this.def)!;
    this.road = null;
    if (def.railLink) {
      this.pose = { x: 14, z: p.z, angle: 0, side: 1 };
      return;
    }
    // A zoo's enclosures join on to one another: the road is the gate's to face.
    if (def.zoo && def.zoo.part !== 'gate') {
      this.pose = zooSnap(this.game.world, def.id, p, this.moving);
      return;
    }
    const net = this.game.world.net;
    // Stations face a railway, tram depots a road with tram track, everything else a road (M20).
    const faces = (id: number) => {
      const seg = net.segment(id);
      const t = ROAD_TYPES[seg.type];
      if (def.track === 'rail') return isRail(seg.type) && t.buildable;
      return t.buildable && !isRail(seg.type) && (!def.tram || !!seg.tram);
    };
    const hit =
      net.nearestSegment(p, def.d + 30, faces) ??
      (def.tram ? net.nearestSegment(p, def.d + 30, (id) => ROAD_TYPES[net.segment(id).type].access) : null);
    if (!hit) {
      this.pose = { x: p.x, z: p.z, angle: 0, side: 1 };
      return;
    }
    this.road = hit.seg;
    const curve = net.curve(hit.seg);
    // A pier goes on where a road ends at the shore (City Life), with the pointer out beyond its end.
    if (def.waterfront === 'pier' && (hit.s < 1 || hit.s > curve.length - 1)) {
      const end = hit.s < 1 ? 0 : 1;
      const seg = net.segment(hit.seg);
      const at = end ? seg.b : seg.a;
      const node = net.node(at);
      const t = curve.tangentAt(end ? curve.length : 0);
      const beyond = ((p.x - node.x) * t.x + (p.z - node.z) * t.z) * (end ? 1 : -1);
      if (net.segmentsAt(at).length === 1 && beyond > net.halfWidth(hit.seg)) {
        this.pose = roadEndPose(net, hit.seg, end, def.d);
        return;
      }
    }
    const t = curve.tangentAt(hit.s);
    const left = { x: t.z, z: -t.x };
    const side: 1 | -1 = (p.x - hit.x) * left.x + (p.z - hit.z) * left.z >= 0 ? 1 : -1;
    const s = Math.max(def.w / 2, Math.min(curve.length - def.w / 2, hit.s));
    const beside = (at: 1 | -1) => roadsidePose(net, hit.seg, curve.length > def.w ? s : hit.s, at, def.d);
    const shore = def.waterfront === 'pier' || (def.bank && !this.oldBanks);
    this.pose = (shore && this.shorePose(hit, beside(side), beside(-side as 1 | -1))) || beside(side);
  }

  /**
   * A weekly challenge from before week 56 still wants all of a river pump on dry land (`checkPlacement`), as its
   * runs were played: turned to the water there, it could not be built beside a street along the shore at all.
   */
  private get oldBanks(): boolean {
    const sc = this.game.world.stats.scenario;
    return sc?.status === 'playing' && (sc.challenge?.week ?? LANDS_WEEK) < LANDS_WEEK;
  }

  /**
   * The river pump, the sewage outflow and the piers go in with their backs in the water, the only way round they
   * work: beside the road (`here`, the side the pointer is on, or `across` it), or straight on where it ends at the
   * shore, whichever has the water. Null if none has.
   */
  private shorePose(
    hit: { seg: number; s: number },
    here: NonNullable<PlaceTool['pose']>,
    across: NonNullable<PlaceTool['pose']>,
  ): PlaceTool['pose'] {
    const { net } = this.game.world;
    const def = CIVIC.get(this.def)!;
    const past = (end: 0 | 1) => (end ? net.curve(hit.seg).length - hit.s : hit.s);
    // (Not where something stands already: with a pier at the end of the street, a pump pointed at beside the street
    // was drawn over the pier, and "Overlaps another building" was all it said.)
    const ends = deadEnds(net, hit.seg, def.d)
      .filter((e) => past(e.end) < END_REACH && this.free(e.pose))
      .map((e) => e.pose);
    // (A pier is pointed at the end of its street: "Too far from the water: run a road down to the shore", it said
    // there, of a road that did. One in water too shallow for it stays there too, to say so.)
    const poses = def.bank ? [here, across, ...ends] : [here, ...ends, across];
    const h = (x: number, z: number) => this.game.world.heightAt(x, z);
    const by = (has: typeof hasItsWater) => poses.find((at) => has(h, { ...at, def: this.def }));
    return by(hasItsWater) ?? by(backsOnWater) ?? null;
  }

  /** Is there no city building in the way at a pose (but the one being moved)? */
  private free(at: NonNullable<PlaceTool['pose']>): boolean {
    const lot = civicRect({ ...at, def: this.def }, 0.5);
    for (const c of this.game.world.civics.values())
      if (c.id !== this.moving && rectsOverlap(lot, civicRect(c))) return false;
    return true;
  }

  /**
   * Draw the footprint and hint for where the building is now and ask the sim about it: resolves
   * with its answer, or null if the footprint has moved on (or there is nothing to ask).
   */
  private refresh(): Promise<CommandResult | null> {
    const def = CIVIC.get(this.def)!;
    const cmd = this.command();
    const g = this.game.renderer.ghost;
    if (cmd?.type === 'buildRailLink') {
      this.hintFor(this.last?.res);
      const seq = ++this.seq;
      return this.game.client.preview(cmd).then((r) => {
        if (seq !== this.seq) return null;
        this.last = { seq, res: r };
        this.showLink(r);
        this.hintFor(r);
        return r;
      });
    }
    if (!cmd || (cmd.type !== 'placeBuilding' && cmd.type !== 'moveBuilding')) {
      g.showFootprint(null, 'ok');
      return Promise.resolve(null);
    }
    const res = this.last?.res;
    const state = !res ? 'pending' : res.ok ? 'ok' : 'bad';
    g.showFootprint({ x: cmd.x, z: cmd.z, hw: def.w / 2, hd: def.d / 2, angle: cmd.angle }, state, 8);
    this.hintFor(res);
    this.previewCoverage();
    const seq = ++this.seq;
    return this.game.client.preview(cmd).then((r) => {
      if (seq !== this.seq) return null;
      this.last = { seq, res: r };
      const st = r.ok ? 'ok' : 'bad';
      g.showFootprint({ x: cmd.x, z: cmd.z, hw: def.w / 2, hd: def.d / 2, angle: cmd.angle }, st, 8);
      this.hintFor(r);
      return r;
    });
  }

  /** Ask the sim what a service building here would cover and shade those roads (throttled). */
  private previewCoverage(): void {
    const def = CIVIC.get(this.def)!;
    const pose = this.pose;
    const g = this.game.renderer.ghost;
    if (!def.service || !pose) {
      g.showCoverage(null);
      this.covKey = '';
      return;
    }
    const key = `${def.id}:${Math.round(pose.x / 4)}:${Math.round(pose.z / 4)}:${pose.side}`;
    if (key === this.covKey || this.covBusy) return;
    this.covKey = key;
    this.covBusy = true;
    void this.game.client
      .query<{ seg: number; v: number[] }[]>({ type: 'coveragePreview', def: def.id, ...pose })
      .then((res) => {
        this.covBusy = false;
        // (Nor over a building just built, whose footprint was put away meanwhile.)
        if (this.game.tools.activeId !== 'place' || this.def !== def.id || !this.pose) return;
        const net = this.game.world.net;
        const list = res
          .filter((r) => net.st.segments.has(r.seg))
          .map((r) => {
            const seg = net.segment(r.seg);
            const half = ROAD_TYPES[seg.type].width / 2 + 1;
            return { curve: net.curve(r.seg), v: r.v, half, deck: this.game.world.deckOf(r.seg) };
          });
        g.showCoverage(list);
        // The cursor may have moved on while we waited.
        if (this.pose !== pose) this.previewCoverage();
      })
      // (No shading this time; the next spot asks again. It was never asked again.)
      .catch(() => {
        this.covBusy = false;
      });
  }

  pointerMove(p: ToolPointer): void {
    this.pointer = { x: p.clientX, y: p.clientY };
    if (!this.armed) {
      this.game.setHint({ ...this.pointer, text: 'Pick a building from the bar below', tone: 'info' });
      return;
    }
    if (!p.ground) return;
    this.ground = p.ground;
    if (this.built && this.onBuilt(this.built)) return;
    this.built = null;
    // The footprint moves on: a question about where it was goes.
    this.dropQuestion();
    this.computePose(p.ground);
    void this.refresh();
  }

  pointerDown(p: ToolPointer): void {
    // (The second click of a double click is on what the first one built: it beeped, and said so in red.)
    if (!this.armed || p.button !== 0 || p.again || !p.ground) return;
    this.pointer = { x: p.clientX, y: p.clientY };
    this.ground = p.ground;
    this.computePose(p.ground);
    const cmd = this.command();
    if (cmd) this.build(cmd, false);
  }

  /**
   * A finger's tap: the footprint goes where it would stand (it snaps to the road, so not always
   * under the finger, which covers the spot anyway) with its hint, and a card asks before anything
   * is built or paid. A tap elsewhere moves the footprint and asks again; a spot that won't do says
   * why and asks nothing.
   */
  tap(p: ToolPointer): void {
    this.pointer = { x: p.clientX, y: p.clientY };
    if (!this.armed) {
      this.game.setHint({ ...this.pointer, text: 'Pick a building from the bar below', tone: 'info' });
      return;
    }
    const ground = p.ground;
    if (!ground) return;
    this.dropQuestion();
    this.computePose(ground);
    this.last = null;
    this.askHere(ground);
  }

  /**
   * By touch, the next piece of the zoo is offered as soon as it is picked, at the best place there is: one tap
   * on the animal, one on Build it. Anywhere else is a tap on the map away.
   */
  async offer(): Promise<void> {
    const { game, def } = this;
    const { world } = game;
    this.dropQuestion();
    for (const pose of zooOffers(world, def).slice(0, 8)) {
      const r = await game.client.preview({ type: 'placeBuilding', def, ...pose });
      if (game.tools.activeId !== 'place' || !this.armed || this.def !== def) return;
      if (!r.ok) continue;
      this.pose = pose;
      this.last = null;
      const c = game.renderer.controller;
      const at = c.groundToScreen(pose.x, pose.z);
      const { free } = openMap();
      const mid = { x: (free.left + free.right) / 2, y: (free.top + free.bottom) / 2 };
      const [mx, my] = [(free.right - free.left) * 0.2, (free.bottom - free.top) * 0.25];
      const seen =
        at.x > free.left + mx && at.x < free.right - mx && at.y > free.top + my && at.y < free.bottom - my;
      if (!seen) c.setPose({ x: pose.x, z: pose.z });
      this.pointer = seen ? at : mid;
      this.askHere(pose);
      return;
    }
    game.toast('No room left beside your zoo: clear some space next to it', 'bad', 5000);
  }

  /** Ask before building where the footprint is now. */
  private askHere(ground: Vec2): void {
    const cmd = this.command();
    if (!cmd) return;
    const defId = this.def;
    void this.refresh().then((r) => {
      if (!r?.ok || this.game.tools.activeId !== 'place' || this.def !== defId) return;
      const def = CIVIC.get(defId)!;
      const money = (n: number) => '$' + n.toLocaleString('en-US');
      const cost = costs(this.nameOf());
      const those = cmd.type !== 'moveBuilding' && cost === 'cost';
      const goes = those ? replaces(r).replace('replaces', 'replace') : replaces(r);
      const clearing = goes && ` and ${goes}`;
      const stages = def.project?.stages;
      const bill =
        cmd.type === 'moveBuilding'
          ? `Moving the ${nameInSentence(def.name)} here costs ${money(r.cost)}${clearing}.`
          : stages
            ? `${this.nameOf()} here ${cost} ${money(stages[0]!.cost + levelling(r))} now, ${money(stages.reduce((a, s) => a + s.cost, levelling(r)))} in all${clearing && `,${clearing}`}.`
            : `${this.nameOf()} here ${priced(this.nameOf(), r.cost)}${clearing}.`;
      // What the spot gives (a pump's water, and whether the ground is polluted), as a mouse's label says.
      const gives = givesHere(r, this.cutOff()).replace(/^ · /, '');
      const text = gives ? `${bill} ${gives[0]!.toUpperCase()}${gives.slice(1)}.` : bill;
      const q: ToolQuestion = {
        ...this.pointer,
        text,
        yes: cmd.type === 'moveBuilding' ? 'Move it' : 'Build it',
        no: 'Cancel',
        danger: !!clearing,
        about:
          cmd.type === 'placeBuilding' || cmd.type === 'moveBuilding'
            ? footprint({ x: cmd.x, z: cmd.z, angle: cmd.angle, hw: def.w / 2, hd: def.d / 2 })
            : [ground],
        onYes: () => {
          this.asked = null;
          this.build(cmd, true);
        },
        onNo: () => {
          this.asked = null;
          this.clearGhost();
        },
      };
      this.asked = q;
      this.game.ask(q);
    });
  }

  /**
   * Build (or move) as previewed. The footprint is put away after: by touch with the tool, by mouse until
   * it moves off the new building.
   */
  private build(cmd: Command, touch: boolean): void {
    const moving = this.moving;
    const name = this.nameOf();
    const at = { ...this.pointer };
    const def = CIVIC.get(this.def)!;
    // In a shared city the answer takes its time, and nothing waits for it: the building is on show already
    // (`ahead.ts`), so by touch the tool is put down now, and by mouse there is nothing to outline over it.
    const now =
      !!this.game.net && moving === null && cmd.type === 'placeBuilding' && this.last?.res.ok === true;
    const early = now && touch && this.game.tools.active === this;
    if (early) this.game.tools.putDown();
    else if (now && !touch) this.standsAt(cmd, at, def);
    // (A move is done as soon as it is on show; a new building's own part of this waits for the city.)
    void this.game[moving !== null ? 'act' : 'dispatch'](cmd).then((r) => {
      if (r.ok && cmd.type === 'buildRailLink') {
        // One link a city: done, and the button leaves the toolbar.
        this.game.audio?.play('place');
        this.game.toast('Regional rail link laid: lay railway from its end to bring trains in', 'ok', 4000);
        this.game.tools.use('select');
        return;
      }
      if (r.ok) {
        this.game.audio?.play('place');
        this.game.toast(`${name} ${moving !== null ? 'moved' : 'built'}`, 'ok', 2000);
        if (moving !== null) {
          // (Another building may have been picked, or the tool left, while the move was on its way.)
          if (this.moving === moving) this.stopMove();
          return;
        }
        // There is one of these, and its card is what comes next.
        if (cmd.type === 'placeBuilding' && cmd.def === 'mayorhouse') return this.game.home.stands();
        // By touch it is put down: one finger moves the map again, and the row stays open for the next.
        // (Still in hand it read "Overlaps another building" over the building just built.) Unless the
        // player has something else in hand by now.
        if (touch) {
          if (!early && this.game.tools.active === this) this.game.tools.putDown();
          return;
        }
        // Nor is there anything to say with the mouse still on it.
        if (cmd.type === 'placeBuilding' && cmd.def === this.def && this.standsAt(cmd, at, def)) return;
      } else {
        this.game.audio?.play('error');
        // (Put away with the building: the page says why it didn't stand.)
        if (early) return;
        this.built = null;
        this.game.setHint({ ...this.pointer, text: r.reason, tone: 'bad' });
      }
      this.last = null;
      void this.refresh();
    });
  }

  /** The building stands with the mouse still on it: nothing to outline there. False once the mouse has moved off. */
  private standsAt(
    cmd: Extract<Command, { type: 'placeBuilding' }>,
    at: { x: number; y: number },
    def: CivicDef,
  ): boolean {
    const { x, z, angle } = cmd;
    const built = { ...at, rect: { x, z, angle, hw: def.w / 2, hd: def.d / 2 } };
    if (!this.onBuilt(built)) return false;
    this.clearGhost();
    this.built = built;
    return true;
  }

  pointerUp(): void {}
}
