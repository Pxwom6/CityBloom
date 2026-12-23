import { cardWords } from '../../client/tutorial';
import { useGameUpdates } from '../hooks';
import { useHighlight } from '../Guide';

/** Learn's lesson about the builder, while it is open: this step's words, and a ring round what they speak of. */
export function Coach() {
  const game = useGameUpdates(300);
  const card = game.tutorialCard();
  const words = card && cardWords(card.step, game);
  useHighlight(words?.target);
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
