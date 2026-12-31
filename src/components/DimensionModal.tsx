import { useEffect, useRef } from 'react'
import { Compass, ExternalLink, RefreshCw, Sparkles, X } from 'lucide-react'
import type { DimensionLore, NebulaTheme } from '../types/portal'

interface DimensionModalProps {
  open: boolean
  lore: DimensionLore | null
  theme: NebulaTheme
  onClose: () => void
  onReroll: () => void
}

export function DimensionModal({ open, lore, theme, onClose, onReroll }: DimensionModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && lore) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, lore])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return
    const handleClick = (event: MouseEvent) => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!inside) dialog.close()
    }
    dialog.addEventListener('click', handleClick)
    return () => dialog.removeEventListener('click', handleClick)
  }, [])

  return (
    <dialog
      ref={dialogRef}
      id="dimension-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="dimension-modal-title"
      onClose={onClose}
    >
      {lore && (
        <div className="modal-surface glass-panel-strong overflow-hidden rounded-3xl">
          <div
            className="h-1.5 w-full"
            style={{
              background: `linear-gradient(90deg, ${theme.secondary}, ${theme.primary}, ${theme.accent})`,
            }}
          />
          <div className="p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.18em] text-amber-300/90">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{lore.code}</span>
                </div>
                <h1
                  id="dimension-modal-title"
                  className="font-display mt-1.5 text-2xl font-semibold text-white"
                >
                  {lore.title}
                </h1>
                <p className="mt-0.5 text-xs text-slate-300/80">
                  {lore.era} · 星云色谱已切换至「{theme.name}」
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="关闭档案"
                className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-amber-300/25 bg-amber-400/8 px-4 py-3 text-sm text-amber-100">
              {lore.omen}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-slate-200/95">{lore.summary}</p>

            <div className="mt-4 flex items-center gap-2 rounded-xl bg-white/5 px-3.5 py-2.5 text-xs text-slate-300">
              <Compass className="h-4 w-4 shrink-0 text-sky-300" />
              <span>遗物档案：{lore.artifact}</span>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={onReroll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/8 px-4 py-2 text-sm text-slate-100 hover:bg-white/14 transition cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" />
                <span>再抽一次次元</span>
              </button>

              <a
                href={lore.exploreUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300 transition"
              >
                <span>{lore.exploreLabel}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </dialog>
  )
}
