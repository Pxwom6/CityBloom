import { describe, expect, it } from 'vitest';
import { lifeReady } from '../src/data/cityLife';
import { StreetNames } from '../src/client/names';
import { type Issue } from '../src/client/paper';
import { composeIssue, writeIssue } from '../src/client/paperDesk';
import { PaperCheck, cityWords } from '../src/client/paperCheck';
import { MonthLog, knownOf } from '../src/client/paperNews';
import { PaperRoom, post, unpost, type Stand } from '../src/client/paperRoom';
import { WORDS } from '../src/client/paperType';
import { diaryText } from '../src/client/people';
import { ClientWorld } from '../src/client/world';
import type { Game } from '../src/game';
import { Sim } from '../src/sim/sim';
import { TICKS_PER_HOUR, dateOf } from '../src/sim/time';
import { MAX_PAPER } from '../relay/protocol';
import { lifeTown } from './lifeTown';
import { PeoplePage } from './peoplePage';

/**
 * One paper for a shared city: the issues one page writes, read by another page that knows only its own copy of the
 * city. All that the game prints gets through whole, and nothing else does.
 */

/** A year of a town with everything in it, as the page that prints it sees it, and as a friend's page does. */
async function year() {
  const { sim } = lifeTown('public/demo.citybloom');
  const page = new PeoplePage(sim);
  const { world, game } = page;
  const friend = new ClientWorld(structuredClone(sim.snapshot()));
  for (const id of page.homes(3).slice(0, 4)) await page.follow(id);
  const known = knownOf(world);
  let log = new MonthLog(world.stats, known);
  let theirs = new MonthLog(friend.stats, knownOf(friend));
  const issues: Issue[] = [];
  const read: { said: Issue; got: ReturnType<typeof unpost>; chars: number }[] = [];
  let k = dateOf(sim.tick).totalMonths;
  const end = k + 13;
  while (k < end) {
    sim.advance(TICKS_PER_HOUR);
    const diff = structuredClone(sim.collectFrame());
    world.applyFrame(diff);
    friend.applyFrame(structuredClone(diff));
    log.frame(diff, world);
    theirs.frame(diff, friend);
    page.people.frame(diff);
    await new Promise((r) => setImmediate(r));
    const now = dateOf(diff.tick).totalMonths;
    if (now === k) continue;
    const [closed, heard] = [log, theirs];
    log = new MonthLog(world.stats, known);
    theirs = new MonthLog(friend.stats, knownOf(friend));
    const people = page.people.followed.flatMap((f) => {
      const e = f.diary.filter((x) => dateOf(x.tick).totalMonths === k && x.kind !== 'met').at(-1);
      const line = e && diaryText(e);
      const p = page.people.person(f.id);
      return line ? [{ name: `${p.first} ${p.family}`, line, gone: !!f.gone }] : [];
    });
    const made = await composeIssue(
      { world, names: game.names, ask: (q) => Promise.resolve(sim.query(q) as never), seed: 5 },
      closed,
      known,
      {
        month: k,
        tick: diff.tick,
        no: (issues[0]?.no ?? 0) + 1,
        before: issues,
        people,
        stickers: [{ name: 'Bit of everything' }, { name: 'Night owl', shiny: true }],
      },
    );
    k = now;
    if (!made) continue;
    issues.unshift(made.issue);
    const data = post(made.issue, made.lead)!;
    const check = new PaperCheck(cityWords(friend, new StreetNames(friend), [heard]));
    read.push({ said: made.issue, got: unpost(data, check), chars: data.length });
  }
  return { read, friend };
}

const made = lifeReady('paper') ? year() : null;

