# roastmybio

roastmybio reviews a dating profile from uploaded screenshots. The same
analysis is delivered in one of two modes:

- **Roast** (the default): a comedy voice note from one of two roasters (Gen Z / No chill · 18+), plus shareable roast cards.
- **Serious**: a score out of 10, sub-scores, top fixes with sources, photo order and prompt rewrites.

Built with Next.js 16 (App Router) and React 19 from the design handoff.

## Run it

```bash
npm install
ANTHROPIC_API_KEY=... OPENAI_API_KEY=... npm run dev   # http://localhost:3000
npm test           # unit tests (vitest)
npm run lint
npm run typecheck
npm run build
npm run record-samples   # re-record the sample voice notes (needs OPENAI_API_KEY)
```

Demo results you can open without uploading anything:

- `/result/demo-serious`: free teaser, then unlock to the full serious review
- `/result/demo-roast`: roast result, No chill
- `/result/demo-roast-genz`: roast result, Gen Z
- `/s/demo-roast`: public share page: the card (also its `og:image`) and the voice note
- `/cards`: every roast card direction side by side (design review)

## Routes

| Route | What it is |
| --- | --- |
| `/` | Landing page, in roast mode by default. The Roast/Serious toggle re-themes the whole page. Contains the upload form, which previews each screenshot as it's added. `?mode=serious` opens in serious mode. |
| `/result/[id]` | The result. Serious analyses show the teaser/paywall, then the full review. Roast analyses show the roast; `?view=serious` shows the serious review of the same analysis. |
| `/s/[id]` | Public share page for a roast: the card and, when there is one, the voice note. |
| `/cards` | Card gallery: all four directions, both heat levels, feed formats and the video frame. |
| `POST /api/analyze` | Multipart upload: `screenshots` (1–9 PNG/JPG, ≤10 MB each), `mode`, `looking`, `app`, `heat`, `voice`, `adult`. Returns `{ id }`. |
| `GET /api/voice/[id]` | The roast's voice note as MP3. Answers byte ranges (Safari needs them to play audio). 404 when the result has no recorded note. |
| `GET /api/card/[id]` | Card PNG. Query: `kind=verdict\|line`, `line`, `format=9:16\|4:5\|1:1`, `t=verdict\|poster\|voice\|receipt`. |
| `POST /api/roast/[id]/genz` | "Get the Gen Z take": re-runs the roast with the Gen Z roaster and returns the new `{ id }`. |

## Roast cards

Card artwork is authored at export size (1080×1920, 1080×1350, 1080×1080). Each
card template is a React component that renders the shared `RoastCard` model
(`lib/types.ts`). The same component renders in two places:

- **In the browser** for previews (`components/cards/CardPreview.tsx`, `/cards`)
- **On the server as PNG** through `next/og` (Satori) in `/api/card/[id]`

Because of that, card markup follows Satori's rules. See the header of
`components/cards/kit.tsx`: it uses flex only, no fragments, no `calc()`, and
mixed-colour text is split into word boxes. Generated copy varies in length, so
text is sized to fit using the bundled fonts' advance widths
(`components/cards/fit.ts`). Static font files for Satori live in `assets/fonts/`.

The final card direction hasn't been chosen, so the layout is swappable:

| Template | Ref | Formats |
| --- | --- | --- |
| `verdict`: The Verdict (default) | 1a, 1e, 1f | 9:16, 4:5, 1:1 |
| `poster`: Hot Take Poster | 1b | 9:16 |
| `voice`: The Voice Note | 1c | 9:16 |
| `receipt`: The Receipt | 1d | 9:16 |

Set the default with `NEXT_PUBLIC_CARD_TEMPLATE`, or override it per image with
`?t=`. Directions that only have a 9:16 design fall back to The Verdict for 4:5
and 1:1.

## The comedy

The roasters live in `lib/roasters.ts`: one comedy guide they share (find the odd literal detail, stay on one bit, react like a person), then a character and an example set for each. Three things keep the jokes from sounding like AI jokes:

1. **Notes first.** The output schema starts with `notes`: the strange details on this profile, the obvious jokes (which it then may not use), and the one bit the roast keeps coming back to. They are thrown away after the call.
2. **A check.** `lib/comedy.ts` looks for the tells: "That's not X. That's Y.", "it's giving", "has the energy of", stock references like LinkedIn posts and hostages, and a Gen Z set with more than a few slang words. The person's own words are exempt.
3. **One rewrite.** Flagged lines go back to the model once with the reasons. The rewrite is kept only if it comes back complete and cleaner; if it fails or takes over 40 seconds, the first draft stands.

