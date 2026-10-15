// Mic capture worklet. The AudioContext is created at 16000 Hz so the browser resamples for
// us; this only packs Float32 to little-endian PCM16, which is what the Live API wants.
// Frames are 128 samples (8 ms), too small to send one per message, so they accumulate to
// ~40 ms before posting — inside the API's 20-100 ms chunk window.
class Pcm16 extends AudioWorkletProcessor {
	constructor() {
		super();
		this.buf = new Int16Array(640);
		this.n = 0;
	}
	process(inputs) {
		const ch = inputs[0] && inputs[0][0];
		if (!ch) return true;
		for (let i = 0; i < ch.length; i++) {
			const s = Math.max(-1, Math.min(1, ch[i]));
			this.buf[this.n++] = s < 0 ? s * 0x8000 : s * 0x7fff;
			if (this.n === this.buf.length) {
				this.port.postMessage(this.buf.slice());
				this.n = 0;
			}
		}
		return true;
	}
}
registerProcessor('pcm16', Pcm16);
