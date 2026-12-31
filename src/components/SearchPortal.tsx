import { useState, type FormEvent } from 'react'
import { ArrowRight, Globe, Search } from 'lucide-react'
import { SEARCH_ENGINES } from '../data/defaults'
import type { SearchEngineId } from '../types/portal'

interface SearchPortalProps {
  engineId: SearchEngineId
  onEngineChange: (id: SearchEngineId) => void
  onSubmitQuery: (url: string, label: string) => void
  isWarping: boolean
}

function isDirectUrl(input: string): boolean {
  const trimmed = input.trim()
  if (!trimmed || /\s/.test(trimmed)) return false
  if (/^https?:\/\//i.test(trimmed)) return true
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)
}

export function SearchPortal({
  engineId,
  onEngineChange,
  onSubmitQuery,
  isWarping,
}: SearchPortalProps) {
  const [query, setQuery] = useState('')
  const engine = SEARCH_ENGINES.find((e) => e.id === engineId) ?? SEARCH_ENGINES[0]
  const direct = isDirectUrl(query)

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = query.trim()
    if (!trimmed) return
    if (isDirectUrl(trimmed)) {
      const targetUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
      onSubmitQuery(targetUrl, trimmed)
    } else {
      onSubmitQuery(engine.buildUrl(trimmed), `${engine.name} · ${trimmed}`)
    }
  }

  return (
    <section aria-label="聚合搜索传送门" className="w-full max-w-2xl mx-auto">
      <div className="mb-2.5 flex flex-wrap items-center justify-center gap-1.5">
        {SEARCH_ENGINES.map((item) => {
          const active = item.id === engineId
          return (
            <button
              key={item.id}
              id={`engine-${item.id}`}
              type="button"
              onClick={() => onEngineChange(item.id)}
              className={`rounded-full px-3.5 py-1 text-xs font-medium tracking-wide transition cursor-pointer ${
                active
                  ? 'bg-amber-400/20 text-amber-200 border border-amber-300/45 shadow-sm'
                  : 'bg-white/5 text-slate-300/85 border border-white/10 hover:bg-white/10 hover:text-white'
              }`}
              aria-pressed={active}
            >
              {item.name}
            </button>
          )
        })}
      </div>

      <form
        onSubmit={handleSubmit}
        className="glass-panel flex items-center gap-2 rounded-2xl px-4 py-2.5 focus-within:border-amber-300/50 transition"
      >
        <span className="text-amber-300/85 shrink-0">
          {direct ? <Globe className="h-4 w-4" /> : <Search className="h-4 w-4" />}
        </span>
        <input
          id="portal-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={engine.placeholder}
          autoComplete="off"
          className="w-full bg-transparent text-sm sm:text-base text-slate-100 placeholder:text-slate-400/80 focus:outline-none"
        />
        <button
          id="portal-search-submit"
          type="submit"
          disabled={isWarping || !query.trim()}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-amber-400/90 hover:bg-amber-300 disabled:opacity-45 disabled:hover:bg-amber-400/90 px-3.5 py-2 text-xs sm:text-sm font-semibold text-slate-950 transition cursor-pointer"
        >
          <span>{direct ? '跃迁' : '搜索'}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </form>
    </section>
  )
}
