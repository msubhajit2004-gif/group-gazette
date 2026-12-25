import { useState, type FormEvent } from 'react';
import { Bot, FileText, Upload, X } from 'lucide-react';
import type { BotStatus, Group, NewsletterIssue, NewsletterLanguage } from '../../shared/types';

interface ImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  botStatus: BotStatus;
  defaultLanguage: NewsletterLanguage;
  onImported: (group: Group, issue: NewsletterIssue) => void;
}

export function ImportModal({
  isOpen,
  onClose,
  botStatus,
  defaultLanguage,
  onImported,
}: ImportModalProps) {
  const [tab, setTab] = useState<'whatsapp' | 'bots'>('whatsapp');
  const [groupName, setGroupName] = useState('');
  const [language, setLanguage] = useState<NewsletterLanguage>(defaultLanguage);
  const [file, setFile] = useState<File | null>(null);
  const [pastedText, setPastedText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleWhatsAppSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!file && !pastedText.trim()) {
      setError('Please select a WhatsApp .txt export file or paste chat lines.');
      return;
    }

    setLoading(true);
    try {
      const formData = new FormData();
      if (file) formData.append('file', file);
      if (pastedText.trim()) formData.append('text', pastedText);
      if (groupName.trim()) formData.append('groupName', groupName.trim());
      formData.append('language', language);

      const res = await fetch('/api/import/whatsapp', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Import failed');
      }
      onImported(data.group, data.issue);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs">
      <div className="w-full max-w-xl border-2 border-zinc-900 bg-white text-zinc-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-zinc-300 px-5 py-4">
          <h2 className="font-masthead text-xl font-bold">Connect a Group Chat</h2>
          <button
            onClick={onClose}
            className="rounded p-1 text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-zinc-300 bg-zinc-100 px-5 text-sm font-medium">
          <button
            type="button"
            onClick={() => setTab('whatsapp')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 ${
              tab === 'whatsapp'
                ? 'border-zinc-950 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <FileText className="h-4 w-4" />
            WhatsApp .txt Export
          </button>
          <button
            type="button"
            onClick={() => setTab('bots')}
            className={`flex items-center gap-2 border-b-2 px-4 py-3 ${
              tab === 'bots'
                ? 'border-zinc-950 text-zinc-950'
                : 'border-transparent text-zinc-500 hover:text-zinc-800'
            }`}
          >
            <Bot className="h-4 w-4" />
            Telegram &amp; Discord Bots
          </button>
        </div>

        <div className="p-5">
          {tab === 'whatsapp' ? (
            <form onSubmit={handleWhatsAppSubmit} className="space-y-4">
              <p className="text-xs text-zinc-600">
                Supports <strong>English, Hindi (हिन्दी / Hinglish), and Bengali (বাংলা / Banglish)</strong>! In WhatsApp, open any group → <strong>Export Chat (Without Media)</strong> → upload the <code className="rounded bg-zinc-200 px-1">.txt</code> file below.
              </p>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                    Group Name (optional)
                  </label>
                  <input
                    type="text"
                    value={groupName}
                    onChange={(e) => setGroupName(e.target.value)}
                    placeholder="e.g. Kolkata Adda"
                    className="w-full border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                    Newsletter Language
                  </label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as NewsletterLanguage)}
                    className="w-full border border-zinc-300 bg-white px-3 py-2 text-sm focus:border-zinc-900 focus:outline-none"
                  >
                    <option value="auto">Auto (EN / HI / BN mix)</option>
                    <option value="english">English</option>
                    <option value="hinglish">Hinglish (Hindi + EN)</option>
                    <option value="hindi">Hindi (हिन्दी)</option>
                    <option value="bengali">Bengali (বাংলা)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                  Upload .txt File
                </label>
                <label className="flex cursor-pointer items-center justify-center gap-2 border border-dashed border-zinc-400 bg-zinc-50 px-4 py-4 text-sm text-zinc-600 hover:border-zinc-800 hover:text-zinc-900">
                  <Upload className="h-4 w-4" />
                  <span>{file ? file.name : 'Choose WhatsApp _chat.txt file'}</span>
                  <input
                    type="file"
                    accept=".txt,text/plain"
                    className="hidden"
                    onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-700">
                  Or Paste Chat Lines Directly
                </label>
                <textarea
                  rows={4}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="[12/20/26, 9:15:00 PM] Rohan: Bhai aaj chai peene chale?&#10;[12/20/26, 9:16:12 PM] Ananya: হ্যাঁ চলো, 10 mins mein nikalti hoon"
                  className="w-full border border-zinc-300 bg-white p-2.5 text-xs font-mono-meta focus:border-zinc-900 focus:outline-none"
                />
              </div>

              {error && (
                <div className="border border-red-300 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="bg-zinc-950 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50"
                >
                  {loading ? 'Printing Issue...' : 'Import & Print Issue #1'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-sm text-zinc-700">
              <div className="border border-zinc-300 bg-zinc-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-950">Telegram Bot</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      botStatus.telegramActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {botStatus.telegramActive ? 'Connected' : 'Not configured'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-600">
                  1. Create a bot with <code>@BotFather</code> and disable Group Privacy (<code>/setprivacy</code> → Disable).
                  <br />
                  2. Add <code>TELEGRAM_BOT_TOKEN=...</code> to your <code>.env</code> file and restart the server.
                  <br />
                  3. Add the bot to your friend group and run <code>/newsletter</code> anytime!
                </p>
              </div>

              <div className="border border-zinc-300 bg-zinc-50 p-4">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-zinc-950">Discord Bot</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                      botStatus.discordActive
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-zinc-200 text-zinc-700'
                    }`}
                  >
                    {botStatus.discordActive ? 'Connected' : 'Not configured'}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-zinc-600">
                  1. Create an app in the Discord Developer Portal and enable <strong>Message Content Intent</strong>.
                  <br />
                  2. Add <code>DISCORD_BOT_TOKEN=...</code> to your <code>.env</code> file and restart.
                  <br />
                  3. Invite it to your server and type <code>!newsletter</code> in any channel!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
