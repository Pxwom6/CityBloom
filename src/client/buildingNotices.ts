/**
 * City buildings hit and repaired, as notices (the war polish). Every damaged building used to share one
 * notice, which kept the first one's name: a raid that closed the bunker, the depot and a power plant read
 * "The bunker was damaged… (×6)", and an earthquake the same. Each building now has a notice of its own;
 * several hit in the same moment share one line that names them.
 */

export interface BuildingNotice {
  /** What `Game.notice` folds repeats by. */
  key: string;
  text: string;
  tone: 'ok' | 'bad';
  /** The building to fly to. */
  at: number;
  toast: boolean;
}

/** "The bunker", "the bunker and the depot", "the bunker, the depot, the clinic and 2 more". */
function named(names: readonly string[]): string {
  const shown = names.length > 4 ? names.slice(0, 3) : names;
  const list = shown.map((n) => `the ${n}`);
  if (names.length > shown.length) list.push(`${names.length - shown.length} more`);
  const text = list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}` : list[0]!;
  return `${text[0]!.toUpperCase()}${text.slice(1)}`;
}

/** The notices for a batch of the sim's events; `name` is a building's name as said inside a sentence. */
export function buildingNotices(
  events: readonly { kind: string; id: number; info?: Record<string, number | string> }[],
  name: (id: number) => string,
): BuildingNotice[] {
  const of = (kind: string, limping?: boolean) => [
    ...new Set(
      events
        .filter((e) => e.kind === kind && (limping === undefined || !!e.info?.limping === limping))
        .map((e) => e.id),
    ),
  ];
  const out: BuildingNotice[] = [];
  const say = (ids: number[], key: string, tone: 'ok' | 'bad', toast: boolean, one: string, many: string) => {
    if (!ids.length) return;
    const text = `${named(ids.map(name))} ${ids.length === 1 ? one : many}`;
    out.push({ key: `${key}:${ids.join(',')}`, text, tone, at: ids[0]!, toast });
  };
  say(
    of('civicDamaged', false),
    'civicDamaged',
    'bad',
    true,
    'was damaged and is offline for repairs.',
    'were damaged and are offline for repairs.',
  );
  say(
    of('civicDamaged', true),
    'civicDamaged',
    'bad',
    true,
    'was hit and gives half its power until it is repaired.',
    'were hit and give half their power until they are repaired.',
  );
  say(
    of('civicRepaired'),
    'civicRepaired',
    'ok',
    false,
    'is repaired and back in service.',
    'are repaired and back in service.',
  );
  return out;
}

/** The dome's news by the sim's event, each a notice of its own: its giving way was lost in its rising. */
export const DOME_NOTICES: Record<string, { text: string; tone: 'ok' | 'bad' } | undefined> = {
  domeCharged: {
    text: 'The dome shield is charged: it will rise over the next battle in its mode.',
    tone: 'ok',
  },
  domeRaised: { text: 'The dome shield rises over the city!', tone: 'ok' },
  domePopped: { text: 'The dome shield has popped: it took all it could.', tone: 'bad' },
  domeFell: {
    text: 'The blackout drained the dome shield: it will charge again once power is back.',
    tone: 'bad',
  },
};
