import type { ComponentChildren, JSX } from 'preact';
import type { Game } from '../game';
import { lifeReady, type LifeFeature } from '../data/cityLife';
import { useGameUpdates } from './hooks';
import { IconPaper, IconPeople, IconSticker } from './icons';
import { PaperPanel } from './Paper';
import { PeoplePanel } from './People';
import { StickersPanel } from './Stickers';

/**
 * City Life's panels and the way in to each (docs/plans/city-life.md). A panel whose feature isn't ready
 * (`CITY_LIFE`) has no button and is never drawn. Festivals are a tab of the City panel
 * (`Festivals.tsx`), life on the water is in the build menu, and the new lands are in the map picker.
 */
export type LifePanelId = 'people' | 'paper' | 'stickers';
/** The panels' colours (`styles/life.css`): white words are read on every one of them. */
export type LifeTint = 'rose' | 'ink' | 'gold';

interface LifePanelInfo {
  id: LifePanelId;
  feature: LifeFeature;
  /** The panel's heading, and the button's name. */
  title: string;
  /** The button's tooltip. */
  hint: string;
  tint: LifeTint;
  Icon: (p: JSX.SVGAttributes<SVGSVGElement>) => JSX.Element;
}

export const LIFE_PANELS: readonly LifePanelInfo[] = [
  {
    id: 'people',
    feature: 'people',
    title: 'People',
    hint: 'People: the residents you follow, and what they have been up to',
    tint: 'rose',
    Icon: IconPeople,
  },
  {
    id: 'paper',
    feature: 'paper',
    title: 'Newspaper',
    hint: 'Newspaper: this month’s front page, and the ones before it',
    tint: 'ink',
    Icon: IconPaper,
  },
  {
    id: 'stickers',
    feature: 'stickers',
    title: 'Sticker book',
    hint: 'Sticker book: what you have done, and what you haven’t yet',
    tint: 'gold',
    Icon: IconSticker,
  },
];

/** The panels players may open. */
export const lifePanels = (): LifePanelInfo[] => LIFE_PANELS.filter((p) => lifeReady(p.feature));

/** Those with a way in on this page (`CityLife.running`). */
export const panelsIn = (game: Game): LifePanelInfo[] => (game.life.running ? lifePanels() : []);

/** Is there something in a panel that the player hasn't looked at: an issue, a diary's new page, a sticker? */
function news(game: Game, id: LifePanelId): boolean {
  const { people, paper, stickers } = game.life;
  if (id === 'paper') return paper.unread;
  if (id === 'people') return people.followed.some((f) => people.unread(f));
  return !!stickers.record.fresh?.length;
}

/** The top bar's buttons for the panels that are ready (`open-people`, `open-paper`, `open-stickers`). */
export function LifeButtons() {
  const game = useGameUpdates(500);
  return (
    <>
      {panelsIn(game).map(({ id, title, hint, Icon }) => {
        const fresh = news(game, id);
        return (
          <button
            key={id}
            class={`btn icon life-btn ${game.panel === id ? 'active' : ''}`}
            data-testid={`open-${id}`}
            title={hint}
            aria-label={fresh ? `${title}, something new` : title}
            onClick={() => game.openPanel(id)}
          >
            <Icon />
            {fresh && <i class="life-dot" data-testid={`new-${id}`} aria-hidden="true" />}
          </button>
        );
      })}
    </>
  );
}

export function LifePanels() {
  return (
    <>
      {lifeReady('people') && <PeoplePanel />}
      {lifeReady('paper') && <PaperPanel />}
      {lifeReady('stickers') && <StickersPanel />}
    </>
  );
}

/**
 * The frame the three share: a side panel like the game's others (a sheet on a phone), its heading a band
 * in the panel's colour. Nothing when another panel is open.
 */
export function LifePanel(p: {
  game: Game;
  id: LifePanelId;
  /** Beside the heading. */
  aside?: ComponentChildren;
  children?: ComponentChildren;
}) {
  if (p.game.panel !== p.id) return null;
  const { title, tint, Icon } = LIFE_PANELS.find((x) => x.id === p.id)!;
  return (
    <aside class="advisors life panel" data-testid={`${p.id}-panel`} data-tint={tint}>
      <header>
        <span class="life-badge" aria-hidden="true">
          <Icon />
        </span>
        <h2>{title}</h2>
        {p.aside}
        <button class="btn icon" aria-label="Close" onClick={() => p.game.closePanel(p.id)}>
          ×
        </button>
      </header>
      <div class="advisors-list life-body">{p.children}</div>
    </aside>
  );
}
