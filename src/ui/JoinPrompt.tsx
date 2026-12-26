/**
 * Before an invite link opens a room (multiplayer review, F12): a friend arriving for the first time
 * picks the name and colour the others will see, instead of being given a random one. Drawn on the
 * boot screen, before the game itself exists.
 */
import { render } from 'preact';
import { useState } from 'preact/hooks';
import { cleanName, MAX_NAME } from '../../relay/protocol';
import { saveProfile, type Profile } from '../client/profile';
import { Avatar, ColorPicker } from './Avatar';
import { MenuScreen } from './menus/kit';
import { IconFriends } from './menus/playIcons';
import { goTo } from '../client/goTo';

function JoinPrompt(props: { what: string; start: Profile; done: (p: Profile) => void }) {
  const [p, setP] = useState(props.start);
  const name = cleanName(p.name);
  const go = () => {
    if (!name) return;
    const out = { ...p, name };
    saveProfile(out);
    props.done(out);
  };
  // The suggested name goes as they type their own: the tap put the cursor behind it, and Mia came in as "PipMia".
  const mine = (e: Event) => {
    const field = e.currentTarget as HTMLInputElement;
    if (p.name === props.start.name) field.setSelectionRange(0, field.value.length);
  };
  return (
    <MenuScreen
      icon={IconFriends}
      tint="violet"
      title={props.what}
      testid="join-name"
      size="s"
      class="join-prompt"
      back={() => goTo(location.pathname)}
      backLabel="Menu"
      backTestid="join-name-back"
      foot={
        <button class="mbtn primary" disabled={!name} data-testid="join-name-go" onClick={go}>
          <span>{name ? `Join as ${name}` : 'Join'}</span>
        </button>
      }
    >
      <div class="join-you">
        <Avatar name={p.name} color={p.color} class="big" />
        <p>Pick the name and colour the others will see. Nothing else about you is shared.</p>
      </div>
      <label class="mfield">
        <span>Your name</span>
        <input
          type="text"
          maxLength={MAX_NAME}
          value={p.name}
          autoFocus
          data-testid="join-name-input"
          onFocus={mine}
          // (Safari has the field in focus before the finger comes, and shows its keyboard only then.)
          onClick={mine}
          onInput={(e) => setP({ ...p, name: (e.target as HTMLInputElement).value })}
          onKeyDown={(e) => e.key === 'Enter' && go()}
        />
      </label>
      <div class="mfield">
        <span>Your colour</span>
        <ColorPicker color={p.color} onPick={(color) => setP({ ...p, color })} />
      </div>
    </MenuScreen>
  );
}

/** Ask for a name and colour on the boot screen; resolves once the player has chosen (and saved) them. */
export function askName(boot: HTMLElement, what: string, start: Profile): Promise<Profile> {
  return new Promise((resolve) => {
    boot.classList.add('asking');
    // (Its line goes while the card is up, and comes back for the loading after it.)
    const line = boot.firstChild?.textContent ?? '';
    boot.replaceChildren();
    render(
      <JoinPrompt
        what={what}
        start={start}
        done={(p) => {
          render(null, boot);
          boot.textContent = line;
          boot.classList.remove('asking');
          resolve(p);
        }}
      />,
      boot,
    );
  });
}
