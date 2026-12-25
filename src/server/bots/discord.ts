import { Client, Events, GatewayIntentBits } from 'discord.js';
import { getMessagesForGroup, getOrCreateGroup, insertMessage, saveNewsletter } from '../db.js';
import { generateNewsletter } from '../services/newsletter.js';

let discordClient: Client | null = null;
let discordReady = false;

export function startDiscordBot(): boolean {
  const token = process.env.DISCORD_BOT_TOKEN?.trim();
  if (!token) return false;

  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once(Events.ClientReady, (c) => {
    discordReady = true;
    console.log(`[Discord] Logged in as ${c.user.tag}`);
  });

  client.on(Events.MessageCreate, async (message) => {
    if (message.author.bot || !message.guild) return;

    const channelName = 'name' in message.channel ? message.channel.name : 'general';
    const groupName = `${message.guild.name} (#${channelName})`;
    const group = getOrCreateGroup(groupName, 'discord', `dc:${message.channelId}`);

    if (message.content.trim() === '!newsletter') {
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const msgs = getMessagesForGroup(group.id, weekAgo);
      if (msgs.length < 3) {
        await message.reply('Need at least 3 logged messages before printing an issue!');
        return;
      }

      const loadingMsg = await message.reply('🖨️ Printing your Group Gazette issue...');
      try {
        const content = await generateNewsletter(group.name, msgs);
        const issue = saveNewsletter(
          group.id,
          content.headline,
          weekAgo,
          new Date().toISOString(),
          content,
        );
        const url = process.env.PUBLIC_URL || 'http://localhost:3001';
        await loadingMsg.edit(
          `📰 **Issue #${issue.issue_number}: ${content.headline}**\n*${content.subheadline}*\n\nRead the full edition: ${url}`,
        );
      } catch (err) {
        console.error('[Discord] Newsletter error:', err);
        await loadingMsg.edit('Failed to generate newsletter. Check server logs.');
      }
      return;
    }

    if (!message.content.trim()) return;

    const sender = message.member?.displayName || message.author.username;
    insertMessage(
      group.id,
      sender,
      message.content,
      message.createdAt.toISOString(),
      `dc:${message.id}`,
    );
  });

  client.login(token).catch((err) => {
    console.error('[Discord] Login failed:', err);
    discordReady = false;
  });

  discordClient = client;
  return true;
}

export function isDiscordActive(): boolean {
  return discordClient !== null && discordReady;
}
