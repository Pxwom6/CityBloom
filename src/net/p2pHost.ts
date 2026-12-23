/**
 * Hosting in the browser (M30): the room or region a player's own page runs for its guests, who find it as
 * `p2p.ts` says. With the relay's own rooms (`src/late/hub.ts`), it comes only when somebody hosts.
 */
import { MemoryStore, Room, type Conn, type StoredSnapshot } from '../../relay/room';
import type { RegionConn, RegionRoom } from '../../relay/region';
import { dataChannelLink, loopbackPair, webSocketLink, type Link } from './link';
import { inOrder, numbered } from './order';
import { ICE_SERVERS, attach, gathered, trysteroRoom, type Hub, type Signalling } from './p2p';

/** The host's side: a room in this page, its own game on a loopback, guests over data channels. */
export class P2PHost {
  readonly room: Hub<Conn> | Hub<RegionConn>;
  private stops: (() => void)[] = [];
  /** Guests connected now (for the lobby). */
  guests = 0;

  constructor(
    readonly code: string,
    /** The room's key, which every guest's invite carries (F2). */
    readonly key: string,
    private readonly signalling: Signalling,
    /** Every snapshot the room keeps (the host's browser saves the city then, M31). */
    onSnapshot: ((s: StoredSnapshot) => void) | null = null,
    /** A shared region's hub instead of a co-op room (M32). */
    region: RegionRoom | null = null,
  ) {
    if (region) {
      this.room = region;
      return;
    }
    const store = new MemoryStore();
    if (onSnapshot) {
      const save = store.saveSnapshot.bind(store);
      store.saveSnapshot = (s) => {
        save(s);
        onSnapshot(s);
      };
    }
    this.room = new Room(code, 'p2p', store, { now: () => performance.now() });
  }

  /** The host's own game reaches the room through this. */
  connectSelf(): Promise<Link> {
    const [mine, theirs] = loopbackPair();
    attach(this.room as Hub<Conn>, theirs);
    return Promise.resolve(mine);
  }

  async listen(): Promise<void> {
    if (this.signalling.kind === 'relay') await this.listenRelay(this.signalling.url);
    else await this.listenTrystero(this.signalling);
  }

  /**
   * Stop hosting. The room or region shuts first and tells everyone why (F10); the connections go a
   * moment later, once the goodbyes have left.
   */
  close(
    text = 'The host closed the room: it ran in their browser. You keep a copy of the city to play on your own.',
  ): void {
    (this.room as { close?(text: string): void }).close?.(text);
    const stops = this.stops;
    this.stops = [];
    setTimeout(() => {
      for (const s of stops) s();
    }, 500);
  }

  private async listenRelay(url: string): Promise<void> {
    const sig = await webSocketLink(`${url}/signal/${this.code}`);
    this.stops.push(() => sig.close());
    const peers = new Map<number, RTCPeerConnection>();
    sig.onmessage = (text) => {
      const m = JSON.parse(text) as { t: string; from?: number; data?: string; id?: number };
      // (A guest leaves signalling once its data channel is open: that isn't it leaving the room.)
      if (m.t === 'gone' && m.id) peers.delete(m.id);
      if (m.t !== 'from' || !m.from || !m.data) return;
      const from = m.from;
      const d = JSON.parse(m.data) as { kind: string; sdp: string; key?: string };
      // Only guests with the whole invite are answered (F2): a code guessed on the relay isn't enough.
      if (d.kind !== 'offer' || d.key !== this.key) return;
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      peers.set(from, pc);
      pc.ondatachannel = (e) => {
        const link = dataChannelLink(e.channel);
        if (e.channel.readyState === 'open') attach(this.room as Hub<Conn>, link);
        else e.channel.addEventListener('open', () => attach(this.room as Hub<Conn>, link), { once: true });
        this.guests++;
        e.channel.addEventListener('close', () => {
          this.guests--;
          pc.close();
        });
      };
      void (async () => {
        await pc.setRemoteDescription({ type: 'offer', sdp: d.sdp });
        await pc.setLocalDescription(await pc.createAnswer());
        await gathered(pc);
        sig.send(
          JSON.stringify({
            t: 'to',
            to: from,
            data: JSON.stringify({ kind: 'answer', sdp: pc.localDescription!.sdp }),
          }),
        );
      })();
    };
    sig.send(JSON.stringify({ t: 'host' }));
  }

  private async listenTrystero(signalling: { relays?: string[] }): Promise<void> {
    const { joinRoom } = await import('trystero');
    const { config, room } = trysteroRoom(this.code, this.key, signalling);
    const t = joinRoom(config, room);
    this.stops.push(() => void t.leave());
    const msg = t.makeAction<string>('room');
    const hello = t.makeAction<string>('host');
    // Each guest's messages are numbered both ways, so Trystero can't reorder them (`order.ts`).
    type Entry = { link: Link; receive: (raw: unknown) => void; sending: Set<Promise<void>> };
    const links = new Map<string, Entry>();
    /**
     * A guest's connection ends. The room hears of it unless the room ended it itself (`why` null). A
     * guest that didn't leave is told, once what was sent to it before has gone, so its game reconnects
     * or stops as after any dropped connection (`viaTrystero`); one that can't be told loses its
     * connection.
     */
    const end = (peer: string, entry: Entry, why: string | null, tell: boolean) => {
      if (links.get(peer) !== entry) return;
      links.delete(peer);
      this.guests--;
      if (why !== null) entry.link.onclose?.(why);
      if (!tell) return;
      let wait: ReturnType<typeof setTimeout> | undefined;
      const sent = Promise.race([
        Promise.allSettled(entry.sending),
        new Promise((r) => (wait = setTimeout(r, 10_000))),
      ]);
      void sent.then(() => {
        clearTimeout(wait);
        hello.send('bye', { target: peer }).catch(() => t.getPeers()[peer]?.close());
      });
    };
    t.onPeerJoin = (peer) => {
      // (Trystero shouldn't announce a peer twice, but a second one starts afresh.)
      const old = links.get(peer);
      if (old) end(peer, old, 'joined again', false);
      hello.send('host', { target: peer }).catch(() => undefined);
      const entry: Entry = {
        link: {
          send: numbered((text) => {
            // Trystero gives up on a message it can't get through: the rest would wait behind it.
            const p = msg
              .send(text, { target: peer })
              .catch(() => end(peer, entry, 'a message was lost', true));
            entry.sending.add(p);
            void p.finally(() => entry.sending.delete(p));
          }),
          close: () => end(peer, entry, null, true),
          onmessage: null,
          onclose: null,
        },
        receive: inOrder(
          (text) => {
            if (links.get(peer) === entry) entry.link.onmessage?.(text);
          },
          (why) => end(peer, entry, why, true),
        ),
        sending: new Set(),
      };
      links.set(peer, entry);
      attach(this.room as Hub<Conn>, entry.link);
      this.guests++;
    };
    t.onPeerLeave = (peer) => {
      const entry = links.get(peer);
      if (entry) end(peer, entry, 'left', false);
    };
    msg.onMessage = (data, { peerId }) => links.get(peerId)?.receive(data);
  }
}
