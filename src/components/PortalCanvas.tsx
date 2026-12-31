import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react'
import { PortalSceneController } from '../scene/portalScene'
import type { NebulaTheme, QualityTier, VisualMode } from '../types/portal'

export interface PortalCanvasHandle {
  triggerWarpBurst: (strength?: number) => void
}

interface PortalCanvasProps {
  visualMode: VisualMode
  qualityTier: QualityTier
  theme: NebulaTheme
  paused: boolean
}

export const PortalCanvas = forwardRef<PortalCanvasHandle, PortalCanvasProps>(
  function PortalCanvas({ visualMode, qualityTier, theme, paused }, ref) {
    const containerRef = useRef<HTMLDivElement | null>(null)
    const controllerRef = useRef<PortalSceneController | null>(null)
    const [webglError, setWebglError] = useState(false)

    useImperativeHandle(ref, () => ({
      triggerWarpBurst: (strength = 1.65) => {
        controllerRef.current?.triggerWarpBurst(strength)
      },
    }))

    // Recreate scene only when quality tier changes (changes particle count / DPR)
    useEffect(() => {
      const container = containerRef.current
      if (!container) return
      try {
        const controller = new PortalSceneController({
          container,
          visualMode,
          qualityTier,
          theme,
          paused,
        })
        controllerRef.current = controller
        setWebglError(false)
        return () => {
          controller.dispose()
          controllerRef.current = null
        }
      } catch (err) {
        console.error('WebGL initialization failed:', err)
        setWebglError(true)
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [qualityTier])

    useEffect(() => {
      controllerRef.current?.setVisualMode(visualMode)
    }, [visualMode])

    useEffect(() => {
      controllerRef.current?.setTheme(theme)
    }, [theme])

    useEffect(() => {
      controllerRef.current?.setPaused(paused)
    }, [paused])

    return (
      <div
        ref={containerRef}
        className="fixed inset-0 z-0 h-full w-full overflow-hidden bg-[#04060d]"
        aria-hidden="true"
      >
        {webglError && (
          <div
            className="absolute inset-0"
            style={{
              background:
                `radial-gradient(circle at 50% 48%, ${theme.primary}33 0%, ${theme.secondary}22 28%, transparent 56%),` +
                `radial-gradient(circle at 50% 48%, transparent 22%, ${theme.accent}40 24.5%, transparent 28%),` +
                `#04060d`,
            }}
          />
        )}
      </div>
    )
  }
)
