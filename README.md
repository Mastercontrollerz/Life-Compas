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

- Startscherm met het treden-kompas (licht en donker thema)
- **Wat nu?** met vaste regels (geen AI): laagste richting eerst, zelfzorg telt
  het zwaarst, past bij het dagdeel, *Later* stelt twee uur uit
- Inbox om snel iets uit je hoofd te gooien
- Rustknop met een ademhalingsbol
- Nederlands (standaard) en Engels
- Werkt offline als app op je telefoon (PWA)
- Al je gegevens blijven op je eigen toestel

Nog niet: weekoverzicht, taken in stapjes, avond-check-in, modules, agenda,
koppelen met je partner. Die komen in volgende stappen.

## Zelf installeren (Docker)

Je hebt alleen [Docker](https://docs.docker.com/get-docker/) nodig.

```sh
git clone https://github.com/Mastercontrollerz/Life-Compas.git
cd Life-Compas
docker compose up -d
```

Open daarna `http://<jouw-server>:8080`. Op je telefoon kies je
*Zet op beginscherm* om Kompas als app te gebruiken. Voor installeren als app
moet de site via **https** bereikbaar zijn (bijvoorbeeld achter een reverse proxy
zoals Caddy of Nginx Proxy Manager).

Bijwerken:

```sh
git pull && docker compose up -d --build
```

## Ontwikkelen

```sh
npm install
npm run dev     # lokaal starten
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
