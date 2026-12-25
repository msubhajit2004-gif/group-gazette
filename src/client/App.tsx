import { useEffect, useState, type FormEvent } from 'react';
import {
  Calendar,
  Check,
  Copy,
  Globe,
  LayoutGrid,
  Newspaper,
  Palette,
  Plus,
  Printer,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import type {
  BotStatus,
  Group,
  LayoutId,
  NewsletterIssue,
  NewsletterLanguage,
  ThemeId,
} from '../shared/types';
import { THEMES } from './themes';
import { NewsletterView } from './components/NewsletterView';
import { ImportModal } from './components/ImportModal';

function formatShareText(group: Group, issue: NewsletterIssue): string {
  const { content } = issue;
  const funniest = content.funniestMessages
    .slice(0, 2)
    .map((m) => `• "${m.quote}" — ${m.sender}`)
    .join('\n');
  const quotes = content.outOfPocketQuotes
    .slice(0, 2)
    .map((q) => `• "${q.quote}" — ${q.sender}`)
    .join('\n');

  return [
    `📰 *THE GROUP GAZETTE — ${group.name}* (Issue #${issue.issue_number})`,
    `*${content.headline}*`,
    `_${content.subheadline}_`,
    '',
    `😂 *Funniest Moments:*`,
    funniest,
    '',
    `💬 *Out-of-Pocket Quotes:*`,
    quotes,
    '',
    `📊 ${content.stats.totalMessages} messages | Peak hour: ${content.stats.peakHour}`,
  ].join('\n');
}

export function App() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<number | null>(null);
  const [issues, setIssues] = useState<NewsletterIssue[]>([]);
  const [selectedIssueId, setSelectedIssueId] = useState<number | null>(null);
  const [botStatus, setBotStatus] = useState<BotStatus>({
    geminiConfigured: false,
    telegramActive: false,
    discordActive: false,
  });
  const [themeId, setThemeId] = useState<ThemeId>(() => {
    const saved = localStorage.getItem('gazette_theme') as ThemeId | null;
    return saved && saved in THEMES ? saved : 'broadsheet';
  });
  const [layoutId, setLayoutId] = useState<LayoutId>('auto');
  const [language, setLanguage] = useState<NewsletterLanguage>('auto');
  const [days, setDays] = useState<number>(7);
  const [question, setQuestion] = useState('');
  const [asking, setAsking] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const theme = THEMES[themeId];

  useEffect(() => {
    localStorage.setItem('gazette_theme', themeId);
  }, [themeId]);

  async function loadInitial() {
    const [groupsRes, statusRes] = await Promise.all([
      fetch('/api/groups'),
      fetch('/api/status'),
    ]);
    const groupsData = (await groupsRes.json()) as Group[];
    const statusData = (await statusRes.json()) as BotStatus;
    setGroups(groupsData);
    setBotStatus(statusData);
    if (groupsData.length > 0 && !selectedGroupId) {
      setSelectedGroupId(groupsData[0].id);
    }
  }

  async function loadIssues(groupId: number) {
    const res = await fetch(`/api/groups/${groupId}/newsletters`);
    const data = (await res.json()) as NewsletterIssue[];
    setIssues(data);
    setSelectedIssueId(data[0]?.id ?? null);
  }

  useEffect(() => {
    loadInitial().catch(() => setError('Failed to connect to backend server.'));
  }, []);

  useEffect(() => {
    if (selectedGroupId !== null) {
      setAnswer(null);
      loadIssues(selectedGroupId).catch(() => setError('Failed to load newsletters.'));
    }
  }, [selectedGroupId]);

  const activeGroup = groups.find((g) => g.id === selectedGroupId) ?? null;
  const activeIssue = issues.find((i) => i.id === selectedIssueId) ?? issues[0] ?? null;

  async function handleGenerateIssue() {
    if (!activeGroup) return;
    setGenerating(true);
    setError(null);
    try {
      const res = await fetch(`/api/groups/${activeGroup.id}/newsletters`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ days, language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Generation failed');
      const newIssue = data as NewsletterIssue;
      setIssues((prev) => [newIssue, ...prev]);
      setSelectedIssueId(newIssue.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate issue');
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopyShare() {
    if (!activeGroup || !activeIssue) return;
    await navigator.clipboard.writeText(formatShareText(activeGroup, activeIssue));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleAskChat(e: FormEvent) {
    e.preventDefault();
    if (!activeGroup || !question.trim()) return;
    setAsking(true);
    setError(null);
    try {
      const res = await fetch(`/api/groups/${activeGroup.id}/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to query chat');
      setAnswer(data.answer);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to query chat');
    } finally {
      setAsking(false);
    }
  }

  const controlClass = theme.isDark
    ? 'border border-zinc-700 bg-zinc-900 text-zinc-100 focus:border-zinc-400 focus:outline-none'
    : 'border border-zinc-400 bg-white text-zinc-900 focus:border-zinc-900 focus:outline-none';

  return (
    <div className={`min-h-screen pb-16 transition-colors duration-200 ${theme.pageBg}`}>
      {/* Top Toolbar */}
      <nav className={`no-print sticky top-0 z-30 border-b backdrop-blur-xs ${theme.navBg}`}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className={`flex h-9 w-9 items-center justify-center ${theme.accentBg}`}>
              <Newspaper className="h-5 w-5" />
            </div>
            <div>
              <div className="font-masthead text-lg font-bold leading-none">
                The Group Gazette
              </div>
              <div className={`mt-0.5 flex items-center gap-2 text-[11px] font-mono-meta ${theme.mutedText}`}>
                <span>{botStatus.geminiConfigured ? 'Gemini AI Ready' : 'Preview Mode'}</span>
                {botStatus.telegramActive && <span>• TG Live</span>}
                {botStatus.discordActive && <span>• Discord Live</span>}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Selector */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${controlClass}`}>
              <Palette className="h-3.5 w-3.5 shrink-0" />
              <select
                value={themeId}
                onChange={(e) => setThemeId(e.target.value as ThemeId)}
                aria-label="Theme"
                className="bg-transparent font-medium focus:outline-none"
              >
                {Object.values(THEMES).map((t) => (
                  <option key={t.id} value={t.id} className="text-zinc-900">
                    {t.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Layout Selector */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${controlClass}`}>
              <LayoutGrid className="h-3.5 w-3.5 shrink-0" />
              <select
                value={layoutId}
                onChange={(e) => setLayoutId(e.target.value as LayoutId)}
                aria-label="Layout"
                className="bg-transparent font-medium focus:outline-none"
              >
                <option value="auto" className="text-zinc-900">Auto (Varies by Issue)</option>
                <option value="masonry" className="text-zinc-900">Broadsheet Masonry</option>
                <option value="spread" className="text-zinc-900">Editorial Spread</option>
                <option value="zine" className="text-zinc-900">Zine Poster</option>
                <option value="tabloid" className="text-zinc-900">Tabloid Digest</option>
              </select>
            </div>

            {/* Language Selector (English / Hinglish / Hindi / Bengali) */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${controlClass}`}>
              <Globe className="h-3.5 w-3.5 shrink-0" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as NewsletterLanguage)}
                aria-label="Newsletter Language"
                className="bg-transparent font-medium focus:outline-none"
              >
                <option value="auto" className="text-zinc-900">Auto (EN/HI/BN)</option>
                <option value="english" className="text-zinc-900">English</option>
                <option value="hinglish" className="text-zinc-900">Hinglish</option>
                <option value="hindi" className="text-zinc-900">Hindi (हिन्दी)</option>
                <option value="bengali" className="text-zinc-900">Bengali (বাংলা)</option>
              </select>
            </div>

            {/* Group Selector */}
            {groups.length > 0 && (
              <select
                value={selectedGroupId ?? ''}
                onChange={(e) => setSelectedGroupId(Number(e.target.value))}
                className={`px-2.5 py-1.5 text-xs font-medium ${controlClass}`}
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id} className="text-zinc-900">
                    {g.name} ({g.message_count ?? 0})
                  </option>
                ))}
              </select>
            )}

            {/* Issue Selector */}
            {issues.length > 1 && (
              <select
                value={selectedIssueId ?? ''}
                onChange={(e) => setSelectedIssueId(Number(e.target.value))}
                className={`px-2.5 py-1.5 text-xs ${controlClass}`}
              >
                {issues.map((iss) => (
                  <option key={iss.id} value={iss.id} className="text-zinc-900">
                    Issue #{iss.issue_number}
                  </option>
                ))}
              </select>
            )}

            {/* Time-Range Selector */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${controlClass}`}>
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                aria-label="Time Range"
                className="bg-transparent font-medium focus:outline-none"
              >
                <option value={1} className="text-zinc-900">Last 24h</option>
                <option value={7} className="text-zinc-900">Last 7 Days</option>
                <option value={30} className="text-zinc-900">Last 30 Days</option>
                <option value={0} className="text-zinc-900">All Time</option>
              </select>
            </div>

            <button
              onClick={() => setImportOpen(true)}
              className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium ${controlClass}`}
            >
              <Plus className="h-3.5 w-3.5" />
              Connect / Import
            </button>

            {activeGroup && (
              <button
                onClick={handleGenerateIssue}
                disabled={generating}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold ${theme.accentBg} hover:opacity-90 disabled:opacity-50`}
              >
                {generating ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {generating ? 'Printing...' : 'Generate Issue'}
              </button>
            )}

            {activeIssue && (
              <>
                <button
                  onClick={handleCopyShare}
                  title="Copy summary for group chat"
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs ${controlClass}`}
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
                  <span className="hidden sm:inline">{copied ? 'Copied!' : 'Copy'}</span>
                </button>
                <button
                  onClick={() => window.print()}
                  title="Print or Save as PDF"
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs ${controlClass}`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">PDF</span>
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 pt-6 sm:px-6">
        {!botStatus.geminiConfigured && (
          <div className="no-print mx-auto mb-5 max-w-6xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <strong>Preview Mode:</strong> Add <code>GEMINI_API_KEY</code> to a <code>.env</code> file to generate AI-written headlines, drama verdicts, and superlatives with Gemini.
          </div>
        )}

        {error && (
          <div className="no-print mx-auto mb-5 max-w-6xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-900">
            {error}
          </div>
        )}

        {/* Ask the Chat Archive Bar */}
        {activeGroup && (
          <div className={`no-print mx-auto mb-5 max-w-6xl border ${theme.border} ${theme.paperBg} p-3`}>
            <form onSubmit={handleAskChat} className="flex flex-wrap items-center gap-2">
              <div className="flex min-w-[220px] flex-1 items-center gap-2">
                <Search className={`h-4 w-4 shrink-0 ${theme.mutedText}`} />
                <input
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder={`Ask ${activeGroup.name}'s chat archive (e.g. "Who was late?" or "Kya plan bana?")`}
                  className={`w-full bg-transparent text-xs focus:outline-none ${theme.text}`}
                />
              </div>
              <button
                type="submit"
                disabled={asking || !question.trim()}
                className={`px-3 py-1.5 text-xs font-bold ${theme.accentBg} disabled:opacity-50`}
              >
                {asking ? 'Searching...' : 'Ask Chat'}
              </button>
            </form>
            {answer && (
              <div className={`mt-2.5 border-t ${theme.border} pt-2.5 text-xs leading-relaxed whitespace-pre-line`}>
                {answer}
              </div>
            )}
          </div>
        )}

        {activeGroup && activeIssue ? (
          <NewsletterView
            group={activeGroup}
            issue={activeIssue}
            theme={theme}
            layoutOverride={layoutId}
          />
        ) : (
          <div className={`mx-auto mt-12 max-w-lg border ${theme.border} ${theme.paperBg} p-8 text-center`}>
            <Newspaper className={`mx-auto h-10 w-10 ${theme.mutedText}`} />
            <h2 className="font-masthead mt-3 text-2xl font-bold">No Issues Printed Yet</h2>
            <p className={`mt-2 text-sm ${theme.mutedText}`}>
              Upload a WhatsApp <code>.txt</code> chat export or connect a Telegram/Discord bot to print your first edition.
            </p>
            {/* Time-Range Selector */}
            <div className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs ${controlClass}`}>
              <Calendar className="h-3.5 w-3.5 shrink-0" />
              <select
                value={days}
                onChange={(e) => setDays(Number(e.target.value))}
                aria-label="Time Range"
                className="bg-transparent font-medium focus:outline-none"
              >
                <option value={1} className="text-zinc-900">Last 24h</option>
                <option value={7} className="text-zinc-900">Last 7 Days</option>
                <option value={30} className="text-zinc-900">Last 30 Days</option>
                <option value={0} className="text-zinc-900">All Time</option>
              </select>
            </div>

            <button
              onClick={() => setImportOpen(true)}
              className={`mt-5 px-4 py-2 text-sm font-medium ${theme.accentBg}`}
            >
              Connect a Group Chat
            </button>
          </div>
        )}
      </main>

      <ImportModal
        isOpen={importOpen}
        onClose={() => setImportOpen(false)}
        botStatus={botStatus}
        defaultLanguage={language}
        onImported={(newGroup, newIssue) => {
          setGroups((prev) => {
            const exists = prev.some((g) => g.id === newGroup.id);
            return exists ? prev.map((g) => (g.id === newGroup.id ? newGroup : g)) : [newGroup, ...prev];
          });
          setSelectedGroupId(newGroup.id);
          setIssues((prev) => [newIssue, ...prev]);
          setSelectedIssueId(newIssue.id);
        }}
      />
    </div>
  );
}
export default App;
