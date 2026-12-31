import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { portalAudio } from './audio/audioEngine'
import { TopControlBar, TriggerModeBar } from './components/ControlDock'
import { CoordinateGrid } from './components/CoordinateGrid'
import { CoordinateModal } from './components/CoordinateModal'
import { DimensionModal } from './components/DimensionModal'
import { FocusModal } from './components/FocusModal'
import { PortalCanvas, type PortalCanvasHandle } from './components/PortalCanvas'
import { SearchPortal } from './components/SearchPortal'
import { DIMENSION_LORES, NEBULA_THEMES } from './data/defaults'
import { usePortalStore } from './hooks/usePortalStore'
import type { DimensionLore, PortalCoordinate, QualityTier, TriggerMode } from './types/portal'

const QUALITY_ORDER: QualityTier[] = ['high', 'medium', 'low']

export function App() {
  const store = usePortalStore()
  const canvasRef = useRef<PortalCanvasHandle | null>(null)
  const warpTimerRef = useRef<number | null>(null)

  const [soundEnabled, setSoundEnabled] = useState(false)
  const [zenMode, setZenMode] = useState(false)
  const [paused, setPaused] = useState(() => {
    if (typeof window === 'undefined') return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  const [isWarping, setIsWarping] = useState(false)
  const [warpLabel, setWarpLabel] = useState('')
  const [toast, setToast] = useState<string | null>(null)

  const [coordModalOpen, setCoordModalOpen] = useState(false)
  const [editingCoord, setEditingCoord] = useState<PortalCoordinate | null>(null)

  const [dimensionModalOpen, setDimensionModalOpen] = useState(false)
  const [activeLore, setActiveLore] = useState<DimensionLore | null>(null)

  const [focusModalOpen, setFocusModalOpen] = useState(false)

  const activeTheme = useMemo(
    () => NEBULA_THEMES.find((t) => t.id === store.nebulaThemeId) ?? NEBULA_THEMES[0],
    [store.nebulaThemeId]
  )

  const showToast = useCallback((message: string) => {
    setToast(message)
  }, [])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 2600)
    return () => window.clearTimeout(timer)
  }, [toast])

  useEffect(() => {
    return () => {
      if (warpTimerRef.current !== null) {
        window.clearTimeout(warpTimerRef.current)
      }
    }
  }, [])

  const handleToggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev
      portalAudio.setEnabled(next)
      showToast(next ? '已开启空间合成音效' : '已静音')
      return next
    })
  }, [showToast])

  const handleCycleQuality = useCallback(() => {
    const idx = QUALITY_ORDER.indexOf(store.qualityTier)
    const next = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]
    store.setQualityTier(next)
    const label = next === 'high' ? '高' : next === 'medium' ? '中' : '低'
    showToast(`渲染画质已切换至：${label}`)
  }, [store, showToast])

  const drawRandomDimension = useCallback(() => {
    const pool = DIMENSION_LORES.filter((d) => d.id !== activeLore?.id)
    const nextLore = pool[Math.floor(Math.random() * pool.length)] ?? DIMENSION_LORES[0]
    store.setNebulaThemeId(nextLore.themeId)
    setActiveLore(nextLore)
  }, [activeLore, store])

  const runWarpSequence = useCallback(
    (label: string, onComplete: () => void, durationMs = 1150) => {
      if (warpTimerRef.current !== null) {
        window.clearTimeout(warpTimerRef.current)
      }
      setWarpLabel(label)
      setIsWarping(true)
      canvasRef.current?.triggerWarpBurst(1.9)
      portalAudio.playWarpJump(durationMs / 1000)

      warpTimerRef.current = window.setTimeout(() => {
        setIsWarping(false)
        setWarpLabel('')
        onComplete()
      }, durationMs)
    },
    []
  )

  const handleJumpUrl = useCallback(
    (url: string, label: string) => {
      runWarpSequence(`正在跃迁至 ${label}`, () => {
        window.open(url, '_blank', 'noopener,noreferrer')
      })
    },
    [runWarpSequence]
  )

  const handleQuickTrigger = useCallback(
    (mode: TriggerMode) => {
      if (mode === 'blindbox') {
        runWarpSequence('正在开启随机次元裂隙…', () => {
          drawRandomDimension()
          setDimensionModalOpen(true)
        }, 950)
      } else if (mode === 'focus') {
        runWarpSequence('正在展开专注结界…', () => {
          setFocusModalOpen(true)
        }, 850)
      } else {
        const first = store.coordinates[0]
        if (first) {
          handleJumpUrl(first.url, first.title)
        }
      }
    },
    [drawRandomDimension, handleJumpUrl, runWarpSequence, store.coordinates]
  )

  const handleTriggerCoordinate = useCallback(
    (coord: PortalCoordinate) => {
      if (store.triggerMode === 'blindbox') {
        handleQuickTrigger('blindbox')
      } else if (store.triggerMode === 'focus') {
        handleQuickTrigger('focus')
      } else {
        handleJumpUrl(coord.url, coord.title)
      }
    },
    [handleJumpUrl, handleQuickTrigger, store.triggerMode]
  )

  const handleImportFile = useCallback(
    async (file: File) => {
      const result = await store.importJson(file)
      if (result.ok) {
        showToast(`已导入 ${result.count} 个星际坐标`)
      } else {
        showToast(result.error ?? '导入失败')
      }
    },
    [showToast, store]
  )

  return (
    <div
      className={`relative w-full overflow-x-hidden ${
        zenMode ? 'h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Full-viewport 3D WebGL Portal Canvas */}
      <PortalCanvas
        ref={canvasRef}
        visualMode={store.visualMode}
        qualityTier={store.qualityTier}
        theme={activeTheme}
        paused={paused}
      />

      {/* Subtle readability scrim behind HUD (fades out completely in Zen Mode) */}
      <div
        aria-hidden="true"
        className="hud-layer pointer-events-none fixed inset-0 z-[5]"
        data-hidden={zenMode ? 'true' : 'false'}
        style={{
          background:
            'radial-gradient(circle at 50% 42%, rgba(4,6,13,0.42) 0%, rgba(4,6,13,0.18) 52%, rgba(4,6,13,0.48) 100%)',
        }}
      />

      {/* Soft warp jump radial glow overlay */}
      <div
        aria-hidden="true"
        className="warp-vignette fixed inset-0 z-30 flex items-center justify-center"
        style={{
          opacity: isWarping ? 1 : 0,
          background: `radial-gradient(circle at center, ${activeTheme.sparkCore}44 0%, ${activeTheme.primary}38 35%, rgba(4,6,13,0.72) 100%)`,
        }}
      >
        {isWarping && (
          <div className="glass-panel-strong rounded-full px-6 py-2.5 text-sm font-medium tracking-wider text-amber-100">
            {warpLabel}
          </div>
        )}
      </div>

      {/* Main UI Shell */}
      <div className="relative z-10 flex min-h-screen flex-col justify-between">
        <TopControlBar
          visualMode={store.visualMode}
          onVisualModeChange={(m) => {
            store.setVisualMode(m)
            canvasRef.current?.triggerWarpBurst(0.55)
          }}
          qualityTier={store.qualityTier}
          onCycleQuality={handleCycleQuality}
          soundEnabled={soundEnabled}
          onToggleSound={handleToggleSound}
          paused={paused}
          onTogglePause={() => setPaused((p) => !p)}
          zenMode={zenMode}
          onToggleZen={() => setZenMode((z) => !z)}
        />

        <main
          className="hud-layer flex flex-1 flex-col items-center justify-center gap-7 px-4 py-8 sm:px-6"
          data-hidden={zenMode ? 'true' : 'false'}
        >
          {/* Portal Hero Spacing & Search Gateway */}
          <div className="w-full max-w-2xl text-center space-y-5 mt-4 sm:mt-8">
            <SearchPortal
              engineId={store.searchEngine}
              onEngineChange={store.setSearchEngine}
              onSubmitQuery={handleJumpUrl}
              isWarping={isWarping}
            />
            <TriggerModeBar
              triggerMode={store.triggerMode}
              onTriggerModeChange={store.setTriggerMode}
              onQuickTrigger={handleQuickTrigger}
            />
          </div>

          {/* Custom Coordinate Cards */}
          <div className="w-full pt-2 sm:pt-4">
            <CoordinateGrid
              coordinates={store.coordinates}
              onTriggerCoordinate={handleTriggerCoordinate}
              onAdd={() => {
                setEditingCoord(null)
                setCoordModalOpen(true)
              }}
              onEdit={(coord) => {
                setEditingCoord(coord)
                setCoordModalOpen(true)
              }}
              onDelete={(id) => {
                store.deleteCoordinate(id)
                showToast('已移除该坐标')
              }}
              onExport={() => {
                store.exportJson()
                showToast('已导出 JSON 坐标备份')
              }}
              onImport={handleImportFile}
            />
          </div>
        </main>

        <footer
          className="hud-layer px-4 pb-4 text-center text-[11px] text-slate-300/70"
          data-hidden={zenMode ? 'true' : 'false'}
        >
          移动鼠标/触控体验 3D 视差 · 按住 <kbd className="rounded bg-white/10 px-1.5 py-0.5 text-slate-100">Space</kbd> 触发超光速加速 · 当前星云：{activeTheme.name}
        </footer>
      </div>

      {/* Subtle status toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-40 -translate-x-1/2 glass-panel-strong rounded-full px-4 py-2 text-xs font-medium text-amber-100"
        >
          {toast}
        </div>
      )}

      {/* Native <dialog> Modals */}
      <CoordinateModal
        open={coordModalOpen}
        initial={editingCoord}
        onClose={() => setCoordModalOpen(false)}
        onSave={(data) => {
          store.upsertCoordinate(data)
          showToast(data.id ? '坐标已更新' : '新坐标已锚定')
        }}
      />

      <DimensionModal
        open={dimensionModalOpen}
        lore={activeLore}
        theme={activeTheme}
        onClose={() => setDimensionModalOpen(false)}
        onReroll={() => {
          canvasRef.current?.triggerWarpBurst(1.25)
          portalAudio.playWarpJump(0.75)
          drawRandomDimension()
        }}
      />

      <FocusModal open={focusModalOpen} onClose={() => setFocusModalOpen(false)} />
    </div>
  )
}

export default App
