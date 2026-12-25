export type Platform = 'telegram' | 'discord' | 'whatsapp' | 'demo';
export type NewsletterLanguage = 'auto' | 'english' | 'hinglish' | 'hindi' | 'bengali';
export type ThemeId = 'broadsheet' | 'swiss' | 'midnight' | 'wrapped';
export type LayoutId = 'auto' | 'masonry' | 'spread' | 'zine' | 'tabloid';

export interface Group {
  id: number;
  name: string;
  platform: Platform;
  external_id: string | null;
  created_at: string;
  message_count?: number;
  newsletter_count?: number;
}

export interface ChatMessage {
  id: number;
  group_id: number;
  sender: string;
  content: string;
  timestamp: string;
  external_id: string | null;
}

export interface FunniestMoment {
  sender: string;
  quote: string;
  context: string;
}

export interface BiggestArgument {
  title: string;
  participants: string[];
  summary: string;
  verdict: string;
}

export interface OutOfPocketQuote {
  sender: string;
  quote: string;
}

export interface Superlative {
  award: string;
  winner: string;
  reason: string;
}

export interface GroupStats {
  totalMessages: number;
  activeMembers: number;
  topSenders: Array<{ sender: string; count: number }>;
  peakHour: string;
  peakDay?: string;
  peakDayCount?: number;
  chaosScore?: number;
  topEmojis?: Array<{ emoji: string; count: number }>;
  topWords?: Array<{ word: string; count: number }>;
  hourlyActivity?: number[];
  nightOwl?: { sender: string; count: number } | null;
  earlyBird?: { sender: string; count: number } | null;
  longestStreakDays?: number;
  dailyActivity?: Array<{ date: string; count: number }>;
}

export interface FakeAd {
  headline: string;
  body: string;
}

export interface NewsletterContent {
  headline: string;
  subheadline: string;
  editorsNote: string;
  vibeForecast?: string;
  lurkerAlert?: string;
  fakeAds?: FakeAd[];
  funniestMessages: FunniestMoment[];
  biggestArguments: BiggestArgument[];
  outOfPocketQuotes: OutOfPocketQuote[];
  superlatives: Superlative[];
  stats: GroupStats;
  generatedWith: 'gemini' | 'fallback';
}

export interface NewsletterIssue {
  id: number;
  group_id: number;
  issue_number: number;
  title: string;
  week_start: string;
  week_end: string;
  content: NewsletterContent;
  created_at: string;
}

export interface BotStatus {
  geminiConfigured: boolean;
  telegramActive: boolean;
  discordActive: boolean;
}
