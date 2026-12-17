import type { DirectionId } from './directions';

export type Daypart = 'ochtend' | 'middag' | 'avond';

export interface Suggestion {
  id: string;
  dir: DirectionId;
  minutes: number;
  /** Alleen op deze dagdelen voorstellen. Leeg = altijd. */
  when?: Daypart[];
}

// De teksten staan in i18n (sug.<id>.title / sug.<id>.why).
// Uitbreiden: voeg hier een regel toe en vul de teksten aan in beide talen.
export const SUGGESTIONS: Suggestion[] = [
  { id: 'wandelen', dir: 'zelfzorg', minutes: 10, when: ['ochtend', 'middag'] },
  { id: 'water', dir: 'zelfzorg', minutes: 1 },
  { id: 'strekken', dir: 'zelfzorg', minutes: 3 },
  { id: 'eten', dir: 'zelfzorg', minutes: 15, when: ['middag', 'avond'] },
  { id: 'ademen', dir: 'zelfzorg', minutes: 2 },
  { id: 'vroeg-slapen', dir: 'zelfzorg', minutes: 5, when: ['avond'] },
  { id: 'lief-bericht', dir: 'geliefde', minutes: 2 },
  { id: 'samen-plannen', dir: 'geliefde', minutes: 5 },
  { id: 'vraag-dag', dir: 'geliefde', minutes: 10, when: ['avond'] },
  { id: 'samen-thee', dir: 'geliefde', minutes: 15, when: ['middag', 'avond'] },
  { id: 'vriend-bericht', dir: 'vrienden', minutes: 5 },
  { id: 'familie-bellen', dir: 'vrienden', minutes: 15, when: ['middag', 'avond'] },
  { id: 'afspraak-voorstellen', dir: 'vrienden', minutes: 5 },
  { id: 'hobby-kwartier', dir: 'werk', minutes: 15 },
  { id: 'een-taakje', dir: 'werk', minutes: 10, when: ['ochtend', 'middag'] },
  { id: 'inbox-leeg', dir: 'werk', minutes: 5 }
];
