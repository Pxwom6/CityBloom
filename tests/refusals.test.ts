import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Game } from '../src/game';
import type { CommandResult } from '../src/sim/commands';
import { sendOrSay } from '../src/ui/hooks';

/**
 * A press that is refused says why. In a shared city whose host hadn't let a friend change the rules, the funding,
 * the deals or what stands, a policy's tick jumped back, a slider slid back and "Bulldoze" closed the card with the
 * building still standing: none of them with a word.
 */
describe('a command that is refused', () => {
  const stand = (answer: CommandResult) => {
    const said: string[] = [];
    const game = {
      dispatch: () => Promise.resolve(answer),
      toast: (text: string, tone: string) => said.push(`${tone}: ${text}`),
    } as unknown as Game;
    return { game, said };
  };

  it('is said, and one that is taken isn’t', async () => {
    const no = stand({ ok: false, reason: 'The host hasn’t let you change policies' });
    expect((await sendOrSay(no.game, { type: 'setPolicy', id: 'recycling', on: true } as never)).ok).toBe(
      false,
    );
    expect(no.said).toEqual(['bad: The host hasn’t let you change policies']);
    const yes = stand({ ok: true } as CommandResult);
    expect((await sendOrSay(yes.game, { type: 'setPolicy', id: 'recycling', on: true } as never)).ok).toBe(
      true,
    );
    expect(yes.said).toEqual([]);
  });

  it('is never sent from the interface with nobody waiting for the answer', () => {
    const silent: string[] = [];
    for (const file of readdirSync('src/ui', { recursive: true }) as string[]) {
      if (!file.endsWith('.tsx') || file.endsWith('DebugPanel.tsx')) continue;
      const text = readFileSync(`src/ui/${file}`, 'utf8');
      for (const m of text.matchAll(/void game\s*\.(?:dispatch|act)\(/g)) {
        // To the bracket that closes the call: what follows it must be `.then`.
        let depth = 0;
        let i = m.index + m[0].length - 1;
        for (; i < text.length; i++) {
          if (text[i] === '(') depth++;
          else if (text[i] === ')' && --depth === 0) break;
        }
        if (!/^\s*\.then\(/.test(text.slice(i + 1)))
          silent.push(`${file}:${text.slice(0, m.index).split('\n').length}`);
      }
    }
    expect(silent).toEqual([]);
  });
});
