export interface ParsedWhatsAppMessage {
  sender: string;
  content: string;
  timestamp: string;
}

const IOS_LINE_RE =
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),\s+(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s+([^:]+):\s*(.*)$/;

const ANDROID_LINE_RE =
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),\s+(\d{1,2}:\d{2}(?:\s*[APap][Mm])?)\s+-\s+([^:]+):\s*(.*)$/;

const SYSTEM_SNIPPETS = [
  'Messages and calls are end-to-end encrypted',
  'created group',
  'added you',
  'changed the subject',
  'changed this group',
  '<Media omitted>',
  'image omitted',
  'sticker omitted',
  'video omitted',
  'This message was deleted',
  'You deleted this message',
];

function parseDateToIso(dateStr: string, timeStr: string): string {
  const parts = dateStr.split('/').map((n) => parseInt(n, 10));
  if (parts.length !== 3 || parts.some(Number.isNaN)) {
    return new Date().toISOString();
  }

  let [a, b, year] = parts;
  if (year < 100) year += 2000;

  // Heuristic: if first part > 12 it's DD/MM/YYYY, else default MM/DD/YYYY
  let month = a;
  let day = b;
  if (a > 12) {
    day = a;
    month = b;
  }

  const timeMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([APap][Mm])?$/);
  let hours = 12;
  let minutes = 0;
  let seconds = 0;
  if (timeMatch) {
    hours = parseInt(timeMatch[1], 10);
    minutes = parseInt(timeMatch[2], 10);
    seconds = timeMatch[3] ? parseInt(timeMatch[3], 10) : 0;
    const ampm = timeMatch[4]?.toUpperCase();
    if (ampm === 'PM' && hours < 12) hours += 12;
    if (ampm === 'AM' && hours === 12) hours = 0;
  }

  const d = new Date(year, month - 1, day, hours, minutes, seconds);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function normalizeSenderName(rawSender: string): string {
  let name = rawSender.replace(/^~\s*/, '').trim();
  if (!name) return 'Unknown';
  if (name.toLowerCase() === 'you') return 'Subhajit';

  // Remove "kiit" (case-insensitive) and leftover separators
  name = name
    .replace(/\bkiit\b/gi, ' ')
    .replace(/[-_|()[\]]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!name) return 'Unknown';
  if (/^[+\d]/.test(name)) return name;

  // Use real first name
  return name.split(' ')[0];
}

export function parseWhatsAppExport(rawText: string): ParsedWhatsAppMessage[] {
  const lines = rawText.replace(/\r\n/g, '\n').split('\n');
  const results: ParsedWhatsAppMessage[] = [];

  for (const rawLine of lines) {
    const line = rawLine.replace(/^\uFEFF|\u200E|\u200F/g, '').trimEnd();
    if (!line) continue;

    const match = line.match(IOS_LINE_RE) ?? line.match(ANDROID_LINE_RE);
    if (match) {
      const [, dateStr, timeStr, sender, content] = match;
      const trimmedContent = content.trim();
      if (!trimmedContent) continue;
      if (SYSTEM_SNIPPETS.some((s) => trimmedContent.includes(s))) continue;

      results.push({
        sender: normalizeSenderName(sender),
        content: trimmedContent,
        timestamp: parseDateToIso(dateStr, timeStr),
      });
    } else if (results.length > 0) {
      // Multi-line continuation of the previous message
      const cleaned = line.trim();
      if (cleaned && !SYSTEM_SNIPPETS.some((s) => cleaned.includes(s))) {
        results[results.length - 1].content += `\n${cleaned}`;
      }
    }
  }

  return results;
}
