import { GoogleGenAI, Type } from '@google/genai';
import type { ChatMessage, GroupStats, NewsletterContent, NewsletterLanguage } from '../../shared/types.js';

const STOPWORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was', 'one', 'our',
  'out', 'has', 'have', 'this', 'that', 'with', 'from', 'they', 'will', 'what', 'when', 'make',
  'like', 'time', 'just', 'know', 'take', 'into', 'year', 'your', 'good', 'some', 'them', 'than',
  'then', 'look', 'only', 'come', 'over', 'also', 'back', 'after', 'work', 'well', 'even', 'want',
  'because', 'these', 'give', 'most', 'very', 'much', 'dont', 'didnt', 'cant', 'wont', 'yeah',
  'okay', 'acha', 'accha', 'haan', 'nahi', 'nhi', 'kya', 'hai', 'hain', 'toh', 'bhi', 'bhai',
  'kar', 'raha', 'rha', 'rahi', 'kuch', 'mein', 'mai', 'hum', 'tum', 'woh', 'yeh', 'kiya', 'karo',
  'arey', 'arre', 'theek', 'thik', 'chalo', 'bolo', 'ami', 'tumi', 'eta', 'ota', 'kintu', 'ar',
  'na', 'ha', 'ki', 'kore', 'kor', 'hobe', 'ache', 'nei', 'keno', 'kothay', 'omitted', 'media',
]);

const EMOJI_RE = /\p{Extended_Pictographic}/gu;

export function computeGroupStats(messages: ChatMessage[]): GroupStats {
  const senderCounts = new Map<string, number>();
  const hourCounts = new Map<number, number>();
  const dayCounts = new Map<string, number>();
  const emojiCounts = new Map<string, number>();
  const wordCounts = new Map<string, number>();
  const nightCounts = new Map<string, number>();
  const morningCounts = new Map<string, number>();
  const isoDayCounts = new Map<string, number>();
  const hourlyActivity = Array.from({ length: 24 }, () => 0);

  for (const msg of messages) {
    senderCounts.set(msg.sender, (senderCounts.get(msg.sender) ?? 0) + 1);
    const d = new Date(msg.timestamp);
    if (!Number.isNaN(d.getTime())) {
      const h = d.getHours();
      hourCounts.set(h, (hourCounts.get(h) ?? 0) + 1);
      hourlyActivity[h] += 1;
      if (h >= 0 && h < 5) {
        nightCounts.set(msg.sender, (nightCounts.get(msg.sender) ?? 0) + 1);
      } else if (h >= 6 && h < 11) {
        morningCounts.set(msg.sender, (morningCounts.get(msg.sender) ?? 0) + 1);
      }
      const dayKey = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      dayCounts.set(dayKey, (dayCounts.get(dayKey) ?? 0) + 1);
      const isoDay = d.toISOString().slice(0, 10);
      isoDayCounts.set(isoDay, (isoDayCounts.get(isoDay) ?? 0) + 1);
    }

    const emojis = msg.content.match(EMOJI_RE);
    if (emojis) {
      for (const em of emojis) {
        emojiCounts.set(em, (emojiCounts.get(em) ?? 0) + 1);
      }
    }

    const words = msg.content.toLowerCase().match(/[\p{L}]{3,}/gu);
    if (words) {
      for (const w of words) {
        if (!STOPWORDS.has(w)) {
          wordCounts.set(w, (wordCounts.get(w) ?? 0) + 1);
        }
      }
    }
  }

  const topSenders = [...senderCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([sender, count]) => ({ sender, count }));

  const topEmojis = [...emojiCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([emoji, count]) => ({ emoji, count }));

  const topWords = [...wordCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));

  const topNight = [...nightCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const topMorning = [...morningCounts.entries()].sort((a, b) => b[1] - a[1])[0];

  let peakHourNum = 20;
  let maxHourCount = -1;
  for (const [hour, count] of hourCounts.entries()) {
    if (count > maxHourCount) {
      maxHourCount = count;
      peakHourNum = hour;
    }
  }

  let peakDay = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  let peakDayCount = 0;
  for (const [day, count] of dayCounts.entries()) {
    if (count > peakDayCount) {
      peakDayCount = count;
      peakDay = day;
    }
  }

  const period = peakHourNum >= 12 ? 'PM' : 'AM';
  const h12 = peakHourNum % 12 === 0 ? 12 : peakHourNum % 12;
  const exclamations = messages.filter((m) => /[!?]{2,}|😂|💀|😭/.test(m.content)).length;
  const chaosScore = Math.min(99, Math.max(42, Math.round(50 + (exclamations / Math.max(1, messages.length)) * 50)));

  const sortedDays = [...isoDayCounts.keys()].sort();
  let longestStreakDays = sortedDays.length > 0 ? 1 : 0;
  let currentStreak = sortedDays.length > 0 ? 1 : 0;
  for (let i = 1; i < sortedDays.length; i++) {
    const prev = new Date(sortedDays[i - 1]).getTime();
    const curr = new Date(sortedDays[i]).getTime();
    if (curr - prev === 86400000) {
      currentStreak += 1;
      if (currentStreak > longestStreakDays) longestStreakDays = currentStreak;
    } else {
      currentStreak = 1;
    }
  }
  const dailyActivity = sortedDays.slice(-14).map((date) => ({
    date,
    count: isoDayCounts.get(date) ?? 0,
  }));

  return {
    totalMessages: messages.length,
    activeMembers: senderCounts.size,
    topSenders,
    peakHour: `${h12}:00 ${period}`,
    peakDay,
    peakDayCount,
    chaosScore,
    topEmojis,
    topWords,
    hourlyActivity,
    nightOwl: topNight ? { sender: topNight[0], count: topNight[1] } : null,
    earlyBird: topMorning ? { sender: topMorning[0], count: topMorning[1] } : null,
    longestStreakDays,
    dailyActivity,
  };
}

