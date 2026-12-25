import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { ChatMessage, Group, NewsletterContent, NewsletterIssue, Platform } from '../shared/types.js';
import { normalizeSenderName } from './parsers/whatsapp.js';

const DATA_DIR = process.env.VERCEL
  ? path.join('/tmp', 'gazette-data')
  : path.resolve(process.cwd(), 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const dbPath = path.join(DATA_DIR, 'gazette.db');
export const db = new DatabaseSync(dbPath);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS groups (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    platform TEXT NOT NULL,
    external_id TEXT UNIQUE,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS messages (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL,
    sender TEXT NOT NULL,
    content TEXT NOT NULL,
    timestamp TEXT NOT NULL,
    external_id TEXT,
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
  );

  CREATE INDEX IF NOT EXISTS idx_messages_group_time
    ON messages(group_id, timestamp);

  CREATE TABLE IF NOT EXISTS newsletters (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id INTEGER NOT NULL,
    issue_number INTEGER NOT NULL,
    title TEXT NOT NULL,
    week_start TEXT NOT NULL,
    week_end TEXT NOT NULL,
    data_json TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE CASCADE
  );
`);

export function getOrCreateGroup(
  name: string,
  platform: Platform,
  externalId?: string | null,
): Group {
  if (externalId) {
    const existing = db
      .prepare('SELECT * FROM groups WHERE external_id = ?')
      .get(externalId) as Group | undefined;
    if (existing) {
      if (existing.name !== name) {
        db.prepare('UPDATE groups SET name = ? WHERE id = ?').run(name, existing.id);
        existing.name = name;
      }
      return existing;
    }
  }

  const result = db
    .prepare('INSERT INTO groups (name, platform, external_id) VALUES (?, ?, ?)')
    .run(name, platform, externalId ?? null);

  return db
    .prepare('SELECT * FROM groups WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as unknown as Group;
}

export function listGroups(): Group[] {
  return db
    .prepare(`
      SELECT
        g.*,
        (SELECT COUNT(*) FROM messages m WHERE m.group_id = g.id) AS message_count,
        (SELECT COUNT(*) FROM newsletters n WHERE n.group_id = g.id) AS newsletter_count
      FROM groups g
      ORDER BY g.created_at DESC, g.id DESC
    `)
    .all() as unknown as Group[];
}

export function getGroupById(groupId: number): Group | undefined {
  return db
    .prepare(`
      SELECT
        g.*,
        (SELECT COUNT(*) FROM messages m WHERE m.group_id = g.id) AS message_count,
        (SELECT COUNT(*) FROM newsletters n WHERE n.group_id = g.id) AS newsletter_count
      FROM groups g
      WHERE g.id = ?
    `)
    .get(groupId) as Group | undefined;
}

export function insertMessage(
  groupId: number,
  sender: string,
  content: string,
  timestamp: string,
  externalId?: string | null,
): void {
  db.prepare(
    'INSERT INTO messages (group_id, sender, content, timestamp, external_id) VALUES (?, ?, ?, ?, ?)',
  ).run(groupId, sender, content, timestamp, externalId ?? null);
}

export function insertMessagesBatch(
  groupId: number,
  rows: Array<{ sender: string; content: string; timestamp: string; externalId?: string | null }>,
): number {
  const stmt = db.prepare(
    'INSERT INTO messages (group_id, sender, content, timestamp, external_id) VALUES (?, ?, ?, ?, ?)',
  );
  db.exec('BEGIN');
  try {
    for (const row of rows) {
      stmt.run(groupId, row.sender, row.content, row.timestamp, row.externalId ?? null);
    }
    db.exec('COMMIT');
    return rows.length;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getMessagesForGroup(
  groupId: number,
  sinceIso?: string,
  limit = 600,
): ChatMessage[] {
  if (sinceIso) {
    return db
      .prepare(
        'SELECT * FROM messages WHERE group_id = ? AND timestamp >= ? ORDER BY timestamp ASC LIMIT ?',
      )
      .all(groupId, sinceIso, limit) as unknown as ChatMessage[];
  }
  return db
    .prepare(
      `SELECT * FROM (
        SELECT * FROM messages WHERE group_id = ? ORDER BY timestamp DESC LIMIT ?
      ) ORDER BY timestamp ASC`,
    )
    .all(groupId, limit) as unknown as ChatMessage[];
}

export function listNewsletters(groupId: number): NewsletterIssue[] {
  const rows = db
    .prepare('SELECT * FROM newsletters WHERE group_id = ? ORDER BY issue_number DESC')
    .all(groupId) as Array<{
    id: number;
    group_id: number;
    issue_number: number;
    title: string;
    week_start: string;
    week_end: string;
    data_json: string;
    created_at: string;
  }>;

  return rows.map((r) => ({
    id: r.id,
    group_id: r.group_id,
    issue_number: r.issue_number,
    title: r.title,
    week_start: r.week_start,
    week_end: r.week_end,
    content: JSON.parse(r.data_json) as NewsletterContent,
    created_at: r.created_at,
  }));
}

export function saveNewsletter(
  groupId: number,
  title: string,
  weekStart: string,
  weekEnd: string,
  content: NewsletterContent,
): NewsletterIssue {
  const lastRow = db
    .prepare('SELECT MAX(issue_number) as max_issue FROM newsletters WHERE group_id = ?')
    .get(groupId) as { max_issue: number | null };
  const issueNumber = (lastRow?.max_issue ?? 0) + 1;

  const result = db
    .prepare(
      'INSERT INTO newsletters (group_id, issue_number, title, week_start, week_end, data_json) VALUES (?, ?, ?, ?, ?, ?)',
    )
    .run(groupId, issueNumber, title, weekStart, weekEnd, JSON.stringify(content));

  const row = db
    .prepare('SELECT * FROM newsletters WHERE id = ?')
    .get(Number(result.lastInsertRowid)) as {
    id: number;
    group_id: number;
    issue_number: number;
    title: string;
    week_start: string;
    week_end: string;
    data_json: string;
    created_at: string;
  };

  return {
    id: row.id,
    group_id: row.group_id,
    issue_number: row.issue_number,
    title: row.title,
    week_start: row.week_start,
    week_end: row.week_end,
    content: JSON.parse(row.data_json) as NewsletterContent,
    created_at: row.created_at,
  };
}

export function cleanExistingWhatsAppSenders(): void {
  const rows = db
    .prepare(
      `SELECT DISTINCT m.sender
       FROM messages m
       JOIN groups g ON g.id = m.group_id
       WHERE g.platform = 'whatsapp'`,
    )
    .all() as Array<{ sender: string }>;

  const updateStmt = db.prepare(
    `UPDATE messages
     SET sender = ?
     WHERE sender = ?
       AND group_id IN (SELECT id FROM groups WHERE platform = 'whatsapp')`,
  );

  for (const row of rows) {
    const cleaned = normalizeSenderName(row.sender);
    if (cleaned !== row.sender) {
      updateStmt.run(cleaned, row.sender);
    }
  }
}

export function seedDemoGroupIfEmpty(): void {
  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM groups').get() as { cnt: number };
  if (countRow.cnt > 0) return;

  const group = getOrCreateGroup('The Chaotic Brunch Crew', 'demo', 'demo-brunch-crew');
  const now = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;

  const sampleMessages: Array<{ sender: string; content: string; offsetMs: number }> = [
    { sender: 'Maya', content: 'Are we actually doing brunch at 11 or is 11 "Sam time" which means 1:30pm', offsetMs: -6 * dayMs },
    { sender: 'Sam', content: 'First of all I was only 40 minutes late ONCE in 2024', offsetMs: -6 * dayMs + 120000 },
    { sender: 'Leo', content: 'Sam you literally texted "leaving now" from the shower last Sunday', offsetMs: -6 * dayMs + 240000 },
    { sender: 'Chloe', content: 'Wait does anyone else think cereal is technically a cold soup?', offsetMs: -5 * dayMs },
    { sender: 'Leo', content: 'Chloe it is 9am please put the phone down', offsetMs: -5 * dayMs + 60000 },
    { sender: 'Sam', content: 'No wait let her cook. Milk is the broth. Oats are the noodles.', offsetMs: -5 * dayMs + 180000 },
    { sender: 'Maya', content: 'I am muting this chat until you two apologize to society', offsetMs: -5 * dayMs + 300000 },
    { sender: 'Jordan', content: 'Guys I accidentally bought 4 kilograms of parmesan cheese at Costco', offsetMs: -4 * dayMs },
    { sender: 'Chloe', content: 'How do you ACCIDENTALLY buy 4 kilos of parmesan??', offsetMs: -4 * dayMs + 90000 },
    { sender: 'Jordan', content: 'The sample lady looked proud of me and I panicked', offsetMs: -4 * dayMs + 150000 },
    { sender: 'Leo', content: 'Hot take: tipping 20% for an iPad that just turns around is psychological warfare', offsetMs: -3 * dayMs },
    { sender: 'Maya', content: 'Leo you tip 25% anyway because you are scared of the barista', offsetMs: -3 * dayMs + 110000 },
    { sender: 'Leo', content: 'She remembered my oat latte order, I owe her my firstborn', offsetMs: -3 * dayMs + 200000 },
    { sender: 'Sam', content: 'If a pigeon looks you in the eye while eating a french fry, it owns your soul now', offsetMs: -2 * dayMs },
    { sender: 'Jordan', content: 'Just saw my ex at Trader Joes and pretended to be deeply fascinated by frozen cauliflower', offsetMs: -1 * dayMs },
    { sender: 'Chloe', content: 'Oscars-level acting tbh. Did you buy the cauliflower?', offsetMs: -1 * dayMs + 60000 },
    { sender: 'Jordan', content: 'Two bags. I hate cauliflower.', offsetMs: -1 * dayMs + 120000 },
    { sender: 'Maya', content: 'Friday night karaoke? Yes or no, no essays please', offsetMs: -12 * 3600 * 1000 },
    { sender: 'Sam', content: 'Only if nobody stops me from singing Mr. Brightside three times', offsetMs: -11 * 3600 * 1000 },
    { sender: 'Leo', content: 'I will personally unplug the machine after round two', offsetMs: -10 * 3600 * 1000 },
  ];

  insertMessagesBatch(
    group.id,
    sampleMessages.map((m) => ({
      sender: m.sender,
      content: m.content,
      timestamp: new Date(now + m.offsetMs).toISOString(),
    })),
  );

  const demoContent: NewsletterContent = {
    headline: 'COSTCO PARMESAN PANIC & THE GREAT CEREAL SOUP SCHISM',
    subheadline: 'Sam’s punctuality remains a myth as Jordan adopts two bags of unwanted cauliflower.',
    editorsNote:
      'Another week, another existential crisis before 9:30 AM. Between dairy-based philosophical warfare and Costco impulse buys, the group barely survived until Friday karaoke.',
    funniestMessages: [
      {
        sender: 'Jordan',
        quote: 'The sample lady looked proud of me and I panicked',
        context: 'Explaining how he ended up owning 4 kilograms of parmesan cheese.',
      },
      {
        sender: 'Jordan',
        quote: 'Two bags. I hate cauliflower.',
        context: 'Committed to the bit after faking interest in frozen vegetables to avoid an ex at Trader Joe’s.',
      },
      {
        sender: 'Leo',
        quote: 'Sam you literally texted "leaving now" from the shower last Sunday',
        context: 'Exposing Sam’s definition of "11 AM" brunch.',
      },
    ],
    biggestArguments: [
      {
        title: 'Is Cereal Technically a Cold Soup?',
        participants: ['Chloe', 'Sam', 'Leo', 'Maya'],
        summary:
          'Chloe sparked a 9 AM constitutional crisis by proposing cereal is soup. Sam backed her up by calling milk "broth," while Maya threatened to mute the entire chat.',
        verdict: 'Unresolved. Maya is still recovering; Sam is banned from culinary definitions.',
      },
      {
        title: 'The iPad Tipping Standoff',
        participants: ['Leo', 'Maya'],
        summary:
          'Leo ranted against rotating iPad tip screens, only for Maya to expose that he still tips 25% out of sheer barista intimidation.',
        verdict: 'Barista wins 1–0. Leo’s oat latte remains protected.',
      },
    ],
    outOfPocketQuotes: [
      {
        sender: 'Sam',
        quote: 'If a pigeon looks you in the eye while eating a french fry, it owns your soul now',
      },
      {
        sender: 'Sam',
        quote: 'Milk is the broth. Oats are the noodles.',
      },
      {
        sender: 'Leo',
        quote: 'She remembered my oat latte order, I owe her my firstborn',
      },
    ],
    superlatives: [
      {
        award: 'Most Committed Actor',
        winner: 'Jordan',
        reason: 'Purchased two bags of cauliflower he despises just to sell a Trader Joe’s aisle decoy.',
      },
      {
        award: 'Time-Space Continuum Denier',
        winner: 'Sam',
        reason: 'Claims 40 minutes late only happened once; showers during "leaving now."',
      },
      {
        award: 'Voice of Reason (Exhausted)',
        winner: 'Maya',
        reason: 'Attempted to herd everyone to 11 AM brunch and Friday karaoke without essays.',
      },
    ],
    stats: {
      totalMessages: sampleMessages.length,
      activeMembers: 5,
      topSenders: [
        { sender: 'Sam', count: 5 },
        { sender: 'Leo', count: 5 },
        { sender: 'Maya', count: 4 },
        { sender: 'Jordan', count: 3 },
        { sender: 'Chloe', count: 3 },
      ],
      peakHour: '12:00 PM',
    },
    generatedWith: 'fallback',
  };

  saveNewsletter(
    group.id,
    demoContent.headline,
    new Date(now - 7 * dayMs).toISOString(),
    new Date(now).toISOString(),
    demoContent,
  );
}
