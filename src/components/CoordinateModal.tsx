import { useEffect, useRef, useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { PortalCoordinate } from '../types/portal'

interface CoordinateModalProps {
  open: boolean
  initial: PortalCoordinate | null
  onClose: () => void
  onSave: (data: Omit<PortalCoordinate, 'id'> & { id?: string }) => void
}

const ICON_PRESETS = ['✦', '◈', '⌘', '△', '◉', '✧', '◎', '⬡']

export function CoordinateModal({ open, initial, onClose, onSave }: CoordinateModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const [title, setTitle] = useState('')
  const [url, setUrl] = useState('')
  const [description, setDescription] = useState('')
  const [category, setCategory] = useState('常用')
  const [icon, setIcon] = useState('✦')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      setTitle(initial?.title ?? '')
      setUrl(initial?.url ?? '')
      setDescription(initial?.description ?? '')
      setCategory(initial?.category ?? '常用')
      setIcon(initial?.icon ?? '✦')
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open, initial])

  // Progressive fallback for browsers without <dialog closedby="any">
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

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!title.trim() || !url.trim()) return
    onSave({
      id: initial?.id,
      title: title.trim(),
      url: url.trim(),
      description: description.trim(),
      category: category.trim() || '自定义',
      icon: icon.trim() || '✦',
    })
    onClose()
  }

  return (
    <dialog
      ref={dialogRef}
      id="coordinate-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="coord-modal-title"
      onClose={onClose}
    >
      <div className="modal-surface glass-panel-strong rounded-3xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h1 id="coord-modal-title" className="text-lg font-semibold text-slate-100">
            {initial ? '编辑星际坐标' : '锚定新坐标'}
          </h1>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭弹窗"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="coord-title" className="block text-xs font-medium text-slate-300 mb-1">
              坐标名称 *
            </label>
            <input
              id="coord-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：GitHub"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-amber-300/60 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="coord-url" className="block text-xs font-medium text-slate-300 mb-1">
              目标网址 *
            </label>
            <input
              id="coord-url"
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2.5 text-sm text-white placeholder:text-slate-400 focus:border-amber-300/60 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="coord-category" className="block text-xs font-medium text-slate-300 mb-1">
                星区分类
              </label>
              <input
                id="coord-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="开发 / 灵感 / 影音"
                className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-amber-300/60 focus:outline-none"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-300 mb-1">符号徽章</span>
              <div className="flex flex-wrap gap-1.5">
                {ICON_PRESETS.map((sym) => (
                  <button
                    key={sym}
                    type="button"
                    onClick={() => setIcon(sym)}
                    className={`h-8 w-8 rounded-lg text-sm transition cursor-pointer ${
                      icon === sym
                        ? 'bg-amber-400/25 border border-amber-300/60 text-amber-100'
                        : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {sym}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="coord-desc" className="block text-xs font-medium text-slate-300 mb-1">
              简介备注
            </label>
            <input
              id="coord-desc"
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="简短描述这个坐标的用途"
              className="w-full rounded-xl border border-white/15 bg-white/5 px-3.5 py-2 text-sm text-white placeholder:text-slate-400 focus:border-amber-300/60 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-sm text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              取消
            </button>
            <button
              id="save-coord-btn"
              type="submit"
              className="rounded-xl bg-amber-400 px-5 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              {initial ? '保存修改' : '确认锚定'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  )
}
