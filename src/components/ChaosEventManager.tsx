import type { ChaosEvent, FloatingEmoji } from '../game/types';

interface ChaosEventManagerProps {
  activeEvent: ChaosEvent | null;
  floatingEmojis: FloatingEmoji[];
  fakeCountdownValue: number | null;
}

export function ChaosEventManager({
  activeEvent,
  floatingEmojis,
  fakeCountdownValue,
}: ChaosEventManagerProps) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-20 overflow-hidden">
      {/* Floating meme emojis */}
      {floatingEmojis.map((item) => (
        <span
          key={item.uid}
          className="absolute bottom-12 text-3xl sm:text-4xl animate-float-up select-none"
          style={{
            left: `${item.leftPct}%`,
            ['--drift-x' as string]: `${item.driftPx}px`,
          }}
        >
          {item.emoji}
        </span>
      ))}

      {/* Moving horizontal taunt banner near top-center below HUD */}
      {activeEvent?.effect === 'moving_text' && (
        <div className="absolute top-28 inset-x-0 flex justify-center px-4">
          <div className="animate-marquee-drift rounded-lg bg-yellow-400 text-zinc-950 font-display font-extrabold text-sm sm:text-base px-4 py-1.5 shadow-[0_10px_25px_rgba(250,204,21,0.35)]">
            {activeEvent.text}
          </div>
        </div>
      )}

      {/* Fake self-destruct / countdown distraction */}
      {fakeCountdownValue !== null && (
        <div className="absolute bottom-28 sm:bottom-24 left-1/2 -translate-x-1/2">
          <div className="rounded-xl bg-[#FF3030]/95 text-white px-5 py-2.5 shadow-[0_12px_30px_rgba(255,48,48,0.5)] border border-red-300/40 text-center">
            <span className="font-mono-tabular font-extrabold text-lg sm:text-xl tracking-tight">
              SYSTEM DETONATION IN {fakeCountdownValue}...
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
