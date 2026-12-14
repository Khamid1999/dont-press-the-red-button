import { useCallback, useEffect, useState } from 'react';
import { DefeatScreen } from './components/DefeatScreen';
import { GameScreen } from './components/GameScreen';
import { JustSitThinkMode } from './components/JustSitThinkMode';
import { MainMenu } from './components/MainMenu';
import { SettingsMenu } from './components/SettingsMenu';
import { VictoryScreen } from './components/VictoryScreen';
import { getRank, pickDefeatHeadline } from './game/rules';
import type { GameScreenState, RunResult, SavedProgress } from './game/types';
import { ScoreManager } from './utils/ScoreManager';
import { SoundManager } from './utils/SoundManager';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  } catch {
    return false;
  }
}

export default function App() {
  const [progress, setProgress] = useState<SavedProgress>(() => {
    const loaded = ScoreManager.load();
    SoundManager.setMuted(loaded.muted);
    return loaded;
  });

  const [screen, setScreen] = useState<GameScreenState>(() =>
    shouldAutostart() ? 'playing' : 'title'
  );
  const [runId, setRunId] = useState(1);
  const [lastRunResult, setLastRunResult] = useState<RunResult | null>(null);
  const [modalMode, setModalMode] = useState<'howto' | 'settings' | null>(null);

  // Sync document.body.dataset.state for deterministic game state inspection
  useEffect(() => {
    const mapped =
      screen === 'victory' || screen === 'defeat' ? 'gameover' : screen;
    document.body.dataset.state = mapped;
  }, [screen]);

  const startNewRun = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    SoundManager.unlock();
    setModalMode(null);
    setRunId((id) => id + 1);
    setScreen('playing');
  }, []);

  const enterSitThink = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setModalMode(null);
    setScreen('sit_think');
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = !progress.muted;
    SoundManager.setMuted(nextMuted);
    if (!nextMuted) {
      SoundManager.unlock();
      SoundManager.playClickUi();
    }
    const updated = ScoreManager.setMuted(nextMuted);
    setProgress(updated);
  }, [progress.muted]);

  const handleResetStats = useCallback(() => {
    const updated = ScoreManager.reset();
    setProgress(updated);
  }, []);

  const handleLose = useCallback(
    (
      secondsSurvived: number,
      score: number,
      reason: 'pressed_button' | 'tab_switch' | 'afk_not_watching' = 'pressed_button'
    ) => {
      const disqualified = reason !== 'pressed_button';
      const result: RunResult = {
        won: false,
        secondsSurvived,
        score: disqualified ? 0 : score,
        rank: getRank(disqualified ? 0 : secondsSurvived, false),
        defeatHeadline:
          reason === 'pressed_button'
            ? pickDefeatHeadline()
            : reason === 'tab_switch'
              ? 'CAUGHT TAB-SWITCHING.'
              : 'CAUGHT WALKING AWAY.',
        defeatReason: reason,
        timestamp: Date.now(),
      };
      const updated = ScoreManager.recordRun(result);
      setProgress(updated);
      setLastRunResult(result);
      setScreen('defeat');
    },
    []
  );

  const handleWin = useCallback((secondsSurvived: number, score: number) => {
    const result: RunResult = {
      won: true,
      secondsSurvived,
      score,
      rank: getRank(secondsSurvived, true),
      timestamp: Date.now(),
    };
    const updated = ScoreManager.recordRun(result);
    setProgress(updated);
    setLastRunResult(result);
    setScreen('victory');
  }, []);

  // Global keyboard shortcuts: Enter/Space on title, P/Escape pause, M mute (Chaos Mode only)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (screen === 'sit_think') return;

      if (e.key === 'm' || e.key === 'M') {
        handleToggleMute();
        return;
      }

      if (screen === 'title' && modalMode === null && (e.key === 'Enter' || e.key === ' ')) {
        const activeTag = document.activeElement?.tagName;
        if (activeTag !== 'BUTTON' || document.activeElement?.getAttribute('data-start') === 'true') {
          e.preventDefault();
          startNewRun();
        }
        return;
      }

      if (e.key === 'Escape') {
        if (modalMode !== null) {
          setModalMode(null);
          return;
        }
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
        return;
      }

      if (e.key === 'p' || e.key === 'P') {
        if (screen === 'playing') {
          setScreen('paused');
        } else if (screen === 'paused') {
          setScreen('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, modalMode, handleToggleMute, startNewRun]);

  return (
    <>
      {screen === 'title' && (
        <MainMenu
          progress={progress}
          onStartChaos={startNewRun}
          onEnterSitThink={enterSitThink}
          onOpenHowToPlay={() => setModalMode('howto')}
          onOpenSettings={() => setModalMode('settings')}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'sit_think' && (
        <JustSitThinkMode onBackToMenu={() => setScreen('title')} />
      )}

      {(screen === 'playing' || screen === 'paused') && (
        <GameScreen
          key={runId}
          bestScore={progress.bestScore}
          muted={progress.muted}
          isPaused={screen === 'paused'}
          onToggleMute={handleToggleMute}
          onTogglePause={() =>
            setScreen((prev) => (prev === 'paused' ? 'playing' : 'paused'))
          }
          onRestart={startNewRun}
          onMainMenu={() => setScreen('title')}
          onLose={handleLose}
          onWin={handleWin}
        />
      )}

      {screen === 'victory' && lastRunResult && (
        <VictoryScreen
          result={lastRunResult}
          bestScore={progress.bestScore}
          onPlayAgain={startNewRun}
          onMainMenu={() => setScreen('title')}
        />
      )}

      {screen === 'defeat' && lastRunResult && (
        <DefeatScreen
          result={lastRunResult}
          bestScore={progress.bestScore}
          onRetry={startNewRun}
          onMainMenu={() => setScreen('title')}
        />
      )}

      {modalMode !== null && (
        <SettingsMenu
          mode={modalMode}
          muted={progress.muted}
          onToggleMute={handleToggleMute}
          onResetStats={handleResetStats}
          onClose={() => setModalMode(null)}
        />
      )}
    </>
  );
}
