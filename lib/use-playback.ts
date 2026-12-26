'use client';

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { beatAt, scriptBeats } from './script';
import type { Heat, Roast } from './types';

// Without a recording the browser's own speech reads the script. It will never
// do the voice justice, but it is out loud. Slightly fast for both: the default
// rate is what makes these voices sound like a train announcement.
const DEVICE: Record<Heat, { rate: number; pitch: number }> = {
  genz: { rate: 1.12, pitch: 1.1 },
  nochill: { rate: 1.15, pitch: 0.85 },
};

/** How long to wait for the device to start speaking before giving up on it. */
const DEVICE_START_MS = 4000;

const noSubscription = () => () => {};
const hasSpeech = () => 'speechSynthesis' in window;

function pickVoice() {
  const english = speechSynthesis.getVoices().filter((v) => /^en\b/i.test(v.lang));
  return english.find((v) => /natural|premium|enhanced|siri|google/i.test(v.name)) ?? english.find((v) => v.default) ?? english[0];
}

/** Text as a device voice should get it: shouted words would be spelled out as initials. */
function forDevice(text: string) {
  return text.replace(/\b[A-Z]{2,}\b/g, (w) => w.toLowerCase()).replace(/—\s*$/, '...');
}

export type VoiceSource = 'recording' | 'device' | 'none';

/**
 * Plays a voice note: the recording when there is one, otherwise the script in
 * the device's own voice. Also falls back to the device if the recording
 * won't load.
 */
export function usePlayback({ durationSec, audioUrl, script }: Roast['voice'], heat: Heat) {
  const [playing, setPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const [deviceFailed, setDeviceFailed] = useState(false);
  const elapsedRef = useRef(0);
  const audio = useRef<HTMLAudioElement | null>(null);
  /** Stops whatever the device is saying. */
  const hush = useRef<(() => void) | null>(null);

  const speech = useSyncExternalStore(noSubscription, hasSpeech, () => false);
  const url = audioUrl === brokenUrl ? undefined : audioUrl;
  const source: VoiceSource = url ? 'recording' : script && speech && !deviceFailed ? 'device' : 'none';
  const beats = useMemo(() => (script ? scriptBeats(script, durationSec) : []), [script, durationSec]);

  const moveTo = useCallback((sec: number) => {
    elapsedRef.current = sec;
    setElapsed(sec);
  }, []);

  useEffect(() => {
    if (!url) return;
    const el = new Audio();
    // Fetched on the first press, not for everyone who opens the page.
    el.preload = 'none';
    el.src = url;
    const tick = () => moveTo(el.currentTime);
    const stop = () => setPlaying(false);
    const end = () => {
      moveTo(durationSec);
      setPlaying(false);
    };
    const broken = () => {
      setPlaying(false);
      setBrokenUrl(url);
    };
    const events = { timeupdate: tick, pause: stop, ended: end, error: broken };
    Object.entries(events).forEach(([type, fn]) => el.addEventListener(type, fn));
    audio.current = el;
    return () => {
      Object.entries(events).forEach(([type, fn]) => el.removeEventListener(type, fn));
      el.pause();
      audio.current = null;
    };
  }, [url, durationSec, moveTo]);

  // Voices load lazily; asking early means they're there by the first press.
  useEffect(() => {
    if (source === 'device') speechSynthesis.getVoices();
  }, [source]);
  useEffect(() => () => hush.current?.(), []);

  /** Reads the script aloud from the beat at `from`. Must start inside the press, or iOS stays silent. */
  const speakFrom = useCallback(
    (from: number) => {
      let live = true;
      let frame = 0;
      let watchdog = 0;
      // Held here because Chrome drops the events of an utterance nothing refers to.
      let current: SpeechSynthesisUtterance | null = null;
      const finish = () => {
        live = false;
        cancelAnimationFrame(frame);
        clearTimeout(watchdog);
      };
      hush.current = () => {
        finish();
        if (current) current.onend = null;
        speechSynthesis.cancel();
        hush.current = null;
      };
      const giveUp = () => {
        hush.current?.();
        setPlaying(false);
        setDeviceFailed(true);
      };

      const say = (i: number) => {
        const beat = beats[i];
        const line = new SpeechSynthesisUtterance(forDevice(beat.text));
        current = line;
        Object.assign(line, { lang: 'en-US', ...DEVICE[heat] });
        const voice = pickVoice();
        if (voice) line.voice = voice;
        watchdog = window.setTimeout(giveUp, DEVICE_START_MS);
        line.onstart = () => {
          if (!live) return;
          clearTimeout(watchdog);
          const began = performance.now();
          // Runs the clock through this beat, and holds at its end until the voice gets there.
          frame = requestAnimationFrame(function step(now) {
            if (!live) return;
            moveTo(Math.min(beat.end - 0.01, beat.start + Math.max(0, now - began) / 1000));
            frame = requestAnimationFrame(step);
          });
        };
        line.onend = () => {
          if (!live) return;
          cancelAnimationFrame(frame);
          clearTimeout(watchdog);
          if (i + 1 < beats.length) return say(i + 1);
          finish();
          hush.current = null;
          moveTo(durationSec);
          setPlaying(false);
        };
        line.onerror = () => live && giveUp();
        speechSynthesis.speak(line);
      };
      // One device, one voice: this also stops any other note on the page.
      speechSynthesis.cancel();
      say(beatAt(beats, from));
    },
    [beats, durationSec, heat, moveTo],
  );

  const toggle = useCallback(() => {
    if (source === 'none') return;
    if (playing) {
      audio.current?.pause();
      hush.current?.();
      setPlaying(false);
      return;
    }
    if (elapsedRef.current >= durationSec) moveTo(0);
    setPlaying(true);
    if (source === 'device') return speakFrom(elapsedRef.current);
    const el = audio.current!;
    el.currentTime = elapsedRef.current;
    // A recording that won't load is handled by its error event.
    el.play().catch(() => setPlaying(false));
  }, [source, playing, durationSec, moveTo, speakFrom]);

  const seek = useCallback(
    (sec: number) => {
      moveTo(sec);
      if (audio.current) audio.current.currentTime = sec;
      if (hush.current) {
        hush.current();
        speakFrom(sec);
      }
    },
    [moveTo, speakFrom],
  );

  return {
    playing,
    elapsed,
    progress: durationSec ? Math.min(1, elapsed / durationSec) : 0,
    toggle,
    seek,
    source,
    /** What is being said right now. */
    caption: beats.length ? beats[beatAt(beats, elapsed)].text : undefined,
  };
}
