import { describe, expect, it } from 'vitest';
import { stepped } from '../src/ui/Slider';

describe('− and + beside a slider', () => {
  it('move a tax by exactly one point, and stop at its ends', () => {
    expect(stepped(9, 1, 0, 29, 1)).toBe(10);
    expect(stepped(9, -1, 0, 29, 1)).toBe(8);
    expect(stepped(29, 1, 0, 29, 1)).toBe(29);
    expect(stepped(0, -1, 0, 29, 1)).toBe(0);
  });

  it('keep to the slider’s own steps: funding by five, a brush from its smallest, fractions without drift', () => {
    expect(stepped(100, 1, 0, 150, 5)).toBe(105);
    // (A value between two steps goes to the next one along, as the slider itself would.)
    expect(stepped(102, 1, 0, 150, 5)).toBe(105);
    expect(stepped(24, 1, 8, 96, 8)).toBe(32);
    let v = 0.25;
    for (let k = 0; k < 11; k++) v = stepped(v, 1, 0.25, 3, 0.25);
    expect(v).toBe(3);
    v = 0;
    for (let k = 0; k < 30; k++) v = stepped(v, 1, 0, 1, 0.05);
    expect(v).toBe(1);
  });
});
