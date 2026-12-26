import { PLACEHOLDER_SOURCE } from './scoring';
import type { Heat, Roast, SeriousReview } from './types';

// The serious sample is the design handoff's copy, used verbatim. Bracketed values are
// placeholders that stay in place until real sources are wired up.

export const SAMPLE_SERIOUS: SeriousReview = {
  overall: 7.4,
  sub: { photos: 6.8, prompts: 7.9, bio: 7.1 },
  summary: "Strong prompts, weak photo order. Your first two photos don't show what you actually do.",
  fixes: [
    {
      evidence: 'Platform data',
      text: 'Move the climbing photo (4) to first. Lead with something you do, not a selfie.',
      source: PLACEHOLDER_SOURCE,
    },
    {
      evidence: 'Survey',
      text: 'Say what you want. “Not sure yet” in the bio reads as not available.',
      source: PLACEHOLDER_SOURCE,
    },
    {
      evidence: 'Trend',
      text: 'Cut photo 1 (mirror) and photo 6 (gym). Two of the same angle is one too many.',
      source: PLACEHOLDER_SOURCE,
    },
  ],
  photoOrder: [
    { photo: 4, tag: 'lead' },
    { photo: 2, tag: 'keep' },
    { photo: 5, tag: 'keep' },
    { photo: 3, tag: 'keep-one-group' },
    { photo: 1, tag: 'cut' },
    { photo: 6, tag: 'cut' },
  ],
  trend: {
    title: 'Clear-coding beats mystery.',
    body: 'Profiles that say what they want get more replies than ones that stay vague. Hot takes beat neutral prompt answers — a real opinion gives people something to reply to.',
    source: 'Trend · source: [Publisher], [Year]',
  },
  rewrites: [
    {
      label: 'PROMPT 1 · “I\'m weirdly attracted to…”',
      current: 'People who are fluent in sarcasm',
      suggested: "People who order for the table without asking. Confidence, or chaos — I'll find out.",
      why: 'a specific scene gives a reply hook; “sarcasm” is on every third profile.',
    },
    {
      label: 'PROMPT 3 · “Together we could…”',
      current: 'Ask me',
      suggested: 'Finally settle whether the 6am swim is a personality or a cry for help.',
      why: '“Ask me” puts the work on them. An opinion gives them a reason to.',
    },
  ],
};

// The sample roasts. All of them are about the same made-up profile as above:
// a mirror selfie, a group photo, climbing, a fish, the gym, three prompts and
// a bio that is three emoji. The recordings in public/samples/ read `script`;
// after changing one, run `npm run record-samples`.

const WRONG = {
  fish: 'Four of six photos are solo, same angle. None show you with people.',
  cheat: "The answer says what you won't do, not what you want.",
  ask: '“Ask me” puts the work on them. Finish the sentence and they have something to reply to.',
  bio: 'No sentence anyone can reply to. One specific line beats three symbols.',
};

export const SAMPLE_ROAST: Record<Heat, Roast> = {
  genz: {
    heat: 'genz',
    verdict: { setup: 'wait is that', punchline: 'his fish' },
    cringe: 6.2,
    lines: [
      {
        target: 'PHOTO 5',
        joke: "you look like someone handed you that fish, said 'one sec', and never came back",
        wrong: WRONG.fish,
      },
      { target: 'PROMPT 2', quote: "I'd never cheat", joke: "ok. i wasn't worried about it until you said that", wrong: WRONG.cheat },
      { target: 'PROMPT 3', quote: 'Ask me', joke: "together we could ask you what. ask you WHAT", wrong: WRONG.ask },
      { target: 'BIO', joke: 'a mountain, a beer and a fish. so the fish is like a whole thing with you', wrong: WRONG.bio },
    ],
    receipt: [
      { label: 'PHOTO 5 · fish, unclear whose', cringe: 1.6 },
      { label: 'PHOTO 1 · bathroom, flash where the face goes', cringe: 1.4 },
      { label: 'PROMPT 2 · “I\'d never cheat” (nobody asked)', cringe: 1.2 },
      { label: 'PROMPT 3 · “ask me” (no)', cringe: 1.1 },
      { label: 'BIO · the fish again', cringe: 0.9 },
    ],
    voice: {
      durationSec: 39.4,
      frameSec: 12,
      audioUrl: '/samples/genz.mp3',
      script: `ok so the first one's a bathroom mirror and the flash is on, so it's just a guy with a light for a head

then there's a fish. and he's holding it like somebody handed it to him and said one sec and then never came back

so i showed my roommate and she goes, is that his fish? and i was like what do you mean, his fish. and we talked about that for like ten minutes

then it says 'together we could', and he put 'ask me'... i'm not gonna ask him

and fun fact about him is, 'i'd never cheat'. which, ok. i wasn't worried about it until now

oh and the bio's a mountain, a beer, and a fish. so the fish is like a whole thing with him

anyway now she wants to know if he put it back, so i might actually have to match with him, which is so—`,
    },
  },
  nochill: {
    heat: 'nochill',
    verdict: { setup: "“I'd never cheat.”", punchline: 'Who was asking?' },
    cringe: 8.4,
    lines: [
      {
        target: 'PHOTO 5',
        joke: "You're supporting that fish's head like it's a newborn. It's dead, man. You can relax.",
        wrong: WRONG.fish,
      },
      {
        target: 'PROMPT 2',
        quote: "I'd never cheat",
        joke: 'They asked for a fun fact. A FUN fact. Nobody was worried about cheating until you brought it up.',
        wrong: WRONG.cheat,
      },
      {
        target: 'PROMPT 3',
        quote: 'Ask me',
        joke: 'They wrote the first half of the sentence for you. You had one half of one sentence to do. You sent it back.',
        wrong: WRONG.ask,
      },
      { target: 'BIO', joke: 'A mountain, a beer and a fish. We KNOW about the fish.', wrong: WRONG.bio },
    ],
    receipt: [
      { label: 'PHOTO 5 · supports the head. of a fish.', cringe: 2.1 },
      { label: 'PHOTOS 1–4 · same angle, four times', cringe: 1.9 },
      { label: 'PROMPT 2 · “I\'d never cheat” (who asked)', cringe: 1.8 },
      { label: 'PROMPT 3 · “ask me” (half a sentence)', cringe: 1.3 },
      { label: 'BIO · the fish. again.', cringe: 1.3 },
    ],
    voice: {
      durationSec: 37.9,
      frameSec: 31,
      audioUrl: '/samples/nochill.mp3',
      script: `Fun fact about me. FUN fact. I'd never cheat... Who's asking?! Who was asking?! I was looking at a climbing wall! I was having a nice time! And now I'm thinking about you cheating!

With who?! You've got six photos, and the only thing you're touching in any of them is a fish!

And you're holding it so... gently. You've got a hand under its head. You're supporting its head! It's dead, man! What do you think's gonna happen to it?!

Okay. Okay. Together we could... Could what? Finish it. Ask me. No! They wrote half the sentence for you! You had one half, of one sentence, and you sent it back!

And then the bio's three emojis. A mountain, a beer, and a fish. We KNOW about the fucking fish!

...You know what, I believe you. You'd never cheat. That's two whole people you'd have to finish a sentence for.`,
    },
  },
};
