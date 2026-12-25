export interface AudioFrame {
  readonly samples: Float32Array
  readonly sampleRateHz: number
  readonly startSample: number
}

export interface PitchEngine {
  /** Return Hz or null if no pitch was detected. Never retain the frame. */
  analyze(frame: AudioFrame): number | null
}

export function analyzeFrame(engine: PitchEngine, frame: AudioFrame): number | null {
  const { samples, sampleRateHz, startSample } = frame
  if (!samples.length || !Number.isFinite(sampleRateHz) || sampleRateHz <= 0 ||
      !Number.isSafeInteger(startSample) || startSample < 0) {
    throw new RangeError('Invalid frame metadata')
  }
  const hz = engine.analyze(frame)
  if (hz !== null && (!Number.isFinite(hz) || hz <= 0 || hz > sampleRateHz / 2)) {
    throw new RangeError('Invalid pitch estimate')
  }
  return hz
}

/** Nearest rank for offline reports. Keep sorting off the audio thread. */
export function summarizeMs(values: readonly number[]) {
  if (!values.length) return null
  for (const ms of values) {
    if (!Number.isFinite(ms) || ms < 0) throw new RangeError('Invalid duration')
  }
  const sorted = [...values].sort((a, b) => a - b)
  const rank = (p: number) => sorted[Math.ceil(p * sorted.length) - 1]!
  return { count: sorted.length, p50: rank(0.5), p95: rank(0.95) }
}
