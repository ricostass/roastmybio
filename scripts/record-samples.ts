// Re-records the sample voice notes in public/samples/ with the same
// text-to-speech voices and direction real roasts get. Also the quickest way to
// hear a change to the delivery instructions in lib/voice.ts.
//
//   npm run record-samples            both roasters
//   npm run record-samples -- genz    just one
//
// Needs OPENAI_API_KEY (read from .env). Afterwards, copy the printed length
// into that sample's `durationSec` in lib/sample.ts.

import { writeFileSync } from 'node:fs';
import { SAMPLE_ROAST } from '@/lib/sample';
import type { Heat } from '@/lib/types';
import { recordVoiceNote, voiceConfigured } from '@/lib/voice';

async function main() {
  if (!voiceConfigured()) throw new Error('OPENAI_API_KEY is missing. Add it to .env.');
  const wanted = process.argv[2];
  const heats = (Object.keys(SAMPLE_ROAST) as Heat[]).filter((h) => !wanted || h === wanted);
  if (!heats.length) throw new Error(`Unknown roaster "${wanted}". Try: ${Object.keys(SAMPLE_ROAST).join(', ')}`);
  await Promise.all(
    heats.map(async (heat) => {
      const { mp3, voice } = await recordVoiceNote(heat, SAMPLE_ROAST[heat].voice.script!);
      writeFileSync(`public/samples/${heat}.mp3`, mp3);
      console.log(`public/samples/${heat}.mp3  durationSec: ${voice.durationSec}`);
    }),
  );
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
