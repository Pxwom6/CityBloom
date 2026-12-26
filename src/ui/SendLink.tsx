import { canSend, sendLink } from '../client/sendLink';
import { useGame } from './hooks';
import { IconSend } from './menus/SettingsIcons';

/** Beside "Copy link", on a phone: the share sheet with the link in it, as a friend would be sent anything else. */
export function SendLink(p: { link: string; text: string; testid: string; class?: string }) {
  const game = useGame();
  if (!canSend()) return null;
  const send = async () => {
    const how = await sendLink(p.text, p.link);
    if (how === 'copied') game.toast('The link is copied: paste it in a message');
    if (how === 'refused') game.toast(`This browser wouldn’t send it. It is ${p.link}`, 'bad', 7000);
  };
  return (
    <button class={p.class ?? 'btn'} data-testid={p.testid} onClick={() => void send()}>
      <IconSend />
      <span>Send…</span>
    </button>
  );
}
