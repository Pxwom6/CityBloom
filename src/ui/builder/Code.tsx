import { useRef, useState } from 'preact/hooks';
import { buildLink, fromCode, toCode } from '../../builder/code';
import { copyText } from '../../client/copyText';
import { IconBack, IconTick } from '../icons';
import { IconGift } from './icons';
import type { Studio } from './studio';

/** A building sent to a friend, and one from a friend: a code, or the link with it in. */

/** The front page's way in for a code: paste it, and the building in it is on its plot to be looked at. */
export function PasteCode({ studio, done }: { studio: Studio; done: () => void }) {
  const [text, setText] = useState('');
  const [why, setWhy] = useState(typeof studio.code === 'string' ? studio.code : '');
  const box = useRef<HTMLTextAreaElement>(null);
  const read = (t: string, say: boolean) => {
    const got = fromCode(t);
    if ('recipe' in got) return studio.look(got.recipe);
    setWhy(say ? got.why : '');
  };
  // (Safari gives what was copied only inside the tap that asks for it, and shows a Paste bubble of its own first.)
  const paste = () =>
    void navigator.clipboard.readText().then(
      (t) => {
        setText(t.slice(0, 32_000));
        read(t, true);
      },
      () => {
        box.current?.focus();
        setWhy('Press and hold in the box, then choose Paste.');
      },
    );
  return (
    <div class="bld-finish" data-testid="builder-paste" role="dialog" aria-label="A friend’s building">
      <div class="bld-finish-card bld-code">
        <header>
          <button class="bld-round" aria-label="Back" data-testid="builder-paste-back" onClick={done}>
            <IconBack />
          </button>
          <h2>A friend’s building</h2>
        </header>
        <label>
          <span>Their code, or the link</span>
          <textarea
            ref={box}
            rows={4}
            value={text}
            spellcheck={false}
            autocomplete="off"
            autocapitalize="off"
            data-testid="builder-code-in"
            onKeyDown={(e) => {
              if (e.key !== 'Escape') e.stopPropagation();
            }}
            onInput={(e) => {
              setText(e.currentTarget.value);
              read(e.currentTarget.value, (e as unknown as InputEvent).inputType === 'insertFromPaste');
            }}
          />
        </label>
        {why && (
          <p class="bld-warn" role="alert" data-testid="builder-code-why">
            {why}
          </p>
        )}
        <div class="bld-finish-ways">
          {typeof navigator.clipboard?.readText === 'function' && (
            <button class="bld-go" data-testid="builder-code-paste" onClick={paste}>
              Paste
            </button>
          )}
          <button
            class="bld-other"
            data-testid="builder-code-look"
            disabled={!text.trim()}
            onClick={() => read(text, true)}
          >
            Look at it
          </button>
        </div>
      </div>
    </div>
  );
}

/** Under the view while a friend's building stands there: whose it is, and whether to keep it. */
export function Looking({ studio }: { studio: Studio }) {
  return (
    <div class="bld-looking" data-testid="builder-looking">
      <h2>{studio.work?.name}</h2>
      <p>From a friend. Turn it round for a look. Keep it, and it is yours to change and to place.</p>
      <div>
        <button class="bld-go" data-testid="builder-keep" onClick={() => studio.keepIt()}>
          <IconTick /> Keep it
        </button>
        <button class="bld-other" data-testid="builder-not-now" onClick={() => void studio.leave()}>
          Not now
        </button>
      </div>
    </div>
  );
}

/** Finish's way to send it: the share sheet on a phone, the clipboard elsewhere, and the code to see either way. */
export function SendCode({ studio, ready }: { studio: Studio; ready: boolean }) {
  const [sent, setSent] = useState<{ code: string; how: 'copied' | 'shared' | 'by hand' } | null>(null);
  const [copied, setCopied] = useState(false);
  const out = useRef<HTMLTextAreaElement>(null);
  const send = async () => {
    const code = toCode(studio.session!.kept);
    const link = buildLink(code, location);
    // (Both must be asked for inside the tap, so nothing is waited for before them.)
    if (navigator.maxTouchPoints > 0 && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: 'A building for Citybloom', url: link });
        return setSent({ code, how: 'shared' });
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return setSent({ code, how: 'by hand' });
      }
    }
    setSent({ code, how: (await copyText(link)) ? 'copied' : 'by hand' });
  };
  return (
    <>
      <button class="bld-other" data-testid="builder-send" disabled={!ready} onClick={() => void send()}>
        <IconGift />
        Send to a friend
      </button>
      {sent && (
        <div class="bld-sent" data-testid="builder-sent">
          <p role="status">
            {sent.how === 'copied'
              ? 'The link is copied. Paste it in a message: it opens the game with your building.'
              : sent.how === 'shared'
                ? 'The link opens the game with your building.'
                : 'Here is its code, to copy and send:'}
          </p>
          <label>
            <span>{sent.how === 'by hand' ? 'Code' : 'Or only the code, for “A friend’s code”'}</span>
            <textarea
              ref={out}
              readOnly
              rows={Math.min(9, Math.ceil(sent.code.length / 28))}
              value={sent.code}
              data-testid="builder-code-out"
              onFocus={(e) => e.currentTarget.select()}
              onKeyDown={(e) => {
                if (e.key !== 'Escape') e.stopPropagation();
              }}
            />
          </label>
          <button
            class="bld-other"
            data-testid="builder-code-copy"
            onClick={() =>
              void copyText(sent.code).then((ok) => {
                setCopied(ok);
                if (!ok) out.current?.focus();
              })
            }
          >
            {copied ? 'The code is copied' : 'Copy the code'}
          </button>
        </div>
      )}
    </>
  );
}
