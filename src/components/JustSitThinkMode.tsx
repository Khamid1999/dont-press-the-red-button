import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, RefreshCw, Sparkles, Volume2, VolumeX } from 'lucide-react';
import {
  CALM_PHRASES,
  DEFAULT_SIT_THINK_SECONDS,
  FEELING_OPTIONS,
  PHRASE_ROTATION_MS,
  REFLECTION_QUESTIONS,
  SIT_THINK_DURATIONS,
  computeWallClockRemainingMs,
  formatSitThinkTimer,
  pickNonRepeatingItem,
  type FeelingOption,
} from '../game/sitThink';
import { AmbientAudio } from '../utils/AmbientAudio';

interface JustSitThinkModeProps {
  onBackToMenu: () => void;
}

type SitThinkPhase = 'setup' | 'active' | 'complete';

export function JustSitThinkMode({ onBackToMenu }: JustSitThinkModeProps) {
  const [phase, setPhase] = useState<SitThinkPhase>('setup');
  const [selectedDuration, setSelectedDuration] = useState<number>(DEFAULT_SIT_THINK_SECONDS);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(DEFAULT_SIT_THINK_SECONDS);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);

  const [currentPhrase, setCurrentPhrase] = useState<string>(() => CALM_PHRASES[0]);
  const [phraseVisible, setPhraseVisible] = useState<boolean>(true);

  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);
  const [selectedFeeling, setSelectedFeeling] = useState<FeelingOption | null>(null);

  const endAtMsRef = useRef<number | null>(null);
  const timerIntervalRef = useRef<number | null>(null);
  const phraseIntervalRef = useRef<number | null>(null);
  const fadeTimeoutRef = useRef<number | null>(null);

  const clearAllTimers = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (phraseIntervalRef.current !== null) {
      window.clearInterval(phraseIntervalRef.current);
      phraseIntervalRef.current = null;
    }
    if (fadeTimeoutRef.current !== null) {
      window.clearTimeout(fadeTimeoutRef.current);
      fadeTimeoutRef.current = null;
    }
  }, []);

  // Guarantee zero audio or timer leaks when leaving mode
  useEffect(() => {
    return () => {
      clearAllTimers();
      AmbientAudio.stop();
    };
  }, [clearAllTimers]);

  const handleToggleAmbientSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      if (next) {
        AmbientAudio.start();
      } else {
        AmbientAudio.stop();
      }
      return next;
    });
  };

  const finishSession = useCallback(() => {
    clearAllTimers();
    endAtMsRef.current = null;
    setRemainingSeconds(0);
    setSelectedFeeling(null);
    setPhase('complete');
    if (AmbientAudio.isActive()) {
      AmbientAudio.playGentleBell();
      window.setTimeout(() => {
        AmbientAudio.stop();
      }, 2200);
    }
  }, [clearAllTimers]);

  const startSession = useCallback(
    (durationSeconds: number) => {
      clearAllTimers();
      const now = Date.now();
      const endAt = now + durationSeconds * 1000;
      endAtMsRef.current = endAt;

      setRemainingSeconds(durationSeconds);
      setCurrentPhrase(pickNonRepeatingItem(CALM_PHRASES, null));
      setPhraseVisible(true);
      setActiveQuestion(null);
      setSelectedFeeling(null);
      setPhase('active');

      if (soundEnabled && !AmbientAudio.isActive()) {
        AmbientAudio.start();
      }

      const syncClock = () => {
        if (endAtMsRef.current === null) return;
        const snap = computeWallClockRemainingMs(endAtMsRef.current, Date.now());
        setRemainingSeconds(snap.remainingSeconds);
        if (snap.completed) {
          finishSession();
        }
      };

      timerIntervalRef.current = window.setInterval(syncClock, 250);

      phraseIntervalRef.current = window.setInterval(() => {
        setPhraseVisible(false);
        fadeTimeoutRef.current = window.setTimeout(() => {
          setCurrentPhrase((prev) => pickNonRepeatingItem(CALM_PHRASES, prev));
          setPhraseVisible(true);
        }, 450);
      }, PHRASE_ROTATION_MS);
    },
    [clearAllTimers, finishSession, soundEnabled]
  );

  // Keep countdown exact immediately upon returning from another browser tab
  useEffect(() => {
    if (phase !== 'active') return;
    const onVisibilityChange = () => {
      if (!document.hidden && endAtMsRef.current !== null) {
        const snap = computeWallClockRemainingMs(endAtMsRef.current, Date.now());
        setRemainingSeconds(snap.remainingSeconds);
        if (snap.completed) {
          finishSession();
        }
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [phase, finishSession]);

  const handleExitToMenu = () => {
    clearAllTimers();
    endAtMsRef.current = null;
    AmbientAudio.stop();
    onBackToMenu();
  };

  const handleNextQuestion = () => {
    setActiveQuestion((prev) => pickNonRepeatingItem(REFLECTION_QUESTIONS, prev));
  };

  const handleHideQuestion = () => {
    setActiveQuestion(null);
  };

  return (
    <main
      data-testid="sit-think-mode"
      className="relative min-h-[100dvh] w-full bg-[#0b0d14] text-zinc-100 flex flex-col justify-between px-5 py-5 sm:px-8 sm:py-7 overflow-hidden select-none"
    >
      {/* Slow, soft ambient gradient background */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-1/4 -left-1/4 w-[150%] h-[150%] animate-ambient-drift"
          style={{
            background:
              'radial-gradient(circle at 35% 35%, rgba(79, 70, 229, 0.14) 0%, rgba(15, 23, 42, 0.08) 42%, rgba(11, 13, 20, 0) 72%)',
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 75%, rgba(45, 212, 191, 0.07) 0%, rgba(11, 13, 20, 0) 55%)',
          }}
        />
      </div>

      {/* Minimalist Top Bar */}
      <header className="relative z-10 w-full max-w-3xl mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={handleExitToMenu}
          className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4 shrink-0" />
          <span>BACK TO MENU</span>
        </button>

        <button
          type="button"
          onClick={handleToggleAmbientSound}
          aria-label={soundEnabled ? 'Turn off ambient sound' : 'Turn on ambient sound'}
          className="flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-medium text-zinc-400 hover:text-zinc-100 hover:bg-white/5 transition-colors cursor-pointer whitespace-nowrap"
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-teal-300 shrink-0" />
          ) : (
            <VolumeX className="w-4 h-4 text-zinc-500 shrink-0" />
          )}
          <span>{soundEnabled ? 'Sound: On' : 'Sound: Off'}</span>
        </button>
      </header>

      {/* SETUP VIEW */}
      {phase === 'setup' && (
        <section className="relative z-10 w-full max-w-lg mx-auto my-auto flex flex-col items-center text-center gap-7 py-6">
          {/* Calm breathing orb */}
          <div className="relative flex items-center justify-center w-24 h-24">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-indigo-400/20 blur-xl animate-orb-breathe"
            />
            <div
              aria-hidden="true"
              className="w-12 h-12 rounded-full bg-gradient-to-br from-indigo-300/35 to-teal-200/20 border border-white/15 animate-orb-breathe"
            />
          </div>

          <div className="space-y-3">
            <h1 className="font-display font-bold text-3xl sm:text-5xl tracking-tight text-white text-balance">
              TAKE A MOMENT.
            </h1>
            <p className="text-base sm:text-lg text-zinc-300">
              No notifications. No distractions. Just you.
            </p>
            <p className="text-xs sm:text-sm text-zinc-500 pt-1">
              You don&apos;t have to be productive every second.
            </p>
          </div>

          {/* Duration Selector */}
          <div
            role="group"
            aria-label="Session duration"
            className="flex flex-wrap items-center justify-center gap-2.5 w-full"
          >
            {SIT_THINK_DURATIONS.map((option) => {
              const isSelected = selectedDuration === option.seconds;
              return (
                <button
                  key={option.seconds}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setSelectedDuration(option.seconds);
                    setRemainingSeconds(option.seconds);
                  }}
                  className={`rounded-xl px-5 py-3 text-xs sm:text-sm font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap border ${
                    isSelected
                      ? 'bg-white/12 border-indigo-300/50 text-white'
                      : 'bg-white/[0.03] border-white/10 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.06]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            data-testid="sit-think-begin"
            onClick={() => startSession(selectedDuration)}
            className="w-full max-w-xs rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-display font-bold text-base py-3.5 px-8 transition-colors cursor-pointer"
          >
            BEGIN
          </button>
        </section>
      )}

      {/* ACTIVE SESSION VIEW */}
      {phase === 'active' && (
        <section className="relative z-10 w-full max-w-xl mx-auto my-auto flex flex-col items-center text-center gap-8 py-4">
          {/* Breathing Light + Minimalist Timer */}
          <div className="relative flex flex-col items-center justify-center py-6">
            <div
              aria-hidden="true"
              className="absolute w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-gradient-to-tr from-indigo-500/20 via-slate-400/10 to-teal-300/15 blur-2xl animate-orb-breathe"
            />
            <div
              aria-hidden="true"
              className="absolute w-40 h-40 sm:w-52 sm:h-52 rounded-full border border-white/10 animate-orb-breathe"
            />

            <p
              data-testid="sit-think-timer"
              className="relative z-10 font-mono-tabular font-medium text-5xl sm:text-7xl tracking-tight text-white/95"
            >
              {formatSitThinkTimer(remainingSeconds)}
            </p>
          </div>

          {/* Gentle Rotating Phrase */}
          <div className="min-h-[3.5rem] flex items-center justify-center px-4">
            <p
              data-testid="sit-think-phrase"
              className={`text-base sm:text-xl text-zinc-300 font-normal leading-relaxed transition-opacity duration-500 max-w-md text-balance ${
                phraseVisible ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {currentPhrase}
            </p>
          </div>

          {/* Optional Reflection Prompt */}
          <div className="w-full max-w-md min-h-[120px] flex flex-col items-center justify-center">
            {activeQuestion === null ? (
              <button
                type="button"
                data-testid="think-about-something"
                onClick={handleNextQuestion}
                className="flex items-center gap-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-zinc-300 hover:text-white text-xs sm:text-sm font-medium px-5 py-3 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>THINK ABOUT SOMETHING</span>
              </button>
            ) : (
              <div
                data-testid="reflection-card"
                className="w-full rounded-2xl bg-white/[0.04] border border-white/10 p-5 space-y-4 animate-toast-pop"
              >
                <p
                  data-testid="reflection-question"
                  className="font-display text-base sm:text-lg text-white leading-snug text-balance"
                >
                  {activeQuestion}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="flex items-center gap-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-zinc-100 text-xs font-medium px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                    <span>Another question</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleHideQuestion}
                    className="rounded-lg bg-transparent hover:bg-white/5 text-zinc-400 hover:text-zinc-200 text-xs font-medium px-3.5 py-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Sit in silence
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* COMPLETION VIEW */}
      {phase === 'complete' && (
        <section className="relative z-10 w-full max-w-md mx-auto my-auto flex flex-col items-center text-center gap-7 py-6 animate-toast-pop">
          <div className="space-y-3">
            <h1 className="font-display font-bold text-3xl sm:text-4xl tracking-tight text-white text-balance">
              YOU MADE SOME SPACE.
            </h1>
            <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
              That&apos;s enough for now. Take this moment with you.
            </p>
          </div>

          {/* Optional Mood Check-in (strictly local, not persisted) */}
          <div className="w-full rounded-2xl bg-white/[0.03] border border-white/10 p-5 space-y-3.5">
            <p className="text-xs uppercase tracking-wider text-zinc-400">
              How do you feel?
            </p>
            <div className="grid grid-cols-2 gap-2">
              {FEELING_OPTIONS.map((feeling) => {
                const chosen = selectedFeeling === feeling;
                return (
                  <button
                    key={feeling}
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => setSelectedFeeling(feeling)}
                    className={`rounded-xl px-3 py-2.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer border ${
                      chosen
                        ? 'bg-indigo-400/20 border-indigo-300/60 text-white'
                        : 'bg-white/[0.03] border-white/10 text-zinc-300 hover:bg-white/[0.07]'
                    }`}
                  >
                    {feeling}
                  </button>
                );
              })}
            </div>
            {selectedFeeling && (
              <p className="text-xs text-zinc-400 pt-0.5">
                Thank you for checking in with yourself.
              </p>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full">
            <button
              type="button"
              onClick={() => startSession(selectedDuration)}
              className="flex-1 rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-display font-bold text-sm py-3.5 px-5 transition-colors cursor-pointer whitespace-nowrap"
            >
              ONE MORE MOMENT
            </button>
            <button
              type="button"
              onClick={handleExitToMenu}
              className="flex-1 rounded-xl bg-white/[0.06] hover:bg-white/[0.11] border border-white/10 text-zinc-100 font-display font-semibold text-sm py-3.5 px-5 transition-colors cursor-pointer whitespace-nowrap"
            >
              BACK TO MENU
            </button>
          </div>
        </section>
      )}

      {/* Quiet Footer */}
      <footer className="relative z-10 w-full text-center">
        <p className="text-xs text-zinc-500">
          {phase === 'active'
            ? "You don't have to be productive every second."
            : 'Nothing to win. Nothing to prove.'}
        </p>
      </footer>
    </main>
  );
}
