import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WebSocket as NodeSocket } from 'ws';
import { startRelay } from '../relay/local';
import { Signal, type SignalPeer } from '../relay/signal';
import { ANSWER_MS, BACK_MS, QUIET_MS, dataChannelLink, webSocketLink } from '../src/net/link';
import { P2PHost } from '../src/net/p2pHost';

/**
 * Connections that die without a word (December 2026): a phone that slept, or changed networks, kept a socket that
 * was open and dead, and its city stood still in the room with nothing said.
 */
class FakeSocket {
  static all: FakeSocket[] = [];
  static get last(): FakeSocket {
    return FakeSocket.all.at(-1)!;
  }
  /** What is at the other end of the next ones: null, nothing. */
  static server: ((s: FakeSocket) => (text: string) => void) | null = null;
  readyState = 0;
  bufferedAmount = 0;
  sent: string[] = [];
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  onclose: ((e: { reason: string; code: number }) => void) | null = null;
  private take: ((text: string) => void) | null = null;
  constructor(readonly url: string) {
    FakeSocket.all.push(this);
    setTimeout(() => {
      this.readyState = 1;
      this.onopen?.();
      this.take = FakeSocket.server?.(this) ?? null;
    }, 10);
  }
  hear(data: string): void {
    setTimeout(() => this.readyState === 1 && this.onmessage?.({ data }), 1);
  }
  send(text: string): void {
    this.sent.push(text);
    this.take?.(text);
  }
  /** Closed from this side: a dead one never hears that the other end agrees. */
  close(): void {
    this.readyState = 2;
  }
  /** Closed by the other end. */
  drop(): void {
    this.readyState = 3;
    this.onclose?.({ reason: '', code: 1006 });
  }
}

let held = 0;
beforeEach(() => {
  held = 0;
  FakeSocket.all = [];
  FakeSocket.server = null;
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'Date'] });
  const start = Date.now();
  vi.spyOn(performance, 'now').mockImplementation(() => Date.now() - start + held);
  vi.stubGlobal('WebSocket', FakeSocket);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const pass = (ms: number) => vi.advanceTimersByTimeAsync(ms);
async function opened() {
  const p = webSocketLink('ws://x');
  await pass(20);
  const link = await p;
  const lost: string[] = [];
  const heard: string[] = [];
  link.onclose = (why) => lost.push(why);
  link.onmessage = (t) => heard.push(t);
  return { link, ws: FakeSocket.last, lost, heard };
}

describe('a socket nothing comes down any more', () => {
  it('is asked, and given up when there is no answer', async () => {
    const { ws, lost } = await opened();
    await pass(QUIET_MS - 6_000);
    expect(ws.sent).toEqual([]);
    await pass(11_000);
    expect(ws.sent).toEqual(['ping']);
    expect(lost).toEqual([]);
    await pass(ANSWER_MS + 5_000);
    expect(lost).toHaveLength(1);
    expect(ws.readyState).toBe(2);
    // Its own close, however late, isn't a second one.
    ws.drop();
    await pass(200_000);
    expect(lost).toHaveLength(1);
    expect(ws.sent).toEqual(['ping']);
  });

  it('is kept for as long as it answers, or anything is heard', async () => {
    FakeSocket.server = (s) => (t) => t === 'ping' && s.hear('pong');
    const { ws, lost, heard } = await opened();
    await pass(600_000);
    expect(lost).toEqual([]);
    expect(ws.sent.length).toBeGreaterThan(10);
    expect(heard, 'the answer is the link’s own affair').toEqual([]);
    const asked = ws.sent.length;
    for (let i = 0; i < 60; i++) {
      ws.hear('{"t":"ev"}');
      await pass(2_000);
    }
    expect(ws.sent).toHaveLength(asked);
    expect(heard).toHaveLength(60);
  });

  it('isn’t given up by a page that slept an hour before its news had its turn', async () => {
    const { ws, lost } = await opened();
    held = 3_600_000;
    await pass(5_000);
    expect(lost).toEqual([]);
    ws.hear('{"t":"ev"}');
    await pass(QUIET_MS - 1_000);
    expect(lost).toEqual([]);
  });

  it('isn’t given up while a city is still on its way up a slow line', async () => {
    const { ws, lost } = await opened();
    for (let left = 4_000_000; left > 0; left -= 100_000) {
      ws.bufferedAmount = left;
      await pass(5_000);
    }
    expect(lost).toEqual([]);
  });

  describe('on a page just come back from being out of sight', () => {
    /** A page's window and document, and its coming back. */
    const page = () => {
      const on = new Map<string, () => void>();
      const listen = {
        addEventListener: (k: string, f: () => void) => on.set(k, f),
        removeEventListener: (k: string) => on.delete(k),
      };
      const doc = { hidden: false, ...listen };
      vi.stubGlobal('document', doc);
      vi.stubGlobal('window', { document: doc, ...listen });
      return {
        on,
        hide: () => ((doc.hidden = true), on.get('visibilitychange')!()),
        back: () => ((doc.hidden = false), on.get('visibilitychange')!()),
      };
    };

    it('is asked at once, and given up within a few seconds', async () => {
      const p = page();
      const { ws, lost } = await opened();
      p.hide();
      await pass(8_000);
      expect(ws.sent).toEqual([]);
      p.back();
      expect(ws.sent).toEqual(['ping']);
      await pass(BACK_MS - 100);
      expect(lost).toEqual([]);
      await pass(200);
      expect(lost).toHaveLength(1);
      expect(p.on.size).toBe(0);
    });

    it('is kept when it answers, or while a city is on its way up', async () => {
      const p = page();
      FakeSocket.server = (s) => (t) => t === 'ping' && s.hear('pong');
      const { ws, link, lost } = await opened();
      let answers = 0;
      link.onpong = () => answers++;
      p.hide();
      p.back();
      await pass(BACK_MS * 2);
      expect([answers, lost]).toEqual([1, []]);
      FakeSocket.server = null;
      const slow = await opened();
      slow.ws.bufferedAmount = 2_000_000;
      p.back();
      await pass(BACK_MS + 100);
      expect(slow.lost).toEqual([]);
      expect(ws.sent.length).toBeGreaterThan(0);
    });
  });

  it('is left alone once it is closed from here', async () => {
    const { link, ws, lost } = await opened();
    link.close();
    await pass(200_000);
    expect(ws.sent).toEqual([]);
    expect(lost).toEqual([]);
    expect(vi.getTimerCount()).toBe(0);
  });
});

