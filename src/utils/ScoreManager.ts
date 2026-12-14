import type { RunResult, SavedProgress } from '../game/types';

const STORAGE_KEY = 'dont_press_red_button_progress_v1';

const DEFAULT_PROGRESS: SavedProgress = {
  bestScore: 0,
  bestTime: 0,
  totalAttempts: 0,
  totalWins: 0,
  lastResult: null,
  muted: false,
};

export const ScoreManager = {
  load(): SavedProgress {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return { ...DEFAULT_PROGRESS };
      const parsed = JSON.parse(raw) as Partial<SavedProgress>;
      return {
        bestScore: typeof parsed.bestScore === 'number' && Number.isFinite(parsed.bestScore) ? parsed.bestScore : 0,
        bestTime: typeof parsed.bestTime === 'number' && Number.isFinite(parsed.bestTime) ? parsed.bestTime : 0,
        totalAttempts:
          typeof parsed.totalAttempts === 'number' && Number.isFinite(parsed.totalAttempts)
            ? parsed.totalAttempts
            : 0,
        totalWins:
          typeof parsed.totalWins === 'number' && Number.isFinite(parsed.totalWins) ? parsed.totalWins : 0,
        lastResult: parsed.lastResult ?? null,
        muted: Boolean(parsed.muted),
      };
    } catch {
      return { ...DEFAULT_PROGRESS };
    }
  },

  save(progress: SavedProgress): void {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      // Ignore storage quota or private mode restrictions gracefully
    }
  },

  recordRun(result: RunResult): SavedProgress {
    const current = this.load();
    const isCleanRun =
      result.won || !result.defeatReason || result.defeatReason === 'pressed_button';
    const updated: SavedProgress = {
      ...current,
      bestScore: isCleanRun ? Math.max(current.bestScore, result.score) : current.bestScore,
      bestTime: isCleanRun
        ? Math.max(current.bestTime, result.secondsSurvived)
        : current.bestTime,
      totalAttempts: current.totalAttempts + 1,
      totalWins: current.totalWins + (result.won ? 1 : 0),
      lastResult: result,
    };
    this.save(updated);
    return updated;
  },

  setMuted(muted: boolean): SavedProgress {
    const current = this.load();
    const updated: SavedProgress = { ...current, muted };
    this.save(updated);
    return updated;
  },

  reset(): SavedProgress {
    const current = this.load();
    const resetState: SavedProgress = { ...DEFAULT_PROGRESS, muted: current.muted };
    this.save(resetState);
    return resetState;
  },
};
