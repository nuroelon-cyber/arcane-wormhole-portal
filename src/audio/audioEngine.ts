import type { AmbientNoiseType } from '../types/portal'

/**
 * Zero-dependency Web Audio API synthesizer for the portal:
 * - Cosmic hum (detuned drone oscillators + gentle LFO filter)
 * - Spark crackle (short filtered noise bursts)
 * - Warp jump whoosh (frequency-swept resonant bandpass noise + sub drop)
 * - Focus ambient noise ('space' deep drone or 'rain' filtered pink-like noise)
 */
class PortalAudioEngine {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private humGain: GainNode | null = null
  private ambientGain: GainNode | null = null
  private ambientFilter: BiquadFilterNode | null = null
  private ambientSource: AudioBufferSourceNode | null = null
  private sparkTimer: number | null = null
  private enabled = false
  private ambientActive = false
  private ambientType: AmbientNoiseType = 'space'

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 0.0001
      this.masterGain.connect(this.ctx.destination)
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private startHum() {
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain || this.humGain) return

    const humGain = ctx.createGain()
    humGain.gain.value = 0.08

    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 180
    filter.Q.value = 2.2

    const osc1 = ctx.createOscillator()
    osc1.type = 'sawtooth'
    osc1.frequency.value = 55

    const osc2 = ctx.createOscillator()
    osc2.type = 'triangle'
    osc2.frequency.value = 82.41

    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    lfo.frequency.value = 0.14
    lfoGain.gain.value = 45
    lfo.connect(lfoGain)
    lfoGain.connect(filter.frequency)

    osc1.connect(filter)
    osc2.connect(filter)
    filter.connect(humGain)
    humGain.connect(this.masterGain)

    osc1.start()
    osc2.start()
    lfo.start()
    this.humGain = humGain
  }

  private createNoiseBuffer(ctx: AudioContext, seconds = 2): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let b0 = 0
    let b1 = 0
    let b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.950 * b2 + white * 0.048
      data[i] = (b0 + b1 + b2 + white * 0.18) * 0.6
    }
    return buffer
  }

  private scheduleSparkCrackle() {
    if (this.sparkTimer !== null) return
    const tick = () => {
      if (!this.enabled) {
        this.sparkTimer = null
        return
      }
      this.playSparkBurst()
      this.sparkTimer = window.setTimeout(tick, 180 + Math.random() * 520)
    }
    this.sparkTimer = window.setTimeout(tick, 220)
  }

  private playSparkBurst() {
    const ctx = this.ctx
    if (!ctx || !this.masterGain || !this.enabled) return
    const bufferSize = Math.floor(ctx.sampleRate * (0.025 + Math.random() * 0.035))
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      const env = Math.pow(1 - i / bufferSize, 2.2)
      data[i] = (Math.random() * 2 - 1) * env
    }

    const src = ctx.createBufferSource()
    src.buffer = buffer

    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 1800 + Math.random() * 3200
    bp.Q.value = 2.8

    const g = ctx.createGain()
    g.gain.value = 0.035 + Math.random() * 0.035

    src.connect(bp)
    bp.connect(g)
    g.connect(this.masterGain)
    src.start()
  }

  public setEnabled(next: boolean): void {
    this.enabled = next
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    if (next) {
      this.startHum()
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.65, now, 0.2)
      this.scheduleSparkCrackle()
    } else {
      this.masterGain.gain.cancelScheduledValues(now)
      this.masterGain.gain.setTargetAtTime(0.0001, now, 0.12)
      if (this.sparkTimer !== null) {
        window.clearTimeout(this.sparkTimer)
        this.sparkTimer = null
      }
    }
  }

  public playWarpJump(durationSeconds = 1.2): void {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    const now = ctx.currentTime
    const buffer = this.createNoiseBuffer(ctx, durationSeconds + 0.3)
    const src = ctx.createBufferSource()
    src.buffer = buffer

    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = 3.2
    filter.frequency.setValueAtTime(180, now)
    filter.frequency.exponentialRampToValueAtTime(2200, now + durationSeconds * 0.65)
    filter.frequency.exponentialRampToValueAtTime(140, now + durationSeconds)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.28, now + durationSeconds * 0.55)
    gain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds + 0.15)

    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)
    src.start(now)
    src.stop(now + durationSeconds + 0.2)

    // Sub-bass harmonic sweep
    const sub = ctx.createOscillator()
    const subGain = ctx.createGain()
    sub.type = 'sine'
    sub.frequency.setValueAtTime(62, now)
    sub.frequency.exponentialRampToValueAtTime(190, now + durationSeconds * 0.5)
    sub.frequency.exponentialRampToValueAtTime(42, now + durationSeconds)
    subGain.gain.setValueAtTime(0.001, now)
    subGain.gain.linearRampToValueAtTime(0.18, now + durationSeconds * 0.45)
    subGain.gain.exponentialRampToValueAtTime(0.001, now + durationSeconds)
    sub.connect(subGain)
    subGain.connect(this.masterGain)
    sub.start(now)
    sub.stop(now + durationSeconds + 0.1)
  }

  public setFocusAmbient(active: boolean, type: AmbientNoiseType): void {
    this.ambientActive = active
    this.ambientType = type
    if (!active) {
      if (this.ambientGain && this.ctx) {
        this.ambientGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.25)
      }
      return
    }

    const ctx = this.ensureContext()
    if (!ctx || !this.masterGain) return

    if (!this.ambientSource) {
      const src = ctx.createBufferSource()
      src.buffer = this.createNoiseBuffer(ctx, 3)
      src.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'

      const gain = ctx.createGain()
      gain.gain.value = 0.0001

      src.connect(filter)
      filter.connect(gain)
      gain.connect(this.masterGain)
      src.start()

      this.ambientSource = src
      this.ambientFilter = filter
      this.ambientGain = gain
    }

    if (this.ambientFilter && this.ambientGain) {
      const now = ctx.currentTime
      if (type === 'space') {
        this.ambientFilter.type = 'lowpass'
        this.ambientFilter.frequency.setTargetAtTime(240, now, 0.2)
        this.ambientFilter.Q.setTargetAtTime(2.5, now, 0.2)
      } else {
        this.ambientFilter.type = 'bandpass'
        this.ambientFilter.frequency.setTargetAtTime(1100, now, 0.2)
        this.ambientFilter.Q.setTargetAtTime(0.6, now, 0.2)
      }

      if (!this.enabled) {
        this.setEnabled(true)
      }
      this.ambientGain.gain.setTargetAtTime(type === 'space' ? 0.24 : 0.18, now, 0.35)
    }
  }

  public getFocusAmbientState(): { active: boolean; type: AmbientNoiseType } {
    return { active: this.ambientActive, type: this.ambientType }
  }
}

export const portalAudio = new PortalAudioEngine()
