import { useState } from 'react';
import { HelpCircle, Play, Settings, Volume2, VolumeX, Wind } from 'lucide-react';
import type { SavedProgress } from '../game/types';
import { RedButton } from './RedButton';
import { SoundManager } from '../utils/SoundManager';

interface MainMenuProps {
  progress: SavedProgress;
  onStartChaos: () => void;
  onEnterSitThink: () => void;
  onOpenHowToPlay: () => void;
  onOpenSettings: () => void;
  onToggleMute: () => void;
}

const PREVIEW_TEASES = [
  'Whoa! At least press PLAY first!',
  'Already failing in the main menu?!',
  'Hold your horses, impulse goblin.',
  'Wrong button. Hit PLAY below!',
];

export function MainMenu({
  progress,
  onStartChaos,
  onEnterSitThink,
  onOpenHowToPlay,
  onOpenSettings,
  onToggleMute,
}: MainMenuProps) {
  const [teaseIndex, setTeaseIndex] = useState<number | null>(null);
  const [wobblePreview, setWobblePreview] = useState(false);

  const handlePreviewButtonPress = () => {
    SoundManager.playMemeChaos();
    setWobblePreview(true);
    setTeaseIndex((prev) => (prev === null ? 0 : (prev + 1) % PREVIEW_TEASES.length));
    window.setTimeout(() => setWobblePreview(false), 600);
  };

  return (
    <main className="relative min-h-[100dvh] w-full bg-[#101014] bg-arcade-grid flex flex-col justify-between px-4 py-5 sm:px-8 sm:py-6 overflow-x-hidden">
      {/* Compact Top Utility Strip */}
      <div className="w-full max-w-5xl mx-auto flex items-center justify-between gap-4 z-10">
        <div className="flex items-center gap-3 text-xs sm:text-sm text-zinc-400">
          <span className="font-semibold text-zinc-200">
            Best Score:{' '}
            <span data-testid="best-score" className="font-mono-tabular text-yellow-400 font-bold">
              {progress.bestScore}
            </span>
          </span>
          {progress.totalAttempts > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">
                {progress.totalWins}W / {progress.totalAttempts}R
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label={progress.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={onToggleMute}
            className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            {progress.muted ? (
              <VolumeX className="w-4 h-4 text-zinc-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
          <button
            type="button"
            aria-label="Open settings"
            onClick={() => {
              SoundManager.playClickUi();
              onOpenSettings();
            }}
            className="w-10 h-10 rounded-xl bg-zinc-900 border border-zinc-800 hover:border-zinc-700 text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Stage: Title + Two Distinct Mode Cards */}
      <section className="w-full max-w-5xl mx-auto flex flex-col items-center gap-6 sm:gap-7 my-auto py-4 z-10">
        {/* Bespoke Title Emblem & Lockup */}
        <div className="space-y-2 flex flex-col items-center text-center">
          <svg viewBox="0 0 64 20" className="w-16 h-5 text-[#FF3030]" aria-hidden="true">
            <rect x="2" y="8" width="16" height="4" rx="2" fill="#FACC15" />
            <circle cx="32" cy="10" r="7" fill="#FF3030" />
            <circle cx="30" cy="8" r="2" fill="#FFFFFF" fillOpacity="0.6" />
            <rect x="46" y="8" width="16" height="4" rx="2" fill="#22D3EE" />
          </svg>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-white leading-[1.05] text-balance">
            DON&apos;T PRESS THE{' '}
            <span className="text-[#FF3030]">RED BUTTON</span>
          </h1>

          <p className="text-sm sm:text-base text-zinc-300 font-medium max-w-lg">
            One rule. 60 seconds. Don&apos;t mess it up — or take a quiet moment instead.
          </p>
        </div>

        {/* Mode Selection Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 w-full items-stretch">
          {/* CARD 1: CHAOS MODE */}
          <article
            data-testid="chaos-mode-card"
            className="rounded-2xl bg-[#16161e] border border-[#FF3030]/40 shadow-[0_22px_55px_rgba(0,0,0,0.65)] p-5 sm:p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-1 text-center">
              <h2 className="font-display font-extrabold text-xl sm:text-2xl tracking-tight text-white">
                CHAOS MODE
              </h2>
              <p className="text-sm text-zinc-300">
                &ldquo;Can you resist the button?&rdquo;
              </p>
            </div>

            <div className="flex flex-col items-center gap-3 py-1">
              <RedButton
                size="compact"
                label="DO NOT PRESS"
                wobble={wobblePreview}
                onPress={handlePreviewButtonPress}
                ariaLabel="Red button preview"
              />
              <div className="h-5 flex items-center justify-center text-center">
                {teaseIndex !== null ? (
                  <p className="text-xs font-semibold text-yellow-400">
                    {PREVIEW_TEASES[teaseIndex]}
                  </p>
                ) : (
                  <p className="text-xs text-zinc-400">
                    60s Challenge · Memes &amp; Mind Games · Best {progress.bestScore}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => {
                  SoundManager.unlock();
                  SoundManager.playClickUi();
                  onStartChaos();
                }}
                className="w-full sm:flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#FF3030] hover:bg-red-500 text-white font-display font-extrabold text-base py-3.5 px-5 shadow-[0_10px_25px_rgba(255,48,48,0.35)] transition-transform duration-150 active:scale-[0.98] cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current shrink-0" />
                <span>PLAY</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  SoundManager.playClickUi();
                  onOpenHowToPlay();
                }}
                className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-100 font-display font-bold text-sm py-3.5 px-4 transition-colors cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-4 h-4 text-cyan-400 shrink-0" />
                <span>HOW TO PLAY</span>
              </button>
            </div>
          </article>

          {/* CARD 2: JUST SIT & THINK */}
          <article
            data-testid="sit-think-mode-card"
            className="rounded-2xl bg-gradient-to-b from-[#131722] to-[#10131b] border border-indigo-400/25 shadow-[0_22px_55px_rgba(0,0,0,0.65)] p-5 sm:p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-1 text-center">
              <h2 className="font-display font-bold text-xl sm:text-2xl tracking-tight text-white">
                JUST SIT &amp; THINK
              </h2>
              <p className="text-sm text-zinc-300">
                &ldquo;Nothing to win. Nothing to prove. Just take a moment.&rdquo;
              </p>
            </div>

            {/* Serene Breathing Light Visual */}
            <div className="flex flex-col items-center justify-center gap-4 py-4 my-auto">
              <div className="relative flex items-center justify-center w-40 h-40">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-full bg-indigo-400/18 blur-2xl animate-orb-breathe"
                />
                <div
                  aria-hidden="true"
                  className="w-24 h-24 rounded-full bg-gradient-to-br from-indigo-300/30 via-slate-300/15 to-teal-300/20 border border-white/15 flex items-center justify-center animate-orb-breathe"
                >
                  <Wind className="w-7 h-7 text-indigo-200/80" />
                </div>
              </div>
              <p className="text-xs text-zinc-400 text-center">
                1 / 2 / 5 Minutes · Quiet Space · No Scores
              </p>
            </div>

            <button
              type="button"
              data-testid="enter-sit-think"
              onClick={() => {
                SoundManager.playClickUi();
                onEnterSitThink();
              }}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/16 border border-indigo-300/30 text-white font-display font-bold text-base py-3.5 px-5 transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>TAKE A MOMENT</span>
            </button>
          </article>
        </div>
      </section>

      {/* Funny Disclaimer Footer */}
      <footer className="w-full text-center z-10 space-y-1">
        <p className="text-xs text-zinc-400">
          We are not responsible for your poor self-control.
        </p>
        <p className="text-[11px] text-zinc-500 hidden sm:block">
          Press Enter or Space to start Chaos Mode
        </p>
      </footer>
    </main>
  );
}
