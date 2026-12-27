// Alle gegevens blijven op dit toestel (localStorage). Later komt hier sync bij.
import { DEFAULT_TARGETS, addDays, dayKey, markDone, postpone, prune, weekStart, type DoneItem, type Energy, type EngineState, type WorkHours } from './engine';
import { SUGGESTIONS } from './suggestions';
import { upsert, type SleepEntry } from './modules/sleep';
import { toggleDose, type Med, type MedLog } from './modules/meds';
import type { Entry } from './modules/journal';
import { BACKUP_MARK, makeBackup, readBackup, type Person, type Routine } from './modules/more';
import type { CalEvent } from './ical';
import type { PairView, PartnerLink } from './sync';
import { pruneTrips, type Place as TripPlace, type Trip } from './trip';
import { DEFAULT_CHORES, monthKey, type Bill, type Chore, type FoodDay, type Meal, type Move, type Spot } from './modules/home';
import { toggleHabitDay, type Habit, type Nudge, type Place, type TogetherItem, type Wait } from './modules/extra';
import { DEFAULT_BOOSTS, DEFAULT_LEAVE, LEAVE_RESET_MS, type Note, type Senses } from './modules/small';
import { addStep, completeStep, createTask, newId, refreshRepeats, remember, splitStep, toggleToday, type OwnRecipes, type Task } from './tasks';
import { translate, type Lang } from './i18n';
import type { DirectionId } from './directions';

export interface Review {
  good: string;
  hard: string;
  thanks: string;
  /** Eén ding dat je volgende week anders doet. */
  change: string;
  at: number;
}

export interface RelationCheck {
  /** Hoe gaat het tussen jullie, 1 tot 5. */
  score: number;
  thanks: string;
  more: string;
  at: number;
}

export type Theme = 'auto' | 'licht' | 'donker';

export interface InboxItem {
  id: string;
  text: string;
  at: number;
}

export type Mood = 1 | 2 | 3 | 4 | 5;

export interface Checkin {
  mood?: Mood;
  note?: string;
  at: number;
}

export interface Profile {
  onboarded: boolean;
  /** Oost: een partner, of "je dierbaarste". */
  partner: boolean;
  /** Zuid: vooral werk, vooral hobby's of allebei. */
  south: 'werk' | 'hobby' | 'beide';
  /** Vaste werktijden; leeg bij wisselende diensten of geen werk. */
  work: WorkHours | null;
}

interface Saved {
  v: 1;
  profile: Profile;
  /** Per dag (YYYY-MM-DD): energie en slechte-dag-modus. */
  energy: Record<string, Energy>;
  rough: Record<string, boolean>;
  checkins: Record<string, Checkin>;
  engine: EngineState;
  inbox: InboxItem[];
  tasks: Task[];
  own: OwnRecipes;
  sleep: SleepEntry[];
  meds: Med[];
  medLog: MedLog;
  journal: Entry[];
  /** Gedachten-wachtrij: even geparkeerd, later bekijken. */
  thoughts: Note[];
  /** Eigen kleine overwinningen (naast wat je afvinkte). */
  wins: Note[];
  /** Oppepperlijst; null = de standaardlijst. */
  boosts: string[] | null;
  /** Vertrekchecklist: eigen lijst (null = standaard) en wanneer iets afgevinkt is. */
  leave: { items: string[] | null; checked: Record<string, number> };
  /** Prikkelmeter: laatste stand. */
  senses: Senses | null;
  /** Zondagse terugblik per week (sleutel = maandag, YYYY-MM-DD). */
  reviews: Record<string, Review>;
  /** Wachtkamer-modus: tot een afspraak alleen kleine dingen. */
  wait: Wait | null;
  /** Doe-het-samen-lijst. */
  together: TogetherItem[];
  /** Lievelingsplekjes om tot rust te komen. */
  places: Place[];
  /** Gewoontezaadje: één tegelijk. */
  habit: Habit | null;
  /** Seintjes die je aan iemand vroeg. */
  nudges: Nudge[];
  /** Dag (YYYY-MM-DD) waarop de ochtendstart al gezien is. */
  morningSeen: string;
  /** Eten per dag (YYYY-MM-DD). */
  food: Record<string, FoodDay>;
  moves: Move[];
  /** Klusjes; null = de standaardlijst (nog niet aangepast). */
  chores: Chore[] | null;
  bills: Bill[];
  spots: Spot[];
  /** Pauze: Kompas stelt niets voor tot dit moment. */
  pause: number | null;
  /** Hyperfocus-wacht: wekker tot dit moment. */
  guard: { until: number; minutes: number } | null;
  people: Person[];
  routines: Routine[];
  /** Eigen beloningen om uit te kiezen na een klus. */
  rewards: string[];
  /** Relatie-check-in per week (sleutel = maandag). */
  relation: Record<string, RelationCheck>;
  /** Laatste keer dat de app open was (voor de zachte herstart). */
  lastSeen?: number;
  /** Zachte herstart al getoond voor deze dag. */
  welcomed?: string;
  /** Koppeling met je partner (op een Kompas-server). */
  partner: PartnerLink | null;
  /** Laatst bekende gedeelde gegevens, ook voor als je offline bent. */
  pairCache: PairView | null;
  /** Agenda-links (alleen lezen). */
  cals: { id: string; name: string; url: string }[];
  /** Afspraken van de komende 2 weken uit je agenda's. */
  calEvents: CalEvent[];
  calFetched?: number;
  calError?: string;
  /** Vertrekseintje: je vertrekadres en geplande ritten. */
  home: TripPlace | null;
  trips: Trip[];
  settings: {
    theme: Theme;
    lang: Lang;
    /** Nieuwe versies meteen installeren (anders zelf op de knop drukken). */
    autoUpdate: boolean;
    lastCheck?: number;
    /** Laatste versie waarvan de gebruiker "Wat is er nieuw" heeft gezien. */
    seenVersion?: string;
    /** Eigen menu: modules die uit staan (ze blijven vindbaar onder "Uitgezet"). */
    hidden?: string[];
    /** Rustige weergave: minder kleur en beweging, alleen het belangrijkste op Vandaag. */
    calm?: boolean;
    /** Meldingen voor medicatie, vertrek, hyperfocus en partner. */
    notify?: boolean;
  };
}

