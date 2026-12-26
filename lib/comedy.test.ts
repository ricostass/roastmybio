import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAX_SLANG, aiTells, punchUp, setNotes, slangIn, type Jokes } from './comedy';
import { roastRules } from './roasters';
import { SAMPLE_ROAST } from './sample';
import type { Heat } from './types';

const HEATS: Heat[] = ['genz', 'nochill'];

describe('aiTells', () => {
  it.each([
    "That's not loyalty. That's market conditions.",
    "This isn't a bio, it's a cry into the void",
    'Not a red flag. A beige one.',
    "The good news: you'd never cheat. The bad news: nobody offered.",
    "'fluent in sarcasm' is giving 2016",
    'This has the energy of a parking ticket.',
    "Let's be honest, the fish is winning.",
    'You look like a hostage.',
    "it's a LinkedIn post with abs",
    'Bold of you to include the horse.',
  ])('catches %s', (line) => {
    expect(aiTells(line)).not.toEqual([]);
  });

  it.each([
    'You saw a horse in a field and went quick, quick, get one of me near it!',
    "it's not even your horse",
    "You're supporting its head! It's dead, man!",
    "he's giving the dog a biscuit",
    'Nobody was worried about cheating until you brought it up.',
  ])('leaves %s alone', (line) => {
    expect(aiTells(line)).toEqual([]);
  });

  it("lets a roast quote the profile's own words", () => {
    expect(aiTells("your biggest 'red flag' is that you're too nice", 'My biggest red flag: too nice')).toEqual([]);
  });
});

describe('the sample roasts', () => {
  it.each(HEATS)('%s passes its own check', (heat) => {
    const { verdict, lines, voice } = SAMPLE_ROAST[heat];
    expect(setNotes({ verdict, jokes: lines.map((l) => l.joke), script: voice.script! }, heat)).toEqual([]);
  });

  it.each(HEATS)('%s: the example script in the prompt does too', (heat) => {
    const example = roastRules(heat, true).split('EXAMPLE SCRIPT')[1].split('\n\nExample verdict')[0].split('\n\n').slice(1).join('\n\n');
    expect(example.length).toBeGreaterThan(300);
    expect(aiTells(example)).toEqual([]);
    expect(slangIn(example).length).toBeLessThanOrEqual(MAX_SLANG);
  });
});

describe('punchUp', () => {
  const clean: Jokes = { verdict: { setup: 'Love to laugh.', punchline: 'As opposed to who?' }, jokes: ['Whose horse is that?'], script: null };
  const stale: Jokes = { ...clean, jokes: ["That's not a horse. That's a cry for help."] };
  afterEach(() => vi.restoreAllMocks());

  it('leaves a clean set alone', async () => {
    const rewrite = vi.fn();
    expect(await punchUp(clean, 'nochill', '', rewrite)).toBe(clean);
    expect(rewrite).not.toHaveBeenCalled();
  });

  it('sends the flagged lines back and keeps a cleaner rewrite', async () => {
    const rewrite = vi.fn(async () => clean);
    expect(await punchUp(stale, 'nochill', '', rewrite)).toBe(clean);
    expect(rewrite).toHaveBeenCalledWith(stale, expect.arrayContaining([expect.stringContaining('jokes[0]')]));
  });

  it('keeps the draft when the rewrite is no better, incomplete or fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await punchUp(stale, 'nochill', '', async () => ({ ...stale }))).toBe(stale);
    expect(await punchUp(stale, 'nochill', '', async () => ({ ...clean, jokes: [] }))).toBe(stale);
    expect(
      await punchUp(stale, 'nochill', '', async () => {
        throw new Error('timed out');
      }),
    ).toBe(stale);
  });

  it('flags a Gen Z set that is all slang', () => {
    const script = "bestie the fish is so mid, he's cooked, no cap, that's delulu";
    expect(setNotes({ ...clean, script }, 'genz').join()).toContain('too much slang');
    expect(setNotes({ ...clean, script }, 'nochill')).toEqual([]);
  });
});
