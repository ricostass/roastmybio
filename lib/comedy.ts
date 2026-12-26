import type { Heat } from './types';

// Catches jokes that sound like a machine wrote them. The roaster prompts say
// what to avoid; this checks that they listened. A roast with tells in it gets
// one rewrite, and the rewrite is kept only where it is cleaner.

const TELLS: RegExp[] = [
  // "That's not loyalty. That's market conditions." The most reliable tell there is.
  /\b(?:that|this|it|you|he|she)(?:['’]s|['’]re| is| are) not (?:just |even )?[^.!?\n]{1,60}[.,;:—–-]+\s*(?:that|this|it|you|he|she)(?:['’]s|['’]re| is| are)\b/i,
  /\b(?:isn|aren|wasn|weren)['’]t (?:just |even )?[^.!?\n]{1,60}[.,;:—–-]+\s*(?:that|this|it|you|he|she|they)(?:['’]s|['’]re| is| are| was| were)\b/i,
  /^not an? [^.!?\n]{1,40}[.,;—–-]+\s*(?:just )?an? /i,
  /\bgood news\b[^\n]{1,120}\bbad news\b/i,
  // Vibe-naming in place of a joke.
  /\b(?:it['’]s|is|are|really) (?:not )?giving\b/i,
  /\b(?:has|have|had|got) (?:the |all the |big |strong |serious |real )?(?:energy|vibes?|charisma|personality) of\b/i,
  /\b(?:big|strong|serious|peak|pure|main character|divorced dad|npc) (?:energy|vibes)\b/i,
  /\b(?:absolutely |just |practically )?scream(?:s|ing) ["'“‘]/i,
  // Stock set-ups.
  /\blet['’]s (?:be honest|be real|talk about|unpack|address)\b/i,
  /\btell me you['’]re [^.!?\n]{1,60} without telling me\b/i,
  /\bi['’]m not saying\b[^\n]{1,80}\bi['’]m (?:just )?saying\b/i,
  /\b(?:plot twist|spoiler alert|bold of you|bold move|bold choice|the audacity|asking for a friend|chef['’]s kiss)\b/i,
  /\bsomewhere,? (?:out there,? )?an? [a-z' ]{2,30} is\b/i,
  /\b(?:sir|ma['’]am),? this is a\b/i,
  // Stock references. None of them were ever on the profile.
  /\b(?:linkedin|ted talk|participation trophy|live,? laugh,? love|wine aunt|divorced dad|mid-?life crisis|witness protection|hostage|cry for help|golden retriever|stock photo|terms and conditions|side quest|villain origin|tax return|group project)\b/i,
  /\b(?:red|beige|green) flag/i,
];

const SLANG =
  /\b(?:bestie|unserious|the ick|delulu|cooked|mid|let (?:him|her|them) cook|main character|npc|era|4k|down bad|touch grass|be so for real|be fr|aura|crash(?:ing)? out|situationship|pick me|no cap|fr fr|yapping|glazing|lowkey|highkey|slay|rizz|sus|bruh)\b/gi;

/** Slang is seasoning: more than this in one roast is a brand account. */
export const MAX_SLANG = 3;

const flat = (s: string) => s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ');

/**
 * The phrases in `text` that read as AI comedy. `own` is what the profile
 * itself says: quoting someone's own "red flag" back at them is fair.
 */
export function aiTells(text: string, own = ''): string[] {
  const said = flat(own);
  return TELLS.flatMap((re) => {
    const hit = text.match(re)?.[0].trim();
    return hit && !said.includes(flat(hit)) ? [hit] : [];
  });
}

/** Distinct slang terms in a roast. */
export function slangIn(text: string): string[] {
  return [...new Set((text.match(SLANG) ?? []).map((w) => w.toLowerCase()))];
}

/** The parts of a roast that are jokes, and so can be rewritten. */
export interface Jokes {
  verdict: { setup: string; punchline: string };
  jokes: string[];
  script: string | null;
}

/** What is wrong with a set, as notes for the rewrite. Empty when it is clean. */
export function setNotes(set: Jokes, heat: Heat, own = ''): string[] {
  const parts: [string, string][] = [
    ['verdict', `${set.verdict.setup} ${set.verdict.punchline}`],
    ...set.jokes.map((j, i): [string, string] => [`jokes[${i}]`, j]),
    ['script', set.script ?? ''],
  ];
  const notes = parts.flatMap(([where, text]) => aiTells(text, own).map((hit) => `${where}: "${hit}"`));
  const slang = slangIn(set.script ?? set.jokes.join('\n'));
  if (heat === 'genz' && slang.length > MAX_SLANG) notes.push(`too much slang, keep ${MAX_SLANG} at most: ${slang.join(', ')}`);
  return notes;
}

/**
 * Sends a set with tells in it back once. The original stands if the rewrite
 * fails, changes the number of jokes, or isn't any cleaner.
 */
export async function punchUp(
  set: Jokes,
  heat: Heat,
  own: string,
  rewrite: (set: Jokes, notes: string[]) => Promise<Jokes>,
): Promise<Jokes> {
  const notes = setNotes(set, heat, own);
  if (!notes.length) return set;
  try {
    const next = await rewrite(set, notes);
    const complete = next.jokes.length === set.jokes.length && next.jokes.every((j) => j.trim()) && Boolean(next.script?.trim()) === Boolean(set.script?.trim());
    return complete && setNotes(next, heat, own).length < notes.length ? next : set;
  } catch (err) {
    console.error('punch-up failed, keeping the first draft', err);
    return set;
  }
}
