import { useEffect } from 'preact/hooks';
import { NEWS_CARDS, type NewsCard } from '../client/news';
import { NEWS } from '../client/settings';
import { useGame } from './hooks';
import { IconWalk } from './icons';
import { MenuScreen } from './menus/kit';

/** What's new (docs/plans/first-steps.md): once after an update, each card straight to the thing itself. */
export function NewsScreen() {
  const game = useGame();
  // (Told as soon as it is up: whoever closes the page here has seen it.)
  useEffect(() => {
    const { news, seenTips } = game.settings;
    if (news === NEWS) return;
    // (With the tip that would say the same again as soon as this is shut.)
    if (game.tip?.id === 'stepDown') game.dismissTip();
    game.updateSettings({ news: NEWS, seenTips: [...new Set([...seenTips, 'stepDown'])] });
  }, []);
  const close = () => game.closeScreen();
  const go = (card: NewsCard) => {
    close();
    card.run(game);
  };
  return (
    <MenuScreen
      icon={IconWalk}
      tint="orange"
      title="What’s new"
      note="You can go down into your own city now."
      testid="news"
      size="l"
      class="news"
      back={close}
      // (Sideways a phone has no room for a foot: the way out is beside the title.)
      aside={
        <button class="mbtn small news-out" data-testid="news-out" onClick={close}>
          <span>Back to my city</span>
        </button>
      }
      foot={
        <button class="mbtn" data-testid="news-ok" onClick={close}>
          <span>Back to my city</span>
        </button>
      }
    >
      <ul class="news-cards">
        {NEWS_CARDS.map((c) => {
          const not = c.not?.(game) ?? null;
          return (
            <li key={c.id}>
              <button
                type="button"
                class="news-card"
                data-testid={`news-${c.id}`}
                disabled={!!not}
                aria-label={`${c.title}. ${not ?? c.go}`}
                onClick={() => go(c)}
              >
                <img
                  src={`${import.meta.env.BASE_URL}news/${c.id}.jpg`}
                  width="480"
                  height="320"
                  alt=""
                  draggable={false}
                />
                <span class="news-text">
                  <strong>{c.title}</strong>
                  <small>{c.words}</small>
                  <span class="news-go">{not ?? c.go}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </MenuScreen>
  );
}
