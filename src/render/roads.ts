import { Group, Mesh, MeshLambertMaterial } from 'three';
import { releaseAfterUpload } from './release';
import type { ClientWorld, NetChanges } from '../client/world';
import { Curve, angleOf, v2, type Vec2 } from '../sim/geom';
import type { Ground } from './drape';
import { GeoBuffer, mergeChunks, type GeoChunk } from './geoBuffer';
import {
  buildBridgeStructure,
  buildJunction,
  buildJunctionPaint,
  buildLevelCrossing,
  type BarrierArm,
  buildRoundabout,
  buildSegmentRibbon,
  buildTramJunction,
  buildTramLines,
  buildTramTrack,
  mitreLean,
  runsOn,
  standsBack,
  type Approach,
  ZEBRA,
} from './roadMesh';
import { ZONE_C } from '../data/zones';
import { JUNCTION } from '../data/balance';
import { ROAD_TYPES, isRail } from '../data/roads';
import { deckAt } from '../sim/world/bridge';
import { ringTracks } from './roadShape';
import { RAIL_TRACK_OFFSET, ROAD_STYLES, tramOffset, type RoadStyle } from './roadStyle';
import {
  GRADE_GLSL,
  ROAD_SNOW_GLSL,
  SEASON_GLSL,
  SNOW_COLOUR,
  SNOW_NOISE_GLSL,
  type WeatherUniforms,
} from './weather';

/**
 * The regional railway (M20) runs north–south this far east of the regional highway's line, off the
 * map's west edge; the link into the map leaves it on a curve of this radius.
 */
export const REGIONAL_RAIL_DX = 48;
export const REGIONAL_RAIL_CURVE = 60;

const CHUNK = 512;

/** How far a bridge's piers keep from a road that passes under it, metres (from their middle: they are 2.2 m thick). */
const PIER_CLEAR = 1.5;

/** How far from the middle of a roundabout, `outer` to its kerb, a road's own kerbs meet that. */
const ringBack = (outer: number, style: RoadStyle): number =>
  Math.sqrt(Math.max(1, outer ** 2 - style.asphaltHalf ** 2));

interface Element {
  chunk: number;
  geo: GeoChunk;
}

/**
 * Roads as chunk-merged meshes: each segment ribbon and junction is built once and merged into
 * its 256 m chunk; only chunks touched by a change are rebuilt.
 */
