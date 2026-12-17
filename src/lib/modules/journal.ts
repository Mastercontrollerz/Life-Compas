// Module Dagboek: korte stukjes tekst voor jezelf, met stemming.
export interface Entry {
  id: string;
  at: number;
  text: string;
  /** 1 (zwaar) tot 5 (top). */
  mood?: number;
}

/** Groepeer per dag, nieuwste eerst. */
export function byDay<T extends Entry>(entries: T[], dayOf: (ts: number) => string): { day: string; items: T[] }[] {
  const sorted = [...entries].sort((a, b) => b.at - a.at);
  const out: { day: string; items: T[] }[] = [];
  for (const e of sorted) {
    const day = dayOf(e.at);
    const last = out.at(-1);
    if (last && last.day === day) last.items.push(e);
    else out.push({ day, items: [e] });
  }
  return out;
}
