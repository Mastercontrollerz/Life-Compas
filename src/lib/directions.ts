// De vier richtingen van het kompas. Volgorde = noord, oost, zuid, west.
export type DirectionId = 'zelfzorg' | 'geliefde' | 'werk' | 'vrienden';

export interface Direction {
  id: DirectionId;
  /** Hoek in graden voor de tekening (0 = rechts/oost, -90 = boven/noord). */
  angle: number;
  /** Hoe zwaar deze richting meetelt bij het kiezen van "Wat nu?". */
  weight: number;
}

export const DIRECTIONS: Direction[] = [
  { id: 'zelfzorg', angle: -90, weight: 1.3 },
  { id: 'geliefde', angle: 0, weight: 1.15 },
  { id: 'werk', angle: 90, weight: 1.0 },
  { id: 'vrienden', angle: 180, weight: 1.15 }
];

/** Aantal treden per richting. */
export const STEPS = 5;
