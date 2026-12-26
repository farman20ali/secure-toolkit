import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import { computeTextStats, generateLoremIpsum, obfuscateString, redactSensitivePii } from './text-inspector.logic'

const EMOJI_BANK = [
  { char: '🛡️', name: 'shield security protect' },
  { char: '🔐', name: 'locked key crypto' },
  { char: '🔑', name: 'key password auth' },
  { char: '🗝️', name: 'old key rsa ssh' },
  { char: '🔒', name: 'lock tls ssl' },
  { char: '🔓', name: 'unlock open' },
  { char: '⚠️', name: 'warning alert danger' },
  { char: '🚨', name: 'siren alert incident' },
  { char: '✅', name: 'check verified pass' },
  { char: '❌', name: 'cross fail error' },
  { char: '🛑', name: 'stop block firewall' },
  { char: '🔍', name: 'search inspect audit' },
  { char: '🌐', name: 'web network globe' },
  { char: '📡', name: 'antenna signal dns' },
  { char: '📧', name: 'email mail smtp' },
  { char: '📱', name: 'mobile qr device' },
  { char: '🖥️', name: 'desktop computer tauri' },
  { char: '💻', name: 'laptop dev code' },
  { char: '⚡', name: 'fast performance zap' },
  { char: '📦', name: 'package file archive' },
  { char: '🧪', name: 'test lab experiment' },
  { char: '🐛', name: 'bug issue debug' },
  { char: '🚀', name: 'launch deploy rocket' },
  { char: '📄', name: 'document file pdf' },
  { char: '⏱️', name: 'timer clock totp' },
  { char: '🔥', name: 'hot popular fire' },
  { char: '🐳', name: 'docker whale container' },
  { char: '🌿', name: 'git branch leaf' },
  { char: '🧹', name: 'clean format sanitize' },
  { char: '⚖️', name: 'diff compare balance' },
  { char: '🧮', name: 'math abacus calc' },
  { char: '🎨', name: 'color palette wcag' },
  { char: '📊', name: 'chart metrics stats' },
  { char: '🗓️', name: 'cron calendar schedule' },
  { char: '🏦', name: 'iban bank finance' },
  { char: '📷', name: 'camera video snapshot' },
  { char: '🪪', name: 'passkey id badge' },
  { char: '🕵️', name: 'secret scanner detective' },
  { char: '🌱', name: 'seed bip39 ulid' },
  { char: '🔗', name: 'link url chain' },
  { char: '📝', name: 'memo text note' },
  { char: '🔢', name: 'numbers base roman' },
  { char: '🌡️', name: 'temperature unit' },
  { char: '✨', name: 'sparkles new magic' },
  { char: '👍', name: 'thumbs up approve' },
  { char: '🎉', name: 'celebrate success' },
  { char: '💡', name: 'idea tip' },
  { char: '📌', name: 'pin bookmark' },
  // Infrastructure, Code & Security
  { char: '⚙️', name: 'gear settings config options' },
  { char: '🧰', name: 'toolbox utilities repair' },
  { char: '🧬', name: 'dna entropy hash' },
  { char: '🪪', name: 'identity token jwt passkey' },
  { char: '🗄️', name: 'database storage cabinet sql' },
  { char: '☁️', name: 'cloud deploy infrastructure' },
  { char: '🌍', name: 'earth global region ip' },
  { char: '🧭', name: 'compass router navigation' },
  { char: '🧱', name: 'firewall brick wall block' },
  { char: '🪜', name: 'ladder privilege escalation' },
  { char: '👁️', name: 'eye watch monitor inspect' },
  { char: '📋', name: 'clipboard copy paste' },
  { char: '✂️', name: 'cut trim split' },
  { char: '📎', name: 'attach attachment paperclip' },
  { char: '📁', name: 'folder directory archive' },
  { char: '📂', name: 'open folder directory' },
  { char: '🗑️', name: 'trash delete remove' },
  { char: '🔔', name: 'bell notification alert' },
  { char: '🔕', name: 'mute silent no notification' },
  { char: '📣', name: 'announce broadcast megaphone' },
  { char: '💬', name: 'chat message comment' },
  { char: '🔖', name: 'bookmark tag label' },
  { char: '🏷️', name: 'tag label release' },
  // Status, Arrows & Navigation
  { char: '⬆️', name: 'arrow up upload' },
  { char: '⬇️', name: 'arrow down download' },
  { char: '⬅️', name: 'arrow left back' },
  { char: '➡️', name: 'arrow right next forward' },
  { char: '🔄', name: 'refresh reload sync' },
  { char: '🔁', name: 'repeat loop retry' },
  { char: '🔀', name: 'shuffle random mix' },
  { char: '➕', name: 'plus add create' },
  { char: '➖', name: 'minus remove subtract' },
  { char: '❓', name: 'question help unknown' },
  { char: '❗', name: 'exclamation important error' },
  { char: '💯', name: 'hundred score perfect' },
  { char: '⭐', name: 'star favorite bookmark' },
  { char: '🟢', name: 'green online healthy pass' },
  { char: '🟡', name: 'yellow warning degraded' },
  { char: '🔴', name: 'red offline error critical' },
  { char: '🔵', name: 'blue info circle' },
  // Hardware, People & Time
  { char: '⌨️', name: 'keyboard input keycode' },
  { char: '🖱️', name: 'mouse click pointer' },
  { char: '🖨️', name: 'printer print output' },
  { char: '💾', name: 'save disk floppy backup' },
  { char: '🔌', name: 'plug api socket connect' },
  { char: '🔋', name: 'battery power energy' },
  { char: '⏳', name: 'hourglass pending waiting' },
  { char: '⏰', name: 'alarm clock schedule' },
  { char: '📅', name: 'date calendar event' },
  { char: '👤', name: 'user account profile' },
  { char: '👥', name: 'users team group rbac' },
  { char: '🏢', name: 'enterprise organization company' },
  { char: '💳', name: 'credit card billing' },
  { char: '📈', name: 'chart up growth metrics' },
  { char: '📉', name: 'chart down drop' },
  { char: '🧾', name: 'receipt invoice audit log' },
]

