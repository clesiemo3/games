// The Quilt Trail's quilts and words, as plain data. Codes were chosen by scripts/choose-trail.ts (solver steps).
// Players' finished quilts are recorded by code, so never swap a published one. A test guards how each one comes out.
export type Twist = { asleep?: number; blanket?: [number, number] }; // a cat already asleep, or two patches under a blanket
export type Chapter = { name: string; face: string; story: string; codes: string }; // face: a cat's number, or w/u for the dogs
export const CHAPTERS: Chapter[] = [
  { name: 'The Front Room', face: '0', story: 'Midna has claimed the sunny end of the quilt, tongue out and not a bit sorry. Lene is pretending not to mind.',
    codes: 'AT0010 AT0061 AT0135 AT0237 AT0000 AT0160 AT0246 AT0033 AT0111 AT0193' },
  { name: 'Winston Calls Round', face: 'w', story: 'A Scottish terrier at the door, and every cat suddenly very busy sleeping somewhere else.',
    codes: 'ET0245 ET0137 ET0002 ET0191 ET0179 ET0250 ET0150 ET0121 ET0050 ET0024' },
  { name: 'The Window Seat', face: '1', story: 'Lene has the best cushion and a view of the birds. Toby would like a word about the cushion.',
    codes: 'BT0224 BT0009 BT0275 BT0028 BT0136 BT0090 BT0165 BT0081 BT0066 BT0030' },
  { name: 'Two Black Labs', face: 'u', story: 'Umbreon and Buster only want to say hello. Very loudly. With their whole tails.',
    codes: 'FT0051 FT0011 FT0097 FT0262 FT0163 FT0042 FT0052 FT0299 FT0261 FT0039' },
  { name: 'Laundry Day', face: '2', story: 'Toby found the warm towels first. Cassian found Toby, and climbed in on top.',
    codes: 'CT0152 CT0173 CT0203 CT0061 CT0065 CT0227 CT0040 CT0113 CT0079 CT0048' },
  { name: 'The Garden Gate', face: '3', story: 'Cassian nodded off before anyone else was ready. Whole dogs have walked past since.',
    codes: 'GT0020 GT0132 GT0095 GT0070 GT0276 GT0179 GT0186 GT0157 GT0163 GT0143' },
  { name: 'The Blanket Fort', face: '4', story: 'Chego built a fort, or at least sat under one. Something in there is purring.',
    codes: 'DT0023 DT0292 DT0057 DT0217 DT0209 DT0185 DT0164 DT0018 DT0088 DT0210' },
  { name: 'Everybody In', face: '5', story: 'Triscuit held the door: six cats, three dogs, one very large quilt. Goodnight, all of you.',
    codes: 'HT0142 HT0261 HT0279 HT0178 HT0282 HT0032 HT0221 HT0122 HT0125 HT0045' },
];
export const EXTRAS: Record<string, Twist> = {
  GT0070: { asleep: 51 }, GT0179: { asleep: 46 }, GT0157: { asleep: 0 }, GT0143: { asleep: 17 },
  DT0057: { blanket: [0, 8] }, DT0185: { blanket: [3, 8] }, DT0018: { blanket: [6, 9] }, DT0210: { blanket: [5, 8] },
  HT0178: { asleep: 97 }, HT0032: { blanket: [0, 9] }, HT0125: { asleep: 40 }, HT0045: { blanket: [3, 5] },
};
