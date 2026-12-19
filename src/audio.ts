// Times are in seconds. Each note is [start Hz, end Hz, duration, delay, peak].
type Note = [number, number, number, number, number];
const score: Record<string, Note[]> = {
  click: [[880, 650, 0.045, 0, 0.032]],
  courier: [
    [620, 680, 0.08, 0, 0.045],
    [900, 1060, 0.13, 0.1, 0.04],
  ],
  rewind: [
    [920, 180, 0.66, 0, 0.045],
    [1300, 330, 0.46, 0.1, 0.022],
    [420, 110, 0.7, 0.15, 0.035],
  ],
  forward: [
    [220, 440, 0.23, 0, 0.042],
    [440, 660, 0.28, 0.11, 0.03],
  ],
  pause: [
    [440, 330, 0.11, 0, 0.04],
    [330, 220, 0.12, 0.075, 0.036],
  ],
  arm: [
    [330, 440, 0.19, 0, 0.045],
    [660, 660, 0.25, 0.09, 0.025],
  ],
  latch: [
    [1700, 370, 0.044, 0, 0.06],
    [315, 85, 0.14, 0.045, 0.085],
    [1200, 690, 0.08, 0.09, 0.04],
  ],
  impact: [
    [175, 39, 0.52, 0, 0.1],
    [790, 65, 0.14, 0.02, 0.045],
    [320, 70, 0.21, 0.09, 0.045],
    [127, 45, 0.4, 0.18, 0.055],
  ],
  bridge: [
    [380, 760, 0.18, 0, 0.025],
    [570, 1140, 0.22, 0.1, 0.022],
  ],
  foot: [[210, 78, 0.055, 0, 0.024]],
  reset: [
    [659, 440, 0.12, 0, 0.035],
    [440, 330, 0.18, 0.09, 0.03],
  ],
  finish: [
    [392, 392, 0.45, 0, 0.045],
    [494, 494, 0.5, 0.13, 0.04],
    [587, 587, 0.62, 0.26, 0.04],
    [784, 784, 1, 0.43, 0.05],
    [1175, 1175, 0.88, 0.43, 0.018],
  ],
};
export class Sound {
  enabled = true;
  private context?: AudioContext;
  private bus?: GainNode;
  unlock() {
    if (!this.enabled || !window.AudioContext) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.bus = this.context.createGain();
      this.bus.connect(this.context.destination);
    }
    if (this.context.state === "suspended") void this.context.resume();
  }
  private loops: AudioBuffer[] = [];
  private loop?: AudioBufferSourceNode;
  private loopDirection = 0;
  hallMusic(direction: number) {
    const ctx = this.context;
    if (!ctx || !this.bus) return;
    if (!this.enabled) direction = 0;
    if (this.loopDirection === direction) return;
    this.loopDirection = direction;
    this.loop?.stop();
    this.loop?.disconnect();
    this.loop = undefined;
    if (!direction) return;
    if (!this.loops.length) {
      const n = ctx.sampleRate * 2;
      const forward = ctx.createBuffer(1, n, ctx.sampleRate);
      const samples = forward.getChannelData(0);
      for (let i = 0; i < n; i++) {
        const t = i / ctx.sampleRate,
          beat = t % 0.5;
        const f = [110, 146.83, 164.81, 130.81][Math.floor(t * 2) % 4];
        samples[i] =
          0.038 *
          Math.sin(2 * Math.PI * f * beat) *
          Math.min(1, beat * 100) *
          Math.exp(-10 * beat);
      }
      const reverse = ctx.createBuffer(1, n, ctx.sampleRate);
      reverse.getChannelData(0).set(samples.slice().reverse());
      this.loops = [forward, reverse];
    }
    const node = ctx.createBufferSource();
    node.buffer = this.loops[direction < 0 ? 1 : 0];
    node.loop = true;
    node.connect(this.bus);
    node.start();
    this.loop = node;
  }
  toggle() {
    this.enabled = !this.enabled;
    this.unlock();
    if (this.bus && this.context)
      this.bus.gain.setTargetAtTime(
        this.enabled ? 1 : 0,
        this.context.currentTime,
        0.006,
      );
    this.play("courier");
  }
  play(name: string) {
    const ctx = this.context;
    if (!this.enabled || !ctx || !this.bus) return;
    for (const [from, to, duration, delay, peak] of score[name]) {
      const start = ctx.currentTime + delay,
        end = start + duration;
      const tone = ctx.createOscillator(),
        gain = ctx.createGain();
      tone.type =
        name === "latch" || name === "foot" || name === "impact"
          ? "triangle"
          : "sine";
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, end);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);
      tone.connect(gain).connect(this.bus);
      tone.start(start);
      tone.stop(end + 0.01);
    }
  }
}
