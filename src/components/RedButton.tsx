import { useState } from 'react';
import { SoundManager } from '../utils/SoundManager';

interface RedButtonProps {
  label?: string;
  onPress: () => void;
  wobble?: boolean;
  glitch?: boolean;
  exploding?: boolean;
  size?: 'default' | 'compact';
  ariaLabel?: string;
  disabled?: boolean;
}

export function RedButton({
  label = 'DO NOT PRESS',
  onPress,
  wobble = false,
  glitch = false,
  exploding = false,
  size = 'default',
  ariaLabel = 'Do not press the red button',
  disabled = false,
}: RedButtonProps) {
  const [isPressed, setIsPressed] = useState(false);

  const housingSize =
    size === 'compact'
      ? 'w-52 h-52 sm:w-60 sm:h-60 p-4'
      : 'w-60 h-60 sm:w-72 sm:h-72 md:w-80 md:h-80 p-5 sm:p-6';

  const handlePointerDown = () => {
    if (disabled) return;
    setIsPressed(true);
  };

  const handlePointerUp = () => {
    setIsPressed(false);
  };

  const handleClick = () => {
    if (disabled) return;
    SoundManager.unlock();
    onPress();
  };

  const handleHover = () => {
    if (disabled) return;
    SoundManager.playHover();
  };

  return (
    <div
      className={`relative flex items-center justify-center select-none ${
        wobble ? 'animate-button-wobble' : ''
      } ${glitch ? 'animate-glitch' : ''}`}
    >
      {/* Ambient radial glow under button */}
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full bg-[#FF3030]/20 blur-3xl scale-110 pointer-events-none"
      />

      {/* Explosion shockwave rings on defeat */}
      {exploding && (
        <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="w-56 h-56 rounded-full border-4 border-[#FF3030] animate-explosion-ring" />
          <div
            className="absolute w-44 h-44 rounded-full bg-yellow-400/50 animate-explosion-ring"
            style={{ animationDelay: '60ms' }}
          />
          <span className="absolute text-6xl sm:text-7xl animate-bounce">💥</span>
        </div>
      )}

      {/* Outer industrial hazard housing */}
      <div
        className={`relative rounded-full hazard-ring shadow-[0_24px_60px_rgba(0,0,0,0.85)] border-4 border-zinc-800 flex items-center justify-center ${housingSize}`}
      >
        {/* Recessed dark steel socket */}
        <div className="w-full h-full rounded-full bg-[#14141a] p-3 sm:p-4 shadow-[inset_0_10px_22px_rgba(0,0,0,0.95)] border-2 border-zinc-700/80 flex items-center justify-center">
          {/* Actual Red Button */}
          <button
            type="button"
            data-testid="red-button"
            aria-label={ariaLabel}
            disabled={disabled}
            onMouseEnter={handleHover}
            onPointerDown={handlePointerDown}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onClick={handleClick}
            className={`group relative w-full h-full rounded-full cursor-pointer focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-yellow-400 focus-visible:ring-offset-4 focus-visible:ring-offset-[#101014] transition-transform duration-100 ease-out active:translate-y-2.5 ${
              isPressed
                ? 'translate-y-2.5 shadow-[0_4px_0_#7f0b0b,0_10px_25px_rgba(255,48,48,0.45)]'
                : 'hover:-translate-y-0.5 hover:scale-[1.02] animate-dome-pulse'
            }`}
            style={{
              background:
                'radial-gradient(circle at 34% 28%, #ff6b6b 0%, #ff3030 42%, #c91212 85%, #8f0808 100%)',
            }}
          >
            {/* Top specular sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 w-3/5 h-1/4 rounded-full bg-gradient-to-b from-white/40 to-transparent"
            />

            {/* Inner engraved ring */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-3 sm:inset-4 rounded-full border border-white/20"
            />

            {/* Label */}
            <span className="relative z-10 flex flex-col items-center justify-center px-5 text-center">
              <span
                className={`font-display font-extrabold tracking-tight text-white leading-tight drop-shadow-[0_2px_4px_rgba(0,0,0,0.65)] text-balance ${
                  size === 'compact'
                    ? 'text-lg sm:text-xl'
                    : 'text-xl sm:text-2xl md:text-[1.75rem]'
                }`}
              >
                {label}
              </span>
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