const TEXT_INSPECTOR_TABS = ['stats-redact', 'lorem', 'emoji'] as const

export default function TextInspectorTool() {
  const [tab, setTab] = useTabParam(TEXT_INSPECTOR_TABS, 'stats-redact')

  // Stats & Redactor
  const [text, setText] = useState(
    'User alice.admin@corp.example logged in from 10.24.18.92 using card 4532-1122-3344-5566.',
  )
  const [keepStart, setKeepStart] = useState(2)
  const [keepEnd, setKeepEnd] = useState(2)

  // Lorem
  const [paragraphs, setParagraphs] = useState(3)
  const [wordsPerPara, setWordsPerPara] = useState(40)
  const [loremVersion, setLoremVersion] = useState(0)

  // Emoji
  const [emojiSearch, setEmojiSearch] = useState('')

  const stats = useMemo(() => computeTextStats(text), [text])
  const piiResult = useMemo(() => redactSensitivePii(text), [text])
  const fullMasked = useMemo(() => obfuscateString(text, keepStart, keepEnd), [text, keepStart, keepEnd])
  const lorem = useMemo(() => {
    void loremVersion
    return generateLoremIpsum(paragraphs, wordsPerPara)
  }, [paragraphs, wordsPerPara, loremVersion])

  const filteredEmojis = useMemo(() => {
    const q = emojiSearch.trim().toLowerCase()
    if (!q) return EMOJI_BANK
    return EMOJI_BANK.filter((e) => e.name.includes(q) || e.char.includes(q))
  }, [emojiSearch])

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>📝</span>
          <span>Text Statistics, PII Redactor &amp; Lorem Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Inspect text metrics &amp; Shannon entropy, auto-redact emails/IPs/cards/JWTs, generate Lorem Ipsum, and pick Unicode symbols.
        </p>
      </header>

      <div className="flex flex-wrap gap-3 border-b border-slate-200 dark:border-zinc-800 pb-3">
        {[
          { id: 'stats-redact', label: 'Statistics & PII Redactor' },
          { id: 'lorem', label: 'Lorem Ipsum Generator' },
          { id: 'emoji', label: 'Emoji & Symbol Picker' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as 'stats-redact' | 'lorem' | 'emoji')}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.id
                ? 'bg-emerald-600 text-white'
                : 'bg-slate-100 text-slate-700 dark:bg-zinc-900 dark:text-zinc-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'stats-redact' && (
        <div className="space-y-5">
          <textarea
            rows={5}
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-sm"
            placeholder="Paste logs, prose, or sensitive strings..."
          />

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Characters', value: stats.characters },
              { label: 'No Spaces', value: stats.charactersNoSpaces },
              { label: 'Words', value: stats.words },
              { label: 'Lines', value: stats.lines },
              { label: 'Sentences', value: stats.sentences },
              { label: 'UTF-8 Bytes', value: stats.bytesUtf8 },
              { label: 'Read Time', value: `${Math.max(1, Math.ceil(stats.readingTimeMinutes))} min` },
              { label: 'Entropy (bits/ch)', value: stats.shannonEntropyBitsPerChar.toFixed(2) },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-3.5"
              >
                <div className="text-[11px] font-semibold text-slate-500">{item.label}</div>
                <div className="mt-0.5 font-mono text-lg font-bold text-emerald-600 dark:text-emerald-400">
                  {item.value}
                </div>
              </div>
            ))}
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">
                  Smart PII Redacted ({piiResult.findingsCount} masked)
                </span>
                <CopyButton text={piiResult.redacted} />
              </div>
              <pre className="whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {piiResult.redacted || '—'}
              </pre>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase text-slate-500">Fixed-Edge Obfuscator</span>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label>Start:</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={keepStart}
                    onChange={(e) => setKeepStart(Number(e.target.value) || 0)}
                    className="w-12 rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono"
                  />
                  <label>End:</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    value={keepEnd}
                    onChange={(e) => setKeepEnd(Number(e.target.value) || 0)}
                    className="w-12 rounded border border-slate-300 dark:border-zinc-700 px-1.5 py-0.5 font-mono"
                  />
                  <CopyButton text={fullMasked} />
                </div>
              </div>
              <pre className="whitespace-pre-wrap break-all rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {fullMasked || '—'}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'lorem' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <label className="flex items-center gap-2 font-semibold">
                Paragraphs:
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={paragraphs}
                  onChange={(e) => setParagraphs(Number(e.target.value) || 1)}
                  className="w-16 rounded border border-slate-300 dark:border-zinc-700 px-2 py-1 font-mono"
                />
              </label>
              <label className="flex items-center gap-2 font-semibold">
                Words / paragraph:
                <input
                  type="number"
                  min={5}
                  max={200}
                  value={wordsPerPara}
                  onChange={(e) => setWordsPerPara(Number(e.target.value) || 20)}
                  className="w-20 rounded border border-slate-300 dark:border-zinc-700 px-2 py-1 font-mono"
                />
              </label>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setLoremVersion((v) => v + 1)}
                className="rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white"
              >
                Regenerate
              </button>
              <CopyButton text={lorem} />
            </div>
          </div>
          <textarea
            readOnly
            rows={10}
            value={lorem}
            className="w-full rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 text-sm leading-relaxed"
          />
        </div>
      )}

      {tab === 'emoji' && (
        <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
          <input
            type="text"
            value={emojiSearch}
            onChange={(e) => setEmojiSearch(e.target.value)}
            placeholder="Filter emojis (e.g. key, shield, network, bug)..."
            className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-4 py-2.5 text-sm"
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {filteredEmojis.map((e) => (
              <div
                key={e.char}
                className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 px-3 py-2.5"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xl">{e.char}</span>
                  <span className="text-[11px] text-slate-500 truncate">{e.name.split(' ')[0]}</span>
                </div>
                <CopyButton text={e.char} label="Copy" />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
