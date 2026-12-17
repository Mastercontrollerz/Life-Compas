// Ingebouwde recepten: vaste lijstjes kleine stapjes voor taken die vaak blijven liggen.
// Uitbreiden: voeg een recept toe met trefwoorden in beide talen.
import type { DirectionId } from './directions';
import type { Lang } from './i18n';

export type Text = Record<Lang, string>;

export interface RecipeStep {
  text: Text;
  minutes: number;
  /** Als dit stapje te groot is: deze kleinere stapjes. */
  smaller?: { text: Text; minutes: number }[];
}

export interface Recipe {
  id: string;
  name: Text;
  dir: DirectionId;
  /** Trefwoorden (kleine letters); een taak die er één bevat, krijgt dit recept. */
  words: string[];
  steps: RecipeStep[];
}

const s = (nl: string, en: string, minutes: number, smaller?: [string, string, number][]): RecipeStep => ({
  text: { nl, en },
  minutes,
  smaller: smaller?.map(([n, e, m]) => ({ text: { nl: n, en: e }, minutes: m }))
});

export const RECIPES: Recipe[] = [
  {
    id: 'opruimen',
    name: { nl: 'Opruimen', en: 'Tidying up' },
    dir: 'werk',
    words: ['opruim', 'zolder', 'kast', 'kelder', 'garage', 'rommel', 'uitzoeken', 'tidy', 'declutter', 'attic', 'closet', 'basement', 'clutter', 'clean up'],
    steps: [
      s('Een lege doos en een vuilniszak klaarzetten', 'Put out an empty box and a bin bag', 5),
      s('Eén doos of plank sorteren: houden of weg', 'Sort one box or shelf: keep or toss', 10, [
        ['Eén doos of plank kiezen en erbij gaan zitten', 'Pick one box or shelf and sit down with it', 3],
        ['Alleen sorteren: houden of weg', 'Just sort: keep or toss', 7]
      ]),
      s('Wat weg mag meteen naar buiten brengen', 'Take what can go straight outside', 10),
      s('De volgende doos of plank sorteren', 'Sort the next box or shelf', 10),
      s('Kijken wat er nog ligt', 'Look at what is left', 5)
    ]
  },
  {
    id: 'post',
    name: { nl: 'Post en papieren', en: 'Post and paperwork' },
    dir: 'werk',
    words: ['post', 'papier', 'brief', 'brieven', 'administratie', 'paperwork', 'papers', 'letters'],
    steps: [
      s('Alle post op één stapel leggen', 'Put all the post on one pile', 5),
      s('Reclame meteen weggooien', 'Throw away the junk mail', 5),
      s('Sorteren: actie, bewaren of weg', 'Sort: action, keep or toss', 10, [
        ['De bovenste vijf brieven sorteren', 'Sort the top five letters', 5],
        ['De rest sorteren', 'Sort the rest', 5]
      ]),
      s('Wat je bewaart in een map stoppen', 'Put what you keep in a folder', 5),
      s('Eén actiepunt in je inbox zetten', 'Put one action in your inbox', 2)
    ]
  },
  {
    id: 'rekeningen',
    name: { nl: 'Rekeningen', en: 'Bills' },
    dir: 'werk',
    words: ['rekening', 'factuur', 'facturen', 'betalen', 'bill', 'invoice', 'pay '],
    steps: [
      s('Alle rekeningen bij elkaar zoeken', 'Gather all the bills', 5),
      s('Kijken welke het eerst moet', 'Check which one is due first', 5),
      s('Eén rekening betalen', 'Pay one bill', 5),
      s('De betaalde rekening wegleggen', 'File away the paid bill', 2),
      s('De volgende rekening betalen', 'Pay the next bill', 5)
    ]
  },
  {
    id: 'boodschappen',
    name: { nl: 'Boodschappen', en: 'Groceries' },
    dir: 'zelfzorg',
    words: ['boodschap', 'winkel', 'supermarkt', 'groceries', 'shopping', 'supermarket'],
    steps: [
      s('Kijken wat er op is in de koelkast en kast', 'Check what has run out in the fridge and cupboard', 5),
      s('Een lijstje maken', 'Make a list', 5),
      s('Tas, pas en lijstje pakken', 'Grab your bag, card and list', 2),
      s('Naar de winkel en alleen het lijstje halen', 'Go to the shop and get only what is on the list', 30, [
        ['Naar de winkel gaan', 'Go to the shop', 10],
        ['Het lijstje afwerken en afrekenen', 'Work through the list and pay', 20]
      ]),
      s('Alles opruimen', 'Put everything away', 10)
    ]
  },
  {
    id: 'huishouden',
    name: { nl: 'Huishouden', en: 'Housework' },
    dir: 'werk',
    words: ['schoonma', 'poets', 'stofzuig', 'afwas', 'was ', 'wassen', 'dweil', 'huishoud', 'clean', 'vacuum', 'dishes', 'laundry', 'housework', 'mop'],
    steps: [
      s('Eén kamer of plek kiezen', 'Pick one room or spot', 1),
      s('Spullen terugleggen waar ze horen', 'Put things back where they belong', 10, [
        ['Alleen wat op de grond ligt opruimen', 'Only clear what is on the floor', 5],
        ['De rest terugleggen', 'Put the rest back', 5]
      ]),
      s('Oppervlakken afnemen', 'Wipe the surfaces', 10),
      s('Stofzuigen of vegen', 'Vacuum or sweep', 10),
      s('Even rondkijken en genieten', 'Look around and enjoy it', 2)
    ]
  },
  {
    id: 'telefoontje',
    name: { nl: 'Telefoontje', en: 'Phone call' },
    dir: 'werk',
    words: ['bellen', 'opbellen', 'telefoon', 'call', 'phone', 'ring '],
    steps: [
      s('Het nummer opzoeken', 'Look up the number', 2),
      s('Opschrijven wat je wilt zeggen of vragen', 'Write down what you want to say or ask', 5),
      s('Bellen', 'Make the call', 10),
      s('Opschrijven wat er is afgesproken', 'Write down what was agreed', 3)
    ]
  },
  {
    id: 'mail',
    name: { nl: 'Mail beantwoorden', en: 'Answering an email' },
    dir: 'werk',
    words: ['mail', 'mailen', 'e-mail', 'email', 'antwoorden', 'reply', 'answer'],
    steps: [
      s('De mail openen en lezen', 'Open and read the email', 3),
      s('In steekwoorden opschrijven wat je wilt antwoorden', 'Jot down what you want to reply', 5),
      s('Het antwoord typen', 'Type the reply', 10),
      s('Nalezen en versturen', 'Read it over and send', 3)
    ]
  },
  {
    id: 'formulier',
    name: { nl: 'Formulier', en: 'Form' },
    dir: 'werk',
    words: ['formulier', 'aanvraag', 'aanvragen', 'aangifte', 'invullen', 'form', 'application', 'apply', 'fill in'],
    steps: [
      s('Het formulier opzoeken of openen', 'Find or open the form', 5),
      s('Kijken welke gegevens je nodig hebt', 'Check what information you need', 5),
      s('Die gegevens bij elkaar zoeken', 'Gather that information', 10),
      s('De eerste helft invullen', 'Fill in the first half', 10),
      s('De rest invullen', 'Fill in the rest', 10),
      s('Nalezen en versturen', 'Read it over and send', 5)
    ]
  }
];

/** Zoek een recept bij een taaktitel. Het eerste recept met een passend trefwoord wint. */
export function matchRecipe(title: string): Recipe | null {
  const t = ` ${title.toLowerCase()} `;
  return RECIPES.find((r) => r.words.some((w) => t.includes(w))) ?? null;
}
