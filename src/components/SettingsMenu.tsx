import { useState } from 'react';
import { Volume2, VolumeX, RotateCcw, X } from 'lucide-react';
import { SoundManager } from '../utils/SoundManager';

interface SettingsMenuProps {
  mode: 'howto' | 'settings';
  muted: boolean;
  onToggleMute: () => void;
  onResetStats: () => void;
  onClose: () => void;
}

export function SettingsMenu({
  mode,
  muted,
  onToggleMute,
  onResetStats,
  onClose,
}: SettingsMenuProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-heading"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#18181f] border border-zinc-800 shadow-[0_24px_60px_rgba(0,0,0,0.85)] p-6 space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 id="modal-heading" className="font-display text-2xl font-extrabold text-white">
            {mode === 'howto' ? 'How To Play' : 'Settings'}
          </h2>
          <button
            type="button"
            aria-label="Close modal"
            onClick={() => {
              SoundManager.playClickUi();
              onClose();
            }}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {mode === 'howto' ? (
          <div className="space-y-4 text-sm text-zinc-300 leading-relaxed">
            <div className="rounded-xl bg-[#101014] border border-zinc-800 p-4 space-y-2">
              <p className="font-display font-bold text-base text-[#FF3030]">
                Rule #1: Do NOT press the red button.
              </p>
              <p>
                Survive for <span className="font-semibold text-white">60 seconds</span> while the game
                throws fake alerts, bribes, countdowns, and pure internet chaos at you.
              </p>
              <p className="text-xs text-zinc-400 pt-1">
                Anti-cheat: Stay on this tab and confirm quick{' '}
                <span className="text-cyan-400 font-semibold">I&apos;m Watching</span> checks if you sit still.
                Leaving the tab freezes the timer—leave twice and you&apos;re disqualified.
              </p>
            </div>

            <div className="space-y-2">
              <p className="font-semibold text-white">Scoring & Bonuses</p>
              <ul className="space-y-1.5 text-zinc-300 text-sm">
                <li className="flex items-center justify-between">
                  <span>Survival</span>
                  <span className="font-mono-tabular text-zinc-100">1 pt / second</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Survive 30 seconds</span>
                  <span className="font-mono-tabular text-yellow-400">+50 bonus</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Survive 45 seconds</span>
                  <span className="font-mono-tabular text-cyan-400">+100 bonus</span>
                </li>
                <li className="flex items-center justify-between">
                  <span>Complete 60 seconds</span>
                  <span className="font-mono-tabular text-emerald-400">+500 bonus</span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-zinc-400">
              Shortcuts: Press <span className="font-mono-tabular text-zinc-200">M</span> to mute or{' '}
              <span className="font-mono-tabular text-zinc-200">P</span> to pause during a run.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between rounded-xl bg-[#101014] border border-zinc-800 p-4">
              <div>
                <p className="font-semibold text-white text-sm">Sound Effects</p>
                <p className="text-xs text-zinc-400">Procedural Web Audio arcade effects</p>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  muted
                    ? 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700'
                    : 'bg-emerald-400 text-zinc-950 hover:bg-emerald-300'
                }`}
              >
                {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{muted ? 'Muted' : 'Sound On'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between rounded-xl bg-[#101014] border border-zinc-800 p-4">
              <div>
                <p className="font-semibold text-white text-sm">Saved Progress</p>
                <p className="text-xs text-zinc-400">Clear local best score and attempts</p>
              </div>
              {!confirmReset ? (
                <button
                  type="button"
                  onClick={() => {
                    SoundManager.playClickUi();
                    setConfirmReset(true);
                  }}
                  className="flex items-center gap-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-200 px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    SoundManager.playClickUi();
                    onResetStats();
                    setConfirmReset(false);
                  }}
                  className="rounded-lg bg-[#FF3030] hover:bg-red-500 text-white px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Confirm Reset
                </button>
              )}
            </div>
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            SoundManager.playClickUi();
            onClose();
          }}
          className="w-full rounded-xl bg-zinc-100 hover:bg-white text-zinc-950 font-display font-bold py-3 text-sm transition-colors cursor-pointer"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
