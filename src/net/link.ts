/**
 * A link carries a room's text messages, whatever is underneath (M30): a WebSocket to a relay or an
 * online room, a WebRTC data channel to a host's browser, or a loopback inside one page (the host's
 * own game talking to the room it runs).
 */
export interface Link {
  send(text: string): void;
  close(): void;
  onmessage: ((text: string) => void) | null;
  /** Called once when the link goes, for any reason (not after `close()` from this side). */
  onclose: ((why: string) => void) | null;
  /** The other end answered a `ping` (a room across the network does; one in a browser needn't). */
  onpong?: (() => void) | null;
}

/** Nothing heard on a socket for this long (ms), and the other end is asked whether it is still there. */
export const QUIET_MS = 25_000;
/** Asked, and still nothing for this long (ms): the socket is dead, whatever the browser says. */
export const ANSWER_MS = 15_000;
/** The same for a page just come back from being out of sight, or to a network: its player is looking at it (ms). */
export const BACK_MS = 4_000;
const LOOK_MS = 5_000;

/**
 * A socket can be dead without closing: a phone that slept, or that went from Wi-Fi to the mobile network, often
 * keeps it "open" with nothing coming down it, and the city stood still in its room without a word. So a quiet one
 * is asked (every relay answers `ping`), and one that doesn't answer is given up, which its room or region takes as
 * any dropped connection: it says so and connects again. Returns what to call when something is heard, and to stop.
 */
function watchQuiet(ws: WebSocket, dead: () => void): { heard: () => void; stop: () => void } {
  let quiet = 0;
  let asked: number | null = null;
  let unsent = 0;
  let looked = performance.now();
  const heard = () => {
    quiet = 0;
    asked = null;
  };
  const timer = setInterval(() => {
    const now = performance.now();
    // (A page held up or asleep looks late: whatever came meanwhile is still waiting for its turn.)
    quiet += Math.min(now - looked, LOOK_MS * 1.5);
    looked = now;
    // A big city on its way up a slow line: the question waits behind it, and so does its answer.
    if (ws.bufferedAmount < unsent - 16_000) heard();
    unsent = ws.bufferedAmount;
    if (asked !== null) {
      if (quiet - asked >= ANSWER_MS) dead();
    } else if (quiet >= QUIET_MS) {
      asked = quiet;
      if (ws.readyState === 1) ws.send('ping');
    }
  }, LOOK_MS);
  // Back on the page, or on the network: the likeliest time for it, so it is asked at once, and not waited for
  // as long. (A phone woken from its pocket showed a city that stood still for up to twenty seconds.)
  let backTimer: ReturnType<typeof setTimeout> | undefined;
  const back = () => {
    if (typeof document !== 'undefined' && document.hidden) return;
    if (ws.readyState !== 1) return;
    asked = quiet;
    ws.send('ping');
    clearTimeout(backTimer);
    const sent = ws.bufferedAmount;
    backTimer = setTimeout(() => {
      // (Something on its way up a slow line goes first: the usual patience, then.)
      if (asked !== null && ws.bufferedAmount <= Math.min(sent, 16_000)) dead();
    }, BACK_MS);
  };
  const w = typeof window === 'undefined' ? null : window;
  w?.addEventListener?.('online', back);
  w?.document?.addEventListener?.('visibilitychange', back);
  return {
    heard,
    stop: () => {
      clearInterval(timer);
      clearTimeout(backTimer);
      w?.removeEventListener?.('online', back);
      w?.document?.removeEventListener?.('visibilitychange', back);
    },
  };
}

/**
 * Tells of a player who is back on the page, or on a network: whoever waits to try a lost line again does it now. (The tries of a
 * page out of sight come ever further apart.) Returns what stops it.
 */
export function whenBack(tell: () => void): () => void {
  const w = typeof window === 'undefined' ? null : window;
  const back = () => void (w?.document?.hidden || tell());
  w?.addEventListener?.('online', back);
  w?.document?.addEventListener?.('visibilitychange', back);
  return () => {
    w?.removeEventListener?.('online', back);
    w?.document?.removeEventListener?.('visibilitychange', back);
  };
}

