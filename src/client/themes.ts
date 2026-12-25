import type { ThemeId } from '../shared/types';

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  pageBg: string;
  navBg: string;
  paperBg: string;
  boxBg: string;
  border: string;
  strongBorder: string;
  text: string;
  mutedText: string;
  accentBg: string;
  accentText: string;
  badgeBg: string;
  badgeText: string;
  isDark: boolean;
}

export const THEMES: Record<ThemeId, ThemeConfig> = {
  broadsheet: {
    id: 'broadsheet',
    label: 'Vintage Broadsheet',
    pageBg: 'bg-[#E9E4D8] paper-texture text-[#1A1816]',
    navBg: 'bg-[#E9E4D8]/95 border-[#BDB5A3]',
    paperBg: 'bg-[#F4EFE4] paper-texture',
    boxBg: 'bg-[#EFE9DC]',
    border: 'border-[#2C2824]/40',
    strongBorder: 'border-[#1A1816]',
    text: 'text-[#1A1816]',
    mutedText: 'text-[#575148]',
    accentBg: 'bg-[#1A1816] text-[#F4EFE4]',
    accentText: 'text-[#991B1B]',
    badgeBg: 'bg-[#E2DAC9]',
    badgeText: 'text-[#1A1816]',
    isDark: false,
  },
  wrapped: {
    id: 'wrapped',
    label: 'Wrapped Neon',
    pageBg: 'bg-[#121212] text-white',
    navBg: 'bg-[#121212]/95 border-zinc-800',
    paperBg: 'bg-[#18181B]',
    boxBg: 'bg-[#222227]',
    border: 'border-zinc-700',
    strongBorder: 'border-[#1DB954]',
    text: 'text-white',
    mutedText: 'text-zinc-400',
    accentBg: 'bg-[#1DB954] text-black',
    accentText: 'text-[#1DB954]',
    badgeBg: 'bg-[#FF007F]/20',
    badgeText: 'text-[#FF66B2]',
    isDark: true,
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight Zine',
    pageBg: 'bg-[#09090B] text-zinc-100',
    navBg: 'bg-[#09090B]/95 border-zinc-800',
    paperBg: 'bg-[#111114]',
    boxBg: 'bg-[#18181C]',
    border: 'border-zinc-800',
    strongBorder: 'border-amber-400',
    text: 'text-zinc-100',
    mutedText: 'text-zinc-400',
    accentBg: 'bg-amber-400 text-zinc-950',
    accentText: 'text-amber-400',
    badgeBg: 'bg-zinc-800',
    badgeText: 'text-amber-300',
    isDark: true,
  },
  swiss: {
    id: 'swiss',
    label: 'Swiss Editorial',
    pageBg: 'bg-[#F4F4F6] text-[#09090B]',
    navBg: 'bg-[#F4F4F6]/95 border-zinc-300',
    paperBg: 'bg-white',
    boxBg: 'bg-zinc-50',
    border: 'border-zinc-300',
    strongBorder: 'border-zinc-950',
    text: 'text-zinc-950',
    mutedText: 'text-zinc-600',
    accentBg: 'bg-[#DC2626] text-white',
    accentText: 'text-[#DC2626]',
    badgeBg: 'bg-zinc-200',
    badgeText: 'text-zinc-900',
    isDark: false,
  },
};
