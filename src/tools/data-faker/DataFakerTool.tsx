import { useMemo, useState } from 'react'
import { useTabParam } from '../../lib/useTabParam'
import { CopyButton } from '../../components/CopyButton'
import {
  formatDatasetOutput,
  generateFakeDataset,
  generateRandomHexColor,
  generateRandomHslColor,
  generateTestCardNumber,
  randomIntRange,
  renderFakerTemplate,
  type FakerFieldSpec,
  type FakerFieldType,
} from './data-faker.logic'

const FAKER_TABS = ['schema', 'template', 'quick-random'] as const

const ALL_FIELD_TYPES: { type: FakerFieldType; label: string }[] = [
  { type: 'uuid', label: 'UUID v4' },
  { type: 'fullName', label: 'Full Name' },
  { type: 'firstName', label: 'First Name' },
  { type: 'lastName', label: 'Last Name' },
  { type: 'email', label: 'Email' },
  { type: 'username', label: 'Username' },
  { type: 'phone', label: 'Phone (555 test)' },
  { type: 'company', label: 'Company' },
  { type: 'jobTitle', label: 'Job Title' },
  { type: 'city', label: 'City' },
  { type: 'country', label: 'Country' },
  { type: 'streetAddress', label: 'Street Address' },
  { type: 'ipv4', label: 'IPv4 (10.x)' },
  { type: 'ipv6', label: 'IPv6 (2001:db8)' },
  { type: 'macAddress', label: 'MAC Address' },
  { type: 'domain', label: 'Domain' },
  { type: 'url', label: 'API URL' },
  { type: 'hexColor', label: 'Hex Color' },
  { type: 'hslColor', label: 'HSL Color' },
  { type: 'randomInt', label: 'Random Int' },
  { type: 'randomFloat', label: 'Random Float' },
  { type: 'boolean', label: 'Boolean' },
  { type: 'isoDate', label: 'ISO-8601 Date' },
  { type: 'semver', label: 'SemVer' },
  { type: 'httpMethod', label: 'HTTP Method' },
  { type: 'statusCode', label: 'HTTP Status' },
  { type: 'testCard', label: 'Luhn Test Card (4111)' },
]

const DEFAULT_FIELDS: FakerFieldSpec[] = [
  { id: '1', name: 'id', type: 'uuid' },
  { id: '2', name: 'fullName', type: 'fullName' },
  { id: '3', name: 'email', type: 'email' },
  { id: '4', name: 'company', type: 'company' },
  { id: '5', name: 'ipAddress', type: 'ipv4' },
  { id: '6', name: 'accentColor', type: 'hexColor' },
  { id: '7', name: 'createdAt', type: 'isoDate' },
]

const DEFAULT_TEMPLATE = `{
  "requestId": "{{uuid}}",
  "user": {
    "name": "{{fullName}}",
    "email": "{{email}}",
    "role": "{{pick(admin,editor,viewer)}}"
  },
  "clientIp": "{{ipv4}}",
  "themeColor": "{{hexColor}}",
  "latencyMs": {{randomInt(12,480)}},
  "timestamp": "{{isoDate}}"
}`

