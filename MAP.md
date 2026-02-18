# MAP — Project Overview

> CLI TypeScript per automatizzare scheduling di meeting: trova slot liberi su Google Calendar, crea bozze Gmail con proposte di orari, e prenota eventi con inviti.

## Struttura

```
scheduler-agent/
├── src/
│   ├── cli.ts          # Entry point: comandi propose e book via Commander.js
│   ├── auth.ts         # Google OAuth2 Desktop flow, persistenza token.json
│   ├── calendar.ts     # Google Calendar API: FreeBusy, slot finder, event creation
│   └── gmail.ts        # Gmail API: creazione bozze con proposte di orari
├── dist/               # Output TypeScript compilato (generato da npm run build)
├── credentials.json    # Credenziali OAuth Google Cloud (NON committare)
├── token.json          # Token OAuth persistente (auto-generato al primo login)
├── package.json
├── tsconfig.json
└── README.md
```

## File chiave

| File | Cosa fa |
|------|---------|
| `src/cli.ts` | Definisce comandi `propose` e `book` con opzioni Commander.js |
| `src/auth.ts` | OAuth2 Desktop flow con @google-cloud/local-auth, salva token.json |
| `src/calendar.ts` | FreeBusy API query, algoritmo slot finder, interpretWindow, createCalendarEvent |
| `src/gmail.ts` | Crea bozze Gmail formattate con slot proposti e corpo email |

## Entry Points

| Azione | Comando |
|--------|---------|
| Dev (senza build) | `npm run dev` |
| Proponi slot | `npm run propose -- --to email@ex.com --duration 30` |
| Prenota evento | `npm run book -- --to email@ex.com --start 2026-03-01T14:00:00 --duration 60 --title "Meeting"` |
| Build TypeScript | `npm run build` |
| Install globale | `npm run build && npm install -g .` |

## Convenzioni

- **Linguaggio:** TypeScript 5.9, ESM modules
- **Stile:** Commander.js per CLI, Luxon per date/time, Zod per validazione, strict TypeScript
- **Database:** N/A (token.json per OAuth state)
- **Deploy:** Locale (CLI tool personale)

## Note

- Prerequisiti: Node.js >= 18, progetto Google Cloud con Calendar API + Gmail API abilitati
- credentials.json deve essere tipo "Desktop app" — scaricarlo da APIs & Services > Credentials
- Prima esecuzione apre il browser per autorizzazione OAuth
- Se token scaduto (invalid_grant): `rm token.json` poi rieseguire
- Timezone hardcoded: Europe/Rome — modificabile in calendar.ts
- FreeBusy controlla solo il calendario primario
