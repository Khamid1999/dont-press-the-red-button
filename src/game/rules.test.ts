import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GAME_DURATION_SECONDS,
  calculateScore,
  getRank,
  getChaosPhase,
  getEventIntervalMs,
  pickNextChaosEvent,
  buildShareMessage,
  getChallengeUrl,
  computeTimerSnapshot,
} from './rules';
import {
  IDLE_ATTENTION_TRIGGER_MS,
  MAX_TAB_SWITCH_STRIKES,
  evaluateAwayStrike,
  getDisqualifiedScore,
  pickAntiCheatHeadline,
  shouldTriggerIdleAttentionCheck,
} from './anticheat';
import { CHAOS_EVENTS } from './events';

test('calculateScore awards 1 pt/sec plus 30s, 45s, and 60s bonuses', () => {
  assert.equal(calculateScore(0, false), 0);
  assert.equal(calculateScore(14.9, false), 14);
  assert.equal(calculateScore(29.9, false), 29);
  assert.equal(calculateScore(30, false), 30 + 50);
  assert.equal(calculateScore(44.9, false), 44 + 50);
  assert.equal(calculateScore(45, false), 45 + 50 + 100);
  assert.equal(calculateScore(59.9, false), 59 + 50 + 100);
  assert.equal(calculateScore(60, true), 60 + 50 + 100 + 500);
});

test('getRank returns accurate rank tier across all survival boundaries', () => {
  assert.equal(getRank(0, false).title, 'Weakling');
  assert.equal(getRank(15, false).title, 'Weakling');
  assert.equal(getRank(16, false).title, 'Curious Human');
  assert.equal(getRank(30, false).title, 'Curious Human');
  assert.equal(getRank(31, false).title, 'Strong Mind');
  assert.equal(getRank(45, false).title, 'Strong Mind');
  assert.equal(getRank(46, false).title, 'Discipline Master');
  assert.equal(getRank(59, false).title, 'Discipline Master');
  assert.equal(getRank(60, true).title, 'INTERNET LEGEND');
});

test('getChaosPhase and interval cadence escalate across the 60s timeline', () => {
  assert.equal(getChaosPhase(0), 'calm');
  assert.equal(getChaosPhase(19.9), 'calm');
  assert.equal(getChaosPhase(20), 'distracted');
  assert.equal(getChaosPhase(39.9), 'distracted');
  assert.equal(getChaosPhase(40), 'chaotic');
  assert.equal(getChaosPhase(54.9), 'chaotic');
  assert.equal(getChaosPhase(55), 'final');

  assert.ok(getEventIntervalMs(5) > getEventIntervalMs(25));
  assert.ok(getEventIntervalMs(25) > getEventIntervalMs(45));
  assert.ok(getEventIntervalMs(45) > getEventIntervalMs(57));
});

test('CHAOS_EVENTS contains at least 30 unique events and never repeats consecutively', () => {
  assert.ok(CHAOS_EVENTS.length >= 30);
  const ids = new Set(CHAOS_EVENTS.map((e) => e.id));
  assert.equal(ids.size, CHAOS_EVENTS.length);

  let prevId: string | null = null;
  for (let i = 0; i < 60; i++) {
    const phase = i < 15 ? 'calm' : i < 30 ? 'distracted' : i < 45 ? 'chaotic' : 'final';
    const picked = pickNextChaosEvent(CHAOS_EVENTS, phase, prevId);
    assert.notEqual(picked.id, prevId);
    prevId = picked.id;
  }
});

test('computeTimerSnapshot triggers victory cleanly at exact 60 seconds', () => {
  const start = computeTimerSnapshot(0);
  assert.equal(start.remainingSeconds, GAME_DURATION_SECONDS);
  assert.equal(start.completed, false);

  const mid = computeTimerSnapshot(37500);
  assert.equal(mid.elapsedSeconds, 37.5);
  assert.equal(mid.remainingSeconds, 22.5);
  assert.equal(mid.completed, false);

  const end = computeTimerSnapshot(60000);
  assert.equal(end.remainingSeconds, 0);
  assert.equal(end.progressRatio, 1);
  assert.equal(end.completed, true);

  const over = computeTimerSnapshot(62500);
  assert.equal(over.elapsedSeconds, 60);
  assert.equal(over.completed, true);
});

test('buildShareMessage and getChallengeUrl format viral share copy cleanly', () => {
  const cleanUrl = getChallengeUrl('https://example.com/?autostart=1');
  assert.equal(cleanUrl, 'https://example.com/');

  const msg = buildShareMessage(37, false, cleanUrl);
  assert.ok(msg.includes('I survived 37 seconds in DON\'T PRESS THE RED BUTTON.'));
  assert.ok(msg.includes('Can you beat me?'));
  assert.ok(msg.includes(cleanUrl));
});

test('anti-cheat warns on first away strike, disqualifies on second, and enforces idle checks', () => {
  const first = evaluateAwayStrike(0, MAX_TAB_SWITCH_STRIKES);
  assert.equal(first.nextStrikes, 1);
  assert.equal(first.action, 'warn');

  const second = evaluateAwayStrike(first.nextStrikes, MAX_TAB_SWITCH_STRIKES);
  assert.equal(second.nextStrikes, 2);
  assert.equal(second.action, 'disqualify');

  assert.equal(shouldTriggerIdleAttentionCheck(IDLE_ATTENTION_TRIGGER_MS - 1), false);
  assert.equal(shouldTriggerIdleAttentionCheck(IDLE_ATTENTION_TRIGGER_MS), true);

  assert.equal(getDisqualifiedScore(), 0);
  assert.ok(pickAntiCheatHeadline('tab_switch').length > 0);
  assert.ok(pickAntiCheatHeadline('afk_not_watching').length > 0);
});

import {
  CALM_PHRASES,
  DEFAULT_SIT_THINK_SECONDS,
  FEELING_OPTIONS,
  REFLECTION_QUESTIONS,
  SIT_THINK_DURATIONS,
  computeWallClockRemainingMs,
  formatSitThinkTimer,
  pickNonRepeatingItem,
} from './sitThink';

test('Just Sit & Think defaults, durations, timer formatting, and non-repeating prompts work cleanly', () => {
  assert.equal(DEFAULT_SIT_THINK_SECONDS, 120);
  assert.deepEqual(
    SIT_THINK_DURATIONS.map((d) => d.seconds),
    [60, 120, 300]
  );
  assert.ok(CALM_PHRASES.length >= 8);
  assert.ok(REFLECTION_QUESTIONS.length >= 8);
  assert.equal(FEELING_OPTIONS.length, 4);

  assert.equal(formatSitThinkTimer(120), '02:00');
  assert.equal(formatSitThinkTimer(65), '01:05');
  assert.equal(formatSitThinkTimer(0), '00:00');

  const end = 100_000;
  assert.deepEqual(computeWallClockRemainingMs(end, 40_000), {
    remainingMs: 60_000,
    remainingSeconds: 60,
    completed: false,
  });
  assert.deepEqual(computeWallClockRemainingMs(end, 100_500), {
    remainingMs: 0,
    remainingSeconds: 0,
    completed: true,
  });

  let current: string | null = null;
  for (let i = 0; i < 20; i++) {
    const next: string = pickNonRepeatingItem(REFLECTION_QUESTIONS, current);
    assert.notEqual(next, current);
    current = next;
  }
});
