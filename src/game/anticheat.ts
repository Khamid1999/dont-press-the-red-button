import type { DefeatReason } from './types';

export const MAX_TAB_SWITCH_STRIKES = 2;
export const IDLE_ATTENTION_TRIGGER_MS = 12000;
export const ATTENTION_CHECK_WINDOW_MS = 7000;
export const PERIODIC_ATTENTION_CHECKPOINTS_SEC = [25, 48] as const;

export const TAB_SWITCH_HEADLINES: readonly string[] = [
  'CAUGHT TAB-SWITCHING.',
  'NICE TRY, CHEATER.',
  'EYES ON THE BUTTON!',
  'YOU LEFT THE ARENA.',
];

export const AFK_HEADLINES: readonly string[] = [
  'CAUGHT WALKING AWAY.',
  'ARE YOU EVEN THERE?',
  'SLEEPING ON THE JOB.',
  'GHOSTING THE BUTTON IS ILLEGAL.',
];

export interface StrikeEvaluation {
  nextStrikes: number;
  action: 'warn' | 'disqualify';
}

export function evaluateAwayStrike(
  currentStrikes: number,
  maxStrikes: number = MAX_TAB_SWITCH_STRIKES
): StrikeEvaluation {
  const nextStrikes = currentStrikes + 1;
  return {
    nextStrikes,
    action: nextStrikes >= maxStrikes ? 'disqualify' : 'warn',
  };
}

export function shouldTriggerIdleAttentionCheck(
  msSinceLastActivity: number,
  idleThresholdMs: number = IDLE_ATTENTION_TRIGGER_MS
): boolean {
  return msSinceLastActivity >= idleThresholdMs;
}

export function pickAntiCheatHeadline(
  reason: Exclude<DefeatReason, 'pressed_button'>,
  rng: () => number = Math.random
): string {
  const pool = reason === 'tab_switch' ? TAB_SWITCH_HEADLINES : AFK_HEADLINES;
  const idx = Math.min(pool.length - 1, Math.floor(rng() * pool.length));
  return pool[idx];
}

export function getDisqualifiedScore(): number {
  return 0;
}
