# Kompas

Een rustige app die je helpt kiezen **wat je nu doet**. Gemaakt voor mensen met
ADHD of andere uitdagingen, maar bruikbaar voor iedereen.

Het kompas heeft vier richtingen:

| Richting | Waar het over gaat |
| --- | --- |
| Noord · Zelfzorg | slapen, eten, bewegen, rust |
| Oost · Geliefde | je partner of je dierbaarste persoon |
| Zuid · Werk & hobby's | wat je doet en maakt |
| West · Vrienden & familie | contact houden |

Elke richting heeft vijf **treden** die zich deze week vullen. **Wat nu?** stelt
steeds één klein ding voor, uit de richting die het meest aandacht nodig heeft.
Je kunt altijd *Iets anders* of *Later* kiezen. Kompas duwt nooit te hard.

## Wat er nu in zit

- Kennismaking bij de eerste start (partner of dierbaarste, werk of hobby's, werktijden)
- Startscherm met het treden-kompas (licht en donker thema)
- **Wat nu?** met vaste regels (geen AI): laagste richting eerst, zelfzorg telt
  het zwaarst, past bij het dagdeel, *Later* stelt twee uur uit
- Inbox om snel iets uit je hoofd te gooien, en er een **taak in stapjes** van maken
  (acht recepten, timer, *Te groot*, *Ander moment*)
- **Week**: per dag wat je deed, je balans en wat opvalt
- **Avond-check-in**, **energie van vandaag** en een **zware-dag-modus**
- Tijdens je werktijden laat Kompas je met rust
- Updates: melding in de app, zelf kiezen voor automatisch of handmatig
- Rustknop met een ademhalingsbol
- Nederlands (standaard) en Engels
- Werkt offline als app op je telefoon (PWA)
- Al je gegevens blijven op je eigen toestel, met **back-up** om te bewaren of te verhuizen

### Modules

| Groep | Modules |
| --- | --- |
| Je dag | Agenda, Ochtendstart, Routines, Wachtkamer (met afspraak voorbereiden), Gewoontezaadje, Lievelingsplekjes |
| Samen | Partner, Mensen (verjaardagen, contactseintje), Doe het samen, Relatie-check-in, Samen focussen, Seintje van een vriend |
| Lichaam | Slaap, Eten, Medicatie, Bewegen |
| Thuis | Vertrekken (vertrekseintje met rijtijd en Waze-knop, checklist), Huishouden, Geld, Waar ligt het? |
| Hoofd | Taken, Gedachten-wachtrij, Gelukt (en beloningen), Oppeppers, Dagboek, Zondagse terugblik, Hyperfocus-wacht, Pauze |

Zet bij Modules → **Aanpassen** uit wat je niet gebruikt: je eigen menu. Bij
Jij vind je de **rustige weergave** en **meldingen** (zolang Kompas open staat
of op de achtergrond draait).

Veel modules voeden **Wat nu?**: medicatie op tijd, een vergeten maaltijd, een
klusje dat aan de beurt is, een verjaardag, een samen-moment. Bij een zware dag
of te veel prikkels stelt Kompas alleen rustige dingen voor.

### Agenda, partner en vertrekken

- **Agenda**: plak de geheime iCal-link van Google, Apple (iCloud) of Outlook.
  Kompas leest alleen mee. Tijdens een afspraak stelt het niets voor, en vlak
  ervoor alleen dingen die op tijd klaar zijn. Je eigen agenda wint altijd.
- **Partner**: koppel met een code, ook tussen twee aparte installaties.
  Stel samen-momenten voor, keur ze goed en deel een samen-lijst. Afgesproken
  momenten kan je als agenda toevoegen in Google of Apple.

- **Vertrekseintje**: Kompas zoekt het adres op en rekent de rijtijd uit via
  OpenStreetMap (Nominatim en OSRM, gratis en zonder sleutel), met een marge
  voor file en parkeren. Een half uur voor vertrek staat er een seintje, met
  een knop die Waze opent. Waze zelf geeft geen rijtijden door.

Agenda en partner hebben de Kompas-server nodig (de Docker-installatie hieronder).
Je persoonlijke gegevens blijven op je toestel; de server bewaart alleen de
koppeling (namen, voorstellen, samen-lijst) in een eigen map.

## Zelf installeren (Docker)

Je hebt alleen [Docker](https://docs.docker.com/get-docker/) nodig.

```sh
git clone https://github.com/Mastercontrollerz/Life-Compas.git
cd Life-Compas
docker compose up -d
```

Open daarna `http://<jouw-server>:8080`. De koppeling met je partner wordt
bewaard in het Docker-volume `kompas-data`. Op je telefoon kies je
*Zet op beginscherm* om Kompas als app te gebruiken. Voor installeren als app
moet de site via **https** bereikbaar zijn (bijvoorbeeld achter een reverse proxy
zoals Caddy of Nginx Proxy Manager).

Bijwerken doe je zelf met:

```sh
git pull && docker compose up -d --build
```

### Automatisch bijwerken

Wil je dat je server zelf bijwerkt? Start Kompas dan met het kant-en-klare image
en [Watchtower](https://containrrr.dev/watchtower/), dat elke nacht om 4:00 kijkt
of er een nieuwe versie is:

```sh
docker compose -f docker-compose.auto.yml up -d
```

In de app zie je onder **Jij → Updates** welke versie je gebruikt, of er een
nieuwe is, en wat er nieuw is. Met het vinkje *Automatisch bijwerken* kies je of
je toestel een nieuwe versie meteen neemt, of dat je zelf op *Nu bijwerken* tikt.

### Instellingen

| Variabele | Standaard | Wat |
| --- | --- | --- |
| `PORT` | `8080` | poort van de server in de container |
| `DATA_DIR` | `/data` | map voor de koppelingen |
| `ICAL_EXTRA_HOSTS` | leeg | extra agenda-diensten, bijv. je eigen Nextcloud: `cloud.voorbeeld.be` |

## Versies

Wat er per versie voor jou verandert, staat in de app onder **Jij → Wat is er
nieuw**. De technische geschiedenis staat hier op GitHub, in de
[pull requests](https://github.com/Mastercontrollerz/Life-Compas/pulls?q=is%3Apr)
en [releases](https://github.com/Mastercontrollerz/Life-Compas/releases).

## Ontwikkelen

```sh
npm install
PORT=8799 node server/server.mjs &   # Kompas-server voor agenda en partner
npm run dev     # lokaal starten (stuurt /api door naar poort 8799)
npm test        # tests van de regels
npm run check   # typecontrole
npm run build   # productieversie in dist/
```

Gebouwd met Svelte 5, TypeScript en Vite. De regels voor *Wat nu?* staan in
[`src/lib/engine.ts`](src/lib/engine.ts), de voorstellen in
[`src/lib/suggestions.ts`](src/lib/suggestions.ts) en alle teksten in
[`src/lib/i18n.ts`](src/lib/i18n.ts).

## Bijdragen

Verbeteringen zijn welkom via een pull request naar deze repository. Lees eerst
de licentie hieronder.

## Licentie

[PolyForm Strict 1.0.0](LICENSE) met een extra toestemming: je mag de code
kopiëren en aanpassen **alleen** om verbeteringen voor te stellen via pull
requests naar Life-Compas. Eigen aangepaste versies verspreiden of verkopen mag
niet. Zie [LICENSE](LICENSE).

---

**English:** Kompas is a calm, rule-based app (no AI) that suggests one small
thing to do now, balanced across self-care, your loved one, work & hobbies, and
friends & family. Self-host with `docker compose up -d`. Licensed under
PolyForm Strict 1.0.0 with an additional permission to modify only for pull
requests to this repository.
