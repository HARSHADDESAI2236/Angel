/**
 * Pure Web Audio API harmonic synthesizer for Aureole:
 * - Atmospheric dark low-pass chord pad when Sound is active
 * - Bronze/crystal bell chime when clicking the 3D angel halo ("RING")
 * - Subtle tactile crystal ping for UI interactions
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private droneGain: GainNode | null = null;
  private enabled = false;
  private droneStarted = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.0;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private startDrone() {
    if (this.droneStarted || !this.ctx || !this.masterGain) return;
    this.droneStarted = true;

    const ctx = this.ctx;
    this.droneGain = ctx.createGain();
    this.droneGain.gain.value = 0.11;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 260;
    filter.Q.value = 1.4;

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 0.09;
    lfoGain.gain.value = 90;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    const freqs = [55.0, 82.41, 110.0, 164.81];
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const oscGain = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'sine' : 'triangle';
      osc.frequency.value = f;
      osc.detune.value = (idx - 1.5) * 4.5;
      oscGain.gain.value = 0.25 / (idx + 1);
      osc.connect(oscGain);
      oscGain.connect(filter);
      osc.start();
    });

    filter.connect(this.droneGain);
    this.droneGain.connect(this.masterGain);
  }

  public setEnabled(next: boolean) {
    this.enabled = next;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    if (next) {
      this.startDrone();
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(next ? 0.55 : 0.0, now, 0.14);

    if (next) {
      this.playRingChime(0.35);
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  /**
   * Resonant bell chime triggered when the visitor rings the angel halo.
   */
  public playRingChime(intensity = 0.8) {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const base = 392.0; // G4 resonant bronze fundamental
    const partials = [
      { ratio: 1.0, amp: 0.32, decay: 3.4 },
      { ratio: 2.0, amp: 0.18, decay: 2.6 },
      { ratio: 2.756, amp: 0.12, decay: 1.9 },
      { ratio: 4.07, amp: 0.07, decay: 1.4 },
      { ratio: 5.404, amp: 0.04, decay: 0.9 },
    ];

    partials.forEach((p) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(base * p.ratio, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(p.amp * intensity, now + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + p.decay);

      osc.connect(gain);
      gain.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + p.decay + 0.08);
    });
  }

  public playSubtleTick() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.07);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }
}

export const soundEngine = new SoundEngine();
