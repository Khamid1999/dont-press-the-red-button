import { AlertTriangle, Award, Bell, Loader2, X } from 'lucide-react';
import type { AccentTone, FakeNotification } from '../game/types';

interface NotificationSystemProps {
  notifications: FakeNotification[];
  onDismiss: (uid: string) => void;
}

const ACCENT_BORDER: Record<AccentTone, string> = {
  red: 'border-[#FF3030]/60',
  green: 'border-emerald-400/60',
  yellow: 'border-yellow-400/60',
  purple: 'border-purple-400/60',
  cyan: 'border-cyan-400/60',
};

const ACCENT_ICON: Record<AccentTone, string> = {
  red: 'text-[#FF3030]',
  green: 'text-emerald-400',
  yellow: 'text-yellow-400',
  purple: 'text-purple-400',
  cyan: 'text-cyan-400',
};

export function NotificationSystem({ notifications, onDismiss }: NotificationSystemProps) {
  if (notifications.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-3 top-16 sm:inset-x-auto sm:right-5 sm:top-20 z-30 flex flex-col gap-2.5 sm:w-80 pointer-events-none"
    >
      {notifications.map((note) => {
        const Icon =
          note.variant === 'error'
            ? AlertTriangle
            : note.variant === 'achievement'
              ? Award
              : note.variant === 'loading'
                ? Loader2
                : Bell;

        return (
          <div
            key={note.uid}
            data-testid="fake-notification"
            className={`pointer-events-auto animate-toast-pop rounded-xl bg-[#181820] border ${ACCENT_BORDER[note.accent]} shadow-[0_14px_34px_rgba(0,0,0,0.65)] p-3.5 text-left`}
          >
            <div className="flex items-start gap-3">
              <div className={`mt-0.5 shrink-0 ${ACCENT_ICON[note.accent]}`}>
                <Icon className={`w-5 h-5 ${note.variant === 'loading' ? 'animate-spin' : ''}`} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-wide text-zinc-100 truncate">
                  {note.title}
                </p>
                <p className="mt-1 text-xs text-zinc-300 leading-snug">
                  {note.body}
                </p>
                {note.variant === 'loading' && (
                  <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
                    <div className="h-full w-4/5 bg-cyan-400 rounded-full animate-pulse" />
                  </div>
                )}
              </div>
              <button
                type="button"
                aria-label={`Dismiss ${note.title}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onDismiss(note.uid);
                }}
                className="shrink-0 p-1 rounded-md text-zinc-400 hover:text-white hover:bg-zinc-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
