import { Flame, Home, RotateCcw } from 'lucide-react';
import type { RunResult } from '../game/types';
import { ShareCardActions } from './ShareCardActions';
import { SoundManager } from '../utils/SoundManager';

interface DefeatScreenProps {
  result: RunResult;
  bestScore: number;
  onRetry: () => void;
  onMainMenu: () => void;
}

export function DefeatScreen({
  result,
  bestScore,
  onRetry,
  onMainMenu,
}: DefeatScreenProps) {
  const formattedTime = result.secondsSurvived.toFixed(1);
  const reason = result.defeatReason ?? 'pressed_button';

  const subtitle =
    reason === 'tab_switch'
      ? `Disqualified at ${formattedTime}s for switching tabs or leaving the window. Cheaters get 0 points.`
      : reason === 'afk_not_watching'
        ? `Disqualified at ${formattedTime}s for failing the eyes-on-screen check. Cheaters get 0 points.`
        : null;

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#101014] bg-arcade-grid flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      <section className="relative z-20 w-full max-w-lg rounded-2xl bg-[#16161d] border border-[#FF3030]/45 shadow-[0_28px_80px_rgba(0,0,0,0.85)] p-6 sm:p-8 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FF3030]/15 border border-[#FF3030]/40 flex items-center justify-center text-[#FF3030]">
            <Flame className="w-7 h-7" />
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white leading-tight text-balance">
            {result.defeatHeadline || 'YOU HAD ONE JOB.'}
          </h1>
          <p className="text-sm sm:text-base text-zinc-300">
            {subtitle ?? (
              <>
                You pressed the giant red button after{' '}
                <span className="font-mono-tabular font-bold text-white">{formattedTime}s</span>.
              </>
            )}
          </p>
        </div>

        {/* Run Metrics */}
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#101014] border border-zinc-800 p-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Survived</p>
            <p className="font-mono-tabular font-extrabold text-xl sm:text-2xl text-[#FF3030] mt-0.5">
              {formattedTime}s
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Score</p>
            <p className="font-mono-tabular font-extrabold text-xl sm:text-2xl text-white mt-0.5">
              {result.score}
            </p>
          </div>
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Best</p>
            <p className="font-mono-tabular font-extrabold text-xl sm:text-2xl text-yellow-400 mt-0.5">
              {bestScore}
            </p>
          </div>
        </div>

        {/* Rank Summary */}
        <div className="space-y-1">
          <p className="text-xs uppercase tracking-wider text-zinc-400">Psychological Rank</p>
          <p
            className="font-display font-extrabold text-2xl tracking-tight"
            style={{ color: result.rank.badgeColor }}
          >
            {result.rank.title}
          </p>
          <p className="text-xs text-zinc-400">{result.rank.description}</p>
        </div>

        {/* Share + Challenge Actions */}
        <ShareCardActions secondsSurvived={result.secondsSurvived} won={false} />

        {/* Retry & Main Menu */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              SoundManager.playClickUi();
              onRetry();
            }}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#FF3030] hover:bg-red-500 text-white font-display font-extrabold text-base py-3 px-5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Try Again</span>
          </button>

          <button
            type="button"
            onClick={() => {
              SoundManager.playClickUi();
              onMainMenu();
            }}
            className="flex items-center justify-center gap-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-100 font-display font-bold text-sm py-3 px-5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Home className="w-4 h-4 shrink-0" />
            <span>Main Menu</span>
          </button>
        </div>
      </section>
    </main>
  );
}
