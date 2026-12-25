import { Bot } from 'grammy';
import { getMessagesForGroup, getOrCreateGroup, insertMessage, saveNewsletter } from '../db.js';
import { generateNewsletter } from '../services/newsletter.js';

let telegramBot: Bot | null = null;

export function startTelegramBot(): boolean {
  const token = process.env.TELEGRAM_BOT_TOKEN?.trim();
  if (!token) return false;

  const bot = new Bot(token);

  bot.command('start', async (ctx) => {
    await ctx.reply(
      '📰 *The Group Gazette* is active!\nAdd me to any friend group chat and I will log messages for your weekly newsletter.\n\nCommands:\n• /newsletter — Generate an issue right now\n• /link — Get the dashboard URL',
      { parse_mode: 'Markdown' },
    );
  });

  bot.command('link', async (ctx) => {
    const url = process.env.PUBLIC_URL || 'http://localhost:3001';
    await ctx.reply(`🗞️ Read your group's Gazette here: ${url}`);
  });

  bot.command('newsletter', async (ctx) => {
    const chat = ctx.chat;
    if (!chat) return;
    const title = 'title' in chat && chat.title ? chat.title : `Telegram Chat ${chat.id}`;
    const group = getOrCreateGroup(title, 'telegram', `tg:${chat.id}`);

    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const messages = getMessagesForGroup(group.id, weekAgo);
    if (messages.length < 3) {
      await ctx.reply('Need at least 3 logged messages before printing an issue! Keep chatting.');
      return;
    }

    await ctx.reply('🖨️ Printing your Group Gazette issue...');
    try {
      const content = await generateNewsletter(group.name, messages);
      const issue = saveNewsletter(
        group.id,
        content.headline,
        weekAgo,
        new Date().toISOString(),
        content,
      );
      const url = process.env.PUBLIC_URL || 'http://localhost:3001';
      await ctx.reply(
        `📰 *Issue #${issue.issue_number}: ${content.headline}*\n_${content.subheadline}_\n\nRead the full edition: ${url}`,
        { parse_mode: 'Markdown' },
      );
    } catch (err) {
      console.error('[Telegram] Newsletter generation error:', err);
      await ctx.reply('Failed to generate newsletter. Check server logs.');
    }
  });

  bot.on('message:text', async (ctx) => {
    const chat = ctx.chat;
    const text = ctx.message.text;
    if (!chat || !text || text.startsWith('/')) return;

    const title = 'title' in chat && chat.title ? chat.title : `Telegram DM (${ctx.from?.first_name ?? 'User'})`;
    const sender =
      [ctx.from?.first_name, ctx.from?.last_name].filter(Boolean).join(' ') ||
      ctx.from?.username ||
      'Anonymous';

    const group = getOrCreateGroup(title, 'telegram', `tg:${chat.id}`);
    insertMessage(
      group.id,
      sender,
      text,
      new Date(ctx.message.date * 1000).toISOString(),
      `tg:${chat.id}:${ctx.message.message_id}`,
    );
  });

  bot.catch((err) => {
    console.error('[Telegram] Bot error:', err.error);
  });

  bot.start();
  telegramBot = bot;
  console.log('[Telegram] Bot started');
  return true;
}

export function isTelegramActive(): boolean {
  return telegramBot !== null;
}
