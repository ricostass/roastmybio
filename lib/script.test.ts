import { describe, expect, it } from 'vitest';
import { SAMPLE_ROAST } from './sample';
import { beatAt, scriptBeats } from './script';

describe('scriptBeats', () => {
  it('covers the whole note in order, without gaps or lost words', () => {
    for (const { voice } of Object.values(SAMPLE_ROAST)) {
      const beats = scriptBeats(voice.script!, voice.durationSec);
      expect(beats[0].start).toBe(0);
      expect(beats.at(-1)!.end).toBeCloseTo(voice.durationSec);
      beats.slice(1).forEach((b, i) => expect(b.start).toBe(beats[i].end));
      expect(beats.map((b) => b.text).join(' ')).toBe(voice.script!.replace(/\s+/g, ' '));
    }
  });

  it('starts a new beat at every blank line, and joins very short sentences', () => {
    const beats = scriptBeats('Horse. Fine.\n\nNo. You do not know that horse at all! Why is it so far away?', 10);
    expect(beats.map((b) => b.text)).toEqual(['Horse. Fine.', 'No. You do not know that horse at all!', 'Why is it so far away?']);
  });

  it('keeps a hesitation inside its sentence', () => {
    expect(scriptBeats("You're about... six feet away from that horse.", 5)).toHaveLength(1);
  });

  it('handles an empty script', () => {
    expect(scriptBeats('', 10)).toEqual([]);
  });
});

describe('beatAt', () => {
  it('finds the beat being spoken, and stays on the last one at the end', () => {
    const beats = scriptBeats('One sentence that is long enough.\n\nAnother sentence, just as long.', 10);
    expect(beatAt(beats, 0)).toBe(0);
    expect(beatAt(beats, 9)).toBe(1);
    expect(beatAt(beats, 10)).toBe(1);
  });
});
