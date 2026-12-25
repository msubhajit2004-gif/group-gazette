import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import cors from 'cors';
import express from 'express';
import multer from 'multer';
import cron from 'node-cron';
import {
  cleanExistingWhatsAppSenders,
  getGroupById,
  getMessagesForGroup,
  getOrCreateGroup,
  insertMessagesBatch,
  listGroups,
  listNewsletters,
  saveNewsletter,
  seedDemoGroupIfEmpty,
} from './db.js';
import { parseWhatsAppExport } from './parsers/whatsapp.js';
import { askGroupChat, generateNewsletter } from './services/newsletter.js';
import { isTelegramActive, startTelegramBot } from './bots/telegram.js';
import { isDiscordActive, startDiscordBot } from './bots/discord.js';

export const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '5mb' }));

seedDemoGroupIfEmpty();
cleanExistingWhatsAppSenders();

// Health & Bot Status
app.get('/api/status', (_req, res) => {
  res.json({
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    telegramActive: isTelegramActive(),
    discordActive: isDiscordActive(),
  });
});

// List all friend groups
app.get('/api/groups', (_req, res) => {
  res.json(listGroups());
});

// List newsletters for a group
app.get('/api/groups/:id/newsletters', (req, res) => {
  const groupId = Number(req.params.id);
  const group = getGroupById(groupId);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  res.json(listNewsletters(groupId));
});

// Generate a new newsletter issue for a group
app.post('/api/groups/:id/newsletters', async (req, res) => {
  const groupId = Number(req.params.id);
  const group = getGroupById(groupId);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  const days = req.body?.days !== undefined ? Number(req.body.days) : 7;
  const language = req.body?.language || 'auto';
  const sinceIso = days > 0 ? new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString() : undefined;

  let messages = getMessagesForGroup(groupId, sinceIso, 600);
  if (messages.length < 3) {
    // Fall back to latest messages regardless of date window if recent window is sparse
    messages = getMessagesForGroup(groupId, undefined, 600);
  }

  if (messages.length === 0) {
    res.status(400).json({ error: 'No messages found in this group yet.' });
    return;
  }

  try {
    const content = await generateNewsletter(group.name, messages, language);
    const weekStart = messages[0].timestamp;
    const weekEnd = messages[messages.length - 1].timestamp;
    const issue = saveNewsletter(groupId, content.headline, weekStart, weekEnd, content);
    res.status(201).json(issue);
  } catch (err) {
    console.error('[API] Failed to generate newsletter:', err);
    res.status(500).json({ error: 'Failed to generate newsletter' });
  }
});

// Ask a question about a group's chat archive
app.post('/api/groups/:id/ask', async (req, res) => {
  const groupId = Number(req.params.id);
  const group = getGroupById(groupId);
  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }
  const question = String(req.body?.question || '').trim();
  if (!question) {
    res.status(400).json({ error: 'Please enter a question.' });
    return;
  }
  const messages = getMessagesForGroup(groupId, undefined, 600);
  if (messages.length === 0) {
    res.status(400).json({ error: 'No messages found in this group yet.' });
    return;
  }
  try {
    const answer = await askGroupChat(group.name, messages, question);
    res.json({ answer });
  } catch (err) {
    console.error('[API] Ask chat error:', err);
    res.status(500).json({ error: 'Failed to query chat archive' });
  }
});

// Import a WhatsApp .txt export and immediately generate Issue #1
app.post('/api/import/whatsapp', upload.single('file'), async (req, res) => {
  try {
    const rawText = req.file ? req.file.buffer.toString('utf-8') : String(req.body?.text ?? '');
    const groupName = String(req.body?.groupName || req.file?.originalname?.replace(/\.txt$/i, '') || 'WhatsApp Group').trim();

    if (!rawText.trim()) {
      res.status(400).json({ error: 'Please provide a WhatsApp .txt export file or chat text.' });
      return;
    }

    const parsed = parseWhatsAppExport(rawText);
    if (parsed.length === 0) {
      res.status(400).json({
        error: 'Could not parse any messages. Make sure it is a standard WhatsApp .txt chat export.',
      });
      return;
    }

    const group = getOrCreateGroup(groupName, 'whatsapp');
    insertMessagesBatch(group.id, parsed);

    const recentMessages = getMessagesForGroup(group.id, undefined, 450);
    const language = req.body?.language || 'auto';
    const content = await generateNewsletter(group.name, recentMessages, language);
    const weekStart = recentMessages[0].timestamp;
    const weekEnd = recentMessages[recentMessages.length - 1].timestamp;
    const issue = saveNewsletter(group.id, content.headline, weekStart, weekEnd, content);

    res.status(201).json({ group: getGroupById(group.id), issue, importedCount: parsed.length });
  } catch (err) {
    console.error('[API] WhatsApp import error:', err);
    res.status(500).json({ error: 'Failed to import WhatsApp chat' });
  }
});

// Serve built frontend, cron, and bots only when running as a persistent server (not Vercel serverless)
if (!process.env.VERCEL) {
  const clientDist = path.resolve(process.cwd(), 'dist/client');
  if (fs.existsSync(clientDist)) {
    app.use(express.static(clientDist));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  // Weekly cron: every Sunday at 8:00 PM
  cron.schedule('0 20 * * 0', async () => {
    console.log('[Cron] Running weekly newsletter generation...');
    const groups = listGroups().filter((g) => g.platform === 'telegram' || g.platform === 'discord');
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    for (const group of groups) {
      const messages = getMessagesForGroup(group.id, weekAgo, 600);
      if (messages.length < 5) continue;
      try {
        const content = await generateNewsletter(group.name, messages);
        saveNewsletter(group.id, content.headline, weekAgo, new Date().toISOString(), content);
        console.log(`[Cron] Generated weekly issue for ${group.name}`);
      } catch (err) {
        console.error(`[Cron] Failed for ${group.name}:`, err);
      }
    }
  });

  startTelegramBot();
  startDiscordBot();

  const PORT = Number(process.env.PORT) || 3001;
  app.listen(PORT, () => {
    console.log(`📰 The Group Gazette server listening on http://localhost:${PORT}`);
  });
}

export default app;
