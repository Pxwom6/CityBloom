import { useEffect } from 'preact/hooks';
import { cardWords } from '../../client/tutorial';
import { useGameUpdates } from '../hooks';
import { useHighlight } from '../Guide';

/** Learn's lesson about the builder, while it is open: this step's words, and a ring round what they speak of. */
export function Coach() {
  const game = useGameUpdates(300);
  const card = game.tutorialCard();
  const words = card && cardWords(card.step, game);
  const target = words?.target;
  useHighlight(target);
  // (A shelf's name may have been pushed off its row.)
  useEffect(() => {
    if (!target) return;
    const t = setTimeout(() => {
      const el = document.querySelector(`[data-testid="${target}"]`);
      el?.scrollIntoView({ block: 'nearest', inline: 'center' });
    }, 60);
    return () => clearTimeout(t);
  }, [target]);
  if (!card || !words || card.index === card.total - 1) return null;
  return (
    <p class="bld-coach" role="status" data-testid="builder-coach" data-step={card.step.id}>
      <span>
        {card.index + 1} of {card.total}
      </span>
      {words.text}
    </p>
  );
}
