export class AmbientAudio {
  constructor() {
    this.ctx = null;
    this.isMuted = false;
    this.musicTimer = null;
    this.chordIndex = 0;
    this.lastBoostPulse = 0;
    this.onStateChange = null;

    const unlockAudio = () => {
      this.unlock();
    };

    window.addEventListener('pointerdown', unlockAudio);
    window.addEventListener('touchstart', unlockAudio);
    window.addEventListener('keydown', unlockAudio);

    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) {
        this.stopMusicLoop();
        if (this.ctx.state === 'running') {
          this.ctx.suspend().catch(() => {});
        }
      } else if (!this.isMuted) {
        this.unlock();
      }
    });
  }

  unlock() {
    if (this.isMuted) return false;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return false;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx
        .resume()
        .then(() => {
          this.startMusicLoop();
          if (this.onStateChange) this.onStateChange(true);
        })
        .catch(() => {});
    } else if (this.ctx.state === 'running') {
      this.startMusicLoop();
      if (this.onStateChange) this.onStateChange(true);
    }

    return this.ctx.state === 'running';
  }

  toggleMute() {
    this.isMuted = !this.isMuted;
    if (this.isMuted) {
      this.stopMusicLoop();
      if (this.ctx && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      }
      if (this.onStateChange) this.onStateChange(false);
    } else {
      this.unlock();
      this.playTone(523.25, 0.14, 'sine', 0.14, 0);
      if (this.onStateChange) this.onStateChange(true);
    }
    return !this.isMuted;
  }

  // Gentle golden-hour ambient chord progression using clean one-shot notes (no buffer crackling)
  startMusicLoop() {
    if (this.musicTimer || this.isMuted) return;

    const chords = [
      [261.63, 329.63, 392.0, 493.88], // Cmaj7
      [220.0, 261.63, 329.63, 392.0],  // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0]   // G6
    ];

    const playNextChord = () => {
      if (this.isMuted || !this.ctx || this.ctx.state !== 'running') return;
      const notes = chords[this.chordIndex % chords.length];
      this.chordIndex++;

      notes.forEach((freq, idx) => {
        this.playTone(freq, 1.85, 'sine', 0.032, idx * 0.14);
      });
    };

    playNextChord();
    this.musicTimer = setInterval(playNextChord, 2600);
  }

  stopMusicLoop() {
    if (this.musicTimer) {
      clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  updateCarSound(speed, isBoosting = false) {
    if (this.isMuted || !isBoosting || Math.abs(speed) < 3) return;
    if (!this.ctx || this.ctx.state !== 'running') return;

    const now = this.ctx.currentTime;
    if (now - this.lastBoostPulse < 0.15) return;
    this.lastBoostPulse = now;

    this.playTone(95 + Math.abs(speed) * 2.4, 0.11, 'triangle', 0.04, 0);
  }

  playTone(freq, duration = 0.18, type = 'sine', peakGain = 0.16, delay = 0) {
    if (this.isMuted) return;
    if (!this.ctx) {
      this.unlock();
    }
    if (!this.ctx || this.ctx.state !== 'running') return;

    try {
      const startTime = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.0008, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0008, startTime + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(startTime);
      osc.stop(startTime + duration + 0.03);

      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {
          // Safe cleanup
        }
      };
    } catch {
      // Ignore transient audio state errors
    }
  }

  playHopSound() {
    this.playTone(250, 0.13, 'sine', 0.15, 0);
    this.playTone(380, 0.11, 'sine', 0.11, 0.035);
  }

  playOrbSound(count = 1) {
    const pitchBoost = Math.min(count * 18, 260);
    this.playTone(523.25 + pitchBoost, 0.14, 'sine', 0.16, 0);
    this.playTone(659.25 + pitchBoost, 0.18, 'triangle', 0.14, 0.055);
  }

  playSplashSound() {
    this.playTone(180, 0.22, 'triangle', 0.16, 0);
    this.playTone(110, 0.28, 'sine', 0.14, 0.08);
  }

  playZoneActivationSound(zoneId = 'default') {
    const scales = {
      strisethu: [523.25, 659.25, 783.99],
      'ai-safety': [440, 554.37, 659.25],
      'multi-agent': [493.88, 622.25, 739.99],
      connect: [587.33, 739.99, 880],
      default: [523.25, 659.25, 783.99]
    };
    const notes = scales[zoneId] || scales.default;
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.2, 'sine', 0.14, idx * 0.06);
    });
  }
}