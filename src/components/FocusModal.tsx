import { useEffect, useRef, useState } from 'react'
import { CloudRain, Orbit, Pause, Play, RotateCcw, Volume2, VolumeX, X } from 'lucide-react'
import { portalAudio } from '../audio/audioEngine'
import type { AmbientNoiseType } from '../types/portal'

interface FocusModalProps {
  open: boolean
  onClose: () => void
}

const PRESETS = [
  { label: '25 分 · 深度专注', seconds: 25 * 60 },
  { label: '15 分 · 快速冲刺', seconds: 15 * 60 },
  { label: '5 分 · 星际小憩', seconds: 5 * 60 },
]

function formatTime(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export function FocusModal({ open, onClose }: FocusModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null)
  const [duration, setDuration] = useState(25 * 60)
  const [remaining, setRemaining] = useState(25 * 60)
  const [running, setRunning] = useState(false)
  const [noiseOn, setNoiseOn] = useState(false)
  const [noiseType, setNoiseType] = useState<AmbientNoiseType>('space')

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open) {
      if (!dialog.open) dialog.showModal()
    } else if (dialog.open) {
      dialog.close()
      setRunning(false)
      portalAudio.setFocusAmbient(false, noiseType)
      setNoiseOn(false)
    }
  }, [open, noiseType])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          setRunning(false)
          return 0
        }
        return prev - 1
      })
    }, 1000)
    return () => window.clearInterval(timer)
  }, [running])

  const toggleNoise = () => {
    const next = !noiseOn
    setNoiseOn(next)
    portalAudio.setFocusAmbient(next, noiseType)
  }

  const switchNoiseType = (type: AmbientNoiseType) => {
    setNoiseType(type)
    if (noiseOn) {
      portalAudio.setFocusAmbient(true, type)
    }
  }

  const selectPreset = (seconds: number) => {
    setRunning(false)
    setDuration(seconds)
    setRemaining(seconds)
  }

  const progress = duration > 0 ? (duration - remaining) / duration : 0

  return (
    <dialog
      ref={dialogRef}
      id="focus-modal"
      {...({ closedby: 'any' } as Record<string, string>)}
      aria-labelledby="focus-modal-title"
      onClose={() => {
        setRunning(false)
        portalAudio.setFocusAmbient(false, noiseType)
        setNoiseOn(false)
        onClose()
      }}
    >
      <div className="modal-surface glass-panel-strong rounded-3xl p-6 text-center">
        <div className="flex items-center justify-between mb-4">
          <div className="text-left">
            <h1 id="focus-modal-title" className="text-lg font-semibold text-white">
              专注结界模式
            </h1>
            <p className="text-xs text-slate-300/80">
              在虫洞边缘隔绝干扰，开启沉浸式番茄钟
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="退出专注结界"
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap justify-center gap-1.5 mb-6">
          {PRESETS.map((p) => (
            <button
              key={p.seconds}
              type="button"
              onClick={() => selectPreset(p.seconds)}
              className={`rounded-full px-3 py-1 text-xs transition cursor-pointer ${
                duration === p.seconds
                  ? 'bg-amber-400/20 border border-amber-300/50 text-amber-200'
                  : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="relative mx-auto flex h-44 w-44 items-center justify-center rounded-full border border-white/15 bg-white/4">
          <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 120 120">
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeWidth="4"
            />
            <circle
              cx="60"
              cy="60"
              r="54"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="4"
              strokeLinecap="round"
              strokeDasharray={2 * Math.PI * 54}
              strokeDashoffset={2 * Math.PI * 54 * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 450ms linear' }}
            />
          </svg>
          <div>
            <div className="font-mono text-4xl font-semibold tracking-wider text-white">
              {formatTime(remaining)}
            </div>
            <div className="mt-1 text-xs text-slate-300/80">
              {remaining === 0 ? '结界完成' : running ? '结界运转中' : '已就绪'}
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-center gap-2.5">
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-300 cursor-pointer"
          >
            {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
            <span>{running ? '暂停' : '启动结界'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false)
              setRemaining(duration)
            }}
            aria-label="重置计时"
            className="inline-flex items-center justify-center rounded-xl border border-white/15 bg-white/5 p-2.5 text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchNoiseType('space')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                noiseType === 'space'
                  ? 'bg-sky-400/20 text-sky-200 border border-sky-300/40'
                  : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              <Orbit className="h-3.5 w-3.5" />
              <span>深空嗡鸣</span>
            </button>
            <button
              type="button"
              onClick={() => switchNoiseType('rain')}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs cursor-pointer ${
                noiseType === 'rain'
                  ? 'bg-emerald-400/20 text-emerald-200 border border-emerald-300/40'
                  : 'text-slate-300 hover:bg-white/10 border border-transparent'
              }`}
            >
              <CloudRain className="h-3.5 w-3.5" />
              <span>星际细雨</span>
            </button>
          </div>
          <button
            type="button"
            onClick={toggleNoise}
            className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/8 px-3 py-1 text-xs text-slate-100 hover:bg-white/15 cursor-pointer"
          >
            {noiseOn ? <Volume2 className="h-3.5 w-3.5 text-amber-300" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{noiseOn ? '白噪音开启' : '开启白噪音'}</span>
          </button>
        </div>
      </div>
    </dialog>
  )
}