describe.runIf(!!made)('an issue from a friend’s page', () => {
  it('a year of them comes through word for word', async () => {
    const { read } = await made!;
    expect(read.length).toBeGreaterThanOrEqual(12);
    for (const { said, got, chars } of read) {
      expect(got?.issue, said.lead.headline).toEqual(said);
      expect(chars).toBeLessThan(MAX_PAPER / 2);
    }
    // (There was something to let through: every part of a page, and news of all sorts.)
    const all = read.map((r) => r.said);
    for (const part of ['quote', 'weather', 'correction', 'caption'] as const)
      expect(
        all.some((i) => i[part]),
        part,
      ).toBe(true);
    const kinds = new Set(all.flatMap((i) => [i.lead, ...i.stories].map((s) => s.kind)));
    expect(kinds.size).toBeGreaterThan(8);
  });

  it('nothing the game wouldn’t have said does', async () => {
    const { read, friend } = await made!;
    const check = new PaperCheck(cityWords(friend, new StreetNames(friend)));
    const good = read.at(-1)!.said;
    const swap = (f: (i: Issue) => void): Issue | null => {
      const i = structuredClone(good);
      f(i);
      return check.issue(i);
    };
    expect(swap(() => {})).toEqual(good);
    // Its own words, in its own templates: a lead that isn't sinks the page.
    expect(swap((i) => (i.lead.headline = 'You smell'))).toBeNull();
    expect(swap((i) => (i.lead.body += ' Ring me.'))).toBeNull();
    expect(swap((i) => (i.lead.template = 'made-up'))).toBeNull();
    expect(swap((i) => (i.town = 'Xyzzyville'))).toBeNull();
    // Anything else goes by itself.
    const letters = swap((i) => (i.letters = [{ key: 0, text: 'hello mate', from: 'Me' }, ...i.letters]))!;
    expect(letters.letters).toEqual(good.letters);
    expect(swap((i) => (i.ads = ['Selling my account', ...i.ads]))!.ads).toEqual(good.ads);
    expect(swap((i) => (i.quote = '“Xyzzy,” said Plugh.'))).not.toHaveProperty('quote');
    expect(swap((i) => (i.caption = 'xyzzy.example'))).not.toHaveProperty('caption');
    for (const value of ['0412 345 678', '04-12-34-56', '8===D', '( . )( . )', '😀', 'a.b', '<b>'])
      expect(swap((i) => (i.figures = [{ label: 'Residents', value }]))!.figures, value).toEqual([]);
    expect(swap((i) => (i.name = 'The Rude Times'))!.name).toBe(good.name);
    // And what is no issue at all.
    for (const data of ['', 'null', '[]', '{"issue":{}}', '{', '"hello"'])
      expect(unpost(data, check)).toBeNull();
    const far = structuredClone(good);
    far.lead.at = { x: 1e9, z: 0 };
    expect(unpost(JSON.stringify({ issue: far }), check)).toBeNull();
  });
});