describe('a connection between two browsers', () => {
  it('ends when the way between them is lost, though its channel stays open', () => {
    const changed: (() => void)[] = [];
    const pc = {
      connectionState: 'connected',
      closed: 0,
      close() {
        this.closed++;
      },
      addEventListener: (_: string, f: () => void) => changed.push(f),
    };
    const dc = { readyState: 'open', send: () => undefined, close: () => undefined } as unknown;
    const link = dataChannelLink(dc as RTCDataChannel, pc as unknown as RTCPeerConnection);
    const lost: string[] = [];
    link.onclose = (why) => lost.push(why);
    pc.connectionState = 'disconnected';
    changed.forEach((f) => f());
    expect(lost, 'it may come back from that').toEqual([]);
    pc.connectionState = 'failed';
    changed.forEach((f) => f());
    expect(lost).toHaveLength(1);
    // (Closing the connection may close the channel too: that is the same end, not another.)
    (dc as RTCDataChannel).onclose?.({} as Event);
    expect(lost).toHaveLength(1);
    expect(pc.closed).toBeGreaterThan(0);
  });

  it('ends where a message can’t be sent any more, and whoever tells everybody goes on to the next', async () => {
    const pc = { connectionState: 'connected', close: () => undefined, addEventListener: () => undefined };
    const made = (send: (t: string) => void) =>
      dataChannelLink(
        { readyState: 'open', send, close: () => undefined } as unknown as RTCDataChannel,
        pc as unknown as RTCPeerConnection,
      );
    const heard: string[] = [];
    // (Safari's own words, when Kit's page has just gone and the channel says it is open.)
    const kit = made(() => {
      throw new Error('Error sending string through RTCDataChannel.');
    });
    const sam = made((t) => heard.push(t));
    const lost: string[] = [];
    kit.onclose = () => lost.push('kit');
    sam.onclose = () => lost.push('sam');
    for (const link of [kit, sam]) link.send('a road');
    expect(heard).toEqual(['a road']);
    expect(lost, 'not in the middle of telling them').toEqual([]);
    kit.send('and another');
    await Promise.resolve();
    expect(lost).toEqual(['kit']);
  });
});

describe('a room in a player’s browser', () => {
  /** The relay's own meeting place, with sockets to it. */
  function meeting() {
    const signal = new Signal({ now: () => Date.now() });
    const peers = new Map<FakeSocket, SignalPeer>();
    FakeSocket.server = (s) => {
      const p = signal.open((t) => s.hear(t));
      peers.set(s, p);
      return (t) => signal.message(p, t);
    };
    return { gone: (s: FakeSocket) => signal.closed(peers.get(s)!) };
  }
  /** Is there a host where a guest with the code asks? */
  async function found(): Promise<boolean> {
    let host = 0;
    void webSocketLink('ws://x').then((guest) => {
      guest.onmessage = (t) => {
        const m = JSON.parse(t) as { t: string; host?: number };
        if (m.t === 'you') host = m.host ?? 0;
        guest.close();
      };
    });
    await pass(50);
    return !!host;
  }

  it('can still be found after the relay has dropped its host', async () => {
    const relay = meeting();
    const host = new P2PHost('A7KQ2M', 'BCDFGHJKMNPQ', { kind: 'relay', url: 'ws://x' });
    const listening = host.listen();
    await pass(50);
    await listening;
    expect(await found()).toBe(true);
    const first = FakeSocket.all[0]!;
    relay.gone(first);
    first.drop();
    await pass(3_000);
    expect(await found()).toBe(true);

    // Dropped here while the relay still thinks the old connection is there: it is the host again once that goes.
    const second = FakeSocket.all.filter((s) => s.readyState === 1)[0]!;
    second.drop();
    await pass(3_000);
    relay.gone(second);
    await pass(100);
    expect(await found()).toBe(true);

    host.close();
    await pass(60_000);
    const sockets = FakeSocket.all.length;
    await pass(60_000);
    expect(FakeSocket.all, 'a closed room doesn’t go back').toHaveLength(sockets);
  });
});

describe('the local relay', () => {
  it('answers a ping on every road, as the online one does by itself', async () => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    const relay = await startRelay(0, null, { strict: true });
    try {
      for (const road of ['room/2ABCDE?create=1', 'region/2ABCDF?create=1', 'signal/ABCDEF']) {
        const ws = new NodeSocket(`ws://127.0.0.1:${relay.port}/${road}`);
        const said: string[] = [];
        ws.on('message', (d: Buffer) => said.push(d.toString()));
        await new Promise((r) => ws.on('open', r));
        ws.send('ping');
        await vi.waitFor(() => expect(said, road).toContain('pong'), 3_000);
        ws.close();
      }
    } finally {
      await relay.close();
    }
  });
});
