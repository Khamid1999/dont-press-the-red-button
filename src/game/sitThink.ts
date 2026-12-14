export interface DurationOption {
  seconds: number;
  label: string;
}

export const SIT_THINK_DURATIONS: readonly DurationOption[] = [
  { seconds: 60, label: '1 MINUTE' },
  { seconds: 120, label: '2 MINUTES' },
  { seconds: 300, label: '5 MINUTES' },
];

export const DEFAULT_SIT_THINK_SECONDS = 120;

export const PHRASE_ROTATION_MS = 24000;

export const CALM_PHRASES: readonly string[] = [
  "There's nowhere else you need to be.",
  'Let your thoughts wander.',
  "You don't need to figure everything out today.",
  'Take a breath.',
  'Maybe doing nothing is exactly what you need.',
  'Not every moment needs to be productive.',
  "Slow down. You're allowed to.",
  'Just exist for a moment.',
];

export const REFLECTION_QUESTIONS: readonly string[] = [
  'What have you been postponing lately?',
  'What genuinely makes you happy?',
  'What is taking too much of your attention?',
  "What would you do if you weren't afraid of failing?",
  'What do you wish you had more time for?',
  'Are you spending your time the way you actually want?',
  'What is one thing you should let go of?',
  'What matters to you right now?',
];

export const FEELING_OPTIONS = [
  'Calm',
  'Clear-headed',
  'Still distracted',
  'Just okay',
] as const;

export type FeelingOption = (typeof FEELING_OPTIONS)[number];

export function formatSitThinkTimer(totalSeconds: number): string {
  const clamped = Math.max(0, Math.ceil(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function computeWallClockRemainingMs(
  endTimestampMs: number,
  nowMs: number
): {
  remainingMs: number;
  remainingSeconds: number;
  completed: boolean;
} {
  const remainingMs = Math.max(0, endTimestampMs - nowMs);
  return {
    remainingMs,
    remainingSeconds: Math.ceil(remainingMs / 1000),
    completed: remainingMs <= 0,
  };
}

export function pickNonRepeatingItem<T>(
  pool: readonly T[],
  currentItem: T | null,
  rng: () => number = Math.random
): T {
  if (pool.length === 0) {
    throw new Error('Pool cannot be empty.');
  }
  const candidates =
    currentItem !== null && pool.length > 1
      ? pool.filter((item) => item !== currentItem)
      : pool;
  const idx = Math.min(candidates.length - 1, Math.floor(rng() * candidates.length));
  return candidates[idx];
}
