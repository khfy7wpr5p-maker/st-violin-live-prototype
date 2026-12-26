import { LiveFollower } from './follow.js';
import { Intonation } from './intonation.js';
function stopTracks(stream) {
    for (const track of stream.getTracks())
        track.stop();
}
async function connect(stream, context, report, observations, ended) {
    await context.resume();
    await context.audioWorklet.addModule(new URL('./worklet.js', import.meta.url));
    const node = new AudioWorkletNode(context, 'violin-yin', {
        channelCount: 1, channelCountMode: 'explicit', numberOfOutputs: 0,
        processorOptions: { observations }
    });
    const source = context.createMediaStreamSource(stream);
    const track = stream.getAudioTracks()[0];
    if (track?.readyState !== 'live')
        throw new Error('Input ended');
    let active = true;
    async function stop() {
        if (!active)
            return;
        active = false;
        node.port.onmessage = null;
        node.port.close();
        source.disconnect();
        stopTracks(stream);
        await context.close();
    }
    function lost() {
        if (!active)
            return;
        void stop();
        report(null);
        ended?.();
    }
    track.addEventListener('mute', () => { if (active)
        report(null); });
    track.addEventListener('ended', lost, { once: true });
    node.onprocessorerror = lost;
    node.port.onmessage = event => { if (!track.muted)
        report(event.data); };
    source.connect(node);
    return { status: 'running', stop };
}
async function openMic(report, observations, ended, signal) {
    if (!globalThis.navigator?.mediaDevices?.getUserMedia ||
        !globalThis.AudioContext || !globalThis.AudioWorkletNode)
        return { status: 'unsupported' };
    let stream;
    let context;
    try {
        stream = await navigator.mediaDevices.getUserMedia({
            audio: { channelCount: 1, echoCancellation: false, autoGainControl: false, noiseSuppression: false }
        });
        signal?.throwIfAborted();
        context = new AudioContext({ sampleRate: 48000 });
        const input = stream;
        const audio = context;
        const cancel = () => {
            stopTracks(input);
            void audio.close();
        };
        signal?.addEventListener('abort', cancel, { once: true });
        try {
            return await connect(stream, context, report, observations, ended);
        }
        finally {
            signal?.removeEventListener('abort', cancel);
        }
    }
    catch (error) {
        if (stream)
            stopTracks(stream);
        if (context && context.state !== 'closed')
            await context.close();
        const denied = error instanceof DOMException && error.name === 'NotAllowedError';
        return { status: denied ? 'denied' : 'unavailable' };
    }
}
export function startMic(report) {
    return openMic(report, false);
}
export function startIntonation(midi, report, a4 = 440) {
    const tracker = new Intonation(midi, a4);
    return openMic(frame => report(tracker.update(frame)), true);
}
export function startFollowing(score, report, a4 = 440) {
    const live = new LiveFollower(score, a4);
    return openMic(frame => report(live.update(frame)), true);
}
export function startPractice(score, a4, report, ended, signal) {
    const live = new LiveFollower(score, a4);
    return openMic(frame => report(live.update(frame), live.reading), true, ended, signal);
}
