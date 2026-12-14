import type { ChaosEvent, ChaosPhase, RankInfo } from './types';

export const GAME_DURATION_SECONDS = 60;

export const DEFEAT_HEADLINES: readonly string[] = [
  'YOU HAD ONE JOB.',
  'BRO REALLY PRESSED IT.',
  'ZERO SELF-CONTROL DETECTED.',
  'WEAKNESS IS A CHOICE.',
  'THE BUTTON WON.',
  'INSTANT REGRET ACHIEVED.',
  'SCIENTISTS ARE TAKING NOTES.',
];

/**
 * Calculates final or live survival score:
 * - 1 point per full second survived
 * - +50 bonus at >= 30s
 * - +100 bonus at >= 45s
 * - +500 bonus for completing all 60s
 */
export function calculateScore(elapsedSeconds: number, completed: boolean): number {
  const clamped = Math.max(0, Math.min(GAME_DURATION_SECONDS, elapsedSeconds));
  const wholeSeconds = completed ? GAME_DURATION_SECONDS : Math.floor(clamped);

  let score = wholeSeconds;
  if (wholeSeconds >= 30) score += 50;
  if (wholeSeconds >= 45) score += 100;
  if (completed || wholeSeconds >= GAME_DURATION_SECONDS) score += 500;
  return score;
}

/**
 * Maps survival time (0..60s) to the player's psychological rank.
 */
export function getRank(elapsedSeconds: number, completed: boolean): RankInfo {
  if (completed || elapsedSeconds >= GAME_DURATION_SECONDS) {
    return {
      title: 'INTERNET LEGEND',
      badgeColor: '#4ADE80',
      description: 'Iron will. Unbothered. The button fears you now.',
    };
  }
  const s = Math.max(0, Math.floor(elapsedSeconds));
  if (s <= 15) {
    return {
      title: 'Weakling',
      badgeColor: '#FF3030',
      description: 'Barely looked at it and folded immediately.',
    };
  }
  if (s <= 30) {
    return {
      title: 'Curious Human',
      badgeColor: '#FACC15',
      description: 'Held on for a bit, then let the intrusive thoughts win.',
    };
  }
  if (s <= 45) {
    return {
      title: 'Strong Mind',
      badgeColor: '#22D3EE',
      description: 'Seriously impressive restraint before the final chaos.',
    };
  }
  return {
    title: 'Discipline Master',
    badgeColor: '#A855F7',
    description: 'So close to immortality. One tiny twitch ruined it.',
  };
}

/**
 * Difficulty phase curve:
 * - 0–20s: calm
 * - 20–40s: distracted
 * - 40–55s: chaotic
 * - 55–60s: final
 */
export function getChaosPhase(elapsedSeconds: number): ChaosPhase {
  if (elapsedSeconds < 20) return 'calm';
  if (elapsedSeconds < 40) return 'distracted';
  if (elapsedSeconds < 55) return 'chaotic';
  return 'final';
}

export function getPhaseLabel(phase: ChaosPhase): string {
  switch (phase) {
    case 'calm':
      return 'Suspiciously Calm';
    case 'distracted':
      return 'Psychological Warfare';
    case 'chaotic':
      return 'Maximum Distraction';
    case 'final':
      return 'FINAL ATTACK';
  }
}

/**
 * Event cadence tightens dramatically as survival time advances.
 */
export function getEventIntervalMs(elapsedSeconds: number): number {
  const phase = getChaosPhase(elapsedSeconds);
  switch (phase) {
    case 'calm':
      return 4200;
    case 'distracted':
      return 3000;
    case 'chaotic':
      return 2100;
    case 'final':
      return 1250;
  }
}

/**
 * Selects a random event matching the current difficulty phase (or falls back to full pool),
 * strictly preventing immediate repeats.
 */
export function pickNextChaosEvent(
  events: readonly ChaosEvent[],
  phase: ChaosPhase,
  lastEventId: string | null,
  rng: () => number = Math.random
): ChaosEvent {
  if (events.length === 0) {
    throw new Error('Chaos event pool cannot be empty.');
  }

  const phaseMatched = events.filter(
    (evt) => evt.phases.includes(phase) && evt.id !== lastEventId
  );

  const pool =
    phaseMatched.length > 0
      ? phaseMatched
      : events.filter((evt) => evt.id !== lastEventId);

  const safePool = pool.length > 0 ? pool : events;
  const idx = Math.min(safePool.length - 1, Math.floor(rng() * safePool.length));
  return safePool[idx];
}

export function pickDefeatHeadline(rng: () => number = Math.random): string {
  const idx = Math.min(
    DEFEAT_HEADLINES.length - 1,
    Math.floor(rng() * DEFEAT_HEADLINES.length)
  );
  return DEFEAT_HEADLINES[idx];
}

/**
 * Builds clean shareable challenge URL without transient query flags like autostart.
 */
export function getChallengeUrl(currentHref: string): string {
  try {
    const parsed = new URL(currentHref);
    parsed.searchParams.delete('autostart');
    return parsed.toString();
  } catch {
    return currentHref;
  }
}

/**
 * Generates the exact viral challenge message specified for sharing.
 */
export function buildShareMessage(
  secondsSurvived: number,
  completed: boolean,
  gameUrl: string
): string {
  const displaySeconds = completed ? GAME_DURATION_SECONDS : Math.floor(Math.max(0, secondsSurvived));
  if (completed) {
    return `I survived all 60 seconds in DON'T PRESS THE RED BUTTON and became an INTERNET LEGEND.\n\nCan you beat me?\n\n${gameUrl}`;
  }
  return `I survived ${displaySeconds} second${displaySeconds === 1 ? '' : 's'} in DON'T PRESS THE RED BUTTON.\n\nCan you beat me?\n\n${gameUrl}`;
}

/**
 * Computes exact remaining seconds and completion status from high-resolution timestamps.
 */
export function computeTimerSnapshot(
  elapsedMs: number,
  durationSeconds: number = GAME_DURATION_SECONDS
): {
  elapsedSeconds: number;
  remainingSeconds: number;
  progressRatio: number;
  completed: boolean;
} {
  const totalMs = durationSeconds * 1000;
  const clampedMs = Math.max(0, Math.min(totalMs, elapsedMs));
  const elapsedSeconds = clampedMs / 1000;
  const remainingSeconds = Math.max(0, durationSeconds - elapsedSeconds);
  const progressRatio = clampedMs / totalMs;
  const completed = clampedMs >= totalMs;
  return {
    elapsedSeconds,
    remainingSeconds,
    progressRatio,
    completed,
  };
}
