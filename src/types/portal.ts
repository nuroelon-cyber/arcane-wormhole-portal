export type VisualMode = 'fusion' | 'arcane' | 'wormhole'

export type TriggerMode = 'jump' | 'blindbox' | 'focus'

export type QualityTier = 'high' | 'medium' | 'low'

export type SearchEngineId = 'bing' | 'google' | 'bilibili' | 'github'

export type AmbientNoiseType = 'space' | 'rain'

export interface SearchEngineConfig {
  id: SearchEngineId
  name: string
  shortLabel: string
  placeholder: string
  buildUrl: (query: string) => string
}

export interface PortalCoordinate {
  id: string
  title: string
  url: string
  description: string
  category: string
  icon: string
}

export interface NebulaTheme {
  id: string
  name: string
  primary: string
  secondary: string
  accent: string
  sparkCore: string
  sparkOuter: string
}

export interface DimensionLore {
  id: string
  code: string
  title: string
  era: string
  omen: string
  summary: string
  artifact: string
  exploreLabel: string
  exploreUrl: string
  themeId: string
}

export interface PortalStoreData {
  coordinates: PortalCoordinate[]
  visualMode: VisualMode
  triggerMode: TriggerMode
  searchEngine: SearchEngineId
  qualityTier: QualityTier
  nebulaThemeId: string
}
