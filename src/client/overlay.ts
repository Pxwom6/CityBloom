import type { JunctionTint, RoadTintPiece } from '../render/roadTint';
import { Color } from 'three';
import type { Game } from '../game';
import type { OverlayMap, OverlayResult } from '../sim/systems/overlays';
import { SERVICE_KINDS, type ServiceKind } from '../data/civic';
import { ROAD_TYPES, isRail } from '../data/roads';
import { JUNCTION, TRAFFIC } from '../data/balance';
import { hourOfDay } from '../sim/time';
import type { FalloutQuery } from '../sim/systems/fallout';
import { clickSlop } from '../tools/tool';
import { rampColor } from './ramps';

const tmp = new Color();

export const MAPS: { id: OverlayMap; name: string; group: string }[] = [
  { id: 'power', name: 'Power', group: 'Utilities' },
  { id: 'water', name: 'Water', group: 'Utilities' },
  { id: 'sewage', name: 'Sewage', group: 'Utilities' },
  { id: 'garbage', name: 'Garbage', group: 'Utilities' },
  { id: 'fire', name: 'Fire', group: 'Services' },
  { id: 'police', name: 'Police', group: 'Services' },
  { id: 'health', name: 'Health care', group: 'Services' },
  { id: 'education', name: 'Education', group: 'Services' },
  { id: 'park', name: 'Parks', group: 'Services' },
  { id: 'traffic', name: 'Traffic', group: 'City' },
  { id: 'transit', name: 'Ridership', group: 'City' },
  { id: 'happiness', name: 'Happiness', group: 'City' },
  { id: 'landValue', name: 'Land value', group: 'City' },
  { id: 'wealth', name: 'Wealth', group: 'City' },
  { id: 'crime', name: 'Crime', group: 'City' },
  { id: 'region', name: 'Region traffic', group: 'City' },
  { id: 'airPollution', name: 'Air pollution', group: 'Environment' },
  { id: 'noise', name: 'Noise', group: 'Environment' },
  { id: 'groundPollution', name: 'Ground pollution', group: 'Environment' },
  { id: 'radiation', name: 'Fallout', group: 'Environment' },
  { id: 'eduLevel', name: 'Education level', group: 'City' },
  { id: 'groundwater', name: 'Groundwater', group: 'Resources' },
  { id: 'resources', name: 'Ore and oil', group: 'Resources' },
];

/** Fetches the active data map from the worker and paints the overlay texture. */
export class OverlayController {
  active: OverlayMap | null = null;
  /** Show only this district on data maps (M21), or everywhere (null). */
  district: number | null = null;
  last: OverlayResult | null = null;
  /**
   * The fallout map's tooltip (M40): what the pointer is over, where on the screen, and whether it
   * was a finger's tap (the tip then sits above the finger, not under it).
   */
  reading: { text: string; x: number; y: number; touch?: true } | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  private pointer: { x: number; z: number; cx: number; cy: number; touch?: true } | null = null;
  private asking = false;
  /** A touch or pen that is down on the fallout map: a tap reads the spot, a drag (a pan) does not. */
  private tap: { id: number; x: number; y: number } | null = null;

  constructor(private game: Game) {}

  set(map: OverlayMap | null): void {
    this.active = map;
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    window.removeEventListener('pointermove', this.watch);
    window.removeEventListener('pointerdown', this.touchDown);
    window.removeEventListener('pointerup', this.touchUp);
    window.removeEventListener('pointercancel', this.touchCancel);
    this.reading = null;
    this.pointer = null;
    this.tap = null;
    if (map === 'radiation') {
      window.addEventListener('pointermove', this.watch);
      window.addEventListener('pointerdown', this.touchDown);
      window.addEventListener('pointerup', this.touchUp);
      window.addEventListener('pointercancel', this.touchCancel);
    }
    const u = this.game.renderer.terrain.uniforms;
    this.game.renderer.coverageMap.show(null);
    this.roadsKey = '';
    // Zone paint would hide the data underneath, but not while the zone tool is out (phase 6 end: a
    // player who'd looked at the fire coverage map painted zones they couldn't see).
    this.game.renderer.zones.group.visible = !map || this.game.tools?.activeId === 'zone';
    if (!map) {
      u.uOverlayOn.value = 0;
      this.last = null;
      this.game.notify();
      return;
    }
    this.ask();
    this.timer = setInterval(() => this.ask(), 1000);
    this.game.notify();
  }

