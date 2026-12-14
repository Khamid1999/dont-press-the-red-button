import { useMemo } from 'react';
import { Home, RotateCcw, Trophy } from 'lucide-react';
import type { RunResult } from '../game/types';
import { ShareCardActions } from './ShareCardActions';
import { SoundManager } from '../utils/SoundManager';

interface VictoryScreenProps {
  result: RunResult;
  bestScore: number;
  onPlayAgain: () => void;
  onMainMenu: () => void;
}

const CONFETTI_COLORS = ['#4ADE80', '#FACC15', '#22D3EE', '#A855F7', '#FF3030'];

export function VictoryScreen({
  result,
  bestScore,
  onPlayAgain,
  onMainMenu,
}: VictoryScreenProps) {
  const confettiPieces = useMemo(
    () =>
      Array.from({ length: 26 }, (_, idx) => ({
        id: idx,
        left: `${(idx * 3.9 + 2) % 96}%`,
        color: CONFETTI_COLORS[idx % CONFETTI_COLORS.length],
        delay: `${(idx % 7) * 0.14}s`,
        duration: `${2.5 + (idx % 4) * 0.45}s`,
        drift: `${((idx % 2 === 0 ? 1 : -1) * (16 + (idx % 5) * 14))}px`,
      })),
    []
  );

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#101014] bg-arcade-grid flex items-center justify-center p-4 sm:p-6 overflow-hidden">
      {/* Confetti celebration */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-10">
        {confettiPieces.map((piece) => (
          <span
            key={piece.id}
            className="absolute top-0 w-2.5 h-3.5 rounded-sm animate-confetti-fall"
            style={{
              left: piece.left,
              backgroundColor: piece.color,
              animationDelay: piece.delay,
              ['--confetti-dur' as string]: piece.duration,
              ['--confetti-x' as string]: piece.drift,
            }}
          />
        ))}
      </div>

      <section className="relative z-20 w-full max-w-lg rounded-2xl bg-[#16161d] border border-emerald-400/40 shadow-[0_28px_80px_rgba(0,0,0,0.85)] p-6 sm:p-8 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="w-14 h-14 rounded-2xl bg-emerald-400/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
            <Trophy className="w-7 h-7" />
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-white leading-tight text-balance">
            YOU ARE UNSTOPPABLE.
          </h1>
          <p className="text-sm sm:text-base text-zinc-300">
            You resisted the most powerful force on the internet.
          </p>
        </div>

        {/* Mastery Metrics */}
        <div className="grid grid-cols-3 gap-3 rounded-xl bg-[#101014] border border-zinc-800 p-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-zinc-400">Time</p>
            <p className="font-mono-tabular font-extrabold text-xl sm:text-2xl text-emerald-400 mt-0.5">
              60.0s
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
          <p className="text-xs uppercase tracking-wider text-zinc-400">Rank Achieved</p>
          <p
            className="font-display font-extrabold text-2xl tracking-tight"
            style={{ color: result.rank.badgeColor }}
          >
            {result.rank.title}
          </p>
          <p className="text-xs text-zinc-400">{result.rank.description}</p>
        </div>

        {/* Share + Challenge Actions */}
        <ShareCardActions secondsSurvived={result.secondsSurvived} won />

        {/* Play Again & Main Menu */}
        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={() => {
              SoundManager.playClickUi();
              onPlayAgain();
            }}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-zinc-950 font-display font-extrabold text-base py-3 px-5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Play Again</span>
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
