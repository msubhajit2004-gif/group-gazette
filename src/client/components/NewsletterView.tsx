import { Award, Clock, CloudLightning, Disc3, Flame, Laugh, Megaphone, MessageSquareQuote, Moon, Sun, TrendingUp, UserX } from 'lucide-react';
import type { Group, LayoutId, NewsletterIssue } from '../../shared/types';
import type { ThemeConfig } from '../themes';

interface NewsletterViewProps {
  group: Group;
  issue: NewsletterIssue;
  theme: ThemeConfig;
  layoutOverride?: LayoutId;
}

const CONCRETE_LAYOUTS: Array<Exclude<LayoutId, 'auto'>> = [
  'masonry',
  'spread',
  'zine',
  'tabloid',
];

function formatDateRange(startIso: string, endIso: string): string {
  const opts: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' };
  const s = new Date(startIso).toLocaleDateString(undefined, opts);
  const e = new Date(endIso).toLocaleDateString(undefined, opts);
  return s === e ? s : `${s} – ${e}`;
}

export function NewsletterView({
  group,
  issue,
  theme,
  layoutOverride = 'auto',
}: NewsletterViewProps) {
  const activeLayout: Exclude<LayoutId, 'auto'> =
    layoutOverride === 'auto'
      ? CONCRETE_LAYOUTS[(Math.max(1, issue.issue_number) - 1) % CONCRETE_LAYOUTS.length]
      : layoutOverride;

  const { content } = issue;
  const { stats } = content;
  const topSender = stats.topSenders[0];
  const chaosScore = stats.chaosScore ?? 84;
  const peakDay =
    stats.peakDay ??
    new Date(issue.week_end).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  const topQuote = content.funniestMessages[0] ?? {
    sender: topSender?.sender ?? 'The Group',
    quote: content.editorsNote,
    context: 'Highlight of the week',
  };
  const dateRange = formatDateRange(issue.week_start, issue.week_end);

  // Shared compact card blocks (content-hugging, zero blank space)
  const renderStatsStrip = () => (
    <div className={`grid grid-cols-2 gap-2 border ${theme.border} ${theme.boxBg} p-3 text-center font-mono-meta sm:grid-cols-4`}>
      <div>
        <div className="font-masthead text-2xl font-black">{chaosScore}</div>
        <div className={`text-[10px] uppercase ${theme.mutedText}`}>Chaos Index</div>
      </div>
      <div>
        <div className="font-masthead text-2xl font-black">{stats.totalMessages}</div>
        <div className={`text-[10px] uppercase ${theme.mutedText}`}>Messages</div>
      </div>
      <div>
        <div className="font-masthead text-2xl font-black">{stats.activeMembers}</div>
        <div className={`text-[10px] uppercase ${theme.mutedText}`}>Members</div>
      </div>
      <div>
        <div className="font-masthead text-xl font-black leading-8">{stats.peakHour}</div>
        <div className={`text-[10px] uppercase ${theme.mutedText}`}>Peak Hour</div>
      </div>
    </div>
  );

  const renderLeaderboard = () => (
    <div className={`break-inside-avoid border ${theme.strongBorder} ${theme.boxBg} p-4`}>
      <div className={`mb-2.5 flex items-center gap-1.5 border-b ${theme.border} pb-1.5`}>
        <TrendingUp className={`h-4 w-4 ${theme.accentText}`} />
        <span className="text-xs font-bold uppercase tracking-widest font-mono-meta">
          Top Chatterboxes
        </span>
      </div>
      <div className="space-y-1.5">
        {stats.topSenders.map((s, idx) => (
          <div key={idx} className="flex items-center justify-between text-xs">
            <span className="font-semibold">
              <span className={`mr-1.5 font-mono-meta ${theme.accentText}`}>{idx + 1}.</span>
              {s.sender}
            </span>
            <span className={`font-mono-meta ${theme.mutedText}`}>{s.count} msgs</span>
          </div>
        ))}
      </div>
    </div>
  );

  const renderSuperlatives = () => (
    <div className={`break-inside-avoid border ${theme.strongBorder} ${theme.boxBg} p-4`}>
      <div className={`mb-2.5 flex items-center gap-1.5 border-b ${theme.border} pb-1.5`}>
        <Award className={`h-4 w-4 ${theme.accentText}`} />
        <span className="text-xs font-bold uppercase tracking-widest font-mono-meta">
          Weekly Awards
        </span>
      </div>
      <div className="space-y-2.5">
        {content.superlatives.map((sup, idx) => (
          <div key={idx} className="text-xs">
            <div className={`text-[10px] font-bold uppercase tracking-wider font-mono-meta ${theme.accentText}`}>
              {sup.award}
            </div>
            <div className="font-serif-editorial text-sm font-bold">{sup.winner}</div>
            <div className={`text-[11px] leading-snug ${theme.mutedText}`}>{sup.reason}</div>
          </div>
        ))}
      </div>
    </div>
  );

  const renderOutOfPocket = () => (
    <div className={`break-inside-avoid border ${theme.border} ${theme.paperBg} p-4`}>
      <div className={`mb-2.5 flex items-center gap-1.5 border-b ${theme.strongBorder} pb-1.5`}>
        <MessageSquareQuote className={`h-4 w-4 ${theme.accentText}`} />
        <span className="text-xs font-bold uppercase tracking-widest font-mono-meta">
          Out-of-Pocket Quotes
        </span>
      </div>
      <ul className={`divide-y ${theme.border}`}>
        {content.outOfPocketQuotes.map((q, idx) => (
          <li key={idx} className="py-2 first:pt-0 last:pb-0">
            <p className="font-serif-editorial text-sm italic leading-snug">“{q.quote}”</p>
            <p className={`mt-1 text-right text-[10px] font-bold uppercase font-mono-meta ${theme.mutedText}`}>
              — {q.sender}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );

  const renderFunniestCards = () =>
    content.funniestMessages.map((item, idx) => (
      <div
        key={`funny-${idx}`}
        className={`break-inside-avoid border-l-4 ${theme.strongBorder} ${theme.boxBg} p-3.5`}
      >
        <div className={`mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono-meta ${theme.accentText}`}>
          <Laugh className="h-3 w-3" />
          Funniest Moment #{idx + 1}
        </div>
        <blockquote className="font-serif-editorial text-base font-medium leading-snug">
          “{item.quote}”
        </blockquote>
        <div className={`mt-1.5 text-[11px] ${theme.mutedText}`}>
          <span className={`font-semibold ${theme.text}`}>— {item.sender}</span>
          {item.context ? ` • ${item.context}` : ''}
        </div>
      </div>
    ));

  const renderArgumentCards = () =>
    content.biggestArguments.map((arg, idx) => (
      <div
        key={`arg-${idx}`}
        className={`break-inside-avoid border ${theme.border} ${theme.boxBg} p-3.5`}
      >
        <div className={`mb-1 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider font-mono-meta ${theme.accentText}`}>
          <Flame className="h-3 w-3" />
          Biggest Debate
        </div>
        <h4 className="font-serif-editorial text-base font-bold leading-snug">{arg.title}</h4>
        <div className="my-1.5 flex flex-wrap gap-1">
          {arg.participants.map((p, i) => (
            <span
              key={i}
              className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${theme.badgeBg} ${theme.badgeText}`}
            >
              {p}
            </span>
          ))}
        </div>
        <p className={`text-xs leading-relaxed ${theme.mutedText}`}>{arg.summary}</p>
        <p className={`mt-2 border-t ${theme.border} pt-1.5 text-[11px]`}>
          <span className={`font-bold uppercase font-mono-meta ${theme.accentText}`}>Verdict: </span>
          {arg.verdict}
        </p>
      </div>
    ));

  const renderVinylQuote = () => (
    <div className={`break-inside-avoid flex items-center gap-4 border ${theme.strongBorder} ${theme.boxBg} p-4`}>
      <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-zinc-950 text-white ring-2 ring-zinc-700">
        <Disc3 className="h-16 w-16 text-zinc-800" />
        <div className={`absolute flex h-9 w-9 items-center justify-center rounded-full text-center text-[8px] font-bold uppercase leading-tight ${theme.accentBg}`}>
          {topQuote.sender.slice(0, 7)}
        </div>
      </div>
      <div className="min-w-0">
        <div className={`text-[10px] font-bold uppercase tracking-widest font-mono-meta ${theme.accentText}`}>
          Quote of the Week
        </div>
        <blockquote className="font-masthead mt-0.5 text-sm font-bold leading-snug">
          “{topQuote.quote}”
        </blockquote>
        <div className={`mt-1 text-[11px] font-mono-meta ${theme.mutedText}`}>— {topQuote.sender}</div>
      </div>
    </div>
  );

  const renderExtras = () => (
    <>
      {content.lurkerAlert && (
        <div className={`break-inside-avoid border-2 border-dashed ${theme.strongBorder} ${theme.boxBg} p-4`}>
          <div className={`mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-widest font-mono-meta ${theme.accentText}`}>
            <UserX className="h-3.5 w-3.5" />
            Missing Persons / Lurker Alert
          </div>
          <p className="font-serif-editorial text-sm leading-snug">{content.lurkerAlert}</p>
        </div>
      )}
      {content.fakeAds?.map((ad, idx) => (
        <div
          key={`ad-${idx}`}
          className={`break-inside-avoid border ${theme.strongBorder} ${theme.paperBg} p-3.5 text-center`}
        >
          <div className={`mb-1 flex items-center justify-center gap-1 text-[9px] font-bold uppercase tracking-[0.2em] font-mono-meta ${theme.mutedText}`}>
            <Megaphone className="h-3 w-3" />
            Classified Ad
          </div>
          <div className="font-masthead text-sm font-black uppercase">{ad.headline}</div>
          <p className={`mt-1 text-xs italic ${theme.mutedText}`}>{ad.body}</p>
        </div>
      ))}
    </>
  );

  const renderWrappedAnalytics = () => {
    const hasActivity = stats.hourlyActivity && stats.hourlyActivity.some((v) => v > 0);
    const hasEmojis = stats.topEmojis && stats.topEmojis.length > 0;
    const hasWords = stats.topWords && stats.topWords.length > 0;
    if (!hasActivity && !hasEmojis && !hasWords && !stats.nightOwl && !stats.earlyBird) {
      return null;
    }

    const maxHour = Math.max(1, ...(stats.hourlyActivity ?? [1]));

    return (
      <div className={`break-inside-avoid border ${theme.strongBorder} ${theme.boxBg} p-4 space-y-3.5`}>
        <div className={`flex items-center gap-1.5 border-b ${theme.border} pb-1.5`}>
          <Clock className={`h-4 w-4 ${theme.accentText}`} />
          <span className="text-xs font-bold uppercase tracking-widest font-mono-meta">
            Chat Wrapped Analytics
          </span>
        </div>

        {hasActivity && stats.hourlyActivity && (
          <div>
            <div className={`mb-1 flex justify-between text-[10px] uppercase font-mono-meta ${theme.mutedText}`}>
              <span>24-Hour Pulse (12AM → 11PM)</span>
              <span>Peak: {stats.peakHour}</span>
            </div>
            <div className="flex h-12 items-end gap-0.5">
              {stats.hourlyActivity.map((val, hr) => (
                <div
                  key={hr}
                  title={`${hr}:00 — ${val} msgs`}
                  className={`flex-1 rounded-t-xs ${val > 0 ? theme.accentBg : 'bg-zinc-400/20'}`}
                  style={{ height: `${Math.max(8, Math.round((val / maxHour) * 100))}%` }}
                />
              ))}
            </div>
          </div>
        )}

        {stats.dailyActivity && stats.dailyActivity.length > 0 && (
          <div>
            <div className={`mb-1 flex justify-between text-[10px] uppercase font-mono-meta ${theme.mutedText}`}>
              <span>Active Days Heatmap</span>
              {stats.longestStreakDays ? <span>Streak: {stats.longestStreakDays}d</span> : null}
            </div>
            <div className="flex gap-1">
              {stats.dailyActivity.map((day, idx) => {
                const maxD = Math.max(1, ...stats.dailyActivity!.map((d) => d.count));
                const intensity = day.count / maxD;
                return (
                  <div
                    key={idx}
                    title={`${day.date}: ${day.count} msgs`}
                    className={`h-4 flex-1 rounded-xs border ${theme.border} ${
                      intensity > 0.65
                        ? theme.accentBg
                        : intensity > 0.25
                          ? 'bg-emerald-500/50'
                          : 'bg-emerald-500/20'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        )}

        {hasEmojis && stats.topEmojis && (
          <div>
            <div className={`mb-1.5 text-[10px] font-bold uppercase tracking-wider font-mono-meta ${theme.mutedText}`}>
              Top Emojis
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.topEmojis.map((e, i) => (
                <span
                  key={i}
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${theme.badgeBg} ${theme.badgeText}`}
                >
                  <span>{e.emoji}</span>
                  <span className="font-mono-meta text-[10px]">×{e.count}</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {hasWords && stats.topWords && (
          <div>
            <div className={`mb-1.5 text-[10px] font-bold uppercase tracking-wider font-mono-meta ${theme.mutedText}`}>
              Most-Used Catchphrases
            </div>
            <div className="flex flex-wrap gap-1.5">
              {stats.topWords.map((w, i) => (
                <span
                  key={i}
                  className={`border ${theme.border} px-2 py-0.5 text-[11px] font-mono-meta`}
                >
                  #{w.word} <span className={theme.mutedText}>({w.count})</span>
                </span>
              ))}
            </div>
          </div>
        )}

        {(stats.nightOwl || stats.earlyBird) && (
          <div className={`grid grid-cols-2 gap-2 border-t ${theme.border} pt-2.5 text-[11px]`}>
            {stats.nightOwl && (
              <div className="flex items-center gap-1.5">
                <Moon className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
                <div>
                  <div className={`text-[9px] uppercase font-mono-meta ${theme.mutedText}`}>Night Owl</div>
                  <div className="font-bold">{stats.nightOwl.sender} ({stats.nightOwl.count})</div>
                </div>
              </div>
            )}
            {stats.earlyBird && (
              <div className="flex items-center gap-1.5">
                <Sun className={`h-3.5 w-3.5 shrink-0 ${theme.accentText}`} />
                <div>
                  <div className={`text-[9px] uppercase font-mono-meta ${theme.mutedText}`}>Early Bird</div>
                  <div className="font-bold">{stats.earlyBird.sender} ({stats.earlyBird.count})</div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <article
      className={`print-paper mx-auto max-w-6xl border-2 ${theme.strongBorder} ${theme.paperBg} ${theme.text} p-5 shadow-md sm:p-8`}
    >
      {/* Masthead */}
      <header className={`border-b-2 ${theme.strongBorder} pb-4 text-center`}>
        <div className={`mb-1 flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-widest font-mono-meta ${theme.mutedText}`}>
          <span>VOL. {issue.issue_number} • {group.name}</span>
          <span>{dateRange}</span>
          <span className={`rounded px-2 py-0.5 text-[10px] ${theme.badgeBg} ${theme.badgeText}`}>
            {activeLayout.toUpperCase()} • {content.generatedWith === 'gemini' ? 'GEMINI AI' : 'PREVIEW'}
          </span>
        </div>
        <h1 className="font-masthead text-4xl font-black tracking-tight sm:text-6xl">
          The Group Gazette
        </h1>
        {content.vibeForecast && (
          <div className={`mx-auto mt-2 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${theme.boxBg} ${theme.mutedText}`}>
            <CloudLightning className={`h-3.5 w-3.5 ${theme.accentText}`} />
            <span>
              <strong className={theme.text}>Vibe Forecast:</strong> {content.vibeForecast}
            </span>
          </div>
        )}
      </header>

      {/* LAYOUT 1: BROADSHEET MASONRY (3-col tight flow, zero blank gaps) */}
      {activeLayout === 'masonry' && (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-8">
              <div className={`mb-1.5 inline-block px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest font-mono-meta ${theme.accentBg}`}>
                Front Page Dispatch
              </div>
              <h2 className="font-masthead text-3xl font-black leading-tight sm:text-4xl">
                {content.headline}
              </h2>
              <p className={`font-serif-editorial mt-1.5 text-base italic ${theme.mutedText}`}>
                {content.subheadline}
              </p>
              <p className={`mt-2.5 text-sm leading-relaxed ${theme.mutedText}`}>
                {content.editorsNote}
              </p>
            </div>
            <div className="flex flex-col justify-between gap-3 lg:col-span-4">
              {renderStatsStrip()}
              {renderVinylQuote()}
            </div>
          </div>

          <div className="columns-1 gap-4 space-y-4 md:columns-2 lg:columns-3">
            {renderFunniestCards()}
            {renderWrappedAnalytics()}
            {renderExtras()}
            {renderArgumentCards()}
            {renderOutOfPocket()}
            {renderSuperlatives()}
            {renderLeaderboard()}
          </div>
        </div>
      )}

      {/* LAYOUT 2: EDITORIAL SPREAD (Asymmetric feature + 2-col masonry) */}
      {activeLayout === 'spread' && (
        <div className="mt-5 space-y-5">
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className={`border ${theme.strongBorder} ${theme.boxBg} p-5 lg:col-span-7`}>
              <div className={`text-[10px] font-bold uppercase tracking-widest font-mono-meta ${theme.accentText}`}>
                Editorial Feature • {peakDay}
              </div>
              <h2 className="font-masthead mt-1 text-3xl font-black leading-tight sm:text-4xl">
                {content.headline}
              </h2>
              <p className={`font-serif-editorial mt-2 text-base italic ${theme.mutedText}`}>
                {content.subheadline}
              </p>
              <p className={`mt-3 border-t ${theme.border} pt-3 text-sm leading-relaxed`}>
                {content.editorsNote}
              </p>
            </div>
            <div className="flex flex-col gap-3 lg:col-span-5">
              {renderStatsStrip()}
              {renderLeaderboard()}
            </div>
          </div>

          <div className="columns-1 gap-4 space-y-4 md:columns-2">
            {renderArgumentCards()}
            {renderWrappedAnalytics()}
            {renderExtras()}
            {renderFunniestCards()}
            {renderSuperlatives()}
            {renderOutOfPocket()}
            {renderVinylQuote()}
          </div>
        </div>
      )}

      {/* LAYOUT 3: ZINE POSTER (Bold poster header + compact 3-col cards) */}
      {activeLayout === 'zine' && (
        <div className="mt-5 space-y-5">
          <div className={`border-2 ${theme.strongBorder} ${theme.accentBg} p-6 text-center`}>
            <div className="text-xs font-bold uppercase tracking-[0.25em] font-mono-meta opacity-85">
              ISSUE #{issue.issue_number} • CHAOS SCORE {chaosScore}/100
            </div>
            <h2 className="font-masthead mt-2 text-3xl font-black leading-tight sm:text-5xl">
              {content.headline}
            </h2>
            <p className="font-serif-editorial mx-auto mt-2 max-w-2xl text-base italic opacity-90">
              {content.subheadline}
            </p>
          </div>

          {renderStatsStrip()}

          <div className="columns-1 gap-4 space-y-4 md:columns-2 lg:columns-3">
            {renderVinylQuote()}
            {renderFunniestCards()}
            {renderWrappedAnalytics()}
            {renderExtras()}
            {renderSuperlatives()}
            {renderArgumentCards()}
            {renderOutOfPocket()}
            {renderLeaderboard()}
          </div>
        </div>
      )}

      {/* LAYOUT 4: TABLOID DIGEST (Quote wall + split dispatch + podium) */}
      {activeLayout === 'tabloid' && (
        <div className="mt-5 space-y-5">
          {renderStatsStrip()}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className={`border-l-4 ${theme.strongBorder} ${theme.boxBg} p-5 lg:col-span-7`}>
              <span className={`px-2 py-0.5 text-[10px] font-bold uppercase font-mono-meta ${theme.accentBg}`}>
                Breaking News
              </span>
              <h2 className="font-masthead mt-2 text-3xl font-black leading-tight">
                {content.headline}
              </h2>
              <p className={`font-serif-editorial mt-1.5 text-sm italic ${theme.mutedText}`}>
                {content.subheadline}
              </p>
              <p className="mt-3 text-sm leading-relaxed">{content.editorsNote}</p>
            </div>
            <div className="lg:col-span-5">{renderOutOfPocket()}</div>
          </div>

          <div className="columns-1 gap-4 space-y-4 md:columns-2">
            {renderFunniestCards()}
            {renderWrappedAnalytics()}
            {renderExtras()}
            {renderArgumentCards()}
            {renderSuperlatives()}
            {renderLeaderboard()}
            {renderVinylQuote()}
          </div>
        </div>
      )}
    </article>
  );
}
