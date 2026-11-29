class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private sirenInterval: number | null = null;
  private sirenStep = 0;

  init() {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopSiren();
    }
    return this.muted;
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    duration: number,
    vol = 0.14,
    slideFreq: number | null = null
  ) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideFreq), now + duration);
    }

    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + duration);
  }

  playLaneSwitch() {
    this.playTone(260, 'triangle', 0.11, 0.1, 420);
  }

  playCrash() {
    this.playTone(130, 'sawtooth', 0.34, 0.22, 42);
    window.setTimeout(() => this.playTone(90, 'square', 0.24, 0.18, 35), 60);
  }

  playQuizTrigger() {
    this.playTone(523.25, 'sine', 0.14, 0.15);
    window.setTimeout(() => this.playTone(659.25, 'sine', 0.14, 0.15), 85);
    window.setTimeout(() => this.playTone(783.99, 'sine', 0.22, 0.16), 170);
  }

  playCorrectAndTurbo() {
    this.playTone(523.25, 'triangle', 0.13, 0.18);
    window.setTimeout(() => this.playTone(659.25, 'triangle', 0.13, 0.18), 95);
    window.setTimeout(() => this.playTone(1046.5, 'triangle', 0.32, 0.2), 190);
    window.setTimeout(() => this.playTone(180, 'sawtooth', 0.65, 0.14, 620), 210);
  }

  playWrong() {
    this.playTone(240, 'sawtooth', 0.2, 0.18, 160);
    window.setTimeout(() => this.playTone(170, 'sawtooth', 0.28, 0.18, 110), 170);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, 'triangle', 0.2, 0.18), idx * 125);
    });
  }

  playGameOver() {
    const notes = [392.0, 349.23, 311.13, 261.63];
    notes.forEach((n, idx) => {
      window.setTimeout(() => this.playTone(n, 'sawtooth', 0.26, 0.16), idx * 170);
    });
  }

  startSiren() {
    if (this.muted || this.sirenInterval !== null) return;
    this.init();
    this.sirenInterval = window.setInterval(() => {
      if (this.muted) return;
      const freq = this.sirenStep % 2 === 0 ? 740 : 560;
      this.playTone(freq, 'sine', 0.3, 0.045);
      this.sirenStep++;
    }, 390);
  }

  stopSiren() {
    if (this.sirenInterval !== null) {
      window.clearInterval(this.sirenInterval);
      this.sirenInterval = null;
    }
  }
}

export const soundEngine = new SoundEngine();
