import { typingIn } from '../client/keys';
import type { Game } from '../game';

/** The city's own keys: the clock, the panels and the data maps. */
export function shortcut(game: Game, e: KeyboardEvent): void {
  if (typingIn(e)) return;
  // A menu, or a card over the city (a scenario's brief), has the keys to itself.
  if (game.screen || game.modal) return;
  // The active tool has first claim on a key (its listener runs first and marks what it
  // handled): with the road tool open, G toggles grid snap, not the scenario's goals.
  if (e.defaultPrevented) return;
  // With Ctrl or Cmd it is the browser's: on the way to its second tab, Ctrl+2 set a paused city running.
  if (e.ctrlKey || e.metaKey) return;
  if (e.code === 'Space') e.preventDefault();
  // Held down, a key sends itself again and again: a panel opened and shut, and the clock stopped and went.
  if (e.repeat) return;
  if (e.code === 'Backquote') game.toggleDebug();
  else if (e.code === 'Space') game.setSpeed(game.speed === 0 ? 1 : 0);
  else if (e.code === 'Digit1') game.setSpeed(1);
  else if (e.code === 'Digit2') game.setSpeed(2);
  else if (e.code === 'Digit3') game.setSpeed(3);
  // The war room (M34): Shift+M, before M's budget (which ignores Shift).
  else if (e.code === 'KeyM' && e.shiftKey) {
    if (game.world.stats.war?.hq != null) game.openPanel('war');
    else if (game.world.stats.war) game.toast('Build a military HQ to open the war room', 'info', 3000);
  } else if (e.code === 'KeyM') game.openPanel('budget');
  else if (e.code === 'KeyJ') game.openPanel('advisors');
  else if (e.code === 'KeyN' && e.shiftKey) game.openPanel('region');
  // The battle map (M39), with a live battle to command or watch; O is also the road tool's one-way
  // toggle, which has first claim on it.
  else if (e.code === 'KeyO' && !e.altKey && !e.shiftKey) game.toggleBattleMap();
  else if (e.code === 'KeyN') game.openPanel('notifications');
  else if (e.code === 'KeyP') game.openPanel('city');
  else if (e.code === 'KeyY') game.openPanel('history');
  else if (e.code === 'KeyG' && !e.shiftKey && game.world.stats.scenario) game.openPanel('goals');
  else if (e.code === 'KeyL') game.overlay.set(game.overlay.active ? null : 'power');
}
