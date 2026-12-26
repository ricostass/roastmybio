'use client';

import { clock } from '@/lib/format';
import type { Heat, Roast } from '@/lib/types';
import { usePlayback, type VoiceSource } from '@/lib/use-playback';
import { Waveform } from './Waveform';
import s from './VoiceNote.module.css';

const SOURCE_NOTE: Record<VoiceSource, string | null> = {
  recording: null,
  device: "Read by your device's own voice.",
  none: "This browser can't read it out loud. The words are below.",
};

/** The roast's voice note: play, seek, captions as it's said, and the full script. */
export function VoiceNote({ voice, heat }: { voice: Roast['voice']; heat: Heat }) {
  const { playing, elapsed, progress, toggle, seek, source, caption } = usePlayback(voice, heat);
  const started = playing || (elapsed > 0 && elapsed < voice.durationSec);
  return (
    <section className={s.voice} aria-label="Voice note">
      <div className={s.head}>
        <span>VOICE NOTE · {heat === 'genz' ? 'GEN Z' : 'NO CHILL'}</span>
        <span>
          {clock(elapsed)} / {clock(voice.durationSec)}
        </span>
      </div>
      <div className={s.player}>
        <button
          type="button"
          className={s.play}
          onClick={toggle}
          disabled={source === 'none'}
          aria-label={playing ? 'Pause voice note' : 'Play voice note'}
        >
          {playing ? '❚❚' : '▶'}
        </button>
        <div className={s.track}>
          <Waveform progress={progress} height={52} />
          <input
            type="range"
            min={0}
            max={voice.durationSec}
            step={0.1}
            value={elapsed}
            onChange={(e) => seek(Number(e.target.value))}
            disabled={source === 'none'}
            aria-label="Position in the voice note"
            aria-valuetext={`${clock(elapsed)} of ${clock(voice.durationSec)}`}
          />
        </div>
      </div>
      {started && caption && <p className={s.caption}>{caption}</p>}
      {/* The server can't know what the browser has, so this may differ on first paint. */}
      {SOURCE_NOTE[source] && <p className={s.note}>{SOURCE_NOTE[source]}</p>}
      {voice.script && (
        <details className={s.script}>
          <summary>Read it instead</summary>
          {voice.script.split(/\n\s*\n/).map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </details>
      )}
    </section>
  );
}
