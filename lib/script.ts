// Follows a voice note's script while it plays. Text-to-speech returns no word
// timings, so each beat's place in the note is estimated from its length.

export interface Beat {
  text: string;
  /** Seconds into the note. */
  start: number;
  end: number;
}

/** Splits a script into sentence-sized beats and spreads them over the note. */
export function scriptBeats(script: string, durationSec: number): Beat[] {
  const beats: { text: string; weight: number }[] = [];
  for (const paragraph of script.split(/\n\s*\n/)) {
    // A run of ?!. ends a sentence once whitespace follows it. "..." mid-thought stays inside.
    const sentences = paragraph
      .replace(/\s+/g, ' ')
      .trim()
      .split(/(?<=[^.][.?!]|[?!])['"’”]?\s+(?=\S)/)
      .filter(Boolean);
    let open = '';
    sentences.forEach((sentence, i) => {
      open = open ? `${open} ${sentence}` : sentence;
      // Very short sentences ride along with the next one, so captions don't flicker.
      if (open.length < 28 && i < sentences.length - 1) return;
      const pauses = (open.match(/\.\.\.|…|—/g) ?? []).length + (i === sentences.length - 1 ? 1 : 0);
      beats.push({ text: open, weight: open.length + pauses * 6 });
      open = '';
    });
  }
  const total = beats.reduce((n, b) => n + b.weight, 0);
  let at = 0;
  return beats.map(({ text, weight }) => {
    const start = (at / total) * durationSec;
    at += weight;
    return { text, start, end: (at / total) * durationSec };
  });
}

/** Index of the beat being spoken at `sec` (the last one once the note is over). */
export function beatAt(beats: Beat[], sec: number) {
  const i = beats.findIndex((b) => sec < b.end);
  return i === -1 ? beats.length - 1 : i;
}
