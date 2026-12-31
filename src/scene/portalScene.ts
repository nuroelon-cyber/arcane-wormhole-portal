import * as THREE from 'three'
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import type { NebulaTheme, QualityTier, VisualMode } from '../types/portal'
import {
  ARCANE_RIM_FRAGMENT_SHADER,
  ARCANE_RIM_VERTEX_SHADER,
  SPARK_FRAGMENT_SHADER,
  SPARK_VERTEX_SHADER,
  WORMHOLE_FRAGMENT_SHADER,
  WORMHOLE_VERTEX_SHADER,
} from './shaders'

export interface PortalSceneOptions {
  container: HTMLElement
  visualMode: VisualMode
  qualityTier: QualityTier
  theme: NebulaTheme
  paused: boolean
}

function createRuneTexture(size = 1024, glyphDensity = 36): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const cx = size / 2
  const cy = size / 2

  ctx.clearRect(0, 0, size, size)
  ctx.strokeStyle = 'rgba(255, 210, 125, 0.92)'
  ctx.fillStyle = 'rgba(255, 232, 175, 0.95)'
  ctx.lineWidth = 3

  // Concentric sacred circles
  const rOuter = size * 0.46
  const rMid = size * 0.415
  const rInner = size * 0.365
  for (const r of [rOuter, rMid, rInner]) {
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }

  // Inscribed geometric star (two offset squares -> octagram)
  ctx.lineWidth = 2
  ctx.strokeStyle = 'rgba(255, 180, 70, 0.52)'
  for (const rot of [0, Math.PI / 4]) {
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(rot)
    const half = rInner * 0.695
    ctx.strokeRect(-half, -half, half * 2, half * 2)
    ctx.restore()
  }

  // Radial rune glyphs around the outer ring band
  ctx.strokeStyle = 'rgba(255, 224, 150, 0.9)'
  ctx.lineWidth = 2.4
  const bandR = (rOuter + rMid) / 2
  for (let i = 0; i < glyphDensity; i++) {
    const angle = (i / glyphDensity) * Math.PI * 2
    ctx.save()
    ctx.translate(cx + Math.cos(angle) * bandR, cy + Math.sin(angle) * bandR)
    ctx.rotate(angle + Math.PI / 2)
    const seed = (i * 17) % 5
    ctx.beginPath()
    if (seed === 0) {
      ctx.moveTo(-6, -8)
      ctx.lineTo(0, 8)
      ctx.lineTo(6, -8)
      ctx.moveTo(-5, 0)
      ctx.lineTo(5, 0)
    } else if (seed === 1) {
      ctx.moveTo(0, -9)
      ctx.lineTo(0, 9)
      ctx.moveTo(-6, -4)
      ctx.lineTo(6, 4)
    } else if (seed === 2) {
      ctx.arc(0, 0, 5, 0, Math.PI * 2)
      ctx.moveTo(0, -9)
      ctx.lineTo(0, 9)
    } else if (seed === 3) {
      ctx.moveTo(-5, -8)
      ctx.lineTo(5, 0)
      ctx.lineTo(-5, 8)
      ctx.moveTo(2, -8)
      ctx.lineTo(2, 8)
    } else {
      ctx.moveTo(-6, -8)
      ctx.lineTo(6, -8)
      ctx.moveTo(0, -8)
      ctx.lineTo(0, 8)
      ctx.moveTo(-4, 4)
      ctx.lineTo(4, 8)
    }
    ctx.stroke()
    ctx.restore()
  }

  // Tick marks on inner ring
  ctx.lineWidth = 1.6
  for (let i = 0; i < 72; i++) {
    const angle = (i / 72) * Math.PI * 2
    const len = i % 3 === 0 ? 14 : 7
    ctx.beginPath()
    ctx.moveTo(cx + Math.cos(angle) * (rInner - len), cy + Math.sin(angle) * (rInner - len))
    ctx.lineTo(cx + Math.cos(angle) * rInner, cy + Math.sin(angle) * rInner)
    ctx.stroke()
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

export class PortalSceneController {
  private container: HTMLElement
  private renderer: THREE.WebGLRenderer
  private scene: THREE.Scene
  private camera: THREE.PerspectiveCamera
  private composer: EffectComposer
  private bloomPass: UnrealBloomPass

  private tunnelMaterial: THREE.ShaderMaterial
  private tunnelMesh: THREE.Mesh
  private rimMaterial: THREE.ShaderMaterial
  private rimMesh: THREE.Mesh
  private runeGroup: THREE.Group
  private runeMeshes: THREE.Mesh[] = []

  private sparkPoints: THREE.Points
  private sparkMaterial: THREE.ShaderMaterial
  private sparkCount: number
  private sparkPos: Float32Array
  private sparkVel: Float32Array
  private sparkLife: Float32Array
  private sparkMaxLife: Float32Array
  private sparkSize: Float32Array
  private sparkSeed: Float32Array

  private stars: THREE.Points
  private starPositions: Float32Array
  private starCount: number

  private visualMode: VisualMode
  private qualityTier: QualityTier
  private paused: boolean
  private rafId: number | null = null
  private lastTime = performance.now()
  private elapsed = 0

  private pointerTarget = { x: 0, y: 0 }
  private pointerCurrent = { x: 0, y: 0 }
  private spaceBoost = false
  private warpBurst = 0
  private currentWarp = 0
  private disposed = false

  constructor(options: PortalSceneOptions) {
    this.container = options.container
    this.visualMode = options.visualMode
    this.qualityTier = options.qualityTier
    this.paused = options.paused

    const width = Math.max(this.container.clientWidth, 1)
    const height = Math.max(this.container.clientHeight, 1)

    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color('#04060d')
    this.scene.fog = new THREE.FogExp2('#04060d', 0.022)

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 140)
    this.camera.position.set(0, 0, 8.6)

    this.renderer = new THREE.WebGLRenderer({
      antialias: options.qualityTier !== 'low',
      powerPreference: 'high-performance',
      alpha: false,
    })
    const maxDpr = options.qualityTier === 'high' ? 2 : options.qualityTier === 'medium' ? 1.5 : 1
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr))
    this.renderer.setSize(width, height)
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping
    this.renderer.toneMappingExposure = 1.1
    this.container.appendChild(this.renderer.domElement)

    // Post-processing with UnrealBloomPass
    this.composer = new EffectComposer(this.renderer)
    this.composer.addPass(new RenderPass(this.scene, this.camera))
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(width, height),
      options.qualityTier === 'low' ? 0.45 : 0.88,
      0.55,
      0.18
    )
    this.composer.addPass(this.bloomPass)

    // 1. Wormhole tunnel cylinder oriented along -Z
    const tunnelGeo = new THREE.CylinderGeometry(2.9, 1.35, 36, 48, 24, true)
    tunnelGeo.rotateX(Math.PI / 2)
    tunnelGeo.translate(0, 0, -16.5)

    this.tunnelMaterial = new THREE.ShaderMaterial({
      vertexShader: WORMHOLE_VERTEX_SHADER,
      fragmentShader: WORMHOLE_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
        uOpacity: { value: 1 },
        uPrimary: { value: new THREE.Color(options.theme.primary) },
        uSecondary: { value: new THREE.Color(options.theme.secondary) },
        uAccent: { value: new THREE.Color(options.theme.accent) },
      },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.tunnelMesh = new THREE.Mesh(tunnelGeo, this.tunnelMaterial)
    this.scene.add(this.tunnelMesh)

    // 2. Arcane heat-distortion rim shader plane
    const rimGeo = new THREE.PlaneGeometry(8.6, 8.6)
    this.rimMaterial = new THREE.ShaderMaterial({
      vertexShader: ARCANE_RIM_VERTEX_SHADER,
      fragmentShader: ARCANE_RIM_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uWarp: { value: 0 },
        uOpacity: { value: 1 },
        uHeatDistort: { value: 0.7 },
        uCoreColor: { value: new THREE.Color(options.theme.sparkCore) },
        uOuterColor: { value: new THREE.Color(options.theme.sparkOuter) },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.rimMesh = new THREE.Mesh(rimGeo, this.rimMaterial)
    this.rimMesh.position.z = 0.2
    this.scene.add(this.rimMesh)

    // 3. Rotating sacred rune geometric rings
    this.runeGroup = new THREE.Group()
    this.runeGroup.position.z = 0.35
    const runeTex = createRuneTexture(1024, 36)
    const innerRuneTex = createRuneTexture(512, 24)

    const outerRingMat = new THREE.MeshBasicMaterial({
      map: runeTex,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color('#ffcf70'),
    })
    const innerRingMat = new THREE.MeshBasicMaterial({
      map: innerRuneTex,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      color: new THREE.Color('#ff9d2e'),
    })

    const outerRuneMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.1, 6.1), outerRingMat)
    const innerRuneMesh = new THREE.Mesh(new THREE.PlaneGeometry(5.15, 5.15), innerRingMat)
    innerRuneMesh.position.z = 0.14
    this.runeGroup.add(outerRuneMesh, innerRuneMesh)
    this.runeMeshes.push(outerRuneMesh, innerRuneMesh)
    this.scene.add(this.runeGroup)

    // 4. Tangential physics spark particles with gravity & trails
    this.sparkCount = this.getSparkCount(options.qualityTier)
    this.sparkPos = new Float32Array(this.sparkCount * 3)
    this.sparkVel = new Float32Array(this.sparkCount * 3)
    this.sparkLife = new Float32Array(this.sparkCount)
    this.sparkMaxLife = new Float32Array(this.sparkCount)
    this.sparkSize = new Float32Array(this.sparkCount)
    this.sparkSeed = new Float32Array(this.sparkCount)

    for (let i = 0; i < this.sparkCount; i++) {
      this.respawnSpark(i, true)
    }

    const sparkGeo = new THREE.BufferGeometry()
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(this.sparkPos, 3))
    sparkGeo.setAttribute('aLife', new THREE.BufferAttribute(this.sparkLife, 1))
    sparkGeo.setAttribute('aSize', new THREE.BufferAttribute(this.sparkSize, 1))
    sparkGeo.setAttribute('aSeed', new THREE.BufferAttribute(this.sparkSeed, 1))

    this.sparkMaterial = new THREE.ShaderMaterial({
      vertexShader: SPARK_VERTEX_SHADER,
      fragmentShader: SPARK_FRAGMENT_SHADER,
      uniforms: {
        uCoreColor: { value: new THREE.Color(options.theme.sparkCore) },
        uOuterColor: { value: new THREE.Color(options.theme.sparkOuter) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.sparkPoints = new THREE.Points(sparkGeo, this.sparkMaterial)
    this.sparkPoints.position.z = 0.28
    this.scene.add(this.sparkPoints)

    // 5. Starfield for depth & hyperspace motion
    this.starCount = options.qualityTier === 'high' ? 1400 : options.qualityTier === 'medium' ? 900 : 480
    this.starPositions = new Float32Array(this.starCount * 3)
    for (let i = 0; i < this.starCount; i++) {
      const radius = 3.6 + Math.random() * 24
      const angle = Math.random() * Math.PI * 2
      this.starPositions[i * 3] = Math.cos(angle) * radius
      this.starPositions[i * 3 + 1] = Math.sin(angle) * radius
      this.starPositions[i * 3 + 2] = -Math.random() * 58 + 10
    }
    const starGeo = new THREE.BufferGeometry()
    starGeo.setAttribute('position', new THREE.BufferAttribute(this.starPositions, 3))
    const starMat = new THREE.PointsMaterial({
      color: new THREE.Color('#dbeafe'),
      size: 0.085,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    this.stars = new THREE.Points(starGeo, starMat)
    this.scene.add(this.stars)

    this.applyModeVisibility()
    this.bindEvents()
    this.animate(performance.now())
  }

  private getSparkCount(tier: QualityTier): number {
    if (tier === 'high') return 1800
    if (tier === 'medium') return 1100
    return 520
  }

  private respawnSpark(i: number, randomAge = false) {
    const portalRadius = 2.62 + (Math.random() - 0.5) * 0.22
    const angle = Math.random() * Math.PI * 2
    const x = Math.cos(angle) * portalRadius
    const y = Math.sin(angle) * portalRadius
    const z = (Math.random() - 0.5) * 0.35

    this.sparkPos[i * 3] = x
    this.sparkPos[i * 3 + 1] = y
    this.sparkPos[i * 3 + 2] = z

    // Tangent launch velocity (Doctor Strange sling-ring spark spray)
    const speed = (2.1 + Math.random() * 3.8) * (this.visualMode === 'arcane' ? 1.28 : 1.0)
    const radialOut = 0.35 + Math.random() * 0.9
    this.sparkVel[i * 3] = -Math.sin(angle) * speed + Math.cos(angle) * radialOut
    this.sparkVel[i * 3 + 1] = Math.cos(angle) * speed + Math.sin(angle) * radialOut
    this.sparkVel[i * 3 + 2] = (Math.random() - 0.4) * 1.4

    const maxLife = 0.42 + Math.random() * 0.95
    this.sparkMaxLife[i] = maxLife
    this.sparkLife[i] = randomAge ? Math.random() : 1.0
    this.sparkSize[i] = 0.14 + Math.random() * 0.28
    this.sparkSeed[i] = Math.random()
  }

  private applyModeVisibility() {
    if (this.visualMode === 'fusion') {
      this.tunnelMaterial.uniforms.uOpacity.value = 0.88
      this.rimMaterial.uniforms.uOpacity.value = 0.98
      this.rimMaterial.uniforms.uHeatDistort.value = 0.72
      this.sparkMaterial.uniforms.uOpacity.value = 0.95
      this.runeGroup.visible = true
      this.runeMeshes.forEach((m, idx) => {
        ;(m.material as THREE.MeshBasicMaterial).opacity = idx === 0 ? 0.58 : 0.4
      })
      this.bloomPass.strength = this.qualityTier === 'low' ? 0.34 : 0.62
      this.bloomPass.threshold = 0.28
    } else if (this.visualMode === 'arcane') {
      this.tunnelMaterial.uniforms.uOpacity.value = 0.22
      this.rimMaterial.uniforms.uOpacity.value = 1.08
      this.rimMaterial.uniforms.uHeatDistort.value = 1.25
      this.sparkMaterial.uniforms.uOpacity.value = 1.1
      this.runeGroup.visible = true
      this.runeMeshes.forEach((m, idx) => {
        ;(m.material as THREE.MeshBasicMaterial).opacity = idx === 0 ? 0.92 : 0.74
      })
      this.bloomPass.strength = this.qualityTier === 'low' ? 0.4 : 0.72
      this.bloomPass.threshold = 0.26
    } else {
      // wormhole mode
      this.tunnelMaterial.uniforms.uOpacity.value = 0.95
      this.rimMaterial.uniforms.uOpacity.value = 0.2
      this.rimMaterial.uniforms.uHeatDistort.value = 0.35
      this.sparkMaterial.uniforms.uOpacity.value = 0.32
      this.runeGroup.visible = false
      this.bloomPass.strength = this.qualityTier === 'low' ? 0.3 : 0.52
      this.bloomPass.threshold = 0.32
    }
  }

  public setVisualMode(mode: VisualMode) {
    this.visualMode = mode
    this.applyModeVisibility()
  }

  public setTheme(theme: NebulaTheme) {
    this.tunnelMaterial.uniforms.uPrimary.value.set(theme.primary)
    this.tunnelMaterial.uniforms.uSecondary.value.set(theme.secondary)
    this.tunnelMaterial.uniforms.uAccent.value.set(theme.accent)
    this.rimMaterial.uniforms.uCoreColor.value.set(theme.sparkCore)
    this.rimMaterial.uniforms.uOuterColor.value.set(theme.sparkOuter)
    this.sparkMaterial.uniforms.uCoreColor.value.set(theme.sparkCore)
    this.sparkMaterial.uniforms.uOuterColor.value.set(theme.sparkOuter)
  }

  public setPaused(paused: boolean) {
    this.paused = paused
  }

  public triggerWarpBurst(strength = 1.6) {
    this.warpBurst = Math.max(this.warpBurst, strength)
  }

  private handleResize = () => {
    if (this.disposed) return
    const width = Math.max(this.container.clientWidth, 1)
    const height = Math.max(this.container.clientHeight, 1)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.renderer.setSize(width, height)
    this.composer.setSize(width, height)
    this.bloomPass.setSize(width, height)
  }

  private handlePointerMove = (e: PointerEvent) => {
    const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
    const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
    this.pointerTarget.x = Math.max(-1, Math.min(1, nx))
    this.pointerTarget.y = Math.max(-1, Math.min(1, ny))
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null
    const isTyping =
      target &&
      (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
    if (e.code === 'Space' && !isTyping) {
      this.spaceBoost = true
    }
  }

  private handleKeyUp = (e: KeyboardEvent) => {
    if (e.code === 'Space') {
      this.spaceBoost = false
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.handleResize)
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true })
    window.addEventListener('keydown', this.handleKeyDown)
    window.addEventListener('keyup', this.handleKeyUp)
  }

  private animate = (now: number) => {
    if (this.disposed) return
    this.rafId = requestAnimationFrame(this.animate)

    const rawDt = Math.min((now - this.lastTime) / 1000, 0.05)
    this.lastTime = now

    // Smooth parallax interpolation even when paused
    this.pointerCurrent.x += (this.pointerTarget.x - this.pointerCurrent.x) * 0.06
    this.pointerCurrent.y += (this.pointerTarget.y - this.pointerCurrent.y) * 0.06

    const targetWarp = (this.spaceBoost ? 1.35 : 0) + this.warpBurst
    this.currentWarp += (targetWarp - this.currentWarp) * 0.08
    this.warpBurst = Math.max(0, this.warpBurst - rawDt * 1.15)

    const baseFov = this.visualMode === 'wormhole' ? 68 : 58
    const desiredFov = baseFov + this.currentWarp * 14
    this.camera.fov += (desiredFov - this.camera.fov) * 0.1
    this.camera.updateProjectionMatrix()

    const parallaxX = this.pointerCurrent.x * (this.visualMode === 'wormhole' ? 1.55 : 0.9)
    const parallaxY = -this.pointerCurrent.y * (this.visualMode === 'wormhole' ? 1.15 : 0.65)
    this.camera.position.x = parallaxX
    this.camera.position.y = parallaxY
    this.camera.position.z =
      (this.visualMode === 'wormhole' ? 5.2 : 8.6) - Math.min(this.currentWarp * 1.8, 3.0)
    this.camera.lookAt(parallaxX * 0.18, parallaxY * 0.18, -6)

    if (!this.paused) {
      const dt = rawDt * (1 + this.currentWarp * 1.45)
      this.elapsed += dt

      this.tunnelMaterial.uniforms.uTime.value = this.elapsed
      this.tunnelMaterial.uniforms.uWarp.value = this.currentWarp
      this.rimMaterial.uniforms.uTime.value = this.elapsed
      this.rimMaterial.uniforms.uWarp.value = this.currentWarp

      // Rotate sacred rune rings in opposite directions
      this.runeMeshes[0].rotation.z -= dt * (0.28 + this.currentWarp * 0.85)
      this.runeMeshes[1].rotation.z += dt * (0.44 + this.currentWarp * 1.15)

      // Update spark particle physics (gravity + slight drag)
      const gravity = this.visualMode === 'arcane' ? -3.4 : -2.2
      for (let i = 0; i < this.sparkCount; i++) {
        this.sparkLife[i] -= dt / this.sparkMaxLife[i]
        if (this.sparkLife[i] <= 0) {
          this.respawnSpark(i, false)
          continue
        }
        this.sparkVel[i * 3 + 1] += gravity * dt
        this.sparkVel[i * 3] *= 1 - 0.55 * dt
        this.sparkVel[i * 3 + 1] *= 1 - 0.35 * dt

        this.sparkPos[i * 3] += this.sparkVel[i * 3] * dt
        this.sparkPos[i * 3 + 1] += this.sparkVel[i * 3 + 1] * dt
        this.sparkPos[i * 3 + 2] += (this.sparkVel[i * 3 + 2] + this.currentWarp * 4.5) * dt
      }
      this.sparkPoints.geometry.attributes.position.needsUpdate = true
      this.sparkPoints.geometry.attributes.aLife.needsUpdate = true

      // Advance starfield toward viewer
      const starSpeed = (this.visualMode === 'wormhole' ? 14 : 6.2) * (1 + this.currentWarp * 2.6)
      for (let i = 0; i < this.starCount; i++) {
        let z = this.starPositions[i * 3 + 2] + starSpeed * dt
        if (z > 11) {
          z = -48 - Math.random() * 14
        }
        this.starPositions[i * 3 + 2] = z
      }
      this.stars.geometry.attributes.position.needsUpdate = true
    }

    this.composer.render()
  }

  public dispose() {
    this.disposed = true
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
    }
    window.removeEventListener('resize', this.handleResize)
    window.removeEventListener('pointermove', this.handlePointerMove)
    window.removeEventListener('keydown', this.handleKeyDown)
    window.removeEventListener('keyup', this.handleKeyUp)

    this.scene.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Points) {
        obj.geometry.dispose()
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose())
        } else {
          obj.material.dispose()
        }
      }
    })
    this.composer.dispose()
    this.renderer.dispose()
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement)
    }
  }
}
