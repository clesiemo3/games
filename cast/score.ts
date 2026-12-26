// "Where could they go?": plain rules over places.json.
export type Appearance = { game: string; role: string; art?: any };
export type Character = { id: string; name: string; kind: string; real: boolean; pronoun?: string; personality: string; looks: string; traits: string[]; rules: string[]; appears: Appearance[]; next: string[]; coat?: import('./coats.ts').Coat; notes?: string; added?: string; private?: boolean };
export type Place = { id: string; game: string; name: string; file: string; kinds: string[]; traits: string[]; effort: 'small' | 'medium' | 'large'; work: string; limits: string; home: boolean; noRealPets: boolean };
export type Idea = { place: Place; score: number; why: string[] };

export function ideas(c: Character, places: Place[]): Idea[] {
  const pet = c.real && (c.kind === 'cat' || c.kind === 'dog');
  return places.filter(p => p.kinds.includes(c.kind) && !(p.noRealPets && pet)).map(place => {
    const why: string[] = [`Takes a ${c.kind}`];
    const same = place.traits.filter(t => c.traits.includes(t));
    let score = same.length * 3 + { small: 3, medium: 1, large: 0 }[place.effort];
    if (same.length) why.push(`suits someone ${same.join(' and ')}`);
    why.push(`${place.effort} job`);
    if (place.home && c.real) { score += 2; why.push('a kind spot for someone real'); }
    if (c.appears.some(a => a.game === place.game)) { score -= 6; why.push('already in this game'); }
    else { score += 2; why.push('new to this game'); }
    return { place, score, why };
  }).sort((a, b) => b.score - a.score);
}

export function request(c: Character, p: Place, game: string) {
  return [`Add ${c.name} to ${game} as ${p.name}.`, '',
    'Read cast/STYLE.md and the game\'s CLAUDE.md first, and draw with the game\'s own art style.', '',
    `Character: ${c.name}, a ${c.kind}, ${c.real ? 'real' : 'made up'}.`, c.pronoun ? `Written about as ${c.pronoun}.` : c.real ? 'No pronoun on file: use the name, or ask.' : '', `Personality: ${c.personality}`, `Looks: ${c.looks}`,
    c.coat ? `Coat: ${JSON.stringify(c.coat)} (base = index into PATTERNS or DOG_PATTERNS in cast/coats.ts)` : '',
    c.traits.length ? `Traits: ${c.traits.join(', ')}` : '', c.rules.length ? `Rules: ${c.rules.join(' ')}` : '', c.notes ? `Notes: ${c.notes}` : '',
    '', `Work: ${p.work}`, `File: ${p.file}`, `Limits: ${p.limits}`,
    c.private ? '\nTHIS CHARACTER IS PRIVATE. The games repo is public: do not put the name, looks or notes into it until I say it may be made public. Ask me first.' : '',
    '', `Afterwards add the appearance to cast/characters.json${c.private ? ' only if I made the character public' : ''}. Show me a sheet of the drawing before building scenes with it.`,
  ].filter((l, i, all) => l !== '' || all[i - 1] !== '').join('\n');
}
