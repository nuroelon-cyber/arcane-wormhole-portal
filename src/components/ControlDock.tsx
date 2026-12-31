import {
  Compass,
  Eye,
  EyeOff,
  Flame,
  Gauge,
  Layers,
  Orbit,
  Pause,
  Play,
  Sparkles,
  Timer,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { QualityTier, TriggerMode, VisualMode } from '../types/portal'

interface ControlDockProps {
  visualMode: VisualMode
  onVisualModeChange: (mode: VisualMode) => void
  triggerMode: TriggerMode
  onTriggerModeChange: (mode: TriggerMode) => void
  qualityTier: QualityTier
  onCycleQuality: () => void
  soundEnabled: boolean
  onToggleSound: () => void
  paused: boolean
  onTogglePause: () => void
  zenMode: boolean
  onToggleZen: () => void
  onQuickTrigger: (mode: TriggerMode) => void
}

const VISUAL_MODES: { id: VisualMode; label: string; icon: typeof Layers }[] = [
  { id: 'fusion', label: '双界融合', icon: Layers },
  { id: 'arcane', label: '奇异秘术', icon: Flame },
  { id: 'wormhole', label: '量子虫洞', icon: Orbit },
]

const TRIGGER_MODES: { id: TriggerMode; label: string; icon: typeof Compass }[] = [
  { id: 'jump', label: '坐标跃迁', icon: Compass },
  { id: 'blindbox', label: '随机次元盲盒', icon: Sparkles },
  { id: 'focus', label: '专注结界', icon: Timer },
]

const QUALITY_LABELS: Record<QualityTier, string> = {
  high: '画质 高',
  medium: '画质 中',
  low: '画质 低',
}

export function TopControlBar({
  visualMode,
  onVisualModeChange,
  qualityTier,
  onCycleQuality,
  soundEnabled,
  onToggleSound,
  paused,
  onTogglePause,
  zenMode,
  onToggleZen,
}: Omit<ControlDockProps, 'triggerMode' | 'onTriggerModeChange' | 'onQuickTrigger'>) {
  return (
    <header className="relative z-20 flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 pt-4 sm:pt-5">
      <div
        className="hud-layer flex items-center gap-2.5"
        data-hidden={zenMode ? 'true' : 'false'}
      >
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-300/35 bg-amber-400/12 text-amber-200">
          <Orbit className="h-5 w-5" />
        </div>
        <div>
          <h1 className="font-display text-sm sm:text-base font-semibold tracking-[0.08em] text-white leading-tight">
            星际秘术传送门
          </h1>
          <p className="text-[11px] tracking-[0.14em] text-slate-300/75 uppercase">
            Arcane Wormhole Portal
          </p>
        </div>
      </div>

      {/* Visual mode segmented bar */}
      <nav
        aria-label="视觉模式切换"
        className="hud-layer glass-panel flex items-center gap-1 rounded-full p-1"
        data-hidden={zenMode ? 'true' : 'false'}
      >
        {VISUAL_MODES.map((m) => {
          const Icon = m.icon
          const active = visualMode === m.id
          return (
            <button
              key={m.id}
              id={`mode-${m.id}`}
              type="button"
              onClick={() => onVisualModeChange(m.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'bg-amber-400/22 text-amber-100 border border-amber-300/45 shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{m.label}</span>
            </button>
          )
        })}
      </nav>

      {/* Utility icons (Zen mode button stays visible so user can always exit) */}
      <div className="flex items-center gap-1.5">
        <div
          className="hud-layer flex items-center gap-1.5"
          data-hidden={zenMode ? 'true' : 'false'}
        >
          <button
            id="quality-toggle-btn"
            type="button"
            onClick={onCycleQuality}
            title="切换粒子与渲染画质等级"
            className="glass-panel inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs text-slate-200 hover:text-white hover:border-white/25 transition cursor-pointer"
          >
            <Gauge className="h-3.5 w-3.5 text-sky-300" />
            <span className="hidden sm:inline">{QUALITY_LABELS[qualityTier]}</span>
          </button>

          <button
            id="motion-toggle-btn"
            type="button"
            onClick={onTogglePause}
            aria-label={paused ? '播放动画' : '暂停动画'}
            title={paused ? '继续播放特效' : '暂停特效动画'}
            className="glass-panel inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-200 hover:text-white hover:border-white/25 transition cursor-pointer"
          >
            {paused ? <Play className="h-3.5 w-3.5" /> : <Pause className="h-3.5 w-3.5" />}
          </button>

          <button
            id="sound-toggle-btn"
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? '静音' : '开启音效'}
            aria-pressed={soundEnabled}
            title={soundEnabled ? '点击静音' : '开启 Web Audio 合成音效'}
            className={`glass-panel inline-flex h-8 w-8 items-center justify-center rounded-full transition cursor-pointer ${
              soundEnabled
                ? 'text-amber-200 border-amber-300/45'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
        </div>

        <button
          id="zen-mode-btn"
          type="button"
          onClick={onToggleZen}
          aria-pressed={zenMode}
          className="glass-panel inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium text-slate-100 hover:border-amber-300/45 hover:text-amber-100 transition cursor-pointer"
        >
          {zenMode ? <Eye className="h-3.5 w-3.5 text-amber-300" /> : <EyeOff className="h-3.5 w-3.5" />}
          <span>{zenMode ? '退出纯净' : '纯净观赏'}</span>
        </button>
      </div>
    </header>
  )
}

export function TriggerModeBar({
  triggerMode,
  onTriggerModeChange,
  onQuickTrigger,
}: Pick<ControlDockProps, 'triggerMode' | 'onTriggerModeChange' | 'onQuickTrigger'>) {
  const actionLabel =
    triggerMode === 'blindbox'
      ? '开启次元盲盒'
      : triggerMode === 'focus'
        ? '进入专注结界'
        : '随机次元盲盒'
  const actionTarget: TriggerMode = triggerMode === 'focus' ? 'focus' : 'blindbox'

  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <div className="glass-panel inline-flex flex-wrap items-center gap-1 rounded-full p-1">
        {TRIGGER_MODES.map((m) => {
          const Icon = m.icon
          const active = triggerMode === m.id
          return (
            <button
              key={m.id}
              id={`trigger-${m.id}`}
              type="button"
              onClick={() => onTriggerModeChange(m.id)}
              aria-pressed={active}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                active
                  ? 'bg-sky-400/22 text-sky-100 border border-sky-300/45'
                  : 'text-slate-300 hover:text-white hover:bg-white/8 border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{m.label}</span>
            </button>
          )
        })}
      </div>

      <button
        id="quick-blindbox-btn"
        type="button"
        onClick={() => onQuickTrigger(actionTarget)}
        className="glass-panel inline-flex items-center gap-1.5 rounded-full border-amber-300/40 bg-amber-400/14 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-400/24 transition cursor-pointer"
      >
        {actionTarget === 'focus' ? (
          <Timer className="h-3.5 w-3.5" />
        ) : (
          <Sparkles className="h-3.5 w-3.5" />
        )}
        <span>{actionLabel}</span>
      </button>
    </div>
  )
}