export default function DataFakerTool() {
  const [tab, setTab] = useTabParam(FAKER_TABS, 'schema')

  // Tab 1: Schema Dataset Generator
  const [fields, setFields] = useState<FakerFieldSpec[]>(DEFAULT_FIELDS)
  const [rowCount, setRowCount] = useState(5)
  const [outputFormat, setOutputFormat] = useState<'json' | 'ndjson' | 'csv' | 'sql'>('json')
  const [sqlTable, setSqlTable] = useState('mock_users')
  const [genTick, setGenTick] = useState(0)

  // Tab 2: Insomnia-Style Payload Template
  const [templateText, setTemplateText] = useState(DEFAULT_TEMPLATE)
  const [templateCount, setTemplateCount] = useState(1)
  const [templateTick, setTemplateTick] = useState(0)

  // Tab 3: Quick Random Helpers
  const [numMin, setNumMin] = useState(1)
  const [numMax, setNumMax] = useState(1000)
  const [quickTick, setQuickTick] = useState(0)

  const datasetOutput = useMemo(() => {
    void genTick
    const rows = generateFakeDataset(fields, rowCount)
    return formatDatasetOutput(rows, outputFormat, sqlTable)
  }, [fields, rowCount, outputFormat, sqlTable, genTick])

  const templateOutput = useMemo(() => {
    void templateTick
    return renderFakerTemplate(templateText, templateCount)
  }, [templateText, templateCount, templateTick])

  const quickValues = useMemo(() => {
    void quickTick
    const hex = generateRandomHexColor()
    const hsl = generateRandomHslColor()
    return {
      randomNumber: randomIntRange(numMin, numMax),
      hexColor: hex,
      hslColor: hsl,
      uuid: crypto.randomUUID(),
      testCard: generateTestCardNumber(),
    }
  }, [numMin, numMax, quickTick])

  const addField = () => {
    setFields((prev) => [
      ...prev,
      { id: String(Date.now() + Math.random()), name: `field_${prev.length + 1}`, type: 'fullName' },
    ])
  }

  const updateField = (id: string, patch: Partial<FakerFieldSpec>) => {
    setFields((prev) => prev.map((f) => (f.id === id ? { ...f, ...patch } : f)))
  }

  const removeField = (id: string) => {
    setFields((prev) => (prev.length > 1 ? prev.filter((f) => f.id !== id) : prev))
  }

  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-zinc-50 flex items-center gap-2">
          <span>🎲</span>
          <span>Developer Data Faker &amp; Random Studio</span>
        </h1>
        <p className="text-sm text-slate-600 dark:text-zinc-400">
          Generate Insomnia-style mock API payloads, structured JSON/CSV/SQL seed datasets, random numbers, random colors, and Luhn test cards locally.
        </p>
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
          🔒 No External Faker API Consumed: Every fake name, email, number, color, template, and test card runs 100% locally via Web Crypto CSPRNG (<code>crypto.getRandomValues</code>) with zero outbound requests.
        </div>
      </header>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 dark:border-zinc-800">
        <div className="flex flex-wrap gap-3">
          {[
            { id: 'schema', label: 'Schema Dataset (JSON / CSV / SQL)' },
            { id: 'template', label: 'Insomnia {{template}} Faker' },
            { id: 'quick-random', label: 'Quick Random Number & Color' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id as (typeof FAKER_TABS)[number])}
              className={`pb-3 text-sm font-semibold border-b-2 -mb-px transition ${
                tab === t.id
                  ? 'border-emerald-500 text-emerald-600 dark:text-emerald-400'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-zinc-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => {
            if (tab === 'schema') {
              setFields(DEFAULT_FIELDS)
              setRowCount(5)
              setOutputFormat('json')
              setSqlTable('mock_users')
              setGenTick((t) => t + 1)
            } else if (tab === 'template') {
              setTemplateText(DEFAULT_TEMPLATE)
              setTemplateCount(1)
              setTemplateTick((t) => t + 1)
            } else {
              setNumMin(1)
              setNumMax(1000)
              setQuickTick((t) => t + 1)
            }
          }}
          className="mb-2 rounded-lg border border-slate-300 dark:border-zinc-700 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-zinc-300 hover:border-emerald-500"
        >
          ↺ Reset Tab
        </button>
      </div>

      {tab === 'schema' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase text-slate-500">Fields Schema</span>
              <button
                type="button"
                onClick={addField}
                className="rounded-lg bg-emerald-600 px-3 py-1 text-xs font-bold text-white"
              >
                + Add Field
              </button>
            </div>

            <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
              {fields.map((f) => (
                <div key={f.id} className="grid grid-cols-12 gap-2 items-center">
                  <input
                    type="text"
                    value={f.name}
                    onChange={(e) => updateField(f.id, { name: e.target.value })}
                    placeholder="column_name"
                    className="col-span-5 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono text-xs"
                  />
                  <select
                    value={f.type}
                    onChange={(e) => updateField(f.id, { type: e.target.value as FakerFieldType })}
                    className="col-span-6 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-1.5 text-xs"
                  >
                    {ALL_FIELD_TYPES.map((ft) => (
                      <option key={ft.type} value={ft.type}>{ft.label}</option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => removeField(f.id)}
                    className="col-span-1 text-xs text-slate-400 hover:text-rose-500 font-bold"
                    aria-label="Remove field"
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs pt-2 border-t border-slate-200 dark:border-zinc-800">
              <div>
                <label className="block font-semibold text-slate-500 mb-1">Rows (1–500)</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={rowCount}
                  onChange={(e) => setRowCount(Math.max(1, Math.min(500, Number(e.target.value) || 1)))}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-500 mb-1">Output Format</label>
                <select
                  value={outputFormat}
                  onChange={(e) => setOutputFormat(e.target.value as 'json' | 'ndjson' | 'csv' | 'sql')}
                  className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-semibold"
                >
                  <option value="json">JSON Array</option>
                  <option value="ndjson">NDJSON (Lines)</option>
                  <option value="csv">CSV</option>
                  <option value="sql">SQL INSERT</option>
                </select>
              </div>
              {outputFormat === 'sql' && (
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">SQL Table</label>
                  <input
                    type="text"
                    value={sqlTable}
                    onChange={(e) => setSqlTable(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2.5 py-1.5 font-mono"
                  />
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setGenTick((t) => t + 1)}
              className="w-full rounded-xl bg-emerald-600 py-2 text-xs font-bold text-white hover:bg-emerald-500"
            >
              Regenerate Fake Dataset
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-3 min-w-0">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase text-slate-500">Generated {outputFormat.toUpperCase()}</span>
              <CopyButton text={datasetOutput} label="Copy Output" />
            </div>
            <pre className="h-[24rem] overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
              {datasetOutput}
            </pre>
          </div>
        </div>
      )}

      {tab === 'template' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-3 text-[11px] text-slate-600 dark:text-zinc-300">
            <strong>Supported Tags:</strong>{' '}
            <code>{'{{uuid}}'}</code>, <code>{'{{fullName}}'}</code>, <code>{'{{email}}'}</code>, <code>{'{{username}}'}</code>,{' '}
            <code>{'{{phone}}'}</code>, <code>{'{{company}}'}</code>, <code>{'{{ipv4}}'}</code>, <code>{'{{hexColor}}'}</code>,{' '}
            <code>{'{{isoDate}}'}</code>, <code>{'{{testCard}}'}</code>, <code>{'{{randomInt(1,100)}}'}</code>,{' '}
            <code>{'{{randomFloat(0,10,2)}}'}</code>, <code>{'{{pick(a,b,c)}}'}</code>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Template Input</span>
                <div className="flex items-center gap-2 text-xs">
                  <span>Repeat:</span>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    value={templateCount}
                    onChange={(e) => setTemplateCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
                    className="w-16 rounded border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-2 py-0.5 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setTemplateTick((t) => t + 1)}
                    className="rounded-lg bg-emerald-600 px-3 py-1 font-bold text-white"
                  >
                    Generate
                  </button>
                </div>
              </div>
              <textarea
                rows={13}
                value={templateText}
                onChange={(e) => setTemplateText(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-zinc-700 bg-white dark:bg-zinc-950 p-4 font-mono text-xs"
              />
            </div>

            <div className="space-y-2 min-w-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-500">Rendered Output</span>
                <CopyButton text={templateOutput} />
              </div>
              <pre className="h-[18.5rem] overflow-auto rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 font-mono text-xs text-emerald-600 dark:text-emerald-400">
                {templateOutput}
              </pre>
            </div>
          </div>
        </div>
      )}

      {tab === 'quick-random' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/50 p-5 space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="flex flex-wrap gap-3 text-xs">
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Number Min</label>
                  <input
                    type="number"
                    value={numMin}
                    onChange={(e) => setNumMin(Number(e.target.value) || 0)}
                    className="w-28 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-500 mb-1">Number Max</label>
                  <input
                    type="number"
                    value={numMax}
                    onChange={(e) => setNumMax(Number(e.target.value) || 100)}
                    className="w-28 rounded-lg border border-slate-300 dark:border-zinc-700 bg-slate-50 dark:bg-zinc-950 px-3 py-1.5 font-mono"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQuickTick((t) => t + 1)}
                className="rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white"
              >
                Roll New Random Values (CSPRNG)
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[11px] font-bold uppercase text-slate-500">Random Integer</div>
                  <div className="font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                    {quickValues.randomNumber}
                  </div>
                </div>
                <CopyButton text={String(quickValues.randomNumber)} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-lg border border-slate-300 shrink-0" style={{ backgroundColor: quickValues.hexColor }} />
                  <div>
                    <div className="text-[11px] font-bold uppercase text-slate-500">Random Hex Color</div>
                    <div className="font-mono text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      {quickValues.hexColor}
                    </div>
                  </div>
                </div>
                <CopyButton text={quickValues.hexColor} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-3">
                  <span className="h-10 w-10 rounded-lg border border-slate-300 shrink-0" style={{ backgroundColor: quickValues.hslColor }} />
                  <div>
                    <div className="text-[11px] font-bold uppercase text-slate-500">Random HSL Color</div>
                    <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      {quickValues.hslColor}
                    </div>
                  </div>
                </div>
                <CopyButton text={quickValues.hslColor} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-2 sm:col-span-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Random UUID v4</div>
                  <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400 truncate">
                    {quickValues.uuid}
                  </div>
                </div>
                <CopyButton text={quickValues.uuid} />
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-zinc-800 bg-slate-50 dark:bg-zinc-950 p-4 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-bold uppercase text-slate-500">Synthetic Luhn Card</div>
                  <div className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
                    {quickValues.testCard}
                  </div>
                </div>
                <CopyButton text={quickValues.testCard} />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
