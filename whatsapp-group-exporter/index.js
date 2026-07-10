#!/usr/bin/env node
/**
 * WhatsApp Group Number Exporter
 *
 * Logs into WhatsApp Web via a QR code (scanned once from your phone) and
 * exports the phone numbers of the members of YOUR OWN groups to CSV files.
 *
 * This only reads groups your logged-in account is already a member of.
 * Please respect WhatsApp's Terms of Service and applicable privacy laws
 * (e.g. do not use exported numbers for unsolicited bulk messaging).
 */

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const qrcode = require('qrcode-terminal');
const { Client, LocalAuth } = require('whatsapp-web.js');

const OUTPUT_DIR = path.join(__dirname, 'exports');
const SESSION_DIR = path.join(__dirname, '.wwebjs_auth');

function parseArgs(argv) {
  const args = { all: false, group: null, combined: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--all' || a === '-a') args.all = true;
    else if (a === '--combined' || a === '-c') args.combined = true;
    else if (a === '--group' || a === '-g') args.group = argv[++i];
    else if (a === '--help' || a === '-h') args.help = true;
  }
  return args;
}

function printHelp() {
  console.log(`
WhatsApp Group Number Exporter

Usage:
  node index.js               Interactively pick a group to export.
  node index.js --all         Export members of every group (one CSV each).
  node index.js --all -c      Export every group into a single combined CSV.
  node index.js --group "Name" Export only the group whose name matches.

Options:
  -a, --all         Export all groups without prompting.
  -g, --group NAME  Export the group whose name equals NAME (case-insensitive).
  -c, --combined    When exporting multiple groups, write one combined CSV.
  -h, --help        Show this help.

Output: CSV files are written to ./exports/
`);
}

function sanitizeFilename(name) {
  return name.replace(/[^a-z0-9-_ ]/gi, '_').replace(/\s+/g, '_').slice(0, 80) || 'group';
}

function csvEscape(value) {
  const s = value == null ? '' : String(value);
  if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => rl.question(question, (answer) => {
    rl.close();
    resolve(answer.trim());
  }));
}

/**
 * Collect the members of a single group chat as row objects.
 */
async function collectMembers(client, chat) {
  const rows = [];
  const participants = chat.participants || [];
  for (const p of participants) {
    const serialized = p.id && p.id._serialized ? p.id._serialized : '';
    const number = (p.id && p.id.user) ? p.id.user : serialized.split('@')[0];
    let name = '';
    let savedName = '';
    try {
      const contact = await client.getContactById(serialized);
      savedName = contact.name || '';
      name = contact.pushname || contact.name || contact.verifiedName || '';
    } catch (err) {
      // Contact details may be unavailable for some members; keep the number.
    }
    rows.push({
      group: chat.name || '',
      number: number ? `+${number}` : '',
      name,
      savedName,
      isAdmin: !!(p.isAdmin || p.isSuperAdmin),
    });
  }
  return rows;
}

function writeCsv(filePath, rows) {
  const header = ['Group', 'Number', 'Name', 'SavedContactName', 'IsAdmin'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push([
      csvEscape(r.group),
      csvEscape(r.number),
      csvEscape(r.name),
      csvEscape(r.savedName),
      csvEscape(r.isAdmin ? 'yes' : 'no'),
    ].join(','));
  }
  fs.writeFileSync(filePath, '\ufeff' + lines.join('\n'), 'utf8');
}

async function run() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    printHelp();
    return;
  }

  if (!fs.existsSync(OUTPUT_DIR)) fs.mkdirSync(OUTPUT_DIR, { recursive: true });

  const client = new Client({
    authStrategy: new LocalAuth({ dataPath: SESSION_DIR }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
    },
  });

  client.on('qr', (qr) => {
    console.log('\nScan this QR code with WhatsApp on your phone:');
    console.log('(WhatsApp > Settings > Linked Devices > Link a Device)\n');
    qrcode.generate(qr, { small: true });
  });

  client.on('authenticated', () => {
    console.log('Authenticated. Session saved for next time.');
  });

  client.on('auth_failure', (msg) => {
    console.error('Authentication failed:', msg);
  });

  client.on('ready', async () => {
    try {
      console.log('\nConnected. Loading chats...');
      const chats = await client.getChats();
      const groups = chats.filter((c) => c.isGroup);

      if (groups.length === 0) {
        console.log('No groups found on this account.');
        await client.destroy();
        process.exit(0);
      }

      let selected = [];
      if (args.all) {
        selected = groups;
      } else if (args.group) {
        selected = groups.filter((g) => (g.name || '').toLowerCase() === args.group.toLowerCase());
        if (selected.length === 0) {
          console.log(`No group named "${args.group}" was found.`);
          await client.destroy();
          process.exit(1);
        }
      } else {
        console.log('\nYour groups:');
        groups.forEach((g, i) => {
          const count = (g.participants || []).length;
          console.log(`  [${i + 1}] ${g.name}  (${count} members)`);
        });
        console.log('  [0] Export ALL groups');
        const answer = await ask('\nEnter a group number (or 0 for all): ');
        const idx = parseInt(answer, 10);
        if (idx === 0) selected = groups;
        else if (idx >= 1 && idx <= groups.length) selected = [groups[idx - 1]];
        else {
          console.log('Invalid selection.');
          await client.destroy();
          process.exit(1);
        }
      }

      const allRows = [];
      for (const chat of selected) {
        process.stdout.write(`Exporting "${chat.name}"... `);
        const rows = await collectMembers(client, chat);
        allRows.push(...rows);
        if (!(selected.length > 1 && args.combined)) {
          const file = path.join(OUTPUT_DIR, `${sanitizeFilename(chat.name)}.csv`);
          writeCsv(file, rows);
          console.log(`${rows.length} members -> ${path.relative(process.cwd(), file)}`);
        } else {
          console.log(`${rows.length} members`);
        }
      }

      if (selected.length > 1 && args.combined) {
        const file = path.join(OUTPUT_DIR, 'all_groups.csv');
        writeCsv(file, allRows);
        console.log(`\nCombined ${allRows.length} rows -> ${path.relative(process.cwd(), file)}`);
      }

      console.log('\nDone. Files are in the ./exports folder.');
      await client.destroy();
      process.exit(0);
    } catch (err) {
      console.error('Error while exporting:', err);
      try { await client.destroy(); } catch (e) { /* ignore */ }
      process.exit(1);
    }
  });

  console.log('Starting WhatsApp Web client...');
  client.initialize();
}

run();
