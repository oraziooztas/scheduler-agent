# DEVLOG

Log cronologico di decisioni, problemi e lezioni per questo progetto.

---

## [2026-02-18] — Sync docs iniziale

**Cosa fatto:**
- CLI TypeScript completa con due comandi: propose e book
- propose: interroga Google Calendar FreeBusy API, trova slot liberi, crea bozza Gmail con proposte
- book: crea evento Google Calendar e invia invito al partecipante
- OAuth2 Desktop flow con persistenza token automatica in token.json
- Supporto finestre temporali flessibili ("next week afternoons", "this week mornings", ecc.)
- Timezone-aware con Luxon (Europe/Rome), esclusione weekend, orari lavorativi configurabili

**Decisioni prese:**
- Commander.js per CLI parsing — più robusto di argparse manuale per comandi complessi
- @google-cloud/local-auth per OAuth Desktop flow — gestisce browser redirect automaticamente
- Luxon invece di moment.js per immutabilità e TypeScript support nativo
- Zod per validazione input — type safety a runtime oltre TypeScript compile-time
- Bozze Gmail invece di invio diretto — l'utente controlla prima di inviare (sicurezza)
- token.json in gitignore — mai committare credenziali OAuth

**Problemi incontrati:**
- Nessuno (sync iniziale)

**Lezioni apprese:**
- Google FreeBusy API controlla solo il calendario primario, non i calendari secondari
- Il token OAuth scade: se invalid_grant, delete token.json e ri-autenticare
- credentials.json deve essere scaricato dal Google Cloud Console (tipo "Desktop app")
- Lo slot finder considera solo orari lavorativi weekday — estendibile con --workHours

**Prossimi passi:**
- Aggiungere .env.example con struttura credentials documentata
- Supporto per lettura di più calendari secondari nella FreeBusy query
- Opzione per inviare email direttamente invece di creare bozza
- Possibile integrazione con ralph per automazione scheduling riunioni di progetto