  /** The map a refresh is under way for: the next waits for it (a busy worker had one put to it every second). */
  private drawing: OverlayMap | null = null;

  /** Bring the map up to date, unless that is being done. One that can't be answered stays as it was last. */
  private ask(): void {
    const map = this.active;
    if (!map || this.drawing === map) return;
    this.drawing = map;
    void this.refresh()
      .catch(() => undefined)
      .finally(() => {
        if (this.drawing === map) this.drawing = null;
      });
  }

  /**
   * The pointer moved: on the fallout map, ask the sim what it is over (one question at a time). A
   * finger has no hover, so its moves (a pan) are left to `touchUp`, and so is a pen that is pressed.
   */
  private watch = (e: PointerEvent): void => {
    if (e.pointerType === 'touch' || (e.pointerType === 'pen' && e.buttons !== 0)) return;
    this.lookAt(e);
  };

  private lookAt(e: PointerEvent): void {
    if (e.target !== this.game.renderer.canvas) {
      this.pointer = null;
      if (this.reading) {
        this.reading = null;
        this.game.notify();
      }
      return;
    }
    const g = this.game.renderer.controller.screenToGround(e.clientX, e.clientY);
    const touch = e.pointerType === 'touch' || e.pointerType === 'pen';
    this.pointer = g
      ? { x: g.x, z: g.z, cx: e.clientX, cy: e.clientY, ...(touch ? { touch: true as const } : {}) }
      : null;
    if (!this.asking) void this.read();
  }

