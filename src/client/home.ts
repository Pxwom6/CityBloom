import { PLAYER_COLORS } from '../../relay/protocol';
import { HOME } from '../data/home';
import type { Game } from '../game';
import { HOME_PART } from '../home/parts';
import type { Ride } from '../home/ride';
import type * as HomeLate from '../late/home';
import { buildingYaw } from '../render/buildings';
import type { CivicData, FrameDiff } from '../sim/protocol';
import { TICKS_PER_HOUR } from '../sim/time';
import { isOpen } from './opensAt';
import { myColour } from './profile';
import { parkMay } from './roomForPark';
import { QUIET } from './toldOnce';
import { onPhone } from './wayDown';

/**
 * The mayor's house (docs/plans/mayors-house.md) as the page knows it: whether there is one to be had, who has been told,
 * who is at the door, and who is on the slide. What is said and shown of it is a late part (`HOME_PART`).
 */

/** The cities whose present has been told of on this device, the newest last; no more than this many are kept. */
const TOLD = { key: 'citybloom.mayorhouse', most: 60 };
/** On a phone the present's card has the screen to itself for so long each time it comes up (ms): nothing changes under a finger. */
const ALONE = 12_000;
/** How long "Somebody is at the door" stays to be pressed (ms). */
const RINGS = 20_000;
/** A friend's splash is heard from so far off (m). */
const HEARD = 170;

export class HomeClient {
  /** The town has a house for its mayor, and says so: until they have looked where, or said later. */
  offered = false;
  /** Somebody has rung, and nobody has gone to the door yet. */
  bell: { by: number; name: string; duck: boolean; at: number } | null = null;
  /** What has just been paid for there, in so many words: the player may look at it, or keep a picture. */
  moment: string | null = null;
  /** The work the player has pressed the button for. */
  private mine: string | null = null;
  /** They have just put it down: its card opens as soon as the city has it. */
  private fresh = false;
  /** They left the bedroom by the slide: the street puts them on it instead of before the door. */
  private slides = false;
  /** The present is about to be told of: its words are on their way. */
  private coming = false;
  /** When it was last seen to: answered, or put down (tick). Then it is quiet for a while (`QUIET`). */
  private seen = -Infinity;
  /** Since when the present's card has been on show (ms). */
  private since: number | null = null;

  constructor(private readonly game: Game) {
    game.world.on('stats', () => this.look());
    game.world.onCivics(() => this.look());
    game.renderer.home.colourOf = (id) => this.colourOf(id);
    game.dig.waits = () => this.first;
  }

  get house(): CivicData | null {
    for (const c of this.game.world.civics.values()) if (c.home) return c;
    return null;
  }

  /** Is there one to be had here, or will there be? (For the build menu: it has one, once.) */
  get due(): boolean {
    return !this.house && parkMay(this.game);
  }

  /**
   * It is the present's turn. The flag over something under the hill goes up at as many residents, and it is the one that
   * waits: a present is answered in a moment, and a dig goes on for months. Nor does it break in on whoever is in a room,
   * or down in the street, or on a ride: no notice shows there, and this is said once.
   * (Where no cards are wanted there is a line to read of each, and neither waits for the other.)
   */
  get first(): boolean {
    const { game } = this;
    if (this.coming || this.offered || game.screen === 'inside' || game.street || game.seat) return true;
    const { activeId, place } = game.tools;
    if (activeId === 'place' && place.armed && place.def === 'mayorhouse') return true;
    const since = game.world.stats.tick - this.seen;
    return since >= 0 && since < QUIET * TICKS_PER_HOUR;
  }

  /**
   * Is the present's card on show? A phone has room for one card, and there it is the present that steps aside for a tip:
   * it will still be there, and a tip is about now (the power is nearly used up, a friend has come). Whoever left the
   * card standing was told nothing any more. Nor does it come beside the card on how a friend's room works.
   */
  get shows(): boolean {
    const { game } = this;
    if (!this.offered || game.street || game.seat || (game.roomIntro && game.net)) return false;
    return !(game.tip && onPhone());
  }

  /** Has it a phone's screen to itself? Asked each time a tip might come: all but the urgent ones wait for that long. */
  alone(now = performance.now()): boolean {
    if (!this.shows) this.since = null;
    else this.since ??= now;
    // (A tip that came and went between two of these askings had the card off the screen, too.)
    return this.since !== null && now - Math.max(this.since, this.game.tipGone) < ALONE && onPhone();
  }

