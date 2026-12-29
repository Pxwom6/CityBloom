/**
 * Shared cities in the game (M30): hosting a room (online, or peer-to-peer from this browser) or
 * joining one by its code, and the session that keeps this game in it. Nothing here touches the
 * network until the player opens multiplayer.
 */
import { codeKind, formatInvite, makeCode, makeKey, type Invite } from '../../relay/protocol';
import { IS_TEST_BUILD } from '../config';
import type { SimDriver } from './driver';
import { webSocketLink, type Link } from './link';
import { hostingKit } from './hub';
import { p2pConnect, type Signalling } from './p2p';
import type { P2PHost } from './p2pHost';
import { RoomSession, type SessionOptions } from './session';
import { roomSlot, type SharedCity } from '../client/autosave';
import { writeSlot } from '../client/saves';
import type { SaveMeta } from '../sim/save';
import { decodeSnapshot } from './snapshot';
import { keepRoomPlace, roomPlace, type Profile } from '../client/profile';
import { places } from '../client/places';
import type { Speed } from '../../relay/protocol';

/** The online relay's address from the build (`VITE_RELAY_URL`), or null when none is set up. */
export function relayUrl(): string | null {
  const url = (import.meta.env.VITE_RELAY_URL as string | undefined)?.trim();
  return url ? url.replace(/\/$/, '') : null;
}

/**
 * How peer-to-peer players find each other: our relay's signalling if there is one, else Trystero.
 * Test builds can try Trystero against relays on this computer (`VITE_TRYSTERO_RELAYS`, and
 * `citybloom.signal = trystero` in local storage to prefer it over the local relay).
 */
export function signalling(): Signalling {
  const url = relayUrl();
  const relays = (import.meta.env.VITE_TRYSTERO_RELAYS as string | undefined)
    ?.split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  let prefer = false;
  try {
    prefer = IS_TEST_BUILD && localStorage.getItem('citybloom.signal') === 'trystero';
  } catch {
    /* no storage */
  }
  if (url && !prefer) return { kind: 'relay', url };
  return relays?.length ? { kind: 'trystero', relays } : { kind: 'trystero' };
}

/** The invite link for a room (its code, and its key for a room in a player's browser): opens the game straight into it. */
export function inviteLink(invite: string): string {
  return `${location.origin}${location.pathname}?join=${invite}`;
}

/**
 * A room's snapshot kept among this player's own saves. The room's has no date, as every player must make the
 * same bytes of it: the copy says when it was kept, and whose city it is (`head`), as the player's other saves do.
 */
export async function keepRoomCopy(code: string, parts: string[], head: Partial<SaveMeta>): Promise<void> {
  const { save } = decodeSnapshot(parts);
  const meta = { ...save.meta, ...head, savedAt: new Date().toISOString() };
  await writeSlot(roomSlot(code), { ...save, meta }, `Shared: ${meta.cityName}`);
}

export class Multiplayer {
  readonly session: RoomSession;
  readonly kind: 'online' | 'p2p';
  /** The city this browser shared here, if it made the room: kept with its place (`cityInRoom`). */
  mine: SharedCity | null = null;

  private constructor(
    readonly code: string,
    /** A peer-to-peer room's key (F2), or null for an online room. */
    readonly key: string | null,
    connect: () => Promise<Link>,
    driver: SimDriver,
    opts: SessionOptions,
    readonly host: P2PHost | null,
  ) {
    this.kind = codeKind(code);
    this.session = new RoomSession(driver, connect, {
      ...opts,
      // A room in the host's browser goes when the host does: stop trying after a few (F10).
      ...(codeKind(code) === 'p2p' && !host ? { giveUpAfter: 3 } : {}),
      visible: () => typeof document === 'undefined' || document.visibilityState === 'visible',
    });
    const prev = this.session.onChange;
    let kept = '';
    const came = opts.rejoin?.id;
    this.session.onChange = () => {
      const s = this.session;
      const c = s.credentials;
      // This tab's place, for its reload and for a later tab (a room in this browser goes with the tab).
      const now = c && s.state !== 'closed' ? `${c.id} ${c.secret} ${s.isHost}` : '';
      if (c && now && now !== kept) {
        kept = now;
        keepRoomPlace(code, c.id, c.secret, s.isHost, this.mine);
      }
      // The room didn't know the player it was told of, and made a new one: the old place is no good.
      if (came && now && c && c.id !== came) places.forget('room', code, came);
      if (s.state === 'closed' && c) {
        kept = '';
        // Removed by the host, or no such room (any more): that place is nobody's now.
        if (s.gone) places.forget('room', code, c.id);
        else places.leave('room', code, c.id);
      }
      prev?.();
    };
  }