export class RoadRenderer {
  readonly group = new Group();
  readonly material = new MeshLambertMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -4,
  });
  private elements = new Map<string, Element>();
  private chunks = new Map<number, { mesh: Mesh | null; keys: Set<string> }>();
  private dirtyChunks = new Set<number>();
  private dirtySegs = new Set<number>();
  private dirtyNodes = new Set<number>();
  private ground: Ground;

  /**
   * Snow on each road, looked up by the id every vertex carries, and wet asphalt (M22). Called
   * once by the renderer before the first frame.
   */
  useWeather(u: WeatherUniforms): void {
    const m = this.material;
    m.customProgramCacheKey = () => 'road-weather';
    m.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, u);
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
attribute float aTag;
uniform sampler2D uRoadSnow;
varying float vRoadSnow;
varying vec3 vWPos;
varying float vUp;
${ROAD_SNOW_GLSL}`,
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
vRoadSnow = roadSnowAt(aTag);
vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vUp = normalize(mat3(modelMatrix) * objectNormal).y;`,
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWet;
uniform vec2 uGrade;
uniform vec4 uSeason;
uniform float uSnow;
varying float vRoadSnow;
varying vec3 vWPos;
varying float vUp;
${SNOW_NOISE_GLSL}
${SEASON_GLSL}
${GRADE_GLSL}`,
        )
        .replace(
          '#include <color_fragment>',
          `#include <color_fragment>
{
  float up = smoothstep(0.5, 0.85, vUp);
  // Medians and verges are grass: in their season, and under the snow lying on the fields (M27;
  // nobody ploughs them).
  float grassy = clamp((diffuseColor.g - max(diffuseColor.r, diffuseColor.b)) * 8.0, 0.0, 1.0);
  if (grassy > 0.0) {
    diffuseColor.rgb = mix(diffuseColor.rgb, seasonGrass(diffuseColor.rgb), grassy);
    float gn = wNoise(vWPos.xz * 0.6);
    float lying = smoothstep(0.0, 0.45, uSnow * 1.6 - gn * 0.75 + 0.05) * up * grassy;
    diffuseColor.rgb = mix(diffuseColor.rgb, ${SNOW_COLOUR} * (0.93 + 0.07 * gn), lying);
  }
  // Wet asphalt: darker and a little blue.
  diffuseColor.rgb *= mix(vec3(1.0), vec3(0.7, 0.73, 0.79), uWet * up * (1.0 - grassy));
  // Snow: patchy at first, then packed grey slush that still reads as road against white fields.
  float n = wNoise(vWPos.xz * 0.3) * 0.6 + wNoise(vWPos.xz * 1.6) * 0.4;
  float cover = smoothstep(0.0, 0.5, vRoadSnow * 1.7 - n * 0.65) * up * (1.0 - grassy);
  vec3 slush = vec3(0.76, 0.78, 0.81) * (0.92 + 0.08 * n);
  diffuseColor.rgb = mix(diffuseColor.rgb, slush, cover * 0.85);
  diffuseColor.rgb = weatherGrade(diffuseColor.rgb);
}`,
        );
    };
    m.needsUpdate = true;
  }

  constructor(private world: ClientWorld) {
    this.ground = world.ground;
    for (const id of world.netState.segments.keys()) this.dirtySegs.add(id);
    for (const id of world.netState.nodes.keys()) this.dirtyNodes.add(id);
    world.onNet((c) => this.onChanges(c));
    // A rail link laid (or undone) after loading (Phase 2 review): its scenery past the edge too.
    world.onRailway(() => {
      const old = this.group.getObjectByName('regional-railway') as Mesh | undefined;
      if (old) {
        this.group.remove(old);
        old.geometry.dispose();
      }
      this.buildRegionalRailway();
      if (world.railway) {
        this.dirtyNodes.add(world.railway.outside);
        this.dirtySegs.add(world.railway.segment);
        this.flush();
      }
    });
    this.buildRegionalHighway();
    this.flush();
  }

  private onChanges(c: NetChanges): void {
    const st = this.world.netState;
    for (const id of c.segments) {
      this.dirtySegs.add(id);
      const s = st.segments.get(id);
      if (s) {
        this.dirtyNodes.add(s.a);
        this.dirtyNodes.add(s.b);
      }
    }
    for (const id of c.nodes) {
      this.dirtyNodes.add(id);
      // A node's degree changes the trims of all its segments, and what a short one leaves its other end.
      for (const sid of this.world.net.segmentsAt(id)) {
        this.dirtySegs.add(sid);
        const s = st.segments.get(sid);
        if (s) this.dirtyNodes.add(s.a === id ? s.b : s.a);
      }
    }
    // A bridge over a road that has just been built, or widened, keeps its piers off it.
    for (const id of c.segments)
      if (st.segments.has(id))
        for (const over of this.world.net.segHash.query(this.world.net.segmentInfluenceBox(id)))
          if (over !== id && this.world.deck(over)) this.dirtySegs.add(over);
    this.flush();
  }

  /** Does a road run at (x, z) under the bridge `id`, whose underside is at `top` there? */
  private passesUnder(id: number, x: number, z: number, top: number): boolean {
    const net = this.world.net;
    const { a, b } = net.segment(id);
    return net.segHash.queryPoint(x, z, PIER_CLEAR).some((sid) => {
      const s = net.segment(sid);
      if (sid === id || s.a === a || s.a === b || s.b === a || s.b === b) return false;
      const hit = net.curve(sid).project({ x, z });
      return hit.d < net.halfWidth(sid) + PIER_CLEAR && this.world.roadHeight(sid, hit.s, x, z) < top - 3;
    });
  }

  /** Each road's lengths under the junctions at its two ends (m), as last drawn. */
  readonly trims = new Map<number, [number, number]>();
  /** The roundabouts, out to the back of the footway round each. */
  private rings = new Map<number, { x: number; z: number; r: number }>();

  /** How far from the middle of a junction each of its roads would stop, given the room. */
  private standBack(nodeId: number): Map<number, number> {
    const net = this.world.net;
    const segs = net.segmentsAt(nodeId);
    const ring = this.world.netState.nodes.get(nodeId)?.roundabout;
    if (ring)
      return new Map(
        segs.map((sid) => [sid, ringBack(ring + JUNCTION.ringWidth / 2, ROAD_STYLES[net.segment(sid).type])]),
      );
    const arms = segs
      .map((sid) => {
        const { type } = net.segment(sid);
        return { sid, type, ang: angleOf(net.directionAt(sid, nodeId)), half: ROAD_STYLES[type].totalHalf };
      })
      .sort((a, b) => a.ang - b.ang);
    const types = arms.map((a) => a.type);
    if (arms.length < 2 || types.every(isRail) || runsOn(types, arms[1]!.ang - arms[0]!.ang))
      return new Map();
    const far = standsBack(arms);
    return new Map(arms.map((a, i) => [a.sid, far[i]!]));
  }

  /** Trim distance at a node for each incident segment, or 0 where the road simply continues. */
  private nodeLayout(nodeId: number): {
    trims: Map<number, number>;
    approaches: Approach[];
    ring?: number;
    /** Approaches painted with a zebra crossing, or a give-way line (M27). */
    zebra?: Set<number>;
    giveWay?: Set<number>;
    /**
     * Where one road or track runs on into the next: how far each one's end leans along it, so they
     * meet on the line that halves the bend (`mitreLean`).
     */
    joint?: Map<number, number>;
  } | null {
    const net = this.world.net;
    const node = this.world.netState.nodes.get(nodeId);
    if (!node) return null;
    const segs = net.segmentsAt(nodeId);
    const trims = new Map<number, number>();
    if (node.roundabout) {
      // Roads stop where their edges meet the ring (M19).
      const outer = node.roundabout + JUNCTION.ringWidth / 2;
      const approaches: Approach[] = [];
      for (const sid of segs) {
        const style = ROAD_STYLES[net.segment(sid).type];
        const curve = net.curve(sid);
        const t = Math.min(curve.length * 0.45, ringBack(outer, style));
        trims.set(sid, t);
        const seg = net.segment(sid);
        const s = seg.a === nodeId ? t : curve.length - t;
        const tan = curve.tangentAt(s);
        const dir = seg.a === nodeId ? tan : v2(-tan.x, -tan.z);
        approaches.push({ p: curve.pointAt(s), dir, style, seg: sid });
      }
      return { trims, approaches, ring: node.roundabout };
    }
    if (nodeId === this.world.highway.outside) {
      // Tuck the connector under the regional highway instead of overlapping it.
      for (const sid of segs) trims.set(sid, ROAD_STYLES.highway.totalHalf);
      return { trims, approaches: [] };
    }
    if (nodeId === this.world.railway?.outside) {
      // The rail link stops where it curves into the regional railway (drawn as scenery).
      for (const sid of segs) trims.set(sid, REGIONAL_RAIL_DX + REGIONAL_RAIL_CURVE);
      return { trims, approaches: [] };
    }
    if (segs.length < 2) return { trims, approaches: [] };
    const items = segs.map((sid) => {
      const d = net.directionAt(sid, nodeId);
      return { sid, dir: d, style: ROAD_STYLES[net.segment(sid).type] };
    });
    const joint = (): Map<number, number> => {
      const out = new Map<number, number>();
      if (items.length !== 2) return out;
      items.forEach((it, i) => {
        const along = net.segment(it.sid).a === nodeId ? it.dir : v2(-it.dir.x, -it.dir.z);
        out.set(it.sid, mitreLean(along, it.dir, items[1 - i]!.dir));
      });
      return out;
    };
    // Railway joints and switches (M20), and a road that only bends: they simply run on into each other.
    const back = this.standBack(nodeId);
    if (!back.size) return { trims, approaches: [], joint: joint() };
    const approaches: Approach[] = [];
    for (const it of items) {
      const curve = net.curve(it.sid);
      const seg = net.segment(it.sid);
      const start = seg.a === nodeId;
      let t = Math.min(back.get(it.sid)!, curve.length * 0.45);
      // Too short for that: it has whatever the junction at the other end leaves it.
      if (t < back.get(it.sid)!) {
        const other = this.standBack(start ? seg.b : seg.a).get(it.sid) ?? 0;
        t = Math.max(t, Math.min(back.get(it.sid)!, curve.length * 0.9 - other));
      }
      trims.set(it.sid, t);
      const s = start ? t : curve.length - t;
      const p = curve.pointAt(s);
      const tan = curve.tangentAt(s);
      const dir = start ? tan : v2(-tan.x, -tan.z);
      approaches.push({ p, dir, out: it.dir, style: it.style, seg: it.sid });
    }
    return { trims, approaches, ...this.junctionPaint(nodeId, approaches, trims) };
  }

  /**
   * Which approaches get a zebra crossing (M27): every town road into a busy junction, one of
   * three or more town roads where an avenue or boulevard meets, or a crossroads by the shops.
   * Elsewhere a side road narrower than the road it joins gets a give-way line.
   */
  private junctionPaint(
    nodeId: number,
    approaches: Approach[],
    trims: Map<number, number>,
  ): { zebra: Set<number>; giveWay: Set<number> } {
    const zebra = new Set<number>();
    const giveWay = new Set<number>();
    const roads = approaches.filter((a) => a.style.town && a.seg !== undefined);
    if (roads.length < 3 || approaches.some((a) => a.style.rail)) return { zebra, giveWay };
    const st = this.world.netState;
    const net = this.world.net;
    const shops = roads.some((a) => {
      const s = st.segments.get(a.seg!);
      return [s?.left, s?.right].some((b) => b !== undefined && !!st.blocks.get(b)?.zone.includes(ZONE_C));
    });
    const busy = roads.some((a) => a.style.medianHalf > 0) || (roads.length >= 4 && shops);
    const widest = Math.max(...roads.map((a) => a.style.asphaltHalf));
    for (const a of roads) {
      const id = a.seg!;
      if (busy) {
        // Only where the road is long enough to hold a crossing, and one at its other end where it doesn't just
        // run on there, as one drawn by hand does every fifty metres.
        const s = net.segment(id);
        const other = this.standBack(s.a === nodeId ? s.b : s.a).get(id);
        const room = net.curve(id).length - (trims.get(id) ?? 0) - (other ?? 0);
        if (room >= (other === undefined ? 1 : 2) * (ZEBRA.stop + 2) && !this.world.deck(id)) zebra.add(id);
      } else if (a.style.asphaltHalf < widest) giveWay.add(id);
    }
    return { zebra, giveWay };
  }

  private setElement(key: string, anchor: Vec2, buf: GeoBuffer | null): void {
    const old = this.elements.get(key);
    if (old) {
      this.chunks.get(old.chunk)?.keys.delete(key);
      this.dirtyChunks.add(old.chunk);
      this.elements.delete(key);
    }
    if (!buf || buf.n === 0) return;
    const chunk = Math.floor(anchor.x / CHUNK) * 1000 + Math.floor(anchor.z / CHUNK);
    // Each vertex carries its road's or junction's id, for snow per road (M22).
    const geo: GeoChunk = buf.trimmed();
    geo.tag = new Float32Array(buf.n).fill(Number(key.slice(1)));
    this.elements.set(key, { chunk, geo });
    let c = this.chunks.get(chunk);
    if (!c) this.chunks.set(chunk, (c = { mesh: null, keys: new Set() }));
    c.keys.add(key);
    this.dirtyChunks.add(chunk);
  }

  private flush(): void {
    const st = this.world.netState;
    const net = this.world.net;
    const layouts = new Map<number, ReturnType<RoadRenderer['nodeLayout']>>();
    const layoutOf = (n: number) => {
      if (!layouts.has(n)) layouts.set(n, this.nodeLayout(n));
      return layouts.get(n)!;
    };
    for (const id of this.dirtySegs) {
      const seg = st.segments.get(id);
      if (!seg) {
        this.setElement(`s${id}`, v2(0, 0), null);
        this.trims.delete(id);
        continue;
      }
      const curve = net.curve(id);
      const ta = layoutOf(seg.a)?.trims.get(id) ?? 0;
      const tb = layoutOf(seg.b)?.trims.get(id) ?? 0;
      this.trims.set(id, [ta, tb]);
      const buf = new GeoBuffer(2048);
      const deck = this.world.deck(id);
      const deckFn = deck ? (s: number) => deckAt(deck, s) : undefined;
      const oneway = seg.oneway ? { dir: seg.oneway, lanes: ROAD_TYPES[seg.type].lanes } : undefined;
      // Lane markings stop short of a junction's crossing or give-way line (M27).
      const clear = (n: number): number => {
        const l = layoutOf(n);
        return l?.zebra?.has(id) ? ZEBRA.stop + 0.9 : l?.giveWay?.has(id) ? 1.4 : 1;
      };
      const ends = [layoutOf(seg.a)?.joint?.get(id), layoutOf(seg.b)?.joint?.get(id)];
      const lean: [number, number] = [ends[0] ?? 0, ends[1] ?? 0];
      const style = ROAD_STYLES[seg.type];
      buildSegmentRibbon(buf, curve, style, ta, curve.length - tb, this.ground, {
        deck: deckFn,
        oneway,
        clear: [clear(seg.a), clear(seg.b)],
        lean,
        through: [ends[0] !== undefined, ends[1] !== undefined],
      });
      if (deckFn)
        buildBridgeStructure(buf, curve, style, this.ground, deckFn, lean, (x, z, top) =>
          this.passesUnder(id, x, z, top),
        );
      if (seg.tram && ROAD_TYPES[seg.type].tram)
        buildTramTrack(buf, curve, style, ta, curve.length - tb, this.ground, tramOffset(seg.type), {
          deck: deckFn,
          lean,
        });
      this.setElement(`s${id}`, curve.pointAt(curve.length / 2), buf);
    }
    for (const id of this.dirtyNodes) {
      const node = st.nodes.get(id);
      const layout = node ? layoutOf(id) : null;
      if (this.crossings.delete(id)) this.crossingVersion++;
      this.rings.delete(id);
      if (node && layout?.ring) {
        const buf = new GeoBuffer(4096);
        const style =
          ROAD_STYLES[layout.approaches.some((a) => a.style === ROAD_STYLES.avenue) ? 'avenue' : 'street'];
        const r = layout.ring + JUNCTION.ringWidth / 2 + style.totalHalf - style.asphaltHalf;
        this.rings.set(id, { x: node.x, z: node.z, r });
        buildRoundabout(
          buf,
          v2(node.x, node.z),
          layout.ring,
          JUNCTION.ringWidth,
          layout.approaches,
          style,
          this.ground,
        );
        const tracks = layout.approaches.flatMap((a) => {
          const s = st.segments.get(a.seg!);
          return s?.tram ? [{ p: a.p, dir: a.dir, offset: tramOffset(s.type) }] : [];
        });
        if (tracks.length)
          buildTramLines(buf, ringTracks(node, layout.ring, tracks), style.lift, this.ground);
        this.setElement(`n${id}`, v2(node.x, node.z), buf);
        continue;
      }
      if (!node || !layout || layout.approaches.length < 2) {
        this.setElement(`n${id}`, v2(0, 0), null);
        this.paint.delete(id);
        continue;
      }
      const buf = new GeoBuffer(256);
      const centre = v2(node.x, node.z);
      buildJunction(buf, centre, layout.approaches, this.ground);
      if (layout.zebra && layout.giveWay) {
        buildJunctionPaint(buf, layout.approaches, this.ground, layout.zebra, layout.giveWay);
        if (layout.zebra.size || layout.giveWay.size)
          this.paint.set(id, { zebra: layout.zebra.size, giveWay: layout.giveWay.size });
        else this.paint.delete(id);
      } else this.paint.delete(id);
      this.decorateJunction(buf, centre, layout.approaches, id);
      this.setElement(`n${id}`, centre, buf);
    }
    this.dirtySegs.clear();
    this.dirtyNodes.clear();
    for (const ck of this.dirtyChunks) {
      const c = this.chunks.get(ck);
      if (!c) continue;
      if (c.mesh) {
        this.group.remove(c.mesh);
        c.mesh.geometry.dispose();
        c.mesh = null;
      }
      if (!c.keys.size) continue;
      const parts = [...c.keys].sort().map((k) => this.elements.get(k)!.geo);
      const geometry = mergeChunks(parts);
      releaseAfterUpload(geometry);
      const mesh = new Mesh(geometry, this.material);
      mesh.receiveShadow = true;
      mesh.name = `roads-${ck}`;
      c.mesh = mesh;
      this.group.add(mesh);
    }
    this.dirtyChunks.clear();
  }

  /** Build every road chunk's mesh again (the GPU's context came back, M49). */
  redrawAll(): void {
    for (const ck of this.chunks.keys()) this.dirtyChunks.add(ck);
    this.flush();
  }

  /** Painted junctions (M27): approaches with a zebra crossing and with a give-way line, by node. */
  readonly paint = new Map<number, { zebra: number; giveWay: number }>();

  /** Level crossings' barrier arms by node (drawn moving by render/crossings.ts), and a change count. */
  readonly crossings = new Map<number, BarrierArm[]>();
  crossingVersion = 0;

  /** Level crossings and tram track through a junction (M20). */
  private decorateJunction(buf: GeoBuffer, centre: Vec2, approaches: Approach[], node: number): void {
    const st = this.world.netState;
    const rail = approaches.filter((a) => a.style.rail);
    const roads = approaches.filter((a) => !a.style.rail);
    if (rail.length === 2 && roads.length) {
      const arms: BarrierArm[] = [];
      buildLevelCrossing(buf, [rail[0]!, rail[1]!], roads, RAIL_TRACK_OFFSET, this.ground, arms);
      this.crossings.set(node, arms);
      this.crossingVersion++;
    }
    const tram = roads.filter((a) => a.seg !== undefined && st.segments.get(a.seg)?.tram);
    if (tram.length < 2) return;
    // Pair the tracked roads straightest first: each carries on into the one most nearly opposite.
    const cands: { i: number; j: number; turn: number }[] = [];
    for (let i = 0; i < tram.length; i++)
      for (let j = i + 1; j < tram.length; j++) {
        const dot = tram[i]!.dir.x * tram[j]!.dir.x + tram[i]!.dir.z * tram[j]!.dir.z;
        cands.push({ i, j, turn: dot });
      }
    cands.sort((a, b) => a.turn - b.turn || a.i - b.i || a.j - b.j);
    const used = new Set<number>();
    const pairs: Parameters<typeof buildTramJunction>[2] = [];
    for (const c of cands) {
      if (used.has(c.i) || used.has(c.j) || c.turn > 0.5) continue;
      used.add(c.i);
      used.add(c.j);
      const off = (a: Approach) => tramOffset(st.segments.get(a.seg!)!.type);
      pairs.push([
        { a: tram[c.i]!, offset: off(tram[c.i]!) },
        { a: tram[c.j]!, offset: off(tram[c.j]!) },
      ]);
    }
    if (pairs.length) buildTramJunction(buf, centre, pairs, this.ground);
  }

  /** The ground moved in `box` (earthworks, M13): redrape the roads and junctions there. */
  refresh(box: { minX: number; minZ: number; maxX: number; maxZ: number }): void {
    for (const id of this.world.net.segHash.query(box)) {
      this.dirtySegs.add(id);
      const s = this.world.netState.segments.get(id);
      if (s) {
        this.dirtyNodes.add(s.a);
        this.dirtyNodes.add(s.b);
      }
    }
    this.flush();
  }

  /** The regional highway running north–south outside the map (scenery). */
  private buildRegionalHighway(): void {
    const hw = this.world.gen.params.highway;
    const buf = new GeoBuffer(8192);
    const style = ROAD_STYLES.highway;
    const z0 = -3000;
    const z1 = 2048 + 3000;
    const step = 400;
    for (let z = z0; z < z1; z += step) {
      const curve = new Curve(v2(hw.lineX, z), v2(hw.lineX, z + step / 2), v2(hw.lineX, z + step));
      buildSegmentRibbon(buf, curve, style, 0, curve.length, this.ground);
    }
    const mesh = new Mesh(mergeChunks([buf.trimmed()]), this.material);
    mesh.receiveShadow = true;
    mesh.name = 'regional-highway';
    this.group.add(mesh);
    this.buildRegionalRailway();
  }

  /**
   * The regional railway (M20, scenery): north–south between the regional highway and the map,
   * running away from the highway's connector, with the link into the map curving off it.
   */
  private buildRegionalRailway(): void {
    const r = this.world.railway;
    const link = r ? this.world.netState.nodes.get(r.outside) : undefined;
    if (!r || !link) return;
    const hw = this.world.gen.params.highway;
    const x = hw.lineX + REGIONAL_RAIL_DX;
    const away = Math.sign(link.z - hw.connectZ) || 1;
    const rad = REGIONAL_RAIL_CURVE;
    const buf = new GeoBuffer(8192);
    const style = ROAD_STYLES.rail;
    const bend = new Curve(v2(x + rad, link.z), v2(x, link.z), v2(x, link.z + away * rad));
    buildSegmentRibbon(buf, bend, style, 0, bend.length, this.ground);
    const end = away > 0 ? 2048 + 3000 : -3000;
    const step = 400 * away;
    for (let z = link.z + away * rad; away > 0 ? z < end : z > end; z += step) {
      const curve = new Curve(v2(x, z), v2(x, z + step / 2), v2(x, z + step));
      buildSegmentRibbon(buf, curve, style, 0, curve.length, this.ground);
    }
    const mesh = new Mesh(mergeChunks([buf.trimmed()]), this.material);
    mesh.receiveShadow = true;
    mesh.name = 'regional-railway';
    this.group.add(mesh);
  }

  /** Is (x, z) on a road corridor, or a roundabout? Used to keep trees off roads. */
  onRoad(x: number, z: number, margin = 1): boolean {
    for (const g of this.rings.values()) if (Math.hypot(x - g.x, z - g.z) <= g.r + margin) return true;
    const hit = this.world.net.nearestSegment({ x, z }, 16 + margin);
    if (!hit) return false;
    return hit.d <= this.world.net.halfWidth(hit.seg) + margin;
  }
}