/** Open a WebSocket; resolves once it's open, rejects if it can't connect within `timeoutMs`. */
export function webSocketLink(url: string, timeoutMs = 8000): Promise<Link> {
  return new Promise((resolve, reject) => {
    let ws: WebSocket;
    try {
      ws = new WebSocket(url);
    } catch (err) {
      reject(err instanceof Error ? err : new Error(String(err)));
      return;
    }
    let open = false;
    let closedHere = false;
    let started = performance.now();
    let timer: ReturnType<typeof setTimeout>;
    const check = () => {
      if (open) return;
      // Opened already, its event still waiting behind a busy page (a big city loading on a slow
      // device): it's open.
      if (ws.readyState === 1) {
        open = true;
        resolve(link);
        return;
      }
      // The timer itself ran late (the page was busy, not the network): one more full wait.
      const late = performance.now() - started > timeoutMs * 1.5;
      if (late) {
        started = performance.now();
        timer = setTimeout(check, timeoutMs);
        return;
      }
      watch.stop();
      ws.close();
      reject(new Error('timeout'));
    };
    timer = setTimeout(check, timeoutMs);
    const link: Link = {
      send: (t) => {
        if (ws.readyState === 1) ws.send(t);
      },
      close: () => {
        closedHere = true;
        watch.stop();
        ws.close(1000);
      },
      onmessage: null,
      onclose: null,
    };
    const watch = watchQuiet(ws, () => {
      // (Still opening: that has a wait of its own.)
      if (!open) return watch.heard();
      watch.stop();
      closedHere = true;
      ws.close();
      link.onclose?.('nothing came down it any more');
    });
    ws.onopen = () => {
      open = true;
      clearTimeout(timer);
      watch.heard();
      resolve(link);
    };
    ws.onmessage = (e) => {
      watch.heard();
      if (e.data === 'pong') link.onpong?.();
      else link.onmessage?.(typeof e.data === 'string' ? e.data : '');
    };
    ws.onerror = () => {
      if (!open) {
        clearTimeout(timer);
        reject(new Error('could not connect'));
      }
    };
    ws.onclose = (e) => {
      clearTimeout(timer);
      watch.stop();
      if (!open) return reject(new Error('could not connect'));
      if (!closedHere) link.onclose?.(e.reason || `closed (${e.code})`);
    };
  });
}

/** Two ends of a link inside one page; messages arrive asynchronously, in order. */
export function loopbackPair(): [Link, Link] {
  const make = (): Link & { peer?: Link & { closed?: boolean }; closed?: boolean } => ({
    send(text) {
      const peer = this.peer;
      if (this.closed || !peer || peer.closed) return;
      queueMicrotask(() => {
        if (!peer.closed) peer.onmessage?.(text);
      });
    },
    close() {
      if (this.closed) return;
      this.closed = true;
      const peer = this.peer;
      // Messages already sent arrive first, then the close.
      if (peer && !peer.closed)
        queueMicrotask(() => {
          if (peer.closed) return;
          peer.closed = true;
          peer.onclose?.('closed');
        });
    },
    onmessage: null,
    onclose: null,
  });
  const a = make();
  const b = make();
  a.peer = b;
  b.peer = a;
  return [a, b];
}

/**
 * A WebRTC data channel as a link (it must be open, or opening), over its connection. The channel doesn't close when
 * the way to the other browser is lost for good (its connection has then `failed`), so the link ends with either.
 */
export function dataChannelLink(dc: RTCDataChannel, pc: RTCPeerConnection): Link {
  let closedHere = false;
  const queue: string[] = [];
  /**
   * Safari throws where the other page has just gone and the channel doesn't know yet, and a host telling everybody
   * something stopped there: the next friend never heard it. A message that is lost means the line is over, a moment later.
   */
  const put = (t: string) => {
    try {
      dc.send(t);
    } catch {
      queueMicrotask(ended);
    }
  };
  const link: Link = {
    send: (t) => {
      if (dc.readyState === 'open') put(t);
      else if (dc.readyState === 'connecting') queue.push(t);
    },
    close: () => {
      closedHere = true;
      dc.close();
    },
    onmessage: null,
    onclose: null,
  };
  dc.onopen = () => {
    for (const t of queue.splice(0)) put(t);
  };
  dc.onmessage = (e) => link.onmessage?.(typeof e.data === 'string' ? e.data : '');
  const ended = () => {
    pc.close();
    if (closedHere) return;
    closedHere = true;
    link.onclose?.('the connection closed');
  };
  dc.onclose = ended;
  pc.addEventListener('connectionstatechange', () => {
    if (pc.connectionState === 'failed') ended();
  });
  return link;
}