const KEY = 'kompas.v1';

function fresh(): Saved {
  // Nederlands is de standaard; Engels kies je onder Jij.
  const lang: Lang = 'nl';
  return {
    v: 1,
    profile: { onboarded: false, partner: true, south: 'beide', work: null },
    energy: {},
    rough: {},
    checkins: {},
    engine: { done: [], postponed: {}, targets: { ...DEFAULT_TARGETS } },
    inbox: [],
    tasks: [],
    own: {},
    sleep: [],
    meds: [],
    medLog: {},
    journal: [],
    thoughts: [],
    wins: [],
    boosts: null,
    leave: { items: null, checked: {} },
    senses: null,
    reviews: {},
    wait: null,
    together: [],
    places: [],
    habit: null,
    nudges: [],
    morningSeen: '',
    food: {},
    moves: [],
    chores: null,
    bills: [],
    spots: [],
    pause: null,
    guard: null,
    people: [],
    routines: [],
    rewards: [],
    relation: {},
    partner: null,
    pairCache: null,
    cals: [],
    calEvents: [],
    home: null,
    trips: [],
    settings: { theme: 'auto', lang, autoUpdate: true, seenVersion: __APP_VERSION__ }
  };
}

function load(): Saved {
  const base = fresh();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return base;
    const s = JSON.parse(raw) as Partial<Saved>;
    return {
      v: 1,
      profile: { ...base.profile, ...(s.profile ?? {}) },
      energy: s.energy ?? {},
      rough: s.rough ?? {},
      checkins: s.checkins ?? {},
      engine: {
        done: Array.isArray(s.engine?.done) ? s.engine!.done : [],
        postponed: s.engine?.postponed ?? {},
        targets: { ...DEFAULT_TARGETS, ...(s.engine?.targets ?? {}) }
      },
      inbox: Array.isArray(s.inbox) ? s.inbox : [],
      tasks: Array.isArray(s.tasks) ? s.tasks : [],
      own: s.own ?? {},
      sleep: Array.isArray(s.sleep) ? s.sleep : [],
      meds: Array.isArray(s.meds) ? s.meds : [],
      medLog: s.medLog ?? {},
      journal: Array.isArray(s.journal) ? s.journal : [],
      thoughts: Array.isArray(s.thoughts) ? s.thoughts : [],
      wins: Array.isArray(s.wins) ? s.wins : [],
      boosts: Array.isArray(s.boosts) ? s.boosts : null,
      leave: { items: Array.isArray(s.leave?.items) ? s.leave!.items : null, checked: s.leave?.checked ?? {} },
      senses: s.senses ?? null,
      reviews: s.reviews ?? {},
      wait: s.wait ?? null,
      together: Array.isArray(s.together) ? s.together : [],
      places: Array.isArray(s.places) ? s.places : [],
      habit: s.habit ?? null,
      nudges: Array.isArray(s.nudges) ? s.nudges : [],
      morningSeen: s.morningSeen ?? '',
      food: s.food ?? {},
      moves: Array.isArray(s.moves) ? s.moves : [],
      chores: Array.isArray(s.chores) ? s.chores : null,
      bills: Array.isArray(s.bills) ? s.bills : [],
      spots: Array.isArray(s.spots) ? s.spots : [],
      pause: typeof s.pause === 'number' ? s.pause : null,
      guard: s.guard ?? null,
      people: Array.isArray(s.people) ? s.people : [],
      routines: Array.isArray(s.routines) ? s.routines : [],
      rewards: Array.isArray(s.rewards) ? s.rewards : [],
      relation: s.relation ?? {},
      lastSeen: typeof s.lastSeen === 'number' ? s.lastSeen : undefined,
      welcomed: s.welcomed,
      partner: s.partner ?? null,
      pairCache: s.pairCache ?? null,
      cals: Array.isArray(s.cals) ? s.cals : [],
      calEvents: Array.isArray(s.calEvents) ? s.calEvents : [],
      calFetched: s.calFetched,
      calError: s.calError,
      home: s.home ?? null,
      trips: Array.isArray(s.trips) ? pruneTrips(s.trips, Date.now()) : [],
      settings: { ...base.settings, ...(s.settings ? { seenVersion: '0.0.0' } : {}), ...(s.settings ?? {}) }
    };
  } catch {
    return base;
  }
}

export const app = $state<Saved>(load());
app.engine = prune(app.engine, Date.now());

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(app));
  } catch {
    // Geen opslag beschikbaar (bijv. privé-venster): de app werkt gewoon door.
  }
}

export function t(key: string, params?: Record<string, string | number>) {
  return translate(app.settings.lang, key, params);
}

