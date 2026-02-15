# Scheduler Agent

A CLI tool built with Node.js and TypeScript that automates meeting scheduling through Google Calendar and Gmail. Find available time slots, generate email proposals with your free times, and book calendar events with invites -- all from the terminal.

## Features

- **OAuth2 Authentication:** Secure login with Google via Desktop App flow, with automatic token persistence
- **Smart Slot Finder:** Queries Google Calendar FreeBusy API to find available meeting times
- **Email Proposals:** Creates Gmail drafts with formatted time slot proposals for recipients
- **Event Booking:** Creates Google Calendar events and automatically sends invites to attendees
- **Flexible Scheduling:** Configurable time windows ("next week", "this week mornings", "next week afternoons")
- **Custom Work Hours:** Adjustable working hours filter (default 09:00-18:00)
- **Weekday-Only:** Automatically excludes weekends when proposing slots
- **Timezone Aware:** All date/time handling uses Europe/Rome timezone via Luxon

## Tech Stack

- **Runtime:** Node.js >= 18
- **Language:** TypeScript
- **CLI Framework:** Commander.js
- **Google APIs:** googleapis (Calendar API, Gmail API)
- **Auth:** @google-cloud/local-auth (OAuth2 Desktop flow)
- **Date/Time:** Luxon
- **Validation:** Zod
- **Environment:** dotenv

## Getting Started

### Prerequisites

- Node.js >= 18
- A Google Cloud Project with Calendar API and Gmail API enabled

### Installation

```bash
git clone <repository-url>
cd scheduler-agent
npm install
```

### Google Cloud Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the following APIs:
   - **Google Calendar API**
   - **Gmail API**
4. Go to **APIs & Services > Credentials**
5. Click **Create Credentials > OAuth client ID**
6. Select **Desktop app** as the application type
7. Download the JSON credentials file
8. Rename it to `credentials.json` and place it in the project root

### Build

```bash
npm run build
```

### First Authentication

On first run, the CLI will open your browser for OAuth authorization. After granting access, the token is saved to `token.json` for subsequent use.

## Usage

### `propose` -- Propose Meeting Slots

Find available slots in your calendar and create a Gmail draft with the proposals.

```bash
npm run propose -- --to <email> --duration <minutes> [--window <description>] [--workHours <hours>]
```

**Options:**
- `--to <email>` (required): Recipient email address
- `--duration <minutes>` (required): Meeting duration in minutes
- `--window <description>` (optional): Time window (default: "next 7 days"). Examples: "next week", "this week mornings", "next week afternoons"
- `--workHours <hours>` (optional): Working hours range (default: "09:00-18:00")

**Examples:**

```bash
# Propose 30-minute slots over the next 7 days
npm run propose -- --to john@example.com --duration 30

# Propose 60-minute afternoon slots next week
npm run propose -- --to john@example.com --duration 60 --window "next week afternoons"

# Propose 45-minute slots this week with custom work hours
npm run propose -- --to john@example.com --duration 45 --window "this week" --workHours "10:00-17:00"
```

**Output:** Lists the 3 proposed slots (human-readable + ISO format), the Gmail draft ID, and the email subject/body.

### `book` -- Book an Event

Create a Google Calendar event and send an invite to the attendee.

```bash
npm run book -- --to <email> --start <datetime-iso> --duration <minutes> --title <title>
```

**Options:**
- `--to <email>` (required): Attendee email address
- `--start <datetime>` (required): Start time in ISO format (e.g., `2025-12-30T14:00:00`)
- `--duration <minutes>` (required): Meeting duration in minutes
- `--title <title>` (required): Event title

**Example:**

```bash
npm run book -- --to john@example.com --start 2025-12-30T14:00:00 --duration 60 --title "Project Kickoff"
```

**Output:** Event details, event ID, direct link, and invite confirmation.

### Global Installation

```bash
npm run build
npm install -g .
scheduler-agent propose --to <email> --duration 30
```

## Project Structure

```
scheduler-agent/
├── src/
│   ├── cli.ts               # CLI entry point with Commander commands
│   ├── auth.ts               # Google OAuth2 authentication management
│   ├── calendar.ts           # Google Calendar API (FreeBusy, event creation)
│   └── gmail.ts              # Gmail API (draft creation)
├── credentials.json          # OAuth credentials (not committed)
├── token.json                # Saved auth token (auto-generated)
├── package.json
├── tsconfig.json
└── README.md
```

## Troubleshooting

### "Error: The API returned an error: invalid_grant"
The token has expired. Delete `token.json` and re-authenticate:
```bash
rm token.json
npm run propose -- --to test@example.com --duration 30
```

### "Error: Cannot find module 'credentials.json'"
Ensure you have created and placed the `credentials.json` file in the project root.

### "No slots available"
Try expanding the time window or adjusting working hours with `--workHours`.

## Notes

- The `credentials.json` and `token.json` files contain sensitive data. They are excluded from version control via `.gitignore`.
- The `propose` command checks only the primary calendar for availability via the FreeBusy API.
- Emails generated by the `propose` command are saved as Gmail drafts, not sent automatically.

## License

ISC