  private look(): void {
    const { game } = this;
    const { house } = this;
    if (house) {
      void HOME_PART.load();
      if (this.fresh) {
        this.fresh = false;
        this.seen = game.world.stats.tick;
        game.tools.use('select');
        game.select({ kind: 'civic', id: house.id });
        this.goNear(true);
      }
      if (this.offered) this.done();
      return;
    }
    if (this.offered || game.mode !== 'play' || game.readOnly || !this.due) return;
    if (!isOpen(game.world, HOME.from) || this.known()) return;
    if (this.coming) return;
    this.coming = game.settings.tips;
    const told = HOME_PART.load().then((part) => {
      if (this.house || this.offered || this.known(true)) return;
      // (Whoever wants no cards by themselves is told, and finds it among the parks.)
      this.offered = game.settings.tips;
      game.notice('mayorhouse', part.WORDS.gift, 'ok', undefined, false);
      game.audio?.play('good');
      game.notify();
    });
    void told.finally(() => (this.coming = false));
  }

  /** Has this device told of it in this city? `now`: it is about to. */
  private known(now = false): boolean {
    const { id } = this.game.city;
    try {
      const list = (JSON.parse(localStorage.getItem(TOLD.key) ?? '[]') as unknown[]).filter(
        (v): v is string => typeof v === 'string',
      );
      if (list.includes(id)) return true;
      if (now) localStorage.setItem(TOLD.key, JSON.stringify([...list, id].slice(-TOLD.most)));
    } catch {
      // (No room to remember it in: told again, then.)
    }
    return false;
  }

  /** The card has been answered. */
  done(): void {
    this.offered = false;
    this.seen = this.game.world.stats.tick;
    this.game.notify();
  }

  /** The house in hand, to put where they like. */
  choosePlot(): void {
    const { game } = this;
    this.done();
    game.tools.choose('place', false, () => game.tools.place.setDef('mayorhouse'));
  }

  /**
   * Near enough to see what was paid for, and in what the cards leave of the picture: from the height one builds at the
   * house was a dot, and its slide not even that. `open`: is its own card open?
   */
  private goNear(open: boolean): void {
    const { game } = this;
    if (game.street || game.seat || game.screen) return;
    void HOME_PART.load().then((part) => {
      const c = this.house;
      const { selected } = game;
      // (They may have gone on to something else meanwhile.)
      if (!c || (open && (selected?.kind !== 'civic' || selected.id !== c.id))) return;
      const { controller } = game.renderer;
      const covered = part.covers(innerWidth, innerHeight, onPhone(), open);
      const pose = part.overHouse(game.world, c, controller.goal, covered, innerWidth / innerHeight);
      controller.setPose(pose, false);
    });
  }

  /** The button for this work has been pressed (or, null, the city wouldn't have it). */
  paying(work: string | null): void {
    this.mine = work;
  }

  /**
   * It is done, for whoever paid. On a phone the house's card lay over the house, or beside a rail and a tip with no room
   * between: it folds away, and a small one says what is new. And whatever slide there is gets tried out.
   */
  private paid(words: string, slides: boolean): void {
    const { game } = this;
    if (game.street || game.seat || game.screen) return;
    const phone = onPhone();
    if (phone) {
      game.select(null);
      this.moment = words;
    }
    this.goNear(!phone);
    if (slides) this.down();
    game.notify();
  }

  /** They have touched something else: they have seen it. */
  tapped(): void {
    this.moment = null;
  }

  /** Enough looked at: on to a picture of it, or back to its card with what comes next. */
  looked(to: 'picture' | 'card'): void {
    const { game, house } = this;
    this.moment = null;
    if (to === 'picture') game.enterPhoto();
    else if (house) game.select({ kind: 'civic', id: house.id });
    else game.notify();
  }

  /** It stands where they put it: the way in, and what can be done to it. */
  stands(): void {
    this.fresh = true;
    this.look();
  }

  // ---- the bell

  colourOf(id: number): string {
    const p = this.game.net?.session.players.find((o) => o.id === id);
    return PLAYER_COLORS[(p?.color ?? id) % PLAYER_COLORS.length]!;
  }