/** Naam van een richting, aangepast aan de kennismaking. */
export function dirName(id: DirectionId, short = false) {
  const p = app.profile;
  if (id === 'geliefde' && !p.partner) return t('dir.geliefde.alt');
  if (id === 'werk' && p.south !== 'beide') return t(`dir.werk.${p.south}`);
  if (id === 'vrienden' && short) return t('dir.vrienden.short');
  return t(`dir.${id}`);
}

export function addInbox(text: string) {
  const clean = text.trim();
  if (!clean) return;
  app.inbox.unshift({ id: crypto.randomUUID?.() ?? String(Date.now() + Math.random()), text: clean, at: Date.now() });
  save();
}

export function removeInbox(id: string) {
  app.inbox = app.inbox.filter((x) => x.id !== id);
  save();
}

/** Voorbeeldweek om het kompas en het weekoverzicht te laten zien. */
export function fillDemo(now = Date.now()) {
  const ws = weekStart(now);
  const today = (new Date(now).getDay() + 6) % 7;
  // [dag (0 = ma), uur, minuut, suggestie]
  const plan: [number, number, number, string][] = [
    [0, 20, 0, 'hobby-kwartier'],
    [0, 21, 30, 'lief-bericht'],
    [1, 10, 0, 'wandelen'],
    [1, 19, 30, 'familie-bellen'],
    [2, 9, 30, 'een-taakje'],
    [2, 20, 0, 'samen-thee'],
    [3, 9, 0, 'inbox-leeg'],
    [3, 9, 15, 'vriend-bericht'],
    [3, 9, 30, 'samen-plannen'],
    [3, 9, 45, 'hobby-kwartier']
  ];
  const done: DoneItem[] = plan.map(([day, h, m, sid]) => {
    const d = new Date(addDays(ws, Math.min(day, today)));
    d.setHours(h, m, 0, 0);
    const at = Math.min(d.getTime(), now - 60_000);
    return { dir: SUGGESTIONS.find((x) => x.id === sid)!.dir, sid, at };
  });
  // Eerdere weken: zelfzorg lukte vaak op dinsdag (voor "Wat opvalt").
  for (let w = 1; w <= 3; w++) {
    const d = new Date(addDays(ws, 1 - 7 * w));
    d.setHours(10, 0, 0, 0);
    done.push({ dir: 'zelfzorg', sid: 'wandelen', at: d.getTime() });
  }
  app.engine = { ...app.engine, done, postponed: {} };
  // Een voorbeeldtaak en wat dingen in de inbox.
  const nl = app.settings.lang === 'nl';
  const attic = nl ? 'Zolder opruimen' : 'Tidy the attic';
  if (!app.tasks.some((x) => x.title === attic)) {
    const task = createTask(attic, app.settings.lang, app.own, now);
    task.steps[0].doneAt = now - 24 * 60 * 60 * 1000;
    app.tasks.unshift(task);
  }
  const dishes = nl ? 'Afwas doen' : 'Do the dishes';
  if (!app.tasks.some((x) => x.title === dishes)) {
    app.tasks.push({ ...createTask(dishes, app.settings.lang, app.own, now), repeat: 'dag' });
  }
  for (const text of nl ? ['Tandarts bellen', 'Belastingformulier invullen'] : ['Call the dentist', 'Fill in the tax form']) {
    if (!app.inbox.some((x) => x.text === text)) app.inbox.push({ id: newId(), text, at: now });
  }
  // Slaap: de laatste 7 nachten, met een paar korte nachten.
  const nights: [string, string, number][] = [
    ['23:00', '07:00', 4], ['23:30', '07:00', 3], ['00:45', '06:45', 2], ['22:45', '07:00', 4],
    ['01:00', '06:30', 2], ['23:15', '07:15', 4], ['00:30', '06:45', 2]
  ];
  nights.forEach(([bed, wake, quality], i) => {
    app.sleep = upsert(app.sleep, { date: dayKey(addDays(dayStartOf(now), i - 6)), bed, wake, quality });
  });
  // Medicatie: twee voorbeelden; vanochtend al één ingenomen.
  if (!app.meds.length) {
    const vit = { id: newId(), name: nl ? 'Vitamine D' : 'Vitamin D', times: ['08:00'] };
    const med = { id: newId(), name: nl ? 'Concentratiepil' : 'Focus pill', times: ['08:00', '13:00'], note: nl ? 'Met eten innemen' : 'Take with food' };
    app.meds = [vit, med];
    const k = dayKey(now);
    if (new Date(now).getHours() >= 9) app.medLog = { ...app.medLog, [k]: [`${vit.id}@08:00`, `${med.id}@08:00`] };
  }
  // Dagboek: een paar korte stukjes.
  if (!app.journal.length) {
    const texts = nl
      ? ['Goed gewandeld met de hond. Hoofd was daarna rustiger.', 'Lastige dag op het werk, maar de afwas toch gedaan.', 'Zolder: eerste doos gesorteerd!']
      : ['Nice walk with the dog. My head felt calmer afterwards.', 'Hard day at work, but still did the dishes.', 'Attic: first box sorted!'];
    app.journal = texts.map((text, i) => {
      const d = new Date(addDays(dayStartOf(now), -i - 1));
      d.setHours(21, 15, 0, 0);
      return { id: newId(), at: d.getTime(), text, mood: [4, 2, 5][i] };
    });
  }
  const lastWeek = dayKey(addDays(weekStart(now), -7));
  if (!app.reviews[lastWeek]) {
    app.reviews = {
      ...app.reviews,
      [lastWeek]: nl
        ? { good: 'Drie keer gewandeld.', hard: 'Weinig tijd voor vrienden.', thanks: 'Een fijne avond samen.', change: 'Woensdag een vriend bellen.', at: addDays(weekStart(now), -1) + 18 * 3_600_000 }
        : { good: 'Went for a walk three times.', hard: 'Little time for friends.', thanks: 'A lovely evening together.', change: 'Call a friend on Wednesday.', at: addDays(weekStart(now), -1) + 18 * 3_600_000 }
    };
  }
  if (!app.together.length) {
    app.together = (nl
      ? [['Samen koken', 45], ['Wandeling in het bos', 60], ['Spelletjesavond', 90]]
      : [['Cook together', 45], ['Walk in the woods', 60], ['Board game night', 90]]
    ).map(([text, minutes], i) => ({ id: newId(), text: text as string, minutes: minutes as number, ...(i === 2 ? { lastDone: now - 5 * 86_400_000 } : {}) }));
  }
  if (!app.places.length) {
    app.places = nl
      ? [{ id: newId(), name: 'Bankje aan de vijver', note: '10 minuten wandelen' }, { id: newId(), name: 'Zetel bij het raam', note: 'Met een dekentje' }]
      : [{ id: newId(), name: 'Bench by the pond', note: '10 minute walk' }, { id: newId(), name: 'Chair by the window', note: 'With a blanket' }];
  }
  if (!app.habit) {
    const days = [1, 2, 4, 5, 6, 8, 9].map((d) => dayKey(addDays(dayStartOf(now), -d)));
    app.habit = { title: nl ? 'Een glas water bij het opstaan' : 'A glass of water when you get up', when: 'ochtend', started: addDays(dayStartOf(now), -10), days };
  }
  if (!app.nudges.length) {
    app.nudges = [{ id: newId(), who: 'Sam', what: nl ? 'Belastingformulier invullen' : 'Fill in the tax form', when: '10:00', at: now - 3_600_000 }];
  }
  const k = dayKey(now);
  if (!app.food[k]) app.food = { ...app.food, [k]: { meals: new Date(now).getHours() >= 9 ? ['ontbijt'] : [], water: 2 } };
  if (!app.moves.length) {
    app.moves = [
      { at: addDays(dayStartOf(now), -2) + 17 * 3_600_000, minutes: 20, what: nl ? 'Fietsen' : 'Cycling' },
      { at: addDays(dayStartOf(now), -1) + 12 * 3_600_000, minutes: 10, what: nl ? 'Rondje om het blok' : 'Walk around the block' }
    ];
  }
  if (!app.chores) {
    app.chores = DEFAULT_CHORES[app.settings.lang].map(([title, every], i) => ({ id: `std-${i}`, title, every, last: addDays(dayStartOf(now), -[1, 3, 6, 2, 9, 5][i]) + 10 * 3_600_000 }));
  }
  if (!app.bills.length) {
    const day = new Date(now).getDate();
    app.bills = (nl ? [['Huur', 1, 850], ['Energie', Math.min(28, day + 2), 120], ['Internet en gsm', 25, 55]] : [['Rent', 1, 850], ['Energy', Math.min(28, day + 2), 120], ['Internet and phone', 25, 55]]).map(
      ([title, d, amount]) => ({ id: newId(), title: title as string, day: d as number, amount: amount as number, paid: (d as number) < day ? [monthKey(now)] : [] })
    );
  }
  if (!app.spots.length) {
    app.spots = (nl
      ? [['Paspoort', 'Bureau, bovenste la'], ['Reservesleutel', 'Bij de buren (nr. 12)'], ['Garantiebewijzen', 'Blauwe map in de kast']]
      : [['Passport', 'Desk, top drawer'], ['Spare key', 'With the neighbours (no. 12)'], ['Warranties', 'Blue folder in the cupboard']]
    ).map(([thing, where]) => ({ id: newId(), thing, where, at: now }));
  }
  if (!app.people.length) {
    const md = (offset: number) => {
      const d = new Date(addDays(dayStartOf(now), offset));
      return `${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    };
    app.people = [
      { id: newId(), name: nl ? 'Mama' : 'Mum', birthday: md(4), every: 7, lastContact: addDays(dayStartOf(now), -3) },
      { id: newId(), name: 'Sam', birthday: md(80), every: 14, lastContact: addDays(dayStartOf(now), -16) },
      { id: newId(), name: nl ? 'Oma Jet' : 'Grandma Jet', birthday: md(30), every: 21, lastContact: addDays(dayStartOf(now), -5) }
    ];
  }
  if (!app.routines.length) {
    app.routines = [
      {
        id: newId(),
        title: nl ? 'Ochtendroutine' : 'Morning routine',
        steps: nl ? ['Glas water', 'Douchen', 'Aankleden', 'Medicatie', 'Ontbijt'] : ['Glass of water', 'Shower', 'Get dressed', 'Medication', 'Breakfast'],
        done: { [dayKey(now)]: [0] }
      },
      { id: newId(), title: nl ? 'Avond afsluiten' : 'Evening wind-down', steps: nl ? ['Tas klaarzetten', 'Gsm aan de lader', 'Tanden poetsen'] : ['Pack your bag', 'Phone on the charger', 'Brush teeth'], done: {} }
    ];
  }
  if (!app.rewards.length) app.rewards = nl ? ['Een aflevering van je serie', 'Iets lekkers', 'Een half uur gamen', 'Een bad nemen'] : ['An episode of your show', 'A treat', 'Half an hour of gaming', 'Take a bath'];
  if (!app.thoughts.length) {
    app.thoughts = (nl ? ['Cadeau voor mama opzoeken', 'Fietsband oppompen'] : ['Look up a present for mum', 'Pump up the bike tyre']).map((text, i) => ({ id: newId(), text, at: now - (i + 1) * 3_600_000 }));
  }
  if (!app.wins.some((x) => x.at >= dayStartOf(now))) {
    app.wins = [{ id: newId(), text: nl ? 'Op tijd opgestaan' : 'Got up on time', at: Math.max(dayStartOf(now), now - 6 * 3_600_000) }, ...app.wins];
  }
  if (!app.home) app.home = { label: nl ? 'Thuis, Gent' : 'Home, Ghent', lat: 51.0543, lon: 3.7174 };
  if (!app.trips.length) {
    const arrive = Math.ceil((now + 40 * 60_000) / (5 * 60_000)) * 5 * 60_000;
    app.trips = [{ id: newId(), title: nl ? 'Kapper' : 'Hairdresser', to: { label: 'Sint-Pietersplein, Gent', lat: 51.0425, lon: 3.7267 }, arrive, drive: 8, buffer: 10 }];
  }
  save();
}

const dayStartOf = (t: number) => {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

export function resetAll() {
  const keep = app.settings;
  const f = fresh();
  app.engine = f.engine;
  app.energy = f.energy;
  app.rough = f.rough;
  app.checkins = f.checkins;
  app.inbox = f.inbox;
  app.tasks = f.tasks;
  app.own = f.own;
  app.sleep = f.sleep;
  app.meds = f.meds;
  app.medLog = f.medLog;
  app.journal = f.journal;
  app.thoughts = f.thoughts;
  app.wins = f.wins;
  app.boosts = f.boosts;
  app.leave = f.leave;
  app.senses = f.senses;
  app.reviews = f.reviews;
  app.wait = f.wait;
  app.together = f.together;
  app.places = f.places;
  app.habit = f.habit;
  app.nudges = f.nudges;
  app.morningSeen = f.morningSeen;
  app.food = f.food;
  app.moves = f.moves;
  app.chores = f.chores;
  app.bills = f.bills;
  app.spots = f.spots;
  app.pause = f.pause;
  app.guard = f.guard;
  app.people = f.people;
  app.routines = f.routines;
  app.rewards = f.rewards;
  app.relation = f.relation;
  app.partner = f.partner;
  app.pairCache = f.pairCache;
  app.cals = f.cals;
  app.calEvents = f.calEvents;
  app.calFetched = undefined;
  app.calError = undefined;
  app.home = f.home;
  app.trips = f.trips;
  app.settings = keep;
  save();
}

// ---- Taken ----

export function findTask(id: string) {
  return app.tasks.find((x) => x.id === id) ?? null;
}

export function newTask(title: string): Task | null {
  if (!title.trim()) return null;
  const task = createTask(title, app.settings.lang, app.own, Date.now());
  app.tasks.unshift(task);
  save();
  return task;
}

/** Een inbox-ding wordt een taak (en verdwijnt uit de inbox). */
export function inboxToTask(id: string): Task | null {
  const item = app.inbox.find((x) => x.id === id);
  if (!item) return null;
  const task = newTask(item.text);
  if (task) removeInbox(id);
  return task;
}

export function updateTask(id: string, change: (t: Task) => Task) {
  app.tasks = app.tasks.map((x) => (x.id === id ? change(x) : x));
  const t = findTask(id);
  if (t) app.own = remember(app.own, t);
  save();
}

export function finishStep(taskId: string, stepId: string) {
  const task = findTask(taskId);
  const step = task?.steps.find((x) => x.id === stepId);
  if (!task || !step) return;
  const now = Date.now();
  updateTask(taskId, (t) => completeStep(t, stepId, now));
  // Een gedaan stapje telt als trede in de richting van de taak.
  app.engine = markDone(app.engine, { id: `task:${taskId}:${stepId}`, dir: task.dir, minutes: step.minutes, title: step.title }, now);
  save();
}

export function postponeTask(taskId: string) {
  const task = findTask(taskId);
  if (!task) return;
  app.engine = postpone(app.engine, { id: `task:${taskId}`, dir: task.dir, minutes: 0 }, Date.now());
  app.tasks = app.tasks.map((x) => (x.id === taskId ? { ...x, moved: (x.moved ?? 0) + 1 } : x));
  save();
}

export function deleteTask(id: string) {
  app.tasks = app.tasks.filter((x) => x.id !== id);
  save();
}

export { addStep, splitStep };

/** Kies een taak voor vandaag. Geeft false als er al drie gekozen zijn. */
export function toggleTodayTask(id: string): boolean {
  const next = toggleToday(app.tasks, id, today());
  if (!next) return false;
  app.tasks = next;
  save();
  return true;
}

/** Herhalende taken die weer aan de beurt zijn, terugzetten. */
export function tickRepeats(now = Date.now()) {
  const next = refreshRepeats(app.tasks, now);
  if (next !== app.tasks) {
    app.tasks = next;
    save();
  }
}

// ---- Dag: energie, slechte dag, check-in ----

export const today = () => dayKey(Date.now());

export function setEnergy(key: string, e: Energy | null) {
  if (e) app.energy[key] = e;
  else delete app.energy[key];
  save();
}

export function setRough(key: string, on: boolean) {
  if (on) app.rough[key] = true;
  else delete app.rough[key];
  save();
}

export function saveCheckin(key: string, c: Checkin) {
  app.checkins[key] = c;
  save();
}

export function setProfile(p: Partial<Profile>) {
  app.profile = { ...app.profile, ...p };
  save();
}

// ---- Modules ----

export function saveSleep(e: SleepEntry) {
  app.sleep = upsert(app.sleep, e);
  save();
}

export function addMed(name: string, times: string[], note?: string) {
  if (!name.trim() || !times.length) return;
  app.meds = [...app.meds, { id: newId(), name: name.trim(), times: [...times].sort(), ...(note?.trim() ? { note: note.trim() } : {}) }];
  save();
}

export function removeMed(id: string) {
  app.meds = app.meds.filter((x) => x.id !== id);
  save();
}

export function takeDose(medId: string, time: string, key = today()) {
  app.medLog = toggleDose(app.medLog, key, medId, time);
  // Oude dagen opruimen: 60 dagen bewaren.
  const keys = Object.keys(app.medLog).sort();
  if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete app.medLog[k];
  save();
}

export function addEntry(text: string, mood?: number) {
  if (!text.trim()) return;
  app.journal = [{ id: newId(), at: Date.now(), text: text.trim(), ...(mood ? { mood } : {}) }, ...app.journal];
  save();
}

export function removeEntry(id: string) {
  app.journal = app.journal.filter((x) => x.id !== id);
  save();
}

// ---- Gedachten-wachtrij, overwinningen, oppeppers, vertrek ----

const note = (text: string): Note => ({ id: newId(), text: text.trim(), at: Date.now() });

export function addThought(text: string) {
  if (!text.trim()) return;
  app.thoughts = [note(text), ...app.thoughts];
  save();
}

export function removeThought(id: string) {
  app.thoughts = app.thoughts.filter((x) => x.id !== id);
  save();
}

/** Een geparkeerde gedachte wordt een taak. */
export function thoughtToTask(id: string): Task | null {
  const item = app.thoughts.find((x) => x.id === id);
  if (!item) return null;
  const task = newTask(item.text);
  if (task) removeThought(id);
  return task;
}

export function addWin(text: string) {
  if (!text.trim()) return;
  app.wins = [note(text), ...app.wins];
  save();
}

export function removeWin(id: string) {
  app.wins = app.wins.filter((x) => x.id !== id);
  save();
}

export function boostList(): string[] {
  return app.boosts ?? DEFAULT_BOOSTS[app.settings.lang];
}

export function setBoosts(list: string[]) {
  app.boosts = list.map((x) => x.trim()).filter(Boolean);
  save();
}

export function leaveList(): string[] {
  return app.leave.items ?? DEFAULT_LEAVE[app.settings.lang];
}

export function setLeaveItems(list: string[]) {
  app.leave = { items: list.map((x) => x.trim()).filter(Boolean), checked: {} };
  save();
}

export function toggleLeave(item: string, now = Date.now()) {
  const checked = { ...app.leave.checked };
  if (checked[item] && now - checked[item] < LEAVE_RESET_MS) delete checked[item];
  else checked[item] = now;
  app.leave = { ...app.leave, checked };
  save();
}

export function resetLeave() {
  app.leave = { ...app.leave, checked: {} };
  save();
}

export function setSenses(level: number) {
  app.senses = { level, at: Date.now() };
  save();
}

export const reviewKey = (now: number) => dayKey(weekStart(now));

export function saveReview(key: string, r: Omit<Review, 'at'>) {
  app.reviews = { ...app.reviews, [key]: { ...r, at: Date.now() } };
  save();
}

// ---- Ochtendstart, wachtkamer, samen, plekjes, gewoonte, seintjes ----

export function seeMorning() {
  app.morningSeen = today();
  save();
}

export function startWait(until: number, label?: string) {
  app.wait = { until, ...(label?.trim() ? { label: label.trim() } : {}) };
  save();
}

export function stopWait() {
  app.wait = null;
  save();
}

export function addTogether(text: string, minutes: number) {
  if (!text.trim()) return;
  app.together = [...app.together, { id: newId(), text: text.trim(), minutes: Math.max(5, Math.min(240, minutes || 30)) }];
  save();
}

export function removeTogether(id: string) {
  app.together = app.together.filter((x) => x.id !== id);
  save();
}

/** Samen gedaan: telt voor het oosten (geliefde) op het kompas. */
export function doneTogether(id: string, now = Date.now()) {
  const x = app.together.find((y) => y.id === id);
  if (!x) return;
  app.together = app.together.map((y) => (y.id === id ? { ...y, lastDone: now } : y));
  app.engine = markDone(app.engine, { id: `samen:${id}`, dir: 'geliefde', minutes: x.minutes, title: x.text }, now);
  save();
}

export function markTogether(id: string, now = Date.now()) {
  app.together = app.together.map((y) => (y.id === id ? { ...y, lastDone: now } : y));
  save();
}

export function addPlace(name: string, note?: string) {
  if (!name.trim()) return;
  app.places = [...app.places, { id: newId(), name: name.trim(), ...(note?.trim() ? { note: note.trim() } : {}) }];
  save();
}

export function removePlace(id: string) {
  app.places = app.places.filter((x) => x.id !== id);
  save();
}

export function setHabit(title: string, when: Habit['when']) {
  if (!title.trim()) return;
  app.habit = { title: title.trim(), when, started: Date.now(), days: [] };
  save();
}

export function clearHabit() {
  app.habit = null;
  save();
}

export function tickHabit(key = today()) {
  if (!app.habit) return;
  app.habit = toggleHabitDay(app.habit, key);
  save();
}

export function addNudge(who: string, what: string, when: string) {
  if (!what.trim()) return null;
  const n: Nudge = { id: newId(), who: who.trim(), what: what.trim(), when, at: Date.now() };
  app.nudges = [n, ...app.nudges].slice(0, 30);
  save();
  return n;
}

export function doneNudge(id: string) {
  const n = app.nudges.find((x) => x.id === id);
  if (!n) return;
  app.nudges = app.nudges.map((x) => (x.id === id ? { ...x, done: Date.now() } : x));
  save();
  addWin(n.what);
}

export function removeNudge(id: string) {
  app.nudges = app.nudges.filter((x) => x.id !== id);
  save();
}

// ---- Eten, bewegen, huishouden, geld, waar ligt het, pauze, hyperfocus ----

export function toggleMeal(meal: Meal, key = today()) {
  const d = app.food[key] ?? { meals: [], water: 0 };
  const meals = d.meals.includes(meal) ? d.meals.filter((m) => m !== meal) : [...d.meals, meal];
  app.food = { ...app.food, [key]: { ...d, meals } };
  // Oude dagen opruimen: 60 dagen bewaren.
  const keys = Object.keys(app.food).sort();
  if (keys.length > 60) for (const k of keys.slice(0, keys.length - 60)) delete app.food[k];
  save();
}

export function addWater(delta: number, key = today()) {
  const d = app.food[key] ?? { meals: [], water: 0 };
  app.food = { ...app.food, [key]: { ...d, water: Math.max(0, Math.min(20, d.water + delta)) } };
  save();
}

export function addMove(what: string, minutes: number, now = Date.now()) {
  if (!what.trim() || !(minutes > 0)) return;
  app.moves = [...app.moves.filter((m) => now - m.at < 60 * 86_400_000), { at: now, minutes: Math.min(300, Math.round(minutes)), what: what.trim() }];
  app.engine = markDone(app.engine, { id: `beweeg:${now}`, dir: 'zelfzorg', minutes, title: what.trim() }, now);
  save();
}

export function choreList(): Chore[] {
  if (app.chores) return app.chores;
  return DEFAULT_CHORES[app.settings.lang].map(([title, every], i) => ({ id: `std-${i}`, title, every }));
}

export function doneChore(id: string, now = Date.now()) {
  const list = choreList();
  const c = list.find((x) => x.id === id);
  if (!c) return;
  app.chores = list.map((x) => (x.id === id ? { ...x, last: now } : x));
  app.engine = markDone(app.engine, { id: `klus:${id}`, dir: 'werk', minutes: 15, title: c.title }, now);
  save();
}

export function markChore(id: string, now = Date.now()) {
  app.chores = choreList().map((x) => (x.id === id ? { ...x, last: now } : x));
  save();
}

export function addChore(title: string, every: number) {
  if (!title.trim()) return;
  app.chores = [...choreList(), { id: newId(), title: title.trim(), every: Math.max(1, Math.min(90, Math.round(every) || 7)) }];
  save();
}

export function removeChore(id: string) {
  app.chores = choreList().filter((x) => x.id !== id);
  save();
}

export function addBill(title: string, day: number, amount?: number) {
  if (!title.trim()) return;
  const d = Math.max(1, Math.min(31, Math.round(day) || 1));
  app.bills = [...app.bills, { id: newId(), title: title.trim(), day: d, ...(amount && amount > 0 ? { amount } : {}), paid: [] }];
  save();
}

export function togglePaid(id: string, now = Date.now()) {
  const m = monthKey(now);
  app.bills = app.bills.map((b) => (b.id === id ? { ...b, paid: b.paid.includes(m) ? b.paid.filter((x) => x !== m) : [...b.paid, m].slice(-24) } : b));
  save();
}

export function removeBill(id: string) {
  app.bills = app.bills.filter((b) => b.id !== id);
  save();
}

export function saveSpot(thing: string, where: string, id?: string) {
  if (!thing.trim() || !where.trim()) return;
  const spot = { id: id ?? newId(), thing: thing.trim(), where: where.trim(), at: Date.now() };
  app.spots = id ? app.spots.map((x) => (x.id === id ? spot : x)) : [...app.spots, spot];
  save();
}

export function removeSpot(id: string) {
  app.spots = app.spots.filter((x) => x.id !== id);
  save();
}

export function setPause(until: number | null) {
  app.pause = until;
  save();
}

export function startGuard(minutes: number) {
  app.guard = { until: Date.now() + minutes * 60_000, minutes };
  save();
}

export function stopGuard() {
  app.guard = null;
  save();
}

// ---- Mensen, routines, beloningen, relatie, herstart, back-up ----

export function savePerson(p: Omit<Person, 'id'> & { id?: string }) {
  if (!p.name.trim()) return;
  const person: Person = { ...p, id: p.id ?? newId(), name: p.name.trim() };
  app.people = p.id ? app.people.map((x) => (x.id === p.id ? { ...x, ...person } : x)) : [...app.people, person];
  save();
}

export function removePerson(id: string) {
  app.people = app.people.filter((x) => x.id !== id);
  save();
}

/** Contact gehad: telt voor vrienden & familie. */
export function contacted(id: string, now = Date.now()) {
  const p = app.people.find((x) => x.id === id);
  if (!p) return;
  app.people = app.people.map((x) => (x.id === id ? { ...x, lastContact: now } : x));
  app.engine = markDone(app.engine, { id: `contact:${id}`, dir: 'vrienden', minutes: 5, title: p.name }, now);
  save();
}

export function markContacted(id: string, now = Date.now()) {
  app.people = app.people.map((x) => (x.id === id ? { ...x, lastContact: now } : x));
  save();
}

export function saveRoutine(title: string, steps: string[], id?: string) {
  const clean = steps.map((x) => x.trim()).filter(Boolean);
  if (!title.trim() || !clean.length) return;
  if (id) app.routines = app.routines.map((r) => (r.id === id ? { ...r, title: title.trim(), steps: clean, done: {} } : r));
  else app.routines = [...app.routines, { id: newId(), title: title.trim(), steps: clean, done: {} }];
  save();
}

export function removeRoutine(id: string) {
  app.routines = app.routines.filter((r) => r.id !== id);
  save();
}

export function toggleRoutineStep(id: string, i: number, key = today()) {
  app.routines = app.routines.map((r) => {
    if (r.id !== id) return r;
    const day = r.done[key] ?? [];
    const next = day.includes(i) ? day.filter((x) => x !== i) : [...day, i];
    // Alleen de laatste 14 dagen bewaren.
    const keep = Object.fromEntries(Object.entries({ ...r.done, [key]: next }).sort(([a], [b]) => b.localeCompare(a)).slice(0, 14));
    return { ...r, done: keep };
  });
  const r = app.routines.find((x) => x.id === id);
  if (r && (r.done[key]?.length ?? 0) === r.steps.length) {
    app.engine = markDone(app.engine, { id: `routine:${id}`, dir: 'zelfzorg', minutes: 5, title: r.title }, Date.now());
  }
  save();
}

export function setRewards(list: string[]) {
  app.rewards = list.map((x) => x.trim()).filter(Boolean);
  save();
}

export function saveRelation(key: string, r: Omit<RelationCheck, 'at'>) {
  app.relation = { ...app.relation, [key]: { ...r, at: Date.now() } };
  save();
}

export function setWhy(taskId: string, why: string) {
  app.tasks = app.tasks.map((x) => (x.id === taskId ? { ...x, why: why.trim() || undefined } : x));
  save();
}

export function updateWait(p: { questions?: string; bring?: string }) {
  if (!app.wait) return;
  app.wait = { ...app.wait, ...p };
  save();
}

/** Zachte herstart: oude uitstel-lijstjes en sterren weg, geen inhaalwerk. */
export function softRestart(now = Date.now()) {
  app.engine = { ...app.engine, postponed: {} };
  app.tasks = app.tasks.map((x) => ({ ...x, today: undefined, moved: 0 }));
  app.welcomed = dayKey(now);
  save();
}

export function welcomeSeen(now = Date.now()) {
  app.welcomed = dayKey(now);
  save();
}

/** Bijhouden wanneer de app open was. Geeft de vorige keer terug. */
/** Alleen voor deze sessie: hoeveel dagen je weg was. */
export const session = $state({ away: 0 });

export function touchSeen(now = Date.now()): number | undefined {
  const prev = app.lastSeen;
  app.lastSeen = now;
  save();
  return prev;
}

export function exportBackup(now = Date.now()): string {
  return JSON.stringify(makeBackup(app, __APP_VERSION__, now), null, 1);
}

/** Zet een back-up terug. Geeft false als het bestand geen Kompas-back-up is. */
export function importBackup(text: string): boolean {
  const b = readBackup(text);
  if (!b) return false;
  try {
    localStorage.setItem(KEY, JSON.stringify(b.data));
  } catch {
    return false;
  }
  return true;
}
export { BACKUP_MARK };

// ---- Partner en agenda ----

export function setPartner(link: PartnerLink | null, view: PairView | null = null) {
  app.partner = link;
  app.pairCache = view;
  save();
}

export function setPairView(view: PairView) {
  app.pairCache = view;
  save();
}

export function addCal(name: string, url: string) {
  if (!url.trim()) return;
  app.cals = [...app.cals, { id: newId(), name: name.trim() || 'Agenda', url: url.trim() }];
  app.calFetched = undefined;
  save();
}

export function removeCal(id: string) {
  app.cals = app.cals.filter((c) => c.id !== id);
  if (!app.cals.length) app.calEvents = [];
  app.calFetched = undefined;
  save();
}

export function setCalEvents(events: CalEvent[], error?: string, now = Date.now()) {
  app.calEvents = events;
  app.calFetched = now;
  app.calError = error;
  save();
}

// ---- Vertrekseintje ----

export function setHome(place: TripPlace | null) {
  app.home = place;
  save();
}

export function addTrip(trip: Omit<Trip, 'id'>) {
  app.trips = pruneTrips([...app.trips, { ...trip, id: newId() }], Date.now()).sort((a, b) => a.arrive - b.arrive);
  save();
}

export function removeTrip(id: string) {
  app.trips = app.trips.filter((x) => x.id !== id);
  save();
}

// ---- Eigen menu ----

/** Staat deze module aan? (Standaard staat alles aan.) */
export function modOn(id: string): boolean {
  return !app.settings.hidden?.includes(id);
}

export function setModule(id: string, on: boolean) {
  const hidden = new Set(app.settings.hidden ?? []);
  if (on) hidden.delete(id);
  else hidden.add(id);
  app.settings.hidden = [...hidden];
  save();
}
