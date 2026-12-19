export class SoundEngine {
  private ctx: AudioContext | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private muted = false;
  private initialized = false;

  public unlock(): void {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Continuous subtle vehicle engine hum
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.value = 55;
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      gain.gain.value = 0;

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();

      this.engineOsc = osc;
      this.engineGain = gain;
      this.initialized = true;
    } catch {
      // Ignore Web Audio errors on restricted devices
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public updateEngine(active: boolean, speedRatio: number, boosting: boolean): void {
    if (!this.ctx || !this.engineOsc || !this.engineGain) return;
    const now = this.ctx.currentTime;
    if (this.muted || !active) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.08);
      return;
    }
    const clamped = Math.max(0, Math.min(1.4, speedRatio));
    const freq = 52 + clamped * 115 + (boosting ? 35 : 0);
    const vol = 0.018 + clamped * 0.032 + (boosting ? 0.014 : 0);
    this.engineOsc.frequency.setTargetAtTime(freq, now, 0.06);
    this.engineGain.gain.setTargetAtTime(vol, now, 0.08);
  }

  public playTone(
    freq: number,
    duration = 0.14,
    type: OscillatorType = 'triangle',
    volume = 0.08,
    endFreq?: number
  ): void {
    if (this.muted) return;
    if (!this.ctx) this.unlock();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playCheckpoint(): void {
    this.playTone(587.33, 0.11, 'triangle', 0.085);
    window.setTimeout(() => this.playTone(880, 0.2, 'triangle', 0.085), 85);
  }

  public playVictory(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, 0.28, 'triangle', 0.09), idx * 105);
    });
  }

  public playFail(): void {
    this.playTone(311.13, 0.2, 'sawtooth', 0.055, 220);
    window.setTimeout(() => this.playTone(220, 0.34, 'sawtooth', 0.055, 146), 190);
  }

  public playMount(): void {
    this.playTone(180, 0.14, 'sine', 0.07, 340);
  }

  public playUpgrade(): void {
    this.playTone(440, 0.12, 'triangle', 0.08, 660);
    window.setTimeout(() => this.playTone(660, 0.18, 'triangle', 0.08, 880), 90);
  }

  public dispose(): void {
    try {
      this.engineOsc?.stop();
      void this.ctx?.close();
    } catch {
      // ignore
    }
    this.ctx = null;
    this.engineOsc = null;
    this.engineGain = null;
    this.initialized = false;
  }
}