describe('who prints, and what comes to whom', () => {
  const issue = (month: number, no = month + 1): Issue => ({
    no,
    month,
    tick: (month + 1) * 1440,
    name: 'The Mill Newsletter',
    style: 'newsletter',
    town: 'Mill',
    population: 100,
    lead: { kind: 'quiet', template: 'quiet-1', headline: 'x', body: 'y' },
    stories: [],
    weight: 15,
    letters: [],
    ads: [],
    figures: [],
  });

  function pages() {
    const sim = Sim.create({ seed: 'mates', cityName: 'Mill' });
    const world = new ClientWorld(sim.snapshot());
    const sent: { to?: number; since?: number; data?: string }[] = [];
    const session = {
      state: 'playing',
      you: 2,
      isPacer: false,
      room: { pacer: 1 },
      players: [
        { id: 1, online: true, joining: false, host: true },
        { id: 2, online: true, joining: false, host: false },
        { id: 3, online: true, joining: false, host: false },
      ],
      sendPaper: (data: string, to?: number) => sent.push({ data, to }),
      askPaper: (to: number, since: number) => sent.push({ to, since }),
    };
    const game = { net: { session }, world, names: new StreetNames(world) } as unknown as Game;
    const stand = {
      logs: [],
      issues: [] as Issue[],
      shelve(i: Issue) {
        this.issues = [i, ...this.issues].sort((a, b) => b.month - a.month);
      },
    };
    return { sim, world, session, sent, stand, room: new PaperRoom(game, stand as Stand) };
  }

  it('the page that keeps the room’s time prints; a page alone, or out of the room, prints its own', () => {
    const { room, session } = pages();
    expect(room.printsHere).toBe(false);
    session.isPacer = true;
    expect(room.printsHere).toBe(true);
    session.room.pacer = 0;
    session.isPacer = false;
    expect(room.printsHere).toBe(true);
    session.state = 'closed';
    expect(room.printsHere).toBe(true);
    expect(room.send(issue(0), {})).toBe(false);
  });

  it('a newcomer asks whoever prints for what it hasn’t got, and is sent the last few, oldest first', () => {
    const { room, session, sent, stand } = pages();
    room.ask();
    expect(sent.splice(0)).toEqual([{ to: 1, since: -1 }]);
    stand.issues = [issue(9), issue(8)];
    session.room.pacer = 2;
    session.isPacer = true;
    session.players[0]!.online = false;
    room.ask();
    expect(sent.splice(0)).toEqual([{ to: 3, since: 9 }]);
    stand.issues = Array.from({ length: 10 }, (_, k) => issue(9 - k));
    room.answer(3, 1);
    expect(sent.map((s) => JSON.parse(s.data!).issue.month)).toEqual([4, 5, 6, 7, 8, 9]);
    expect(sent.every((s) => s.to === 3)).toBe(true);
    sent.length = 0;
    room.answer(3, 9);
    expect(sent).toEqual([]);
  });

  it('an issue is kept for the month it is of, however early or late it comes, and only from who prints', async () => {
    const { room, session, stand, world } = pages();
    const names = new StreetNames(world);
    const real = (month: number) =>
      writeIssue(
        { town: 'Mill', population: 100, no: month + 1, month, tick: (month + 1) * 1440, seed: month },
        [
          {
            kind: 'quiet',
            weight: 15,
            facts: {
              town: 'Mill',
              kind: 'village',
              residents: '100',
              people: 'people',
              month: 'March',
              paper: 'Newsletter',
              street: 'Mill Lane',
              hood: names.generatedNeighbourhood(100, 100),
            },
          },
        ],
      )!;
    const send = (month: number, from = 1) => room.take(from, post(real(month))!);
    // The page is in month 6. Sam (3) doesn't print, and nobody asked him.
    world.stats.tick = 6 * 1440 + 30;
    send(4, 3);
    expect(stand.issues).toEqual([]);
    // An old one goes on the stand; the same month twice doesn't. They are here before the paper's words, which
    // come after the city is open (`WORDS`): they wait for those, and none is lost.
    expect(WORDS.here).toBeNull();
    send(4);
    send(4);
    expect(stand.issues).toEqual([]);
    await WORDS.load();
    expect(stand.issues.map((i) => [i.month, (i as { shared?: true }).shared])).toEqual([[4, true]]);
    // This month's, before this page's month has closed: it waits for that.
    send(6);
    send(60);
    expect(stand.issues).toHaveLength(1);
    world.stats.tick = 7 * 1440;
    room.closed(6);
    expect((await room.issue(6))?.issue).toEqual(real(6));
    // The next one is slow: the page waits for it, and there is no second copy on the stand.
    world.stats.tick = 8 * 1440;
    room.closed(7);
    const wait = room.issue(7);
    send(7);
    expect((await wait)?.issue).toEqual(real(7));
    expect(stand.issues).toHaveLength(1);
    // One that comes while the last month's picture is still being taken is no back issue either.
    world.stats.tick = 9 * 1440;
    room.closed(8);
    send(8);
    expect(stand.issues).toHaveLength(1);
    expect((await room.issue(8))?.issue).toEqual(real(8));
    // With this page the printer, it writes its own.
    session.isPacer = true;
    room.closed(9);
    expect(await room.issue(9)).toBeNull();
  });
});
