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

  process(inputs: Float32Array[][]): boolean {
    const channel = inputs[0]?.[0]
    if (!channel) {
      this.used = 0
      return true
    }
    const { samples } = this.frame
    for (let i = 0; i < channel.length; i++) {
      samples[this.used++] = channel[i]!
      if (this.used === samples.length) {
        this.port.postMessage(analyzeFrame(this.engine, this.frame))
        this.frame.startSample += this.used
        this.used = 0
      }
    }
    return true
  }
}

registerProcessor('violin-yin', ViolinProcessor)