function buildFallbackNewsletter(groupName: string, messages: ChatMessage[], stats: GroupStats): NewsletterContent {
  const sortedByLength = [...messages].sort((a, b) => b.content.length - a.content.length);
  const shortPunchy = messages.filter((m) => m.content.length >= 18 && m.content.length <= 140);

  const funniestMessages = (shortPunchy.length >= 3 ? shortPunchy : messages)
    .slice(0, 3)
    .map((m) => ({
      sender: m.sender,
      quote: m.content,
      context: `Dropped at ${new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} and immediately derailed the chat.`,
    }));

  const outOfPocketQuotes = messages
    .slice(-5)
    .slice(0, 3)
    .map((m) => ({
      sender: m.sender,
      quote: m.content,
    }));

  const topSender = stats.topSenders[0]?.sender ?? 'Everyone';
  const runnerUp = stats.topSenders[1]?.sender ?? 'The Group';

  return {
    headline: `${groupName.toUpperCase()}: WEEKLY DISPATCH`,
    subheadline: `${stats.totalMessages} messages logged across ${stats.activeMembers} active members (add GEMINI_API_KEY for full AI editorial).`,
    editorsNote:
      `This week in ${groupName}, ${topSender} led the conversation with ${stats.topSenders[0]?.count ?? 0} messages, peaking around ${stats.peakHour}. Set GEMINI_API_KEY in your .env to unlock AI-curated arguments, comedy commentary, and custom awards.`,
    funniestMessages,
    biggestArguments: [
      {
        title: 'The Longest Essay of the Week',
        participants: [sortedByLength[0]?.sender ?? topSender, runnerUp],
        summary: sortedByLength[0]
          ? `${sortedByLength[0].sender} wrote a ${sortedByLength[0].content.length}-character message: "${sortedByLength[0].content.slice(0, 140)}${sortedByLength[0].content.length > 140 ? '...' : ''}"`
          : 'No major debates recorded this week.',
        verdict: 'Add GEMINI_API_KEY for full AI drama analysis.',
      },
    ],
    outOfPocketQuotes,
    superlatives: [
      {
        award: 'Chatterbox of the Week',
        winner: topSender,
        reason: `Sent ${stats.topSenders[0]?.count ?? 0} messages this issue.`,
      },
      {
        award: 'Co-Star',
        winner: runnerUp,
        reason: `Kept the thread alive with ${stats.topSenders[1]?.count ?? 0} messages.`,
      },
    ],
    stats,
    generatedWith: 'fallback',
  };
}

const LANGUAGE_INSTRUCTIONS: Record<NewsletterLanguage, string> = {
  auto: 'Match the dominant vibe/language of the chat (if they mix English, Hinglish, Hindi, Banglish, or Bengali, mirror that natural multilingual style).',
  english: 'Write all editorial headlines, summaries, and commentary in punchy English, while keeping original Hindi/Bengali/Hinglish/Banglish quotes verbatim.',
  hinglish: 'Write all editorial headlines, summaries, and commentary in fun, natural Hinglish (Hindi + English in Roman script, e.g. "Full drama macha diya"). Keep original quotes verbatim.',
  hindi: 'Write all editorial headlines, summaries, and commentary in witty Hindi (Devanagari script, हिन्दी), while keeping original quotes verbatim.',
  bengali: 'Write all editorial headlines, summaries, and commentary in witty Bengali (বাংলা script), while keeping original quotes verbatim.',
};

