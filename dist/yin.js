/** Monophonic YIN variant for the open-string experiment. */
export class Yin {
    rms = 0;
    confidence = 0;
    size;
    rate;
    curve;
    constructor(rate) {
        if (!Number.isInteger(rate) || rate < 8000 || rate > 96000) {
            throw new RangeError('Unsupported sample rate');
        }
        this.rate = rate;
        this.size = Math.ceil(rate / 50);
        this.curve = new Float64Array(Math.ceil(rate / 150) + 2);
    }
    analyze({ samples, sampleRateHz }) {
        if (sampleRateHz !== this.rate || samples.length !== this.size) {
            throw new RangeError('Frame does not match YIN configuration');
        }
        let energy = 0;
        for (const x of samples)
            energy += x * x;
        this.confidence = 0;
        this.rms = Math.sqrt(energy / this.size);
        if (energy < this.size * 0.00001)
            return null;
        const width = this.size - this.curve.length;
        // Thin the reference samples only. Keep lag resolution at one sample.
        const stride = Math.max(1, Math.floor(this.rate / 12000));
        let sum = 0;
        this.curve[0] = 1;
        for (let lag = 1; lag < this.curve.length; lag++) {
            let difference = 0;
            for (let i = 0; i < width; i += stride) {
                const delta = samples[i] - samples[i + lag];
                difference += delta * delta;
            }
            sum += difference;
            this.curve[lag] = sum > 0 ? lag * difference / sum : 1;
            if (lag > 1 && this.curve[lag - 1] < 0.12 && this.curve[lag] >= this.curve[lag - 1]) {
                const hz = this.refine(lag - 1);
                if (hz !== null)
                    this.confidence = 1 - this.curve[lag - 1];
                return hz;
            }
        }
        return null;
    }
    refine(lag) {
        const left = this.curve[lag - 1];
        const right = this.curve[lag + 1];
        const curvature = left + right - 2 * this.curve[lag];
        const offset = curvature > 0 ? (left - right) / (2 * curvature) : 0;
        const hz = this.rate / (lag + offset);
        return hz >= 150 && hz <= 1200 ? hz : null;
    }
}
