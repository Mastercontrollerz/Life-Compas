// Taken in kleine stapjes. Puur en testbaar; opslaan gebeurt in de store.
import type { DirectionId } from './directions';
import { addDays, dayStart, type Candidate } from './engine';
import type { Lang } from './i18n';
import { matchRecipe, RECIPES } from './recipes';

export interface Step {
  id: string;
  title: string;
  minutes: number;
  doneAt?: number;
  /** Kleinere stapjes uit het recept, voor "Te groot". */
  smaller?: { title: string; minutes: number }[];
}

export type Repeat = 'dag' | 'week';

export interface Task {
  id: string;
  title: string;
  dir: DirectionId;
  recipe?: string;
  steps: Step[];
  createdAt: number;
  /** Herhalende taak: na afronden komt hij vanzelf terug. */
  repeat?: Repeat;
  /** Wanneer de laatste ronde klaar was (bij herhalende taken). */
  finishedAt?: number;
  /** Gekozen voor vandaag (YYYY-MM-DD). Hooguit drie taken per dag. */
  today?: string;
  /** Waarom je dit doet (wordt getoond bij het beginnen). */
  why?: string;
  /** Hoe vaak de taak al naar een ander moment is verplaatst. */
  moved?: number;
}

/** Hoeveel taken je hooguit voor één dag kiest. */
export const MAX_TODAY = 3;

/** Stapjes die de gebruiker zelf bedacht, onthouden per taaktitel. */
export type OwnRecipes = Record<string, { title: string; minutes: number }[]>;

export const normal = (title: string) => title.trim().toLowerCase().replace(/\s+/g, ' ');

let counter = 0;
export const newId = () => `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function createTask(title: string, lang: Lang, own: OwnRecipes, now: number): Task {
  const clean = title.trim();
  const mine = own[normal(clean)];
  if (mine) {
    return { id: newId(), title: clean, dir: 'werk', steps: mine.map((x) => ({ id: newId(), ...x })), createdAt: now };
  }
  const r = matchRecipe(clean);
  return {
    id: newId(),
    title: clean,
    dir: r?.dir ?? 'werk',
    recipe: r?.id,
    createdAt: now,
    steps: (r?.steps ?? []).map((x) => ({
      id: newId(),
      title: x.text[lang],
      minutes: x.minutes,
      smaller: x.smaller?.map((y) => ({ title: y.text[lang], minutes: y.minutes }))
    }))
  };
}

export const recipeName = (id: string | undefined, lang: Lang) => RECIPES.find((r) => r.id === id)?.name[lang];

export const currentStep = (task: Task) => task.steps.find((x) => !x.doneAt) ?? null;
export const doneCount = (task: Task) => task.steps.filter((x) => x.doneAt).length;
export const isFinished = (task: Task) => task.steps.length > 0 && !currentStep(task);

export function completeStep(task: Task, stepId: string, now: number): Task {
  const next = { ...task, steps: task.steps.map((x) => (x.id === stepId ? { ...x, doneAt: now } : x)) };
  return isFinished(next) ? { ...next, finishedAt: now } : next;
}

/** Wanneer een herhalende taak weer terugkomt. */
export function nextRound(task: Task): number | null {
  if (!task.repeat || !task.finishedAt) return null;
  return addDays(dayStart(task.finishedAt), task.repeat === 'dag' ? 1 : 7);
}

/** Herhalende taken die weer aan de beurt zijn, beginnen opnieuw. */
export function refreshRepeats(tasks: Task[], now: number): Task[] {
  let changed = false;
  const out = tasks.map((task) => {
    const at = nextRound(task);
    if (at === null || now < at || !isFinished(task)) return task;
    changed = true;
    return { ...task, finishedAt: undefined, steps: task.steps.map(({ doneAt: _, ...rest }) => rest) };
  });
  return changed ? out : tasks;
}

/** Taken die vandaag gekozen zijn. */
export const pickedToday = (tasks: Task[], key: string) => tasks.filter((x) => x.today === key && !isFinished(x));

/** Kies een taak voor vandaag (of haal hem weg). Geeft null als er al drie zijn. */
export function toggleToday(tasks: Task[], id: string, key: string): Task[] | null {
  const task = tasks.find((x) => x.id === id);
  if (!task) return tasks;
  if (task.today === key) return tasks.map((x) => (x.id === id ? { ...x, today: undefined } : x));
  if (pickedToday(tasks, key).length >= MAX_TODAY) return null;
  return tasks.map((x) => (x.id === id ? { ...x, today: key } : x));
}

/** "Te groot": vervang een stapje door kleinere stapjes. */
export function splitStep(task: Task, stepId: string, parts: { title: string; minutes: number }[]): Task {
  const clean = parts.filter((p) => p.title.trim());
  if (!clean.length) return task;
  const steps = task.steps.flatMap((x) =>
    x.id === stepId ? clean.map((p) => ({ id: newId(), title: p.title.trim(), minutes: Math.max(1, p.minutes) })) : [x]
  );
  return { ...task, steps };
}

export function addStep(task: Task, title: string, minutes = 5): Task {
  if (!title.trim()) return task;
  return { ...task, steps: [...task.steps, { id: newId(), title: title.trim(), minutes }] };
}

export function removeStep(task: Task, stepId: string): Task {
  return { ...task, steps: task.steps.filter((x) => x.id !== stepId) };
}

/** Onthoud zelfbedachte stapjes, zodat dezelfde taak de volgende keer meteen stapjes heeft. */
export function remember(own: OwnRecipes, task: Task): OwnRecipes {
  if (task.recipe || !task.steps.length) return own;
  return { ...own, [normal(task.title)]: task.steps.map(({ title, minutes }) => ({ title, minutes })) };
}

/**
 * Het volgende stapje van elke open taak, als kandidaat voor "Wat nu?".
 * Heb je taken voor vandaag gekozen, dan doen alleen die mee.
 */
export function taskCandidates(tasks: Task[], key?: string): Candidate[] {
  const picked = key ? pickedToday(tasks, key) : [];
  return (picked.length ? picked : tasks).flatMap((task) => {
    const step = currentStep(task);
    if (!step) return [];
    return [{ id: `task:${task.id}:${step.id}`, key: `task:${task.id}`, dir: task.dir, minutes: step.minutes, title: step.title, taskId: task.id, taskTitle: task.title }];
  });
}
