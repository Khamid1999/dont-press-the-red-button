const AMBIENT_LOOP_PATH = '/assets/aistudio/ambient_loop_fe41e160.mp3';
const CALM_BELL_PATH = '/assets/aistudio/calm_bell_6737c911.mp3';

class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private loopSource: AudioBufferSourceNode | null = null;
  private loopGain: GainNode | null = null;
  private loopBuffer: AudioBuffer | null = null;
  private bellBuffer: AudioBuffer | null = null;
  private active = false;

  public isActive(): boolean {
    return this.active;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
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
    return this.ctx;
  }

  private async fetchDecode(ctx: AudioContext, url: string): Promise<AudioBuffer | null> {
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const buf = await res.arrayBuffer();
      return await ctx.decodeAudioData(buf);
    } catch {
      return null;
    }
  }

  public start(): void {
    if (this.active) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.active = true;

    // Preload completion bell quietly in the background
    if (!this.bellBuffer) {
      void this.fetchDecode(ctx, CALM_BELL_PATH).then((decoded) => {
        if (decoded) this.bellBuffer = decoded;
      });
    }

    const startLoopNode = (buffer: AudioBuffer) => {
      if (!this.active || !this.ctx || this.loopSource) return;
      try {
        const source = this.ctx.createBufferSource();
        const gain = this.ctx.createGain();
        source.buffer = buffer;
        source.loop = true;
        gain.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.32, this.ctx.currentTime + 1.8);
        source.connect(gain);
        gain.connect(this.ctx.destination);
        source.start();
        this.loopSource = source;
        this.loopGain = gain;
      } catch {
        // Ignore playback error
      }
    };

    if (this.loopBuffer) {
      startLoopNode(this.loopBuffer);
    } else {
      void this.fetchDecode(ctx, AMBIENT_LOOP_PATH).then((decoded) => {
        if (!decoded) return;
        this.loopBuffer = decoded;
        startLoopNode(decoded);
      });
    }
  }

  public playGentleBell(): void {
    if (!this.active || !this.ctx) return;
    const ctx = this.ctx;

    const triggerBell = (buffer: AudioBuffer) => {
      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.setValueAtTime(0.55, ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start();
      } catch {
        // Ignore playback error
      }
    };

    if (this.bellBuffer) {
      triggerBell(this.bellBuffer);
    } else {
      void this.fetchDecode(ctx, CALM_BELL_PATH).then((decoded) => {
        if (decoded) {
          this.bellBuffer = decoded;
          triggerBell(decoded);
        }
      });
    }
  }

  public stop(): void {
    this.active = false;
    const ctx = this.ctx;
    const source = this.loopSource;
    const gain = this.loopGain;

    this.loopSource = null;
    this.loopGain = null;

    if (!ctx || !source) return;

    try {
      if (gain) {
        gain.gain.cancelScheduledValues(ctx.currentTime);
        gain.gain.setValueAtTime(gain.gain.value, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.3);
      }
      window.setTimeout(() => {
        try {
          source.stop();
          source.disconnect();
        } catch {
          // Already stopped
        }
      }, 330);
    } catch {
      try {
        source.stop();
      } catch {
        // Ignore
      }
    }
  }
}

export const AmbientAudio = new AmbientAudioEngine();
