/**
 * A friend's room, the first time (M42): a short card for a player joining someone else's city, saying
 * what's shared, what this player may do (the host's permissions for them), how to chat and point at
 * a spot, and how to leave. Shown once (`roomIntro` in settings); the room panel's "How rooms work"
 * opens it again.
 */
import { useGameUpdates } from './hooks';
import { PERMISSIONS, permsOf } from '../sim/rules';
import { touchScreen, touchWords } from '../client/touchWords';
import { isPhone } from '../game';

/** Without the keys on a phone. */
const say = (text: string): string => (touchScreen() ? touchWords(text) : text);

export function RoomIntroCard() {
  const game = useGameUpdates(500);
  const mp = game.net;
  if (!game.roomIntro || !mp || game.screen) return null;
  const s = mp.session;
  const host = s.players.find((p) => p.host);
  const rules = s.room?.rules;
  const mine = rules ? permsOf(rules, s.you) : null;
  const may = s.isHost || !mine ? PERMISSIONS : PERMISSIONS.filter((p) => mine.includes(p.id));
  const mayNot = s.isHost || !mine ? [] : PERMISSIONS.filter((p) => !mine.includes(p.id));
  // A phone's first look at a friend's city was a wall of words, with "wage war, treaties, defence spending" in it and
  // the button to be rid of it below the edge.
  const small = isPhone();
  const others = may.length ? `, and ${may.map((p) => p.label.toLowerCase()).join(', ')}` : '';
  return (
    <div class="guide panel room-intro" data-testid="room-intro" role="dialog" aria-label="How rooms work">
      <div class="guide-kicker">Playing together</div>
      <h3>{s.isHost ? 'Your room' : `Welcome to ${host ? `${host.name}’s` : 'a shared'} city`}</h3>
      <ul class="room-intro-list">
        <li>
          <b>Shared:</b> everyone builds on the same map, with the same money
          {small ? '.' : ' and the same clock. The host sets the speed.'}
        </li>
        <li data-testid="room-intro-perms">
          <b>{s.isHost ? 'You’re the host:' : 'You may:'}</b>{' '}
          {s.isHost
            ? 'you decide who may do what (Allow… beside each player in the room panel).'
            : small && !mayNot.length
              ? 'build, spend and run the city with the others.'
              : `build roads, zones and buildings${small ? '' : others}.`}
          {mayNot.length > 0 && (
            <>
              {' '}
              <b>Not yet:</b> {mayNot.map((p) => p.label.toLowerCase()).join(', ')}. Ask the host in the chat.
            </>
          )}
        </li>
        <li>
          <b>Talk:</b> the button with the coloured dots, at the top, opens the chat and who’s here.{' '}
          {!small && say('Point at a spot with Point in the room panel (Shift+G): the others see it.')}
        </li>
        {game.walks && (
          <li data-testid="room-intro-meet">
            <b>Meet:</b> {small ? 'tap Walk' : 'pick Walk and click a street'} to see each other in the
            street.
          </li>
        )}
        <li>
          <b>Leave:</b> {say('the menu (Esc) → Quit to main menu.')}{' '}
          {small ? 'You keep a copy.' : 'The city carries on for the others, and you keep a copy.'}
        </li>
      </ul>
      <div class="guide-actions">
        <span />
        <button class="btn active" data-testid="room-intro-ok" onClick={() => game.closeRoomIntro()}>
          Got it
        </button>
      </div>
    </div>
  );
}
