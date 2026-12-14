type SoundKey =
  | 'hover'
  | 'clickUi'
  | 'tickNormal'
  | 'tickUrgent'
  | 'notifySystem'
  | 'notifyError'
  | 'notifyAchievement'
  | 'memeChaos'
  | 'defeatBoom'
  | 'victoryFanfare';

const SOUND_PATHS: Record<SoundKey, string> = {
  hover: '/assets/aistudio/hover_e2dfa8ab.wav',
  clickUi: '/assets/aistudio/click_ui_6cce3301.wav',
  tickNormal: '/assets/aistudio/tick_normal_4daadd54.wav',
  tickUrgent: '/assets/aistudio/tick_urgent_fffa12bb.wav',
  notifySystem: '/assets/aistudio/notify_system_388cf003.mp3',
  notifyError: '/assets/aistudio/notify_error_05e85891.mp3',
  notifyAchievement: '/assets/aistudio/notify_achievement_5d0012fb.mp3',
  memeChaos: '/assets/aistudio/meme_chaos_982df84b.mp3',
  defeatBoom: '/assets/aistudio/defeat_boom_04b18938.mp3',
  victoryFanfare: '/assets/aistudio/victory_fanfare_fe68427a.mp3',
};

const SOUND_GAIN: Record<SoundKey, number> = {
  hover: 0.35,
  clickUi: 0.55,
  tickNormal: 0.45,
  tickUrgent: 0.6,
  notifySystem: 0.6,
  notifyError: 0.65,
  notifyAchievement: 0.65,
  memeChaos: 0.65,
  defeatBoom: 0.85,
  victoryFanfare: 0.8,
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private buffers = new Map<SoundKey, AudioBuffer>();
  private loading = new Map<SoundKey, Promise<AudioBuffer | null>>();
  private preloaded = false;
  private lastHoverAt = 0;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public unlock(): void {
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
    if (!this.preloaded && this.ctx) {
      this.preloaded = true;
      (Object.keys(SOUND_PATHS) as SoundKey[]).forEach((key) => {
        void this.loadBuffer(key);
      });
    }
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (!this.ctx) {
      this.unlock();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private async loadBuffer(key: SoundKey): Promise<AudioBuffer | null> {
    const existing = this.buffers.get(key);
    if (existing) return existing;

    const inflight = this.loading.get(key);
    if (inflight) return inflight;

    const ctx = this.ctx;
    if (!ctx) return null;

    const promise = (async () => {
      try {
        const res = await fetch(SOUND_PATHS[key]);
        if (!res.ok) return null;
        const arrayBuf = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arrayBuf);
        this.buffers.set(key, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.loading.delete(key);
      }
    })();

    this.loading.set(key, promise);
    return promise;
  }

  private playBuffer(key: SoundKey, playbackRate = 1): void {
    const ctx = this.getContext();
    if (!ctx || this.muted) return;

    const cached = this.buffers.get(key);
    if (cached) {
      this.triggerSource(ctx, cached, SOUND_GAIN[key], playbackRate);
      return;
    }

    void this.loadBuffer(key).then((buf) => {
      if (!buf || this.muted || !this.ctx) return;
      this.triggerSource(this.ctx, buf, SOUND_GAIN[key], playbackRate);
    });
  }

  private triggerSource(
    ctx: AudioContext,
    buffer: AudioBuffer,
    volume: number,
    playbackRate: number
  ): void {
    try {
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      source.buffer = buffer;
      source.playbackRate.value = playbackRate;
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      source.connect(gain);
      gain.connect(ctx.destination);
      source.start();
    } catch {
      // Ignore transient playback error
    }
  }

  public playHover(): void {
    const now = performance.now();
    if (now - this.lastHoverAt < 140) return;
    this.lastHoverAt = now;
    this.playBuffer('hover');
  }

  public playClickUi(): void {
    this.playBuffer('clickUi');
  }

  public playCountdownTick(urgent = false): void {
    this.playBuffer(urgent ? 'tickUrgent' : 'tickNormal');
  }

  public playNotification(kind: 'system' | 'error' | 'achievement' | 'loading' = 'system'): void {
    if (kind === 'error') {
      this.playBuffer('notifyError');
    } else if (kind === 'achievement') {
      this.playBuffer('notifyAchievement');
    } else {
      this.playBuffer('notifySystem');
    }
  }

  public playMemeChaos(): void {
    const slightPitchVariation = 0.96 + Math.random() * 0.08;
    this.playBuffer('memeChaos', slightPitchVariation);
  }

  public playDefeat(): void {
    this.playBuffer('defeatBoom');
  }

  public playVictory(): void {
    this.playBuffer('victoryFanfare');
  }
}

export const SoundManager = new SoundEngine();
