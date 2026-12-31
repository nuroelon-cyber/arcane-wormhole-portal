import { useCallback, useEffect, useState } from 'react'
import { DEFAULT_COORDINATES, NEBULA_THEMES } from '../data/defaults'
import type {
  PortalCoordinate,
  PortalStoreData,
  QualityTier,
  SearchEngineId,
  TriggerMode,
  VisualMode,
} from '../types/portal'

const STORAGE_KEY = 'arcane_wormhole_portal_v1'

function detectDefaultQuality(): QualityTier {
  if (typeof navigator === 'undefined') return 'medium'
  const cores = navigator.hardwareConcurrency || 4
  if (cores <= 4) return 'low'
  if (cores >= 8) return 'high'
  return 'medium'
}

const DEFAULT_STORE: PortalStoreData = {
  coordinates: DEFAULT_COORDINATES,
  visualMode: 'fusion',
  triggerMode: 'jump',
  searchEngine: 'bing',
  qualityTier: detectDefaultQuality(),
  nebulaThemeId: NEBULA_THEMES[0].id,
}

function loadStore(): PortalStoreData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return DEFAULT_STORE
    const parsed = JSON.parse(raw) as Partial<PortalStoreData>
    return {
      coordinates: Array.isArray(parsed.coordinates)
        ? parsed.coordinates.filter(
            (c) =>
              c &&
              typeof c.id === 'string' &&
              typeof c.title === 'string' &&
              typeof c.url === 'string'
          )
        : DEFAULT_COORDINATES,
      visualMode:
        parsed.visualMode === 'arcane' ||
        parsed.visualMode === 'wormhole' ||
        parsed.visualMode === 'fusion'
          ? parsed.visualMode
          : 'fusion',
      triggerMode:
        parsed.triggerMode === 'jump' ||
        parsed.triggerMode === 'blindbox' ||
        parsed.triggerMode === 'focus'
          ? parsed.triggerMode
          : 'jump',
      searchEngine:
        parsed.searchEngine === 'bing' ||
        parsed.searchEngine === 'google' ||
        parsed.searchEngine === 'bilibili' ||
        parsed.searchEngine === 'github'
          ? parsed.searchEngine
          : 'bing',
      qualityTier:
        parsed.qualityTier === 'high' ||
        parsed.qualityTier === 'medium' ||
        parsed.qualityTier === 'low'
          ? parsed.qualityTier
          : detectDefaultQuality(),
      nebulaThemeId:
        typeof parsed.nebulaThemeId === 'string' &&
        NEBULA_THEMES.some((t) => t.id === parsed.nebulaThemeId)
          ? parsed.nebulaThemeId
          : NEBULA_THEMES[0].id,
    }
  } catch {
    return DEFAULT_STORE
  }
}

export function usePortalStore() {
  const [store, setStore] = useState<PortalStoreData>(loadStore)

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
    } catch {
      // Ignore storage quota errors
    }
  }, [store])

  const setVisualMode = useCallback((visualMode: VisualMode) => {
    setStore((prev) => ({ ...prev, visualMode }))
  }, [])

  const setTriggerMode = useCallback((triggerMode: TriggerMode) => {
    setStore((prev) => ({ ...prev, triggerMode }))
  }, [])

  const setSearchEngine = useCallback((searchEngine: SearchEngineId) => {
    setStore((prev) => ({ ...prev, searchEngine }))
  }, [])

  const setQualityTier = useCallback((qualityTier: QualityTier) => {
    setStore((prev) => ({ ...prev, qualityTier }))
  }, [])

  const setNebulaThemeId = useCallback((nebulaThemeId: string) => {
    setStore((prev) => ({ ...prev, nebulaThemeId }))
  }, [])

  const upsertCoordinate = useCallback((coord: Omit<PortalCoordinate, 'id'> & { id?: string }) => {
    setStore((prev) => {
      const normalizedUrl = /^https?:\/\//i.test(coord.url.trim())
        ? coord.url.trim()
        : `https://${coord.url.trim()}`
      if (coord.id) {
        return {
          ...prev,
          coordinates: prev.coordinates.map((item) =>
            item.id === coord.id ? { ...coord, id: coord.id, url: normalizedUrl } : item
          ),
        }
      }
      const next: PortalCoordinate = {
        ...coord,
        id: `coord-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        url: normalizedUrl,
      }
      return { ...prev, coordinates: [...prev.coordinates, next] }
    })
  }, [])

  const deleteCoordinate = useCallback((id: string) => {
    setStore((prev) => ({
      ...prev,
      coordinates: prev.coordinates.filter((item) => item.id !== id),
    }))
  }, [])

  const exportJson = useCallback(() => {
    const payload = JSON.stringify(
      { version: 1, exportedAt: new Date().toISOString(), coordinates: store.coordinates },
      null,
      2
    )
    const blob = new Blob([payload], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'arcane-portal-coordinates.json'
    a.click()
    URL.revokeObjectURL(url)
  }, [store.coordinates])

  const importJson = useCallback(async (file: File): Promise<{ ok: boolean; count: number; error?: string }> => {
    try {
      const text = await file.text()
      const parsed = JSON.parse(text) as { coordinates?: unknown } | unknown[]
      const list = Array.isArray(parsed) ? parsed : parsed?.coordinates
      if (!Array.isArray(list)) {
        return { ok: false, count: 0, error: 'JSON 格式不正确，需要包含 coordinates 数组。' }
      }
      const valid: PortalCoordinate[] = list
        .filter(
          (item): item is PortalCoordinate =>
            Boolean(item) &&
            typeof item === 'object' &&
            typeof (item as PortalCoordinate).title === 'string' &&
            typeof (item as PortalCoordinate).url === 'string'
        )
        .map((item, idx) => ({
          id: item.id || `import-${Date.now()}-${idx}`,
          title: item.title.trim(),
          url: /^https?:\/\//i.test(item.url.trim()) ? item.url.trim() : `https://${item.url.trim()}`,
          description: (item.description || '').trim(),
          category: (item.category || '自定义').trim(),
          icon: (item.icon || '✦').trim().slice(0, 2),
        }))
      if (valid.length === 0) {
        return { ok: false, count: 0, error: '未在文件中找到有效的坐标项。' }
      }
      setStore((prev) => ({ ...prev, coordinates: valid }))
      return { ok: true, count: valid.length }
    } catch {
      return { ok: false, count: 0, error: '无法解析 JSON 文件。' }
    }
  }, [])

  return {
    ...store,
    setVisualMode,
    setTriggerMode,
    setSearchEngine,
    setQualityTier,
    setNebulaThemeId,
    upsertCoordinate,
    deleteCoordinate,
    exportJson,
    importJson,
  }
}
