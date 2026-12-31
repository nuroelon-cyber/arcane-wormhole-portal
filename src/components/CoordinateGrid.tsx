import { useRef, type ChangeEvent } from 'react'
import { Download, Pencil, Plus, Trash2, Upload } from 'lucide-react'
import type { PortalCoordinate } from '../types/portal'

interface CoordinateGridProps {
  coordinates: PortalCoordinate[]
  onTriggerCoordinate: (coord: PortalCoordinate) => void
  onAdd: () => void
  onEdit: (coord: PortalCoordinate) => void
  onDelete: (id: string) => void
  onExport: () => void
  onImport: (file: File) => void
}

export function CoordinateGrid({
  coordinates,
  onTriggerCoordinate,
  onAdd,
  onEdit,
  onDelete,
  onExport,
  onImport,
}: CoordinateGridProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      onImport(file)
    }
    e.target.value = ''
  }

  return (
    <section aria-label="自定义星际坐标网格" className="w-full max-w-5xl mx-auto">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-300/90">
            星际坐标 · {coordinates.length}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            id="import-json-btn"
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition cursor-pointer"
            title="导入 JSON 坐标备份"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>导入</span>
          </button>
          <button
            id="export-json-btn"
            type="button"
            onClick={onExport}
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-xs text-slate-200 hover:bg-white/10 transition cursor-pointer"
            title="导出 JSON 坐标备份"
          >
            <Download className="h-3.5 w-3.5" />
            <span>导出</span>
          </button>
          <button
            id="add-coord-btn"
            type="button"
            onClick={onAdd}
            className="inline-flex items-center gap-1 rounded-lg border border-amber-300/40 bg-amber-400/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-400/25 transition cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>添加坐标</span>
          </button>
        </div>
      </div>

      {coordinates.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center text-sm text-slate-300">
          尚未保存任何坐标。点击「添加坐标」锚定你的第一个星际站点。
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {coordinates.map((coord) => (
            <div
              key={coord.id}
              className="glass-card group relative flex flex-col justify-between rounded-2xl p-4"
            >
              <button
                type="button"
                onClick={() => onTriggerCoordinate(coord)}
                className="flex items-start gap-3 text-left cursor-pointer focus:outline-none"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/10 text-base text-amber-200">
                  {coord.icon || '✦'}
                </div>
                <div className="min-w-0 flex-1 pr-10">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-100 group-hover:text-amber-100 transition">
                      {coord.title}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-slate-300/80">
                    {coord.description || coord.url.replace(/^https?:\/\//, '')}
                  </p>
                  <span className="mt-2 inline-block rounded-md bg-white/8 px-2 py-0.5 text-[11px] text-slate-300/90">
                    {coord.category || '坐标'}
                  </span>
                </div>
              </button>

              <div className="absolute right-2.5 top-2.5 flex items-center gap-1 opacity-75 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 transition">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onEdit(coord)
                  }}
                  aria-label={`编辑 ${coord.title}`}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-white/15 hover:text-white transition cursor-pointer"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    onDelete(coord.id)
                  }}
                  aria-label={`删除 ${coord.title}`}
                  className="rounded-lg p-1.5 text-slate-300 hover:bg-rose-500/25 hover:text-rose-200 transition cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
