import type { Game } from '../game';
import type { Tip } from './tutorial';
import { mayWalk, walkButton, walkDown, walkTarget } from './wayDown';
import { noEntry } from './entry';
import { openCityPart } from './cityPart';

/**
 * The tips for Step Inside (docs/plans/first-steps.md): each at the moment it is about, with the button to press shown.
 * (Asked of a game that may be a stand-in in a test: each looks at what it needs first.)
 */

/** This near (m), one street fills the view, and somebody looking at it may want to be in it. */
const LOW = 330;

/** What is tapped is a building somebody can go into. */
const aDoor = (g: Game): boolean => {
  const s = g.selected;
  if (s?.kind === 'building') return !noEntry(g, { building: s.id });
  return s?.kind === 'civic' && !noEntry(g, { civic: s.id });
};

/** A friend plays in this city with us now. */
export const mateHere = (g: Game): boolean =>
  !!g.net?.session.players.some((p) => p.id !== g.net!.session.you && p.online && !p.joining);

export const STEP_TIPS: Tip[] = [
  {
    id: 'goInside',
    text: 'You can go in and look round. Every building in your city is different inside: press Go inside.',
    beside: true,
    target: () => 'inspector-inside',
    when: (g) => !!g.selected && mayWalk(g) && aDoor(g),
    // (Whoever is in there knows by now: the card was still up when they came out again.)
    done: (g) => !g.selected || g.screen === 'inside',
  },
  {
    id: 'mateWalk',
    text: 'A friend is here! Go down and meet in the street: race cars, play hide and seek, or go for a drive.',
    when: (g) => !!g.net && mateHere(g) && mayWalk(g) && g.canGoDown,
    go: { label: 'Go down', run: (g) => void walkDown(g, true) },
  },
  {
    id: 'stepDown',
    text:
      'You can go down there. Pick Walk in the toolbar, then click a street: walk, drive any car, and go in ' +
      'at any door.',
    touch: 'You can go down there: walk, drive any car, and go in at any door. Tap the yellow Walk button.',
    target: walkTarget,
    when: (g) =>
      g.settings?.streetCard === false &&
      // (Its button there to be tapped: laying out a park brings the view down low too.)
      walkButton(g) &&
      g.renderer.controller.goal.distance < LOW,
    done: (g) => g.settings.streetCard,
    go: { label: 'Go down', run: (g) => void walkDown(g) },
  },
];

/** The winter's lights, from the tip that says the town can dress up. */
export const dressItUp = { label: 'Show me', run: (g: Game) => openCityPart(g, 'dress') };
