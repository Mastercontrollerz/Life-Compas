import { describe, expect, it } from 'vitest';
import { DEFAULT_TARGETS, pick, postpone, type EngineState } from '../src/lib/engine';
import { matchRecipe } from '../src/lib/recipes';
import { addStep, completeStep, createTask, currentStep, doneCount, isFinished, remember, splitStep, taskCandidates } from '../src/lib/tasks';

const NOW = new Date(2026, 11, 17, 10, 0).getTime();
const empty = (): EngineState => ({ done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } });

describe('recepten', () => {
  it('herkent taken aan trefwoorden', () => {
    expect(matchRecipe('Zolder opruimen')?.id).toBe('opruimen');
    expect(matchRecipe('De tandarts bellen')?.id).toBe('telefoontje');
    expect(matchRecipe('Belastingformulier invullen')?.id).toBe('formulier');
    expect(matchRecipe('Pay the electricity bill')?.id).toBe('rekeningen');
    expect(matchRecipe('Iets heel anders')).toBeNull();
  });
});

describe('taken', () => {
  it('maakt stapjes uit een recept, in de gekozen taal', () => {
    const t = createTask('Zolder opruimen', 'nl', {}, NOW);
    expect(t.recipe).toBe('opruimen');
    expect(t.steps.length).toBe(5);
    expect(t.steps[0].title).toBe('Een lege doos en een vuilniszak klaarzetten');
    expect(createTask('Tidy the attic', 'en', {}, NOW).steps[0].title).toBe('Put out an empty box and a bin bag');
  });

  it('onthoudt zelfbedachte stapjes', () => {
    let t = createTask('Fiets maken', 'nl', {}, NOW);
    expect(t.steps).toHaveLength(0);
    t = addStep(addStep(t, 'Band plakspullen zoeken'), 'Band plakken', 15);
    const own = remember({}, t);
    const again = createTask('  fiets   MAKEN ', 'nl', own, NOW);
    expect(again.steps.map((x) => x.title)).toEqual(['Band plakspullen zoeken', 'Band plakken']);
  });

  it('volgt de voortgang', () => {
    let t = createTask('Post', 'nl', {}, NOW);
    const first = currentStep(t)!;
    t = completeStep(t, first.id, NOW);
    expect(doneCount(t)).toBe(1);
    expect(currentStep(t)!.id).not.toBe(first.id);
    for (const s of t.steps) t = completeStep(t, s.id, NOW);
    expect(isFinished(t)).toBe(true);
    expect(currentStep(t)).toBeNull();
  });

  it('"Te groot" maakt een stapje kleiner', () => {
    let t = createTask('Zolder opruimen', 'nl', {}, NOW);
    const big = t.steps[1];
    t = splitStep(t, big.id, big.smaller!);
    expect(t.steps).toHaveLength(6);
    expect(t.steps[1].title).toBe('Eén doos of plank kiezen en erbij gaan zitten');
    expect(splitStep(t, t.steps[0].id, [{ title: '  ', minutes: 3 }])).toEqual(t);
  });
});

describe('taken in Wat nu?', () => {
  it('stelt het volgende stapje van een taak voor, met voorrang binnen de richting', () => {
    const t = createTask('Zolder opruimen', 'nl', {}, NOW);
    const p = pick(empty(), NOW, { dir: 'werk' }, taskCandidates([t]))!;
    expect(p.suggestion.taskId).toBe(t.id);
    expect(p.suggestion.title).toBe(t.steps[0].title);
  });

  it('Later stelt de hele taak uit', () => {
    const t = createTask('Zolder opruimen', 'nl', {}, NOW);
    const c = taskCandidates([t]);
    const s = postpone(empty(), c[0], NOW);
    const p = pick(s, NOW, { dir: 'werk' }, c)!;
    expect(p.suggestion.taskId).toBeUndefined();
  });

  it('een afgeronde taak levert niets meer op', () => {
    let t = createTask('Post', 'nl', {}, NOW);
    for (const s of t.steps) t = completeStep(t, s.id, NOW);
    expect(taskCandidates([t])).toHaveLength(0);
  });
});

import { MAX_TODAY, nextRound, pickedToday, refreshRepeats, toggleToday, type Task } from '../src/lib/tasks';

describe('herhalende taken', () => {
  it('komen de volgende dag of week terug', () => {
    let t: Task = { ...createTask('Post', 'nl', {}, NOW), repeat: 'dag' };
    for (const s of t.steps) t = completeStep(t, s.id, NOW);
    expect(isFinished(t)).toBe(true);
    expect(nextRound(t)).toBe(new Date(2026, 11, 18).getTime());
    expect(refreshRepeats([t], NOW + 3600_000)[0]).toBe(t);
    const back = refreshRepeats([t], new Date(2026, 11, 18, 7).getTime())[0];
    expect(isFinished(back)).toBe(false);
    expect(doneCount(back)).toBe(0);
    const w = { ...t, repeat: 'week' as const };
    expect(nextRound(w)).toBe(new Date(2026, 11, 24).getTime());
  });
  it('gewone taken komen niet terug', () => {
    let t = createTask('Post', 'nl', {}, NOW);
    for (const s of t.steps) t = completeStep(t, s.id, NOW);
    expect(refreshRepeats([t], NOW + 30 * 86400_000)[0]).toBe(t);
  });
});

describe('max 3 vandaag', () => {
  const key = '2026-12-17';
  const list = () => ['Post', 'Zolder opruimen', 'Tandarts bellen', 'Mail beantwoorden'].map((x) => createTask(x, 'nl', {}, NOW));
  it('laat hooguit drie taken kiezen', () => {
    let ts = list();
    for (let i = 0; i < MAX_TODAY; i++) ts = toggleToday(ts, ts[i].id, key)!;
    expect(pickedToday(ts, key)).toHaveLength(3);
    expect(toggleToday(ts, ts[3].id, key)).toBeNull();
    ts = toggleToday(ts, ts[0].id, key)!;
    expect(pickedToday(ts, key)).toHaveLength(2);
  });
  it('Wat nu? kiest dan alleen uit de gekozen taken', () => {
    let ts = list();
    ts = toggleToday(ts, ts[2].id, key)!;
    const c = taskCandidates(ts, key);
    expect(c).toHaveLength(1);
    expect(c[0].taskId).toBe(ts[2].id);
    expect(taskCandidates(ts, '2026-12-18')).toHaveLength(4);
  });
});
