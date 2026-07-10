# WhatsApp Group Number Exporter

Export the phone numbers of members from **your own** WhatsApp groups to CSV
in one command. It logs into WhatsApp Web via a QR code (scanned once from your
phone) and reads only the groups your account is already a member of.

> ⚠️ **Use responsibly.** This tool only reads groups you already belong to.
> Respect [WhatsApp's Terms of Service](https://www.whatsapp.com/legal/terms-of-service)
> and privacy laws. Do **not** use exported numbers for unsolicited/bulk
> messaging — it can get your number banned and may be illegal in your country.

## Requirements

- Node.js 18 or newer
- A phone with WhatsApp installed (to scan the QR the first time)

## Setup

```bash
cd whatsapp-group-exporter
npm install
```

## Usage

Interactive (pick a group from a list):

```bash
npm start
```

The first run prints a QR code in the terminal. Open WhatsApp on your phone →
**Settings → Linked Devices → Link a Device** → scan it. The session is saved
locally (`.wwebjs_auth/`), so later runs skip the QR.

### One-click export of everything

Export the members of **every** group, one CSV per group:

```bash
node index.js --all
```

Or into a single combined file (`exports/all_groups.csv`):

```bash
node index.js --all --combined
```

Export a single named group:

```bash
node index.js --group "My Group Name"
```

Show all options:

```bash
node index.js --help
```

## Output

CSV files are written to `./exports/`. Columns:

| Column | Meaning |
| --- | --- |
| `Group` | Group name |
| `Number` | Member phone number (E.164, e.g. `+9231...`) |
| `Name` | Public display name / push name (if available) |
| `SavedContactName` | Name from your contacts (if you have them saved) |
| `IsAdmin` | `yes` if the member is a group admin |

The CSV is UTF‑8 with a BOM so it opens correctly in Excel.

## Notes & limitations

- Some members only expose a number (no name) unless you have them saved as a
  contact — that's a WhatsApp limitation.
- `exports/`, `node_modules/`, and the login session are git-ignored and never
  committed.
- WhatsApp Web must be reachable; keep your phone online during the first
  connection.