When a cliché slips through, add it to `TELLS`. The sample roasts and the example sets are tested against the same check.

The files in [`prompts/roasters/`](prompts/roasters/) are the original persona specs. The app doesn't load them.

## Analysis

`analyzeProfile()` in `lib/analyze.ts` sends the screenshots (downscaled to JPEG with `sharp`) to Claude in one call (`lib/review.ts`). The model first writes down what is on the profile (each photo, the bio, every prompt), then scores photos, prompts and bio against a fixed rubric, and writes the fixes, photo order, rewrites and, in roast mode, the roast.

The arithmetic happens in code (`lib/scoring.ts`), not in the model:

- **Overall score** = photos × 0.5 + prompts × 0.3 + bio × 0.2, one decimal.
- **Cringe-o-meter** = the sum of the roast receipt's line items, capped at 10.
- **Photo / prompt counts** in the result header are the numbers the model read off the screenshots.

The result is stored once, and the free preview, the paywall teaser and the unlocked review all render that same stored result, so the score shown before paying is the score after. "Get the Gen Z take" re-runs only the roast from the stored profile facts; the serious review and score carry over unchanged.

## Voice note

When the roast is delivered as a voice note (the "Say it out loud" switch on the upload form), it is recorded right after the review:

1. **Script.** In the same call that writes the roast, Claude writes `script`: a separate roast for the ear, told as one piece with a blank line wherever the voice stops for a beat.
2. **Audio.** `voiceOver()` in `lib/voice.ts` sends it to OpenAI's text-to-speech (`gpt-4o-mini-tts`) with the roaster's voice and direction: `nova`, bored, for Gen Z; `ash`, mid-breakdown, for No chill. A rate limit or server error is tried once more.
3. **Timing.** The note's length is read from the audio frames (`lib/mp3.ts`).
4. **Playback.** The MP3 is stored with the result and served from `/api/voice/[id]`, which `roast.voice.audioUrl` points at. `components/VoiceNote.tsx` plays it with seeking, captions and the full script, on the result and share pages. "Share card + voice note" attaches it to the share sheet (or downloads it).

**There is always a voice.** If text-to-speech isn't configured, fails, or the recording won't load, the player reads the script with the browser's own speech and says so. If the browser has none, the script is there to read.

Captions are estimated from the length of each sentence (`lib/script.ts`), since text-to-speech returns no word timings. On the sample recordings they stay within about a second.

The sample notes in `public/samples/` were made with [Kokoro](https://github.com/thewh1teagle/kokoro-onnx), an open model, so they don't sound like the OpenAI voices real roasts get. `npm run record-samples` replaces them with those.

Without `ANTHROPIC_API_KEY`, `npm run dev` falls back to the sample result with a visible "Sample result" notice, and production returns a 503 instead of showing made-up numbers.

## Configuration

| Variable | Default | Purpose |
| --- | --- | --- |
| `ANTHROPIC_API_KEY` | — | Required for real analysis. |
| `ANTHROPIC_WORKSPACE_ID` | — | Only for API keys that aren't scoped to a workspace: the workspace to bill requests to. |
| `OPENAI_API_KEY` | — | Records the roast's voice note with OpenAI text-to-speech. Without it, the listener's browser reads the script. |
| `OPENAI_TTS_MODEL` | `gpt-4o-mini-tts` | Text-to-speech model. It must accept `instructions`. |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | Only to send text-to-speech through a proxy or a compatible endpoint. |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` | Absolute base for share-page metadata (`og:image`). Its host is also the link printed on roast cards (just "roastmybio" when local). |
| `NEXT_PUBLIC_CARD_TEMPLATE` | `verdict` | Which roast card direction the share flow uses. |

## Not built yet

These parts are stubbed so the whole flow can be exercised end to end:

- **Sources**: fixes carry an evidence tag, but their source fields are still placeholders. Screenshots are discarded after analysis; only what was read off them is kept.
- **Storage**: results and their voice-note MP3s (a few hundred KB each) are kept in memory (`lib/store.ts`). They're lost on restart and aren't shared across server instances.
- **Checkout**: the unlock buttons reveal the review in place. Quick check shows only the biggest fix. Unlock state isn't persisted.
- **Video**: the 1f frame is drawn, but MP4 rendering isn't built. The "+ video" share option stays hidden until it is.
- **Photo order tiles**: these show placeholders. The real tiles would be the user's photos, which aren't retained.
- **Placeholders from the design**: `[PRICE]`, source fields, and the Privacy / Terms / Sources pages.
