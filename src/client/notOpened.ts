import type { MenuSub, Screen } from '../game';

/** What to say on the main menu, and the screen to open there, from which trying again is one press. */
export interface NotOpened {
  text: string;
  sub: MenuSub;
  screen: Screen | null;
  /** The rest of the page's address there: the scenario is picked already. */
  query?: string;
}

/**
 * The page's address names a save, a scenario, a lesson's town or a map, and it isn't here to open: the
 * download was cut off, the save is gone or won't open. The page used to found an empty city in its
 * place, running, which then autosaved. Now the main menu opens and says so (December 2026). `null` when
 * all that was asked for came. `arrived`: there was a save to open, though it didn't; `newer`: because a newer
 * version of the game made it.
 */
export function notOpened(
  params: URLSearchParams,
  got: { opened: boolean; arrived: boolean; newer?: boolean; map: boolean; editMap: boolean },
): NotOpened | null {
  const asks = (key: string): boolean => !!params.get(key);
  if (!got.opened) {
    if (asks('load'))
      return {
        text: got.newer
          ? 'That save is from a newer version of the game. Reload the page to update, then open it again.'
          : got.arrived
            ? 'That save wouldn’t open.'
            : 'That save couldn’t be found in this browser.',
        sub: 'play',
        screen: 'load',
      };
    const why = got.arrived ? 'wouldn’t open.' : 'didn’t download. Check your connection, then try again.';
    if (asks('scenario'))
      return {
        text: `That scenario ${why}`,
        sub: 'play',
        screen: 'scenarios',
        query: `?screen=scenarios&pick=${encodeURIComponent(params.get('scenario')!)}`,
      };
    if (asks('lesson')) return { text: `That lesson’s town ${why}`, sub: 'play', screen: 'learn' };
    if (params.get('workshop') === '1')
      return { text: `The town for making buildings in ${why}`, sub: 'create', screen: null };
  }
  const noMap = 'That map couldn’t be found in this browser.';
  if (params.has('new') && asks('map') && !got.map) return { text: noMap, sub: 'create', screen: 'maps' };
  if (asks('editor') && params.get('editor') !== 'new' && !got.editMap)
    return { text: noMap, sub: 'create', screen: 'maps' };
  return null;
}