  /**
   * A finger has no hover, and a one-finger drag pans the camera: so on the fallout map a tap (a touch
   * or pen that comes up within a click's slop of where it went down) reads the spot, and the tip
   * stays until the next touch; a touch that starts clears it, and a drag leaves none.
   */
  private touchDown = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') return;
    this.tap = { id: e.pointerId, x: e.clientX, y: e.clientY };
    this.pointer = null;
    if (this.reading) {
      this.reading = null;
      this.game.notify();
    }
  };

  private touchUp = (e: PointerEvent): void => {
    const t = this.tap;
    if (e.pointerType === 'mouse' || !t || t.id !== e.pointerId) return;
    this.tap = null;
    if (Math.hypot(e.clientX - t.x, e.clientY - t.y) > clickSlop(e.pointerType)) return;
    this.lookAt(e);
  };

  private touchCancel = (): void => {
    this.tap = null;
  };

  private async read(): Promise<void> {
    this.asking = true;
    try {
      while (this.pointer && this.active === 'radiation') {
        const p = this.pointer;
        const res = await this.game.client.query<FalloutQuery>({
          type: 'fallout',
          x: Math.round(p.x),
          z: Math.round(p.z),
        });
        if (this.active !== 'radiation') break;
        this.reading =
          res.reading && res.reading.dose >= 0.005
            ? { text: res.reading.text, x: p.cx, y: p.cy, ...(p.touch ? { touch: true as const } : {}) }
            : null;
        this.game.notify();
        if (this.pointer === p) break;
      }
    } catch {
      // (No reading this time: the next move asks again.)
      this.reading = null;
    } finally {
      this.asking = false;
    }
  }

  /** Filter data maps to one district (M21), or show the whole city again. */
  setDistrict(id: number | null): void {
    this.district = id;
    this.roadsKey = '';
    void this.refresh().catch(() => undefined);
    this.game.notify();
  }

  /** Is (x, z) shown under the district filter? */
  private inFilter(x: number, z: number): boolean {
    return this.district === null || this.game.world.districtAt(x, z) === this.district;
  }

  /** A road is shown when its middle lies in the filtered district. */
  private roadInFilter(id: number): boolean {
    if (this.district === null) return true;
    const c = this.game.world.net.curve(id);
    const p = c.pointAt(c.length / 2);
    return this.inFilter(p.x, p.z);
  }

  async refresh(): Promise<void> {
    const map = this.active;
    if (!map) return;
    const res = await this.game.client.query<OverlayResult>({ type: 'overlay', map });
    if (this.active !== map) return;
    this.last = res;
    const u = this.game.renderer.terrain.uniforms;
    const tex = u.uOverlay.value;
    const data = tex.image.data as Uint8Array;
    // A district filter (M21), if it still exists.
    if (this.district !== null && !this.game.world.districts.has(this.district)) this.district = null;
    const cells = this.game.world.districtCells;
    for (let k = 0; k < res.values.length; k++) {
      const v = res.values[k]!;
      if (v < 0 || (this.district !== null && cells[k] !== this.district)) {
        data[k * 4 + 3] = 0;
        continue;
      }
      rampColor(res.ramp, v, tmp);
      data[k * 4] = Math.round(tmp.r * 255);
      data[k * 4 + 1] = Math.round(tmp.g * 255);
      data[k * 4 + 2] = Math.round(tmp.b * 255);
      data[k * 4 + 3] = 220;
    }
    tex.needsUpdate = true;
    u.uOverlayOn.value = 1;
    if ((SERVICE_KINDS as readonly string[]).includes(map)) await this.refreshRoads(map as ServiceKind);
    if (map === 'traffic') this.refreshTraffic();
    if (map === 'transit') this.refreshRidership();
    if (map === 'region') this.refreshRegion();
    this.game.notify();
  }

  private roadsKey = '';
  /** Roads the traffic map shows red because they can't reach the highway (P1; for tests). */
  islandPainted: number[] = [];

  /** Roads coloured by congestion at the current hour. */
  private refreshTraffic(): void {
    const w = this.game.world;
    const share = TRAFFIC.profile[Math.floor(hourOfDay(w.displayTick))] ?? 0.5;
    const key = `traffic:${w.trafficVersion}:${w.roadsVersion}:${share}:${this.district}:${w.districtsVersion}`;
    if (key === this.roadsKey) return;
    this.roadsKey = key;
    const list: RoadTintPiece[] = [];
    // Roads no car can reach from the highway show red (P1): empty, but cut off, not free-flowing.
    const islands = w.roadIslands().of;
    const shut = w.closedToCars();
    this.islandPainted = [];
    for (const seg of w.netState.segments.values()) {
      if (seg.type === 'highway' || isRail(seg.type) || !this.roadInFilter(seg.id)) continue;
      // (The High Street has none to show.)
      if (shut.has(seg.id)) continue;
      const cut = islands.has(seg.id);
      if (cut) this.islandPainted.push(seg.id);
      const v = cut ? 1 : Math.min(1, w.segVC(seg.id, share) / 1.5);
      list.push({
        curve: w.net.curve(seg.id),
        v: [v, v],
        half: ROAD_TYPES[seg.type].width / 2 + 0.5,
        // Flyovers are tinted on their decks; one-way roads and ramps show which way they run (M19).
        deck: w.deckOf(seg.id),
        ...(seg.oneway ? { dir: seg.oneway } : {}),
      });
    }
    // Junctions shaded by their own load, and roundabouts by theirs (M19).
    const junctions: JunctionTint[] = [];
    for (const node of w.netState.nodes.values()) {
      const kind = w.junctionKind(node.id);
      if (kind === 'none' || !this.inFilter(node.x, node.z)) continue;
      const vc = w.junctionVC(node.id, share);
      const widest = Math.max(...w.net.segmentsAt(node.id).map((id) => w.net.halfWidth(id)));
      const r = kind === 'roundabout' ? node.roundabout! + JUNCTION.ringWidth / 2 + 1 : widest + 3;
      junctions.push({ x: node.x, z: node.z, r, v: Math.min(1, vc / 1.5) });
    }
    this.game.renderer.coverageMap.show(list, 'traffic', junctions);
  }

  /**
   * Region traffic (M23): the roads the neighbours' commuters and shoppers, residents working out of
   * town, visitors and freight to and from the region take, from the sampled trips, shaded by how
   * many use each road.
   */
  private refreshRegion(): void {
    const w = this.game.world;
    const key = `region:${w.trafficVersion}:${w.trips.length}:${this.district}:${w.districtsVersion}`;
    if (key === this.roadsKey) return;
    this.roadsKey = key;
    const outside = new Set(['incommute', 'outcommute', 'regionshop', 'visit', 'export', 'import', 'event']);
    const bySeg = new Map<number, number>();
    for (const t of w.trips) {
      if (!outside.has(t.purpose)) continue;
      for (const l of t.legs) bySeg.set(l.seg, (bySeg.get(l.seg) ?? 0) + t.weight);
    }
    const most = Math.max(1e-9, ...bySeg.values());
    const list: RoadTintPiece[] = [];
    for (const [id, n] of [...bySeg].sort((a, b) => a[0] - b[0])) {
      const seg = w.netState.segments.get(id);
      if (!seg || isRail(seg.type) || !this.roadInFilter(id)) continue;
      const v = Math.min(1, 0.2 + 0.8 * Math.sqrt(n / most));
      list.push({
        curve: w.net.curve(id),
        v: [v, v],
        half: ROAD_TYPES[seg.type].width / 2 + 0.5,
        deck: w.deckOf(id),
      });
    }
    this.game.renderer.coverageMap.show(list, 'sequential', []);
  }

  /**
   * Ridership (M20): every bus, tram and train line along its roads and track, shaded by how full it
   * runs at the rush hour, and each stop or station as a disc sized and shaded by its riders.
   */
  private refreshRidership(): void {
    const w = this.game.world;
    const key = `transit:${w.transitVersion}:${this.district}:${w.districtsVersion}`;
    if (key === this.roadsKey) return;
    this.roadsKey = key;
    // Rush-hour riders against what the line can carry, per segment (the busiest line on it).
    const bySeg = new Map<number, number>();
    for (const l of w.lines) {
      const full = l.capacity > 0 ? (l.riders * TRAFFIC.peakShare) / 2 / l.capacity : 0;
      const v = Math.min(1, 0.35 + 0.65 * Math.min(1, full));
      for (const x of l.legs) bySeg.set(x.seg, Math.max(bySeg.get(x.seg) ?? 0, v));
    }
    const list: RoadTintPiece[] = [];
    for (const [id, v] of [...bySeg].sort((a, b) => a[0] - b[0])) {
      const seg = w.netState.segments.get(id);
      if (!seg || !this.roadInFilter(id)) continue;
      list.push({
        curve: w.net.curve(id),
        v: [v, v],
        half: isRail(seg.type) ? 3.5 : ROAD_TYPES[seg.type].width / 2 - 1,
        deck: w.deckOf(id),
      });
    }
    const most = Math.max(1, ...w.stopUse.values());
    const discs: JunctionTint[] = [];
    const pos = (id: number) => w.stops.get(id) ?? w.civics.get(id);
    for (const l of w.lines)
      for (const id of l.stops) {
        const p = pos(id);
        if (!p || !this.inFilter(p.x, p.z)) continue;
        const use = w.stopUse.get(id) ?? 0;
        discs.push({
          x: p.x,
          z: p.z,
          r: 5 + 11 * Math.sqrt(use / most),
          v: Math.min(1, 0.2 + (0.8 * use) / most),
        });
      }
    this.game.renderer.coverageMap.show(list, 'sequential', discs);
  }

  /** Service maps also tint the roads themselves, so coverage visibly follows them. */
  private async refreshRoads(kind: ServiceKind): Promise<void> {
    const res = await this.game.client.query<{ seg: number; v: number[] }[]>({ type: 'coverageRoads', kind });
    if (this.active !== kind) return;
    const key = JSON.stringify(res) + `:${this.district}`;
    if (key === this.roadsKey) return;
    this.roadsKey = key;
    const net = this.game.world.net;
    this.game.renderer.coverageMap.show(
      res
        .filter((r) => net.st.segments.has(r.seg) && this.roadInFilter(r.seg))
        .map((r) => ({
          curve: net.curve(r.seg),
          v: r.v,
          half: ROAD_TYPES[net.segment(r.seg).type].width / 2 + 0.5,
          deck: this.game.world.deckOf(r.seg),
        })),
    );
  }
}
