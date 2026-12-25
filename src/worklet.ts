import { analyzeFrame } from './index.js'
import { Yin } from './yin.js'

declare const sampleRate: number
declare class AudioWorkletProcessor { readonly port: MessagePort }
declare function registerProcessor(name: string, ctor: typeof AudioWorkletProcessor): void

class ViolinProcessor extends AudioWorkletProcessor {
  private readonly engine = new Yin(sampleRate)
  private readonly frame = {
    samples: new Float32Array(this.engine.size), sampleRateHz: sampleRate, startSample: 0
  }
  private used = 0

  private readonly observations: boolean
  private connected = false

  constructor(options?: AudioWorkletNodeOptions) {
    super()
    this.observations = options?.processorOptions?.observations === true
  }

  process(inputs: Float32Array[][]): boolean {
    const channel = inputs[0]?.[0]
    if (!channel) {
      if (this.connected && this.observations) this.port.postMessage(null)
      this.connected = false
      this.used = 0
      return true
    }
    this.connected = true
    const { samples } = this.frame
    for (let i = 0; i < channel.length; i++) {
      samples[this.used++] = channel[i]!
      if (this.used === samples.length) {
        const hz = analyzeFrame(this.engine, this.frame)
        const { rms, confidence } = this.engine
        this.port.postMessage(this.observations ? { hz, rms, confidence } : hz)
        this.frame.startSample += this.used
        this.used = 0
      }
    }
    return true
  }
}

registerProcessor('violin-yin', ViolinProcessor)
