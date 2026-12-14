import { useCallback, useEffect, useRef, useState } from 'react';
import { Eye, Home, Pause, Play, RotateCcw, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import {
  ATTENTION_CHECK_WINDOW_MS,
  IDLE_ATTENTION_TRIGGER_MS,
  MAX_TAB_SWITCH_STRIKES,
  PERIODIC_ATTENTION_CHECKPOINTS_SEC,
  evaluateAwayStrike,
  shouldTriggerIdleAttentionCheck,
} from '../game/anticheat';
import { CHAOS_EVENTS } from '../game/events';
import {
  GAME_DURATION_SECONDS,
  calculateScore,
  computeTimerSnapshot,
  getChaosPhase,
  getEventIntervalMs,
  getPhaseLabel,
  pickNextChaosEvent,
} from '../game/rules';
import type { ChaosEvent, DefeatReason, FakeNotification, FloatingEmoji } from '../game/types';
import { SoundManager } from '../utils/SoundManager';
import { ChaosEventManager } from './ChaosEventManager';
import { NotificationSystem } from './NotificationSystem';
import { RedButton } from './RedButton';

interface GameScreenProps {
  bestScore: number;
  muted: boolean;
  isPaused: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onLose: (secondsSurvived: number, score: number, reason?: DefeatReason) => void;
  onWin: (secondsSurvived: number, score: number) => void;
}

export function GameScreen({
  bestScore,
  muted,
  isPaused,
  onToggleMute,
  onTogglePause,
  onRestart,
  onMainMenu,
  onLose,
  onWin,
}: GameScreenProps) {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeEvent, setActiveEvent] = useState<ChaosEvent | null>(null);
  const [notifications, setNotifications] = useState<FakeNotification[]>([]);
  const [floatingEmojis, setFloatingEmojis] = useState<FloatingEmoji[]>([]);
  const [fakeCountdownValue, setFakeCountdownValue] = useState<number | null>(null);
  const [shaking, setShaking] = useState(false);
  const [glitching, setGlitching] = useState(false);
  const [wobbling, setWobbling] = useState(false);
  const [buttonLabelOverride, setButtonLabelOverride] = useState<string | null>(null);
  const [exploding, setExploding] = useState(false);
  const [awayStrikes, setAwayStrikes] = useState(0);
  const [awayWarningOpen, setAwayWarningOpen] = useState(false);
  const [attentionDeadlineMs, setAttentionDeadlineMs] = useState<number | null>(null);
  const [attentionRemainingMs, setAttentionRemainingMs] = useState<number>(ATTENTION_CHECK_WINDOW_MS);

  const startTimeRef = useRef<number>(performance.now());
  const pauseStartedRef = useRef<number | null>(null);
  const accumulatedPauseMsRef = useRef<number>(0);
  const finishedRef = useRef<boolean>(false);
  const lastEventIdRef = useRef<string | null>(null);
  const nextEventAtMsRef = useRef<number>(2000);
  const lastTickSecondRef = useRef<number>(GAME_DURATION_SECONDS);
  const timersRef = useRef<number[]>([]);
  const awayStrikesRef = useRef<number>(0);
  const awayCooldownUntilRef = useRef<number>(0);
  const lastActivityAtRef = useRef<number>(performance.now());
  const triggeredCheckpointsRef = useRef<Set<number>>(new Set());
  const attentionDeadlineRef = useRef<number | null>(null);

  const effectivelyPaused = isPaused || awayWarningOpen;

  const clearScheduledTimeouts = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const scheduleTimeout = useCallback((fn: () => void, delayMs: number) => {
    const id = window.setTimeout(fn, delayMs);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    return () => {
      clearScheduledTimeouts();
    };
  }, [clearScheduledTimeouts]);

  // Track pause & anti-cheat freeze intervals cleanly so frozen time never advances survival clock
  useEffect(() => {
    if (effectivelyPaused) {
      if (pauseStartedRef.current === null) {
        pauseStartedRef.current = performance.now();
      }
    } else if (pauseStartedRef.current !== null) {
      accumulatedPauseMsRef.current += performance.now() - pauseStartedRef.current;
      pauseStartedRef.current = null;
      lastActivityAtRef.current = performance.now();
    }
  }, [effectivelyPaused]);

  // Track active user presence (mouse, touch, keyboard, scroll)
  useEffect(() => {
    const markActive = () => {
      lastActivityAtRef.current = performance.now();
    };
    window.addEventListener('pointermove', markActive, { passive: true });
    window.addEventListener('pointerdown', markActive, { passive: true });
    window.addEventListener('touchstart', markActive, { passive: true });
    window.addEventListener('keydown', markActive);
    window.addEventListener('wheel', markActive, { passive: true });

    return () => {
      window.removeEventListener('pointermove', markActive);
      window.removeEventListener('pointerdown', markActive);
      window.removeEventListener('touchstart', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('wheel', markActive);
    };
  }, []);

  // Anti-Cheat: Detect tab switch (visibilitychange) or window blur while actively playing
  useEffect(() => {
    const handleAwayDetected = () => {
      if (finishedRef.current || isPaused || exploding || awayWarningOpen) return;
      const now = performance.now();
      if (now < awayCooldownUntilRef.current) return;
      awayCooldownUntilRef.current = now + 1200;

      // Freeze clock immediately at departure instant
      if (pauseStartedRef.current === null) {
        pauseStartedRef.current = now;
      }

      const evaluation = evaluateAwayStrike(awayStrikesRef.current, MAX_TAB_SWITCH_STRIKES);
      awayStrikesRef.current = evaluation.nextStrikes;
      setAwayStrikes(evaluation.nextStrikes);

      if (evaluation.action === 'disqualify') {
        finishedRef.current = true;
        clearScheduledTimeouts();
        const exactElapsedMs = Math.max(
          0,
          now - startTimeRef.current - accumulatedPauseMsRef.current
        );
        const snap = computeTimerSnapshot(exactElapsedMs, GAME_DURATION_SECONDS);
        SoundManager.playDefeat();
        onLose(snap.elapsedSeconds, 0, 'tab_switch');
        return;
      }

      SoundManager.playNotification('error');
      setAwayWarningOpen(true);
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        handleAwayDetected();
      }
    };

    const onWindowBlur = () => {
      handleAwayDetected();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [isPaused, exploding, awayWarningOpen, clearScheduledTimeouts, onLose]);

  const confirmWatching = useCallback(() => {
    SoundManager.playNotification('achievement');
    lastActivityAtRef.current = performance.now();
    attentionDeadlineRef.current = null;
    setAttentionDeadlineMs(null);
    setAttentionRemainingMs(ATTENTION_CHECK_WINDOW_MS);
  }, []);

  const triggerChaosEvent = useCallback(
    (currentElapsedSeconds: number) => {
      const phase = getChaosPhase(currentElapsedSeconds);
      const evt = pickNextChaosEvent(CHAOS_EVENTS, phase, lastEventIdRef.current);
      lastEventIdRef.current = evt.id;
      setActiveEvent(evt);

      // Reset transient per-event states cleanly before applying new effect
      if (evt.buttonLabelOverride) {
        setButtonLabelOverride(evt.buttonLabelOverride);
        scheduleTimeout(() => setButtonLabelOverride(null), evt.durationMs);
      } else {
        setButtonLabelOverride(null);
      }

      if (evt.effect === 'screen_shake') {
        setShaking(true);
        SoundManager.playMemeChaos();
        scheduleTimeout(() => setShaking(false), 500);
      } else if (evt.effect === 'glitch') {
        setGlitching(true);
        SoundManager.playMemeChaos();
        scheduleTimeout(() => setGlitching(false), Math.min(1800, evt.durationMs));
      } else if (evt.effect === 'button_wobble') {
        setWobbling(true);
        SoundManager.playMemeChaos();
        scheduleTimeout(() => setWobbling(false), Math.min(2400, evt.durationMs));
      } else if (evt.effect === 'fake_countdown') {
        setFakeCountdownValue(3);
        SoundManager.playCountdownTick(true);
        scheduleTimeout(() => {
          setFakeCountdownValue(2);
          SoundManager.playCountdownTick(true);
        }, 700);
        scheduleTimeout(() => {
          setFakeCountdownValue(1);
          SoundManager.playCountdownTick(true);
        }, 1400);
        scheduleTimeout(() => {
          setFakeCountdownValue(null);
        }, 2100);
      } else if (evt.effect === 'emoji_storm' || evt.emojis) {
        const pool = evt.emojis ?? ['👀', '🔴', '💀', '🔥'];
        const batch: FloatingEmoji[] = Array.from({ length: 8 }, (_, idx) => ({
          uid: `${evt.id}-${Date.now()}-${idx}`,
          emoji: pool[idx % pool.length],
          leftPct: 10 + Math.random() * 80,
          driftPx: Math.round((Math.random() - 0.5) * 90),
        }));
        setFloatingEmojis((prev) => [...prev.slice(-10), ...batch]);
        SoundManager.playMemeChaos();
        scheduleTimeout(() => {
          const batchIds = new Set(batch.map((b) => b.uid));
          setFloatingEmojis((prev) => prev.filter((item) => !batchIds.has(item.uid)));
        }, 3200);
      } else if (
        evt.effect === 'fake_notification' ||
        evt.effect === 'fake_error' ||
        evt.effect === 'fake_achievement' ||
        evt.effect === 'fake_loading'
      ) {
        const variant =
          evt.effect === 'fake_error'
            ? 'error'
            : evt.effect === 'fake_achievement'
              ? 'achievement'
              : evt.effect === 'fake_loading'
                ? 'loading'
                : 'system';

        const uid = `${evt.id}-${Date.now()}`;
        const note: FakeNotification = {
          uid,
          title: evt.popupTitle ?? 'System Alert',
          body: evt.popupBody ?? evt.text,
          variant,
          accent: evt.accent,
          createdAt: Date.now(),
        };

        setNotifications((prev) => [...prev.slice(-2), note]);
        SoundManager.playNotification(variant);
        scheduleTimeout(() => {
          setNotifications((prev) => prev.filter((item) => item.uid !== uid));
        }, evt.durationMs);
      } else {
        SoundManager.playHover();
      }
    },
    [scheduleTimeout]
  );

  // High-precision rAF clock loop + active eyes-on-screen check (throttled to 10Hz React updates)
  useEffect(() => {
    if (effectivelyPaused || exploding) return;

    let frameId = 0;
    let lastRenderedTenth = -1;
    let lastCheckTenth = -1;

    const tick = () => {
      if (finishedRef.current) return;

      const now = performance.now();
      const currentElapsedMs = Math.max(
        0,
        now - startTimeRef.current - accumulatedPauseMsRef.current
      );
      const snapshot = computeTimerSnapshot(currentElapsedMs, GAME_DURATION_SECONDS);

      const currentTenth = Math.floor(currentElapsedMs / 100);
      if (currentTenth !== lastRenderedTenth) {
        lastRenderedTenth = currentTenth;
        setElapsedMs(currentElapsedMs);
      }

      const wholeRemaining = Math.ceil(snapshot.remainingSeconds);
      if (wholeRemaining < lastTickSecondRef.current && wholeRemaining > 0 && wholeRemaining <= 10) {
        lastTickSecondRef.current = wholeRemaining;
        SoundManager.playCountdownTick(wholeRemaining <= 5);
      }

      // Trigger periodic or idle eyes-on-screen check
      if (attentionDeadlineRef.current === null && !snapshot.completed) {
        const msIdle = now - lastActivityAtRef.current;
        const dueCheckpoint = PERIODIC_ATTENTION_CHECKPOINTS_SEC.find(
          (cp) => snapshot.elapsedSeconds >= cp && !triggeredCheckpointsRef.current.has(cp)
        );
        if (dueCheckpoint !== undefined) {
          triggeredCheckpointsRef.current.add(dueCheckpoint);
        }

        if (
          dueCheckpoint !== undefined ||
          shouldTriggerIdleAttentionCheck(msIdle, IDLE_ATTENTION_TRIGGER_MS)
        ) {
          const deadline = now + ATTENTION_CHECK_WINDOW_MS;
          attentionDeadlineRef.current = deadline;
          lastCheckTenth = Math.floor(ATTENTION_CHECK_WINDOW_MS / 100);
          setAttentionDeadlineMs(deadline);
          setAttentionRemainingMs(ATTENTION_CHECK_WINDOW_MS);
          SoundManager.playNotification('system');
        }
      } else if (attentionDeadlineRef.current !== null) {
        const remainingCheck = Math.max(0, attentionDeadlineRef.current - now);
        const checkTenth = Math.ceil(remainingCheck / 100);
        if (checkTenth !== lastCheckTenth) {
          lastCheckTenth = checkTenth;
          setAttentionRemainingMs(remainingCheck);
        }
        if (remainingCheck <= 0) {
          finishedRef.current = true;
          clearScheduledTimeouts();
          SoundManager.playDefeat();
          onLose(snapshot.elapsedSeconds, 0, 'afk_not_watching');
          return;
        }
      }

      if (currentElapsedMs >= nextEventAtMsRef.current && !snapshot.completed) {
        triggerChaosEvent(snapshot.elapsedSeconds);
        nextEventAtMsRef.current =
          currentElapsedMs + getEventIntervalMs(snapshot.elapsedSeconds);
      }

      if (snapshot.completed) {
        finishedRef.current = true;
        clearScheduledTimeouts();
        SoundManager.playVictory();
        const finalScore = calculateScore(GAME_DURATION_SECONDS, true);
        onWin(GAME_DURATION_SECONDS, finalScore);
        return;
      }

      frameId = window.requestAnimationFrame(tick);
    };

    frameId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frameId);
  }, [effectivelyPaused, exploding, onWin, onLose, triggerChaosEvent, clearScheduledTimeouts]);

  const handleRedButtonPress = () => {
    if (finishedRef.current || effectivelyPaused || exploding) return;

    finishedRef.current = true;
    clearScheduledTimeouts();

    const exactElapsedMs = Math.max(
      0,
      performance.now() - startTimeRef.current - accumulatedPauseMsRef.current
    );
    const snapshot = computeTimerSnapshot(exactElapsedMs, GAME_DURATION_SECONDS);
    const finalScore = calculateScore(snapshot.elapsedSeconds, false);

    setExploding(true);
    SoundManager.playDefeat();

    window.setTimeout(() => {
      onLose(snapshot.elapsedSeconds, finalScore, 'pressed_button');
    }, 520);
  };

  const handleDismissNotification = (uid: string) => {
    SoundManager.playClickUi();
    setNotifications((prev) => prev.filter((item) => item.uid !== uid));
  };

  const snapshot = computeTimerSnapshot(elapsedMs, GAME_DURATION_SECONDS);
  const currentScore = calculateScore(snapshot.elapsedSeconds, false);
  const phase = getChaosPhase(snapshot.elapsedSeconds);
  const phaseLabel = getPhaseLabel(phase);
  const displayRemaining = snapshot.remainingSeconds.toFixed(1);
  const progressPct = Math.round(snapshot.progressRatio * 100);

  return (
    <main
      className={`relative min-h-[100dvh] w-full bg-[#101014] bg-arcade-grid flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-6 overflow-hidden select-none ${
        exploding ? 'animate-heavy-shake' : shaking ? 'animate-screen-shake' : ''
      }`}
    >
      {/* Red Defeat Flash */}
      {exploding && (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-40 bg-[#FF3030]/35 pointer-events-none transition-opacity"
        />
      )}

      {/* Visual Chaos Layer (floating emojis, moving banners, fake countdown) */}
      <ChaosEventManager
        activeEvent={activeEvent}
        floatingEmojis={floatingEmojis}
        fakeCountdownValue={fakeCountdownValue}
      />

      {/* Fake System Notifications */}
      <NotificationSystem
        notifications={notifications}
        onDismiss={handleDismissNotification}
      />

      {/* Top HUD */}
      <header className="relative z-10 w-full max-w-4xl mx-auto flex items-center justify-between gap-3">
        {/* Left: Timer & Phase */}
        <div className="flex items-start gap-4 sm:gap-6">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 mb-1">Time Left</p>
            <p
              data-testid="countdown-timer"
              className={`font-mono-tabular font-extrabold text-3xl sm:text-5xl leading-none ${
                snapshot.remainingSeconds <= 5
                  ? 'text-[#FF3030]'
                  : snapshot.remainingSeconds <= 15
                    ? 'text-yellow-400'
                    : 'text-white'
              }`}
            >
              {displayRemaining}s
            </p>
          </div>

          <div className="hidden sm:block">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 mb-1">Score</p>
            <p
              data-testid="current-score"
              className="font-mono-tabular font-bold text-2xl sm:text-3xl text-emerald-400 leading-none"
            >
              {currentScore}
            </p>
          </div>

          <div className="hidden sm:block">
            <p className="text-[11px] uppercase tracking-wider text-zinc-400 mb-1">Best</p>
            <p className="font-mono-tabular font-bold text-2xl sm:text-3xl text-yellow-400 leading-none">
              {Math.max(bestScore, currentScore)}
            </p>
          </div>
        </div>

        {/* Mobile compact score + Utility controls */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          <div className="sm:hidden text-right mr-1">
            <p className="text-[10px] uppercase tracking-wider text-zinc-400">Score</p>
            <p className="font-mono-tabular font-bold text-lg text-emerald-400 leading-none">
              {currentScore}
            </p>
          </div>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute audio (M)' : 'Mute audio (M)'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-zinc-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={isPaused ? 'Resume game (P)' : 'Pause game (P)'}
            onClick={(e) => {
              e.currentTarget.blur();
              SoundManager.playClickUi();
              onTogglePause();
            }}
            className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Stage: Giant Red Button */}
      <section className="relative z-10 flex-1 flex flex-col items-center justify-center py-4">
        <RedButton
          label={buttonLabelOverride ?? 'DO NOT PRESS'}
          wobble={wobbling}
          glitch={glitching}
          exploding={exploding}
          disabled={exploding || effectivelyPaused}
          onPress={handleRedButtonPress}
        />
      </section>

      {/* Active Eyes-on-Screen Verification Prompt (positioned safely above footer, never over Red Button) */}
      {attentionDeadlineMs !== null && !effectivelyPaused && !exploding && (
        <div
          data-testid="attention-check"
          className="relative z-30 w-full max-w-md mx-auto mb-2 rounded-xl bg-[#161a24] border border-cyan-400/70 shadow-[0_14px_34px_rgba(0,0,0,0.7)] px-4 py-3 animate-toast-pop"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Eye className="w-5 h-5 text-cyan-400 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold uppercase tracking-wide text-cyan-300">
                  Are you still watching?
                </p>
                <p className="text-xs text-zinc-300 font-mono-tabular">
                  Confirm within {(attentionRemainingMs / 1000).toFixed(1)}s
                </p>
              </div>
            </div>
            <button
              type="button"
              data-testid="confirm-watching"
              onClick={confirmWatching}
              className="shrink-0 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-zinc-950 font-display font-extrabold text-xs px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              I&apos;m Watching
            </button>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
            <div
              className="h-full bg-cyan-400 rounded-full transition-[width] duration-75 linear"
              style={{
                width: `${Math.max(0, Math.min(100, (attentionRemainingMs / ATTENTION_CHECK_WINDOW_MS) * 100))}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Bottom Psychological Challenge Bar & 60s Progress */}
      <footer className="relative z-10 w-full max-w-xl mx-auto space-y-3 pb-1">
        <div className="min-h-[64px] flex flex-col items-center justify-center text-center px-2">
          <p
            data-testid="challenge-message"
            className={`font-display font-bold text-lg sm:text-2xl leading-snug text-balance ${
              phase === 'final'
                ? 'text-[#FF3030]'
                : phase === 'chaotic'
                  ? 'text-yellow-300'
                  : 'text-white'
            }`}
          >
            {activeEvent ? activeEvent.text : 'Keep your hands off the button.'}
          </p>
          <p className="text-xs sm:text-sm text-zinc-400 mt-1">
            {activeEvent?.subtext ?? '60 seconds on the clock. Stay strong.'}
          </p>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span
              className={`font-semibold ${
                phase === 'final'
                  ? 'text-[#FF3030]'
                  : phase === 'chaotic'
                    ? 'text-yellow-400'
                    : phase === 'distracted'
                      ? 'text-cyan-400'
                      : 'text-zinc-300'
              }`}
            >
              {phaseLabel}
            </span>
            <span className="font-mono-tabular">
              {progressPct}% · Best {Math.max(bestScore, currentScore)}
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={progressPct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="60-second survival progress"
            className="h-2.5 w-full rounded-full bg-zinc-900 border border-zinc-800 overflow-hidden"
          >
            <div
              className={`h-full rounded-full transition-[width] duration-100 ease-linear ${
                phase === 'final'
                  ? 'bg-[#FF3030]'
                  : phase === 'chaotic'
                    ? 'bg-yellow-400'
                    : 'bg-emerald-400'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </footer>

      {/* Pause Modal */}
      {isPaused && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pause-heading"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#16161d] border border-zinc-800 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-6 text-center space-y-5">
            <div className="space-y-1">
              <h2 id="pause-heading" className="font-display font-extrabold text-3xl text-white">
                PAUSED
              </h2>
              <p className="text-sm text-zinc-400">
                Catching your breath? Still{' '}
                <span className="font-mono-tabular text-white font-semibold">
                  {displayRemaining}s
                </span>{' '}
                left.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  SoundManager.playClickUi();
                  onTogglePause();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-display font-extrabold text-base py-3 px-5 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Resume</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  SoundManager.playClickUi();
                  onRestart();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-display font-bold text-sm py-3 px-5 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Restart Run</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  SoundManager.playClickUi();
                  onMainMenu();
                }}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-300 font-display font-bold text-sm py-3 px-5 transition-colors cursor-pointer"
              >
                <Home className="w-4 h-4" />
                <span>Main Menu</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Anti-Cheat Tab-Switch / Focus-Loss Freeze Warning Modal */}
      {awayWarningOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="anticheat-heading"
          data-testid="anticheat-warning"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-[#16161d] border border-[#FF3030]/60 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-6 text-center space-y-5">
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-12 h-12 rounded-2xl bg-[#FF3030]/15 border border-[#FF3030]/40 flex items-center justify-center text-[#FF3030]">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <h2 id="anticheat-heading" className="font-display font-extrabold text-2xl text-white">
                EYES ON THE BUTTON!
              </h2>
              <p className="text-sm text-zinc-300 leading-relaxed">
                Nice try leaving the tab—your timer was frozen at{' '}
                <span className="font-mono-tabular font-bold text-white">{displayRemaining}s</span>.
                Do it again and you&apos;re disqualified.
              </p>
              <p className="text-xs font-mono-tabular font-bold text-yellow-400">
                Anti-Cheat Strike {awayStrikes} of {MAX_TAB_SWITCH_STRIKES}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                SoundManager.playClickUi();
                setAwayWarningOpen(false);
              }}
              className="w-full rounded-xl bg-yellow-400 hover:bg-yellow-300 text-zinc-950 font-display font-extrabold text-sm py-3 px-5 transition-colors cursor-pointer"
            >
              I&apos;m Looking — Resume
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