export async function generateNewsletter(
  groupName: string,
  messages: ChatMessage[],
  language: NewsletterLanguage = 'auto',
): Promise<NewsletterContent> {
  const stats = computeGroupStats(messages);
  const apiKey = process.env.GEMINI_API_KEY?.trim();

  if (!apiKey) {
    return buildFallbackNewsletter(groupName, messages, stats);
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview';

  const transcript = messages
    .slice(-450)
    .map((m) => `[${m.timestamp.slice(0, 16)}] ${m.sender}: ${m.content}`)
    .join('\n');

  const langRule = LANGUAGE_INSTRUCTIONS[language] ?? LANGUAGE_INSTRUCTIONS.auto;

  const prompt = `You are the unhinged, roast-heavy, Pulitzer-delusional editor-in-chief of "${groupName}'s Weekly Gazette"—a satirical tabloid newspaper that turns a friend group's chat into comedy gold.

Tone & Comedy Style:
- Treat mundane friend-group moments (late replies, cancelled plans, bad jokes, food debates, typing "ok", random 2 AM thoughts) like massive geopolitical scandals.
- Be playfully savage and roast the group members based strictly on what they actually said—never mean-spirited, always hilarious.
- ${langRule}
- Understand English, Hindi (हिन्दी / Hinglish), and Bengali (বাংলা / Banglish) slang, memes, and code-switching naturally.
- Use REAL quotes from the transcript verbatim (do not invent or sanitize quotes).

Include:
1. A dramatic all-caps tabloid headline & punchy subheadline.
2. A witty Editor's Note roasting the week's overall energy.
3. A 1-sentence "Vibe Forecast" (like a chaotic weather report for the group).
4. A "Lurker / Missing Persons Alert" calling out someone who barely talked or disappeared mid-convo.
5. 2 hilarious "Fake Classified Ads" tailored to inside jokes or habits from the chat (e.g., selling someone's fake punctuality).
6. 3-4 Funniest Moments, 2-3 Biggest Arguments with dramatic verdicts, 3-4 Out-of-Pocket Quotes, and 3 Superlative Awards.

Transcript:
${transcript}`;

  const response = await ai.models.generateContent({
    model,
    contents: prompt,
    config: {
      responseMimeType: 'application/json',
      responseJsonSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING, description: 'Punchy all-caps tabloid front-page headline.' },
          subheadline: { type: Type.STRING, description: 'Witty one-sentence deck below the headline.' },
          editorsNote: { type: Type.STRING, description: '2-3 sentence roast-heavy editorial summary.' },
          vibeForecast: { type: Type.STRING, description: '1-sentence chaotic weather-style vibe forecast for the group.' },
          lurkerAlert: { type: Type.STRING, description: '1-2 sentence funny missing-persons / lurker callout.' },
          fakeAds: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                body: { type: Type.STRING },
              },
              required: ['headline', 'body'],
            },
          },
          funniestMessages: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sender: { type: Type.STRING },
                quote: { type: Type.STRING },
                context: { type: Type.STRING },
              },
              required: ['sender', 'quote', 'context'],
            },
          },
          biggestArguments: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                participants: { type: Type.ARRAY, items: { type: Type.STRING } },
                summary: { type: Type.STRING },
                verdict: { type: Type.STRING },
              },
              required: ['title', 'participants', 'summary', 'verdict'],
            },
          },
          outOfPocketQuotes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sender: { type: Type.STRING },
                quote: { type: Type.STRING },
              },
              required: ['sender', 'quote'],
            },
          },
          superlatives: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                award: { type: Type.STRING },
                winner: { type: Type.STRING },
                reason: { type: Type.STRING },
              },
              required: ['award', 'winner', 'reason'],
            },
          },
        },
        required: [
          'headline',
          'subheadline',
          'editorsNote',
          'vibeForecast',
          'lurkerAlert',
          'fakeAds',
          'funniestMessages',
          'biggestArguments',
          'outOfPocketQuotes',
          'superlatives',
        ],
      },
    },
  });

  const parsed = JSON.parse(response.text ?? '{}') as Omit<
    NewsletterContent,
    'stats' | 'generatedWith'
  >;

  return {
    ...parsed,
    stats,
    generatedWith: 'gemini',
  };
}

export async function askGroupChat(
  groupName: string,
  messages: ChatMessage[],
  question: string,
): Promise<string> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const q = question.toLowerCase();
    const matches = messages.filter((m) =>
      q.split(/\s+/).some((w) => w.length > 2 && m.content.toLowerCase().includes(w)),
    );
    if (matches.length === 0) {
      return 'Add GEMINI_API_KEY to enable full AI search. No exact keyword matches found in recent messages.';
    }
    return `Preview keyword matches:\n${matches
      .slice(-4)
      .map((m) => `• ${m.sender}: "${m.content}"`)
      .join('\n')}`;
  }

  const ai = new GoogleGenAI({ apiKey });
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3-flash-preview';
  const transcript = messages
    .slice(-500)
    .map((m) => `[${m.timestamp.slice(0, 16)}] ${m.sender}: ${m.content}`)
    .join('\n');

  const response = await ai.models.generateContent({
    model,
    contents: `You are the witty archivist for the friend group "${groupName}".
Answer the user's question accurately using ONLY the chat transcript below. Understand English, Hindi (हिन्दी/Hinglish), and Bengali (বাংলা/Banglish). Cite relevant quotes/senders briefly.

Question: ${question}

Transcript:
${transcript}`,
  });

  return response.text?.trim() || 'Could not find an answer in the recent chat.';
}