  /** What the sim says has happened to it. */
  heard(events: NonNullable<FrameDiff['events']>): void {
    for (const e of events) {
      if (e.kind === 'homeSlide') this.friendSlides(Number(e.info?.by) || 0, e.info?.foot === 1);
      if (e.kind !== 'homeDone' && e.kind !== 'homeBell') continue;
      const c = this.game.world.civics.get(e.id);
      const at = c && { x: c.x, z: c.z };
      void HOME_PART.load().then((part) => {
        const info = e.info ?? {};
        if (e.kind === 'homeDone') {
          this.game.notice(`home:${info.work}`, part.done(info), 'ok', at, false);
          const mine = this.mine === info.work;
          if (mine) this.mine = null;
          return mine && this.paid(part.done(info), info.work !== 'straight');
        }
        this.rung(Number(info.by) || 0, info.first === 1, at, part);
      });
    }
  }

  private rung(
    by: number,
    duck: boolean,
    at: { x: number; z: number } | undefined,
    { rings, WORDS }: Pick<typeof HomeLate, 'rings' | 'WORDS'>,
  ): void {
    const { game } = this;
    const { net } = game;
    const mine = !net || by === net.session.you;
    game.audio?.play('doorbell');
    // (Down at the gate it says so by itself: `src/street/home/part.ts`.)
    if (mine) {
      const heard = net?.session.players.some((p) => p.online && p.id !== by);
      if (net && !game.street) game.toast(heard ? WORDS.rung : WORDS.noAnswer, 'info');
      return;
    }
    const name = net.session.players.find((p) => p.id === by)?.name ?? 'Somebody';
    const text = rings(name, duck);
    game.notice('homeBell', text, 'info', at, false);
    // (The card is on the map: whoever was at home, in a room of the house, heard a ding and saw nothing.)
    if (game.screen === 'inside') game.toast(text, 'info', 6000);
    game.street?.say(text);
    this.bell = { by, name, duck, at: performance.now() };
    game.notify();
  }

  /** Whoever is at the door, while it is worth going down for. */
  get caller(): HomeClient['bell'] {
    if (this.bell && performance.now() - this.bell.at > RINGS) this.bell = null;
    return this.bell;
  }

  /** Down to the gate, or (`false`) let them ring. */
  answer(go: boolean): void {
    this.bell = null;
    const c = go ? this.house : null;
    if (c) void HOME_PART.load().then((part) => this.game.goDown(part.atGate(c)));
    this.game.notify();
  }

  // ---- the slide

  /** Out of the bedroom window: from the street the player goes down it themselves, from the map somebody small does. */
  slide(id: number): void {
    const { game } = this;
    const c = game.world.civics.get(id);
    if (!c?.home) return;
    const walked = !!game.insideOn?.controls;
    this.slides = walked;
    game.comeOut();
    if (walked) return;
    const { controller } = game.renderer;
    const part = HOME_PART.here;
    if (part) controller.setPose(part.overGarden(c, controller.goal), false);
    this.down(() => this.tell(id));
  }

  /** Somebody small comes down it, in the player's colour, for all who look at the map. */
  private down(tell?: () => void): void {
    const { game } = this;
    const shirt = myColour(game.mates.line?.color);
    const go = () => {
      if (this.house?.home?.did.includes('slide'))
        game.renderer.home.effects?.slide(shirt, (pond) => game.audio?.play(pond ? 'splash' : 'click'));
      tell?.();
    };
    // (Once the room has faded out, and the camera is on its way.)
    setTimeout(go, game.lessMotion ? 0 : 650);
  }

  /** Friends see it as well, from the map or from the street. */
  private tell(civic: number, foot?: true): void {
    if (this.game.net) void this.game.dispatch({ type: 'slideDown', civic, ...(foot ? { foot } : {}) });
  }
  /** A friend is on it. (On foot they are there to be seen already, and only the splash is wanting.) */
  private friendSlides(by: number, foot: boolean): void {
    const { game } = this;
    if (!game.net || by === game.net.session.you) return;
    const landed = (pond: boolean, off: number) => {
      if (pond && off < HEARD) game.audio?.play('splash');
    };
    game.renderer.home.effects?.slide(this.colourOf(by), landed, foot);
  }

  /** For the street, as they come out: the way down, if that is how they left. Asked once. */
  way(): { ride: Ride; landed: () => void } | null {
    const c = this.slides ? this.house : null;
    this.slides = false;
    const part = HOME_PART.here;
    if (!c?.home || !part) return null;
    const ride = new part.Ride({ x: c.x, y: c.y, z: c.z, yaw: buildingYaw(c) }, c.home);
    this.tell(c.id, true);
    return { ride, landed: () => this.game.renderer.home.effects?.landed() };
  }
}
