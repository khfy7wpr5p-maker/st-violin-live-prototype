type Session = { status: 'running', stop: () => Promise<void> }
type Failure = { status: 'unsupported' | 'denied' | 'unavailable' }

function stopTracks(stream: MediaStream) {
  for (const track of stream.getTracks()) track.stop()
}

async function connect(stream: MediaStream, context: AudioContext,
                       report: (hz: number | null) => void): Promise<Session> {
  await context.resume()
  await context.audioWorklet.addModule(new URL('./worklet.js', import.meta.url))
  const node = new AudioWorkletNode(context, 'violin-yin', {
    channelCount: 1, channelCountMode: 'explicit', numberOfOutputs: 0
  })
  const source = context.createMediaStreamSource(stream)
  const track = stream.getAudioTracks()[0]
  if (track?.readyState !== 'live') throw new Error('Input ended')
  let active = true
  async function stop() {
    if (!active) return
    active = false
    node.port.onmessage = null
    node.port.close()
    source.disconnect()
    stopTracks(stream)
    await context.close()
  }
  function lost() {
    if (!active) return
    void stop()
    report(null)
  }
  track.addEventListener('mute', () => { if (active) report(null) })
  track.addEventListener('ended', lost, { once: true })
  node.onprocessorerror = lost
  node.port.onmessage = event => { if (!track.muted) report(event.data) }
  source.connect(node)
  return { status: 'running', stop }
}

export async function startMic(report: (hz: number | null) => void): Promise<Session | Failure> {
  if (!globalThis.navigator?.mediaDevices?.getUserMedia ||
      !globalThis.AudioContext || !globalThis.AudioWorkletNode) return { status: 'unsupported' }
  let stream: MediaStream | undefined
  let context: AudioContext | undefined
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: false, autoGainControl: false, noiseSuppression: false }
    })
    context = new AudioContext({ sampleRate: 48000 })
    return await connect(stream, context, report)
  } catch (error) {
    if (stream) stopTracks(stream)
    await context?.close()
    const denied = error instanceof DOMException && error.name === 'NotAllowedError'
    return { status: denied ? 'denied' : 'unavailable' }
  }
}
