export type GameScreenState = 'title' | 'playing' | 'paused' | 'victory' | 'defeat' | 'sit_think';

export type ChaosPhase = 'calm' | 'distracted' | 'chaotic' | 'final';

export type DefeatReason = 'pressed_button' | 'tab_switch' | 'afk_not_watching';

export type ChaosEffectType =
  | 'message'
  | 'fake_notification'
  | 'fake_error'
  | 'fake_achievement'
  | 'fake_loading'
  | 'button_label'
  | 'button_wobble'
  | 'moving_text'
  | 'screen_shake'
  | 'glitch'
  | 'fake_countdown'
  | 'emoji_storm';

export type AccentTone = 'red' | 'green' | 'yellow' | 'purple' | 'cyan';

export interface ChaosEvent {
  id: string;
  text: string;
  subtext?: string;
  effect: ChaosEffectType;
  accent: AccentTone;
  phases: ChaosPhase[];
  buttonLabelOverride?: string;
  popupTitle?: string;
  popupBody?: string;
  emojis?: string[];
  durationMs: number;
}

export interface FakeNotification {
  uid: string;
  title: string;
  body: string;
  variant: 'system' | 'error' | 'achievement' | 'loading';
  accent: AccentTone;
  createdAt: number;
}

export interface FloatingEmoji {
  uid: string;
  emoji: string;
  leftPct: number;
  driftPx: number;
}

export interface RankInfo {
  title: string;
  badgeColor: string;
  description: string;
}

export interface RunResult {
  won: boolean;
  secondsSurvived: number;
  score: number;
  rank: RankInfo;
  defeatHeadline?: string;
  defeatReason?: DefeatReason;
  timestamp: number;
}

export interface SavedProgress {
  bestScore: number;
  bestTime: number;
  totalAttempts: number;
  totalWins: number;
  lastResult: RunResult | null;
  muted: boolean;
}
