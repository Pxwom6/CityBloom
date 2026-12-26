import { describe, expect, it } from 'vitest';
import { ChallengeBoard } from '../challengeBoard';
import { challengeHttp } from '../challengeHttp';
import { homeOf } from '../limits';
import { MapShelf, SHELF_LIMITS } from '../mapShelf';
import { mapShelfHttp } from '../mapShelfHttp';
import { nodeSql } from '../nodeSql';
import { REPORT_LIMITS, ReportDesk } from '../reportDesk';
import { reportsHttp, type HttpRequest } from '../reportsHttp';
import { SUBMIT_LIMITS, SubmissionsDesk } from '../submissions';
import { submissionsHttp } from '../submissionsHttp';
import { weekStart } from '../week';

/**
 * The limits "per address" on the reports, the board, the submissions and the maps are for a home: one connection, whatever
 * kind of address it has, and whichever of its addresses a request comes from.
 */
const T = weekStart(46) + 86_400_000;

function post(path: string, body: unknown, address: string): HttpRequest {
  return {
    method: 'POST',
    path,
    query: new URLSearchParams(),
    header: () => null,
    text: () => Promise.resolve(JSON.stringify(body)),
    address,
  };
}

/** The i-th address of one home, all in its own block, and somebody else's. */
const homes = (i: number) =>
  `2001:db8:12:34${(i % 8).toString(16).padStart(2, '0')}::${(i + 1).toString(16)}`;
const ELSEWHERE = '2001:db8:12:3500::1';

describe('one home counts once', () => {
  it('takes an IPv6 home’s whole block as one address, and an IPv4 address as it is', () => {
    expect(homeOf('203.0.113.7')).toBe('203.0.113.7');
    expect(homeOf('::ffff:203.0.113.7')).toBe('203.0.113.7');
    const home = homeOf('2001:db8:12:3400::1');
    for (const same of ['2001:0DB8:0012:3400:0:0:0:1', '2001:db8:12:34ff:1:2:3:4', '2001:db8:12:3401::'])
      expect(homeOf(same)).toBe(home);
    for (const other of [ELSEWHERE, '2001:db8:13:3400::1', '2001:db8::1', '2001:db8:12::34ff:0:0:1'])
      expect(homeOf(other)).not.toBe(home);
    expect(homeOf('2001:db8::')).toBe(homeOf('2001:db8:0:1::5'));
    expect(homeOf('fe80::1%eth0')).toBe(homeOf('fe80::2'));
    expect(homeOf('::1')).toBe('0:0:0:0');
    expect(homeOf('')).toBe('');
  });

  it('holds a home to its few submissions a day', async () => {
    const desk = new SubmissionsDesk((await nodeSql()).sql, T);
    const send = (i: number, address: string) => {
      const token = i.toString(16).padStart(32, 'a');
      const idea = { token, kind: 'idea', about: 'feature', title: 'Trams', text: 'More of them' };
      return submissionsHttp(post('/submit', idea, address), desk, undefined, T);
    };
    for (let i = 0; i < SUBMIT_LIMITS.perAddress; i++)
      expect(await send(i, homes(i))).toMatchObject({ status: 200 });
    expect(await send(90, homes(90))).toMatchObject({ status: 429 });
    expect(await send(91, ELSEWHERE)).toMatchObject({ status: 200 });
  });

  it('holds a home to its few reports a minute', async () => {
    const desk = new ReportDesk((await nodeSql()).sql, T);
    const env = { build: 'abc', browser: 'Chrome 142', os: 'macOS', quality: 'high', save: 35 };
    const send = (i: number, address: string) =>
      reportsHttp(post('/report', { kind: 'user', env, note: `Note ${i}` }, address), desk, undefined, T);
    const { burst } = REPORT_LIMITS.perAddress;
    for (let i = 0; i < burst; i++) expect(await send(i, homes(i))).toMatchObject({ status: 202 });
    expect(await send(90, homes(90))).toMatchObject({ status: 429 });
    expect(await send(91, ELSEWHERE)).toMatchObject({ status: 202 });
  });

  it('holds a home to its few wrong map codes a minute', async () => {
    const shelf = new MapShelf((await nodeSql()).sql, T);
    const look = (address: string) =>
      mapShelfHttp({ ...post('/maps/M-ABCDEF', null, address), method: 'GET' }, shelf, undefined, T);
    for (let i = 0; i < SHELF_LIMITS.wrong.burst; i++)
      expect(await look(homes(i))).toMatchObject({ status: 404 });
    expect(await look(homes(90))).toMatchObject({ status: 429 });
    expect(await look(ELSEWHERE)).toMatchObject({ status: 404 });
  });

  it('holds a home to one score at a time, and to one word on a run', async () => {
    const board = new ChallengeBoard((await nodeSql()).sql, T);
    const send = (path: string, body: unknown, address: string) =>
      challengeHttp(post(path, body, address), board, undefined, T);
    const score = (player: string) => ({
      week: 46,
      player,
      name: 'Ada',
      score: 3000,
      hash: '0a1b2c3d',
      end: 10_000,
      entries: 10,
      run: 'AAAA',
    });
    const posted = await send('/challenge/score', score('player0001'), homes(1));
    expect(posted).toMatchObject({ status: 200 });
    expect(await send('/challenge/score', score('player0002'), homes(2))).toMatchObject({ status: 429 });
    expect(await send('/challenge/score', score('player0003'), ELSEWHERE)).toMatchObject({ status: 200 });
    const { id } = posted!.json as { id: number };
    for (let i = 0; i < 3; i++) await send('/challenge/verdict', { id, ok: true }, homes(i));
    const checks = () => board.ownerRows(46).find((r) => r.id === id)!.checks;
    expect(checks()).toBe(1);
    await send('/challenge/verdict', { id, ok: true }, ELSEWHERE);
    expect(checks()).toBe(2);
  });
});
