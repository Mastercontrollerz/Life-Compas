// Versiegeschiedenis voor gebruikers: in gewone taal, wat er nieuw is.
// De technische geschiedenis staat op GitHub (commits en pull requests).
// Bij een nieuwe versie: zet hier bovenaan een regel en verhoog de versie in package.json.
import type { Lang } from './i18n';

export interface Release {
  version: string;
  date: string;
  items: Record<Lang, string>[];
}

export const CHANGELOG: Release[] = [
  {
    version: '0.14.0',
    date: '2026-12-18',
    items: [
      { nl: 'Je eigen menu: tik bij Modules op "Aanpassen" en zet uit wat je niet gebruikt. Uitgezette modules geven ook geen voorstellen meer, maar blijven vindbaar onderaan.', en: 'Your own menu: tap "Customise" in Modules and switch off what you do not use. Switched-off modules stop making suggestions, but stay findable at the bottom.' },
      { nl: 'Rustige weergave (bij Jij): zachtere kleuren, geen beweging en op Vandaag alleen het kompas en Wat nu?.', en: 'Calm view (under You): softer colours, no motion and only the compass and What now? on Today.' },
      { nl: 'Meldingen (bij Jij) voor medicatie, vertrekken, de hyperfocus-wekker en voorstellen van je partner.', en: 'Notifications (under You) for medication, leaving, the hyperfocus alarm and proposals from your partner.' }
    ]
  },
  {
    version: '0.13.0',
    date: '2026-12-18',
    items: [
      { nl: 'Vertrekseintje: vul in waar je heen moet en wanneer. Kompas rekent de rijtijd uit (met marge) en zegt wanneer je moet vertrekken.', en: 'Time to leave: enter where you need to be and when. Kompas works out the driving time (with a margin) and tells you when to go.' },
      { nl: 'Een half uur voor vertrek staat het seintje bij Wat nu?, met een knop naar Waze en je vertrekchecklist.', en: 'Half an hour before leaving, the reminder shows under What now?, with a button to Waze and your leaving checklist.' },
      { nl: 'Afspraken met een adres in je agenda kan je met één tik inplannen.', en: 'Appointments with an address in your calendar can be planned with one tap.' }
    ]
  },
  {
    version: '0.12.0',
    date: '2026-12-18',
    items: [
      { nl: 'Agenda: koppel je Google- of Apple-agenda met een geheime link. Tijdens een afspraak stelt Kompas niets voor, en vlak ervoor alleen dingen die op tijd klaar zijn.', en: 'Calendar: link your Google or Apple calendar with a secret link. During an appointment Kompas suggests nothing, and right before only things that are done in time.' },
      { nl: 'Je afspraken staan ook in het weekoverzicht.', en: 'Your appointments also show in the week view.' },
      { nl: 'Partner: koppel Kompas met je partner, ook als die een eigen installatie heeft. Stel samen-momenten voor, keur ze goed en deel een samen-lijst.', en: 'Partner: link Kompas with your partner, even on a separate install. Propose moments together, approve them and share a together list.' },
      { nl: 'Afgesproken samen-momenten kan je als agenda toevoegen in Google of Apple.', en: 'Agreed moments together can be added as a calendar in Google or Apple.' },
      { nl: 'De Docker-installatie heeft nu een eigen kleine server (nog steeds één commando).', en: 'The Docker install now has its own small server (still one command).' }
    ]
  },
  {
    version: '0.11.0',
    date: '2026-12-18',
    items: [
      { nl: 'Back-up: download al je gegevens als bestand en zet ze terug, ook op een nieuw toestel (bij Jij).', en: 'Backup: download all your data as a file and restore it, also on a new device (under You).' },
      { nl: 'Mensen: verjaardagen en een seintje als je iemand al een tijd niet sprak.', en: 'People: birthdays and a nudge when you have not talked to someone for a while.' },
      { nl: 'Routines: een vaste reeks stapjes om elke dag af te vinken.', en: 'Routines: a fixed row of steps to tick off every day.' },
      { nl: 'Relatie-check-in: één keer per week even stilstaan bij jullie samen.', en: 'Relationship check-in: once a week, a moment for the two of you.' },
      { nl: 'Taken: zet erbij waarom je het doet, en na 3 keer verplaatsen vraagt Kompas zacht of het te groot is.', en: 'Tasks: add why you are doing it, and after moving it 3 times Kompas gently asks if it is too big.' },
      { nl: 'Beloningen: kies er één als je een hele taak af hebt.', en: 'Rewards: pick one when you finish a whole task.' },
      { nl: 'Wachtkamer: bereid je afspraak voor met vragen en wat je meeneemt.', en: 'Waiting room: prepare your appointment with questions and what to bring.' },
      { nl: 'Zachte herstart: na een paar dagen weg begroet Kompas je zonder inhaalwerk.', en: 'Soft restart: after a few days away Kompas welcomes you back without catching up.' }
    ]
  },
  {
    version: '0.10.0',
    date: '2026-12-18',
    items: [
      { nl: 'Eten: maaltijden en glazen water aftikken. Vergat je je lunch, dan stelt Wat nu? iets kleins voor.', en: 'Food: tick off meals and glasses of water. Forgot lunch? What now? suggests something small.' },
      { nl: 'Bewegen: snelle beweegmomenten en je minuten per week.', en: 'Movement: quick moments to move and your minutes per week.' },
      { nl: 'Huishouden: klusjes met een eigen ritme. Wat aan de beurt is, komt in Wat nu?.', en: 'Household: chores with their own rhythm. What is due shows up in What now?.' },
      { nl: 'Geld: je vaste rekeningen met een herinnering voor de vervaldag. Kompas kijkt niet in je bank.', en: 'Money: your regular bills with a reminder before the due date. Kompas does not look in your bank.' },
      { nl: 'Waar ligt het?: schrijf op waar je belangrijke spullen bewaart, en zoek ze terug.', en: 'Where is it?: write down where you keep important things, and find them again.' },
      { nl: 'Hyperfocus-wacht: een wekker die je overal in de app even terugroept.', en: 'Hyperfocus guard: an alarm that calls you back from anywhere in the app.' },
      { nl: 'Pauze: laat Kompas een uur, een dag of een week rusten.', en: 'Pause: let Kompas rest for an hour, a day or a week.' }
    ]
  },
  {
    version: '0.9.0',
    date: '2026-12-18',
    items: [
      { nl: 'Ochtendstart: elke ochtend je dag in 3 regels en 1 eerste stapje.', en: 'Morning start: every morning your day in 3 lines and 1 first step.' },
      { nl: 'Wachtkamer: heb je straks een afspraak, dan stelt Kompas alleen dingen voor die op tijd klaar zijn.', en: 'Waiting room: with an appointment coming up, Kompas only suggests things that are done in time.' },
      { nl: 'Doe het samen: een lijst om samen met je partner of dierbaarste te doen. Voorstellen met één tik.', en: 'Do it together: a list of things to do with your partner or dearest. Propose with one tap.' },
      { nl: 'Lievelingsplekjes: op een zware dag stelt Kompas een plek voor waar je tot rust komt.', en: 'Favourite places: on a rough day Kompas suggests a place where you find calm.' },
      { nl: 'Gewoontezaadje: één kleine gewoonte tegelijk, zonder reeksen.', en: 'Habit seed: one small habit at a time, without streaks.' },
      { nl: 'Seintje van een vriend: vraag iemand om je op een moment een duwtje te geven.', en: 'Nudge from a friend: ask someone to give you a nudge at a set time.' },
      { nl: 'Modules zijn nu ingedeeld in Je dag, Samen, Lichaam, Thuis en Hoofd.', en: 'Modules are now grouped into Your day, Together, Body, Home and Mind.' }
    ]
  },
  {
    version: '0.8.0',
    date: '2026-12-17',
    items: [
      { nl: 'Alleen 2 minuten beginnen: bij elke taakstap. Daarna mag je stoppen, of gewoon verder doen.', en: 'Just start for 2 minutes: on every task step. Then you may stop, or simply keep going.' },
      { nl: 'Prikkelmeter (bij de energieknop): staat hij op "te vol", dan stelt Kompas 2 uur lang alleen rustige dingen voor.', en: 'Stimulation meter (under the energy button): at "too much" Kompas only suggests calm things for 2 hours.' },
      { nl: 'Zondagse terugblik: je week in drie zinnen en één ding dat je anders doet. Op zondagmiddag verschijnt hij op Vandaag.', en: 'Sunday review: your week in three sentences and one thing to do differently. It shows up on Today on Sunday afternoon.' },
      { nl: 'Samen focussen: stuur iemand een uitnodiging en focus tegelijk, elk met je eigen ding.', en: 'Focus together: send someone an invite and focus at the same time, each on your own thing.' }
    ]
  },
  {
    version: '0.7.0',
    date: '2026-12-17',
    items: [
      { nl: 'Gedachten-wachtrij: parkeer een idee dat je afleidt, ook vanuit een lopende taak. Later maak je er een taak van of gooi je het weg.', en: 'Thought queue: park an idea that distracts you, even from a running task. Later turn it into a task or toss it.' },
      { nl: 'Kleine overwinningen: zie alles wat je vandaag deed, en zet er zelf dingen bij.', en: 'Small wins: see everything you did today, and add things yourself.' },
      { nl: 'Oppepperlijst: je eigen dingen van 5 minuten die energie geven. Bij weinig energie stelt Wat nu? er één voor.', en: 'Pick-me-up list: your own 5-minute energy boosters. With low energy What now? suggests one.' },
      { nl: 'Vertrekchecklist: sleutels, portefeuille, gsm, medicatie. Pas de lijst aan zoals jij wilt.', en: 'Leaving checklist: keys, wallet, phone, medication. Change the list the way you like.' }
    ]
  },
  {
    version: '0.6.0',
    date: '2026-12-17',
    items: [
      { nl: 'Slaap: vul in hoe laat je ging slapen en opstond. Je ziet je week en je gemiddelde. Na korte nachten stelt Kompas \'s avonds vroeg naar bed gaan voor.', en: 'Sleep: log when you went to bed and got up. See your week and your average. After short nights Kompas suggests an early night in the evening.' },
      { nl: 'Medicatie: zet je medicijnen en tijden erin. Wat nu? herinnert je op tijd en je vinkt het met één tik af.', en: 'Medication: add your medicines and times. What now? reminds you on time and you tick it off with one tap.' },
      { nl: 'Dagboek: schrijf een paar zinnen en kies hoe je je voelt. Je avond-check-ins staan er ook in.', en: 'Journal: write a few sentences and pick how you feel. Your evening check-ins are in there too.' },
      { nl: 'Voorbeelddata vult nu ook slaap, medicatie en dagboek.', en: 'Sample data now also fills sleep, medication and journal.' }
    ]
  },
  {
    version: '0.5.0',
    date: '2026-12-17',
    items: [
      { nl: 'Takenmodule: al je taken op één plek, open, herhalend en klaar. Te vinden onder Modules.', en: 'Tasks module: all your tasks in one place, open, repeating and done. Find it under Modules.' },
      { nl: 'Herhalende taken: een taak komt elke dag of elke week vanzelf terug.', en: 'Repeating tasks: a task comes back by itself every day or every week.' },
      { nl: 'Onder het kompas staat nu uitleg over wat 0 tot 5 treden betekent.', en: 'Below the compass there is now an explanation of what 0 to 5 steps mean.' },
      { nl: 'Max 3 vandaag: kies met een ster hooguit drie taken voor vandaag. Wat nu? stelt dan alleen die voor.', en: 'Max 3 today: star at most three tasks for today. What now? then only suggests those.' }
    ]
  },
  {
    version: '0.4.0',
    date: '2026-12-17',
    items: [
      { nl: 'Avond-check-in: kijk terug op je dag, kies wanneer uitgestelde dingen beter passen.', en: 'Evening check-in: look back on your day and pick a better time for postponed things.' },
      { nl: 'Energie vandaag: bij weinig energie stelt Kompas alleen korte dingen voor.', en: 'Energy today: with low energy Kompas only suggests short things.' },
      { nl: 'Zware dag: alleen heel kleine dingen, zelfzorg eerst.', en: 'Rough day: only tiny things, self-care first.' },
      { nl: 'Kennismaking bij de eerste start: partner of dierbaarste, werk of hobby\'s, je werktijden.', en: 'Introduction on first start: partner or dearest, work or hobbies, your work hours.' },
      { nl: 'Tijdens je werk laat Kompas je met rust.', en: 'Kompas leaves you alone while you work.' },
      { nl: 'Updates: zie wanneer er een nieuwe versie is en kies zelf of Kompas automatisch bijwerkt.', en: 'Updates: see when a new version is out and choose whether Kompas updates automatically.' }
    ]
  },
  {
    version: '0.3.0',
    date: '2026-12-17',
    items: [
      { nl: 'Taak in stapjes: maak van iets in je inbox een taak met kleine stapjes.', en: 'Task in steps: turn something in your inbox into a task with small steps.' },
      { nl: 'Acht recepten, zoals opruimen, rekeningen en een telefoontje.', en: 'Eight recipes, like tidying up, bills and a phone call.' },
      { nl: 'Timer, "Te groot" en "Ander moment" bij elk stapje.', en: 'Timer, "Too big" and "Another time" for every step.' }
    ]
  },
  {
    version: '0.2.0',
    date: '2026-12-17',
    items: [
      { nl: 'Week: zie per dag wat je deed, je balans en wat opvalt.', en: 'Week: see what you did each day, your balance and what stands out.' }
    ]
  },
  {
    version: '0.1.0',
    date: '2026-12-17',
    items: [
      { nl: 'Eerste versie: het kompas met treden, Wat nu?, inbox en rustknop.', en: 'First version: the step compass, What now?, inbox and calm button.' },
      { nl: 'Licht en donker thema, Nederlands en Engels.', en: 'Light and dark theme, Dutch and English.' }
    ]
  }
];

/** Vergelijk versies als 1.2.3 (een "v" ervoor mag). Positief als a nieuwer is. */
export function compareVersions(a: string, b: string): number {
  const p = (v: string) => v.replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const x = p(a);
  const y = p(b);
  for (let i = 0; i < 3; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0);
  return 0;
}