  /** The city's page has saved it: the room's place says so, for the page that comes back. */
  saved(mine: SharedCity): void {
    const c = this.session.credentials;
    if (!this.mine) return;
    this.mine = mine;
    if (c && this.session.state !== 'closed')
      keepRoomPlace(this.code, c.id, c.secret, this.session.isHost, mine);
  }

  /** What friends type or follow to join: the code, and the key for a room in this browser. */
  get invite(): string {
    return formatInvite({ code: this.code, key: this.key });
  }

  /** Make a room from the city the driver holds; resolves once it's open with this game in it. */
  static async host(
    kind: 'online' | 'p2p',
    driver: SimDriver,
    profile: Profile,
    cityName: string,
    /** What this page writes beside the city in its saves, for the copies of it kept here. */
    head: () => Partial<SaveMeta>,
    /** The speed the city is at: the room starts there (0: paused). */
    speed: Speed = 1,
  ): Promise<Multiplayer> {
    const code = makeCode(kind);
    const key = kind === 'p2p' ? makeKey() : null;
    let host: P2PHost | null = null;
    let connect: () => Promise<Link>;
    if (kind === 'online') {
      const url = relayUrl();
      if (!url) throw new Error("Online rooms aren't set up yet: host on this computer instead");
      // `?create=1`: the relay makes rooms only when asked to (F8).
      connect = () => webSocketLink(`${url}/room/${code}?create=1`);
    } else {
      // The city lives in this browser: each snapshot the room keeps is saved here too.
      const { P2PHost } = await hostingKit();
      // (One that can't be read or kept: the next snapshot will do.)
      host = new P2PHost(
        code,
        key!,
        signalling(),
        (s) => void keepRoomCopy(code, s.parts, head()).catch(() => undefined),
      );
      await host.listen();
      connect = () => host!.connectSelf();
    }
    const mp = new Multiplayer(code, key, connect, driver, { ...profile, create: { cityName, speed } }, host);
    return mp;
  }

  /**
   * Join a room by its invite (a peer-to-peer room's carries its key: see `inviteProblem`), as the player
   * this browser was in it if it was (`roomPlace`).
   */
  static async join(
    invite: Invite,
    driver: SimDriver,
    profile: Profile,
    /** Called once a peer-to-peer host has answered, before the connection is made (F12). */
    onHost?: () => void,
  ): Promise<Multiplayer> {
    const { code, key } = invite;
    const kind = codeKind(code);
    let connect: () => Promise<Link>;
    if (kind === 'online') {
      const url = relayUrl();
      connect = url
        ? () => webSocketLink(`${url}/room/${code}`)
        : () => Promise.reject(new Error("Online rooms aren't set up yet, so this code can't be reached"));
    } else connect = () => p2pConnect(code, key ?? '', signalling(), 20_000, onHost);
    const again = await roomPlace(code);
    const rejoin = again && { id: again.id, secret: again.secret };
    const mp = new Multiplayer(
      code,
      kind === 'p2p' ? key : null,
      connect,
      driver,
      { ...profile, ...(rejoin ? { rejoin } : {}) },
      null,
    );
    mp.mine = again?.city ?? null;
    return mp;
  }

  /** Leave the room; a host's browser closes it, and the guests are told who closed it (F10). */
  leave(): void {
    const name = this.session.me?.name ?? 'The host';
    this.session.leave();
    this.host?.close(
      `${name} closed the room: it ran in their browser. You keep a copy of the city to play on your own.`,
    );
  }
}
